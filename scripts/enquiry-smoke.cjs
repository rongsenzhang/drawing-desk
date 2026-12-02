// Real local OCR of a two-page synthetic PDF; the optional model call is intercepted.
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const { chromium, webkit, devices } = require('playwright');
const base = new URL(process.env.BASE_URL || 'http://127.0.0.1:8000/');
if (!base.pathname.endsWith('/')) base.pathname += '/';
const upload = new URL('upload.html', base);
const pdf = path.resolve(__dirname, '../tests/pdf-fixtures/workshop-label-pages.pdf');
const image = path.resolve(__dirname, '../tests/reader-independent.png');
const entered = {
  reference: 'Training enquiry 27',
  quantity: '18',
  partId: 'DESK-742',
  revision: 'C',
  material: 'PAPER',
  finish: 'MATTE',
  spec: 'LABEL-38',
  notes: 'Confirm delivery date separately.',
};

async function downloadBrief(page) {
  const waiting = page.waitForEvent('download');
  await page.locator('#download-enquiry').click();
  const file = await waiting;
  return JSON.parse(await fs.readFile(await file.path(), 'utf8'));
}

async function run(engine, profile, opts) {
  const browser = await engine.launch(opts);
  let step = 'open';
  try {
    const context = await browser.newContext({ ...profile, serviceWorkers: 'block' });
    await context.addInitScript(() => {
      window.__clipboard = { fail: false, text: null };
      Object.defineProperty(navigator, 'clipboard', {
        configurable: true,
        value: {
          async writeText(value) {
            if (window.__clipboard.fail) throw Error('Clipboard unavailable');
            window.__clipboard.text = value;
          },
        },
      });
    });
    const page = await context.newPage();
    const errors = [],
      unexpected = [];
    const responses = [];
    let allowed = false;
    page.on('pageerror', (e) => errors.push(e.message));
    await context.route('**/*', async (route) => {
      const req = route.request(),
        to = new URL(req.url());
      if (to.pathname.endsWith('/app/service-config.mjs'))
        return route.fulfill({
          contentType: 'text/javascript',
          body: 'export const apiBase = location.origin;',
        });
      if (req.method() === 'POST' && to.pathname === '/api/read' && allowed && to.origin === base.origin) {
        allowed = false;
        const body = req.postDataJSON();
        assert.deepEqual(Object.keys(body), ['image']);
        assert.match(body.image, /^data:image\/jpeg;base64,/);
        responses.push(req.method());
        const values = {
          partId: 'DESK-742',
          revision: 'C',
          material: 'PLASTIC',
          finish: 'MATTE',
          spec: 'LABEL-38',
        };
        return route.fulfill({
          json: {
            model: 'test-model',
            readAt: '2026-12-02T12:00:00Z',
            fields: Object.entries(values).map(([key, value]) => ({
              key,
              value,
              status: 'read',
              evidence: key + ' ' + value,
              box: [10, 10, 350, 150],
            })),
          },
        });
      }
      if (
        ['https:', 'http:'].includes(to.protocol) &&
        (to.origin !== base.origin || !['HEAD', 'GET'].includes(req.method()))
      ) {
        unexpected.push(req.method() + ' ' + to.pathname);
        return route.abort();
      }
      return route.continue();
    });
    await page.goto(upload.href);
    await page.locator('#image-file').setInputFiles(pdf);
    const compare = page.locator('#compare-enquiry'),
      exportButton = page.locator('#download-enquiry');
    await page.waitForFunction(() => !document.getElementById('run-local').disabled);
    assert.ok(await compare.isDisabled());
    await page.locator('#run-local').click();
    await page.waitForFunction(() => !document.getElementById('compare-enquiry').disabled);
    step = 'aligned local case';
    for (const [name, value] of Object.entries(entered)) {
      const field = page.locator('#enquiry-form [name="' + name + '"]');
      assert.equal(await field.inputValue(), '');
      await field.fill(value);
    }
    await compare.click();
    assert.equal(await page.locator('#enquiry-outcome').textContent(), 'For estimator check');
    let result = await downloadBrief(page);
    assert.equal(result.schema, 'drawing-desk/provisional-enquiry-brief');
    assert.equal(result.enquiry.quantity, 18);
    assert.equal(result.reviewerNotes, entered.notes);
    assert.match(result.drawing.browserOcr.transcript, /DESK-742/i);
    assert.equal(result.source.page, 1);
    assert.equal(result.source.pages, 2);
    assert.equal(result.source.name, path.basename(pdf));
    assert.equal(result.source.rotationDegrees, 0);
    assert.match(result.source.preparedImageSha256, /^[a-f\d]{64}$/);
    const digest = result.source.preparedImageSha256;
    assert.equal(result.fields.filter((row) => row.state === 'aligned').length, 5);
    assert.equal(responses.length, 0);
    const textDownload = page.waitForEvent('download');
    await page.locator('#download-enquiry-text').click();
    const textFile = await textDownload;
    const readable = await fs.readFile(await textFile.path(), 'utf8');
    assert.match(readable, /For estimator check/);
    assert.ok(readable.includes('DESK-742') && readable.includes(entered.notes));
    step = 'enquiry edits and missing values';
    await page.locator('[name="revision"]').fill('B');
    assert.ok(await exportButton.isHidden());
    await page.locator('[name="material"]').fill('');
    await compare.click();
    result = await downloadBrief(page);
    assert.equal(result.disposition, 'held-for-clarification');
    assert.equal(result.fields.find((row) => row.key === 'material').state, 'unknown');
    assert.equal(result.fields.find((row) => row.key === 'revision').state, 'mismatch');
    assert.equal(result.fields.find((row) => row.key === 'revision').local.value, 'C');
    await page.locator('#copy-questions').click();
    const questions = await page.evaluate(() => window.__clipboard.text);
    assert.ok(
      questions.includes(entered.reference) &&
        questions.includes('page 1 of 2') &&
        questions.includes('text reader found C'),
    );
    assert.ok(questions.includes('missing from the enquiry') && !questions.includes(entered.notes));
    await page.evaluate(() => {
      window.__clipboard.fail = true;
    });
    await page.locator('#copy-questions').click();
    assert.equal(await page.locator('#question-text').inputValue(), questions);
    assert.ok(await page.locator('#copy-fallback').isVisible());
    step = 'optional model changes the evidence';
    await page.locator('[name="revision"]').fill('C');
    await page.locator('[name="material"]').fill('PAPER');
    await compare.click();
    allowed = true;
    await page.locator('#run-model').click();
    await page.waitForFunction(() =>
      document.getElementById('model-status').textContent.includes('completed'),
    );
    assert.ok(await exportButton.isHidden());
    await compare.click();
    result = await downloadBrief(page);
    assert.equal(result.disposition, 'held-for-clarification');
    assert.equal(result.fields.find((row) => row.key === 'material').state, 'mismatch');
    assert.equal(result.fields.find((row) => row.key === 'material').model.value, 'PLASTIC');
    assert.equal(result.drawing.openAI.model, 'test-model');
    step = 'selected page and source boundaries';
    await page.locator('#pdf-page').selectOption('2');
    assert.ok(await exportButton.isHidden());
    assert.ok(await compare.isDisabled());
    await page.locator('#run-local').click();
    await page.waitForFunction(() => !document.getElementById('compare-enquiry').disabled);
    assert.equal(await page.locator('[name="reference"]').inputValue(), entered.reference);
    await compare.click();
    result = await downloadBrief(page);
    assert.equal(result.source.page, 2);
    assert.notEqual(result.source.preparedImageSha256, digest);
    assert.equal(result.drawing.openAI.state, 'not-requested');
    assert.equal(result.fields.find((row) => row.key === 'partId').local.value, 'CARD-386');
    assert.equal(result.fields.find((row) => row.key === 'partId').state, 'mismatch');
    await page.locator('#rotate').click();
    assert.ok(await exportButton.isHidden());
    assert.ok(await compare.isDisabled());
    await page.locator('#image-file').setInputFiles(image);
    await page.waitForFunction(() =>
      document.getElementById('file-caption').textContent.includes('reader-independent'),
    );
    assert.equal(await page.locator('[name="reference"]').inputValue(), '');
    assert.equal(await page.locator('[name="notes"]').inputValue(), '');
    assert.ok(await exportButton.isHidden());
    step = 'independent sample offer';
    assert.ok(await page.locator('#use-sample-enquiry').isHidden());
    await page.goto(upload.href + '?sample=revision');
    const preset = page.locator('#use-sample-enquiry');
    await preset.waitFor({ state: 'visible' });
    await page.locator('[name="reference"]').fill('Existing draft');
    assert.ok(await preset.isDisabled());
    await page.locator('[name="reference"]').fill('');
    await preset.click();
    assert.equal(await page.locator('[name="revision"]').inputValue(), 'A');
    assert.equal(await page.locator('[name="quantity"]').inputValue(), '24');
    assert.ok(await preset.isDisabled());
    await page.locator('#run-local').click();
    await compare.click();
    result = await downloadBrief(page);
    const rev = result.fields.find((row) => row.key === 'revision');
    assert.equal(rev.state, 'mismatch');
    assert.equal(rev.requested, 'A');
    assert.equal(rev.local.value, 'B');
    assert.equal(result.enquiry.source, 'Bundled customer enquiry');
    await page.locator('#image-file').setInputFiles(image);
    await page.waitForFunction(() =>
      document.getElementById('file-caption').textContent.includes('reader-independent'),
    );
    assert.ok(await preset.isHidden());
    assert.equal(await page.locator('[name="reference"]').inputValue(), '');
    assert.equal(responses.length, 1);
    assert.deepEqual(unexpected, []);
    assert.deepEqual(errors, []);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    assert.equal(await page.evaluate(() => localStorage.length + sessionStorage.length), 0);
    console.log(
      engine.name(),
      await page.evaluate(() => innerWidth),
      'px · aligned, held, edited enquiry, model dispute, PDF page replacement, rotation, download and privacy checks passed',
    );
  } catch (error) {
    throw Error(engine.name() + ' / ' + step + ' / ' + error.message);
  } finally {
    await browser.close();
  }
}
Promise.allSettled([
  run(
    chromium,
    { viewport: { width: 1366, height: 900 } },
    { executablePath: process.env.CHROME_PATH || undefined },
  ),
  run(webkit, devices['iPhone 13'], {}),
]).then((rows) => {
  for (const row of rows)
    if (row.status === 'rejected') {
      console.error(row.reason);
      process.exitCode = 1;
    }
});
