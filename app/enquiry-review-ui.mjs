import {
  createEnquiryBrief,
  formatEnquiryBrief,
  clarificationQuestions,
  sampleCustomerRequest,
} from './enquiry-review.mjs';

export function attachEnquiryReview(context) {
  const form = document.getElementById('enquiry-form');
  const compare = document.getElementById('compare-enquiry');
  const download = document.getElementById('download-enquiry');
  const downloadText = document.getElementById('download-enquiry-text');
  const output = document.getElementById('enquiry-outcome');
  const details = document.getElementById('enquiry-detail');
  const sampleButton = document.getElementById('use-sample-enquiry');
  const copy = document.getElementById('copy-questions');
  const copyFeedback = document.getElementById('copy-feedback');
  const copyFallback = document.getElementById('copy-fallback');
  const fallbackText = document.getElementById('question-text');
  let brief, customerSource;
  const text = (tag, value) => {
    const node = document.createElement(tag);
    node.textContent = value;
    return node;
  };
  const showValue = (field) => field?.value || (field?.status === 'uncertain' ? 'Uncertain' : 'Unread');
  const labels = { aligned: 'Text aligned', unknown: 'Missing or uncertain', mismatch: 'Mismatch' };

  function invalidate(clearRequest = false) {
    const previous = Boolean(brief);
    brief = null;
    download.hidden = downloadText.hidden = true;
    details.replaceChildren();
    copy.hidden = copyFallback.hidden = true;
    fallbackText.value = '';
    copyFeedback.textContent = '';
    if (clearRequest) {
      form.reset();
      customerSource = null;
      output.textContent = '';
    } else if (previous) {
      output.textContent = 'Inputs or readings changed. Compare again to update the brief.';
    }
  }
  function refresh() {
    const current = context();
    compare.disabled = !current.local || current.busy;
    sampleButton.hidden = !current.sample;
    sampleButton.disabled =
      !current.sample || [...new FormData(form).values()].some((value) => String(value).trim());
    document.getElementById('enquiry-hint').textContent = compare.disabled
      ? 'Run browser OCR on the selected page before comparing the enquiry.'
      : 'The comparison uses the current page reading. Empty fields remain unknown.';
  }

  form.addEventListener('input', (event) => {
    if (customerSource && event.target.name !== 'notes')
      customerSource.label = 'Reviewer-edited values from bundled customer enquiry';
    invalidate();
    refresh();
  });
  sampleButton.addEventListener('click', () => {
    const sample = context().sample;
    const values = sampleCustomerRequest(sample);
    if (!values || sampleButton.disabled) return;
    for (const [name, value] of Object.entries(values)) form.elements.namedItem(name).value = value;
    customerSource = {
      label: 'Bundled customer enquiry',
      document: { reference: sample.rfqId, text: sample.rfqText },
    };
    invalidate();
    refresh();
    output.textContent = 'Loaded ' + sample.rfqId + ' from the independently authored customer enquiry.';
  });
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const current = context();
    if (!current.local || current.busy) return;
    brief = createEnquiryBrief(Object.fromEntries(new FormData(form)), { ...current, customerSource });
    const held = brief.disposition === 'held-for-clarification';
    output.textContent = held ? 'Held for clarification' : 'For estimator check';
    output.dataset.state = held ? 'held' : 'provisional';
    const location =
      brief.source.name +
      (brief.source.kind === 'pdf' ? ' · page ' + brief.source.page + ' of ' + brief.source.pages : '');
    const summary = text(
      'p',
      location +
        ' · ' +
        brief.drawing.browserOcr.reader +
        ' · OpenAI ' +
        brief.drawing.openAI.state +
        ' · Requested quantity ' +
        (brief.enquiry.quantity ?? 'unknown'),
    );
    const list = document.createElement('ul');
    for (const row of brief.fields) {
      const li = document.createElement('li');
      li.dataset.check = row.key;
      li.dataset.state = row.state;
      li.append(text('strong', row.label + ' · ' + labels[row.state]));
      li.append(
        text(
          'p',
          'Enquiry: ' +
            (row.requested || 'Unknown') +
            ' · Browser OCR: ' +
            showValue(row.local) +
            (row.model ? ' · OpenAI: ' + showValue(row.model) : ''),
        ),
      );
      if (row.reasons.length) li.append(text('p', row.reasons.join(' ')));
      list.append(li);
    }
    details.replaceChildren(summary, list);
    if (brief.actions.length) {
      details.append(text('h3', 'Clarification requests'));
      for (const action of brief.actions) details.append(text('p', action.owner + ' — ' + action.question));
    } else {
      details.append(
        text(
          'p',
          'The requested text aligns with the page reading. The estimator still verifies applicability and feasibility.',
        ),
      );
    }
    download.hidden = downloadText.hidden = false;
    copy.hidden = !clarificationQuestions(brief);
  });
  copy.addEventListener('click', async () => {
    const current = brief;
    if (!current) return;
    const questions = clarificationQuestions(current);
    if (!questions) return;
    try {
      await navigator.clipboard.writeText(questions);
      if (current !== brief) return;
      copyFeedback.textContent = 'Clarification questions copied.';
      copyFallback.hidden = true;
    } catch {
      if (current !== brief) return;
      fallbackText.value = questions;
      copyFallback.hidden = false;
      fallbackText.focus();
      fallbackText.select();
      copyFeedback.textContent = 'Select and copy the questions below.';
    }
  });
  function save(format) {
    if (!brief || context().busy) return;
    const json = format === 'json';
    const contents = json ? JSON.stringify(brief, null, 2) + '\n' : formatEnquiryBrief(brief);
    const url = URL.createObjectURL(
      new Blob([contents], { type: json ? 'application/json' : 'text/plain;charset=utf-8' }),
    );
    const a = document.createElement('a');
    a.href = url;
    a.download = 'drawing-desk-enquiry-' + brief.disposition + '.' + format;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  }
  download.addEventListener('click', () => save('json'));
  downloadText.addEventListener('click', () => save('txt'));
  return { invalidate, refresh };
}
