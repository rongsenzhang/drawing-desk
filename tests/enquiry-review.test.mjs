import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createEnquiryBrief,
  formatEnquiryBrief,
  clarificationQuestions,
  sampleCustomerRequest,
} from '../app/enquiry-review.mjs';
import { keys, localFields } from '../app/upload-reading.mjs';

const request = {
  reference: 'RFQ 12',
  partId: 'P-47',
  revision: 'A',
  material: 'ALUMINIUM',
  finish: 'MATTE',
  spec: 'CUST-01',
  quantity: '12',
  notes: 'Call Purchasing about lead time.',
};
const text = ['PART ID: P-47', 'REVISION: A', 'MATERIAL: ALUMINIUM', 'FINISH: MATTE', 'SPEC: CUST-01'].join(
  '\n',
);
const context = () => ({
  source: {
    name: 'sample.pdf',
    kind: 'pdf',
    page: 2,
    pages: 3,
    rotationDegrees: 90,
    width: 640,
    height: 720,
    preparedImageSha256: '0'.repeat(64),
  },
  local: { text, fields: localFields(text), readAt: '2026-12-02T12:00:00Z' },
  remote: null,
  modelAttempted: false,
});
function model() {
  return {
    model: 'test-reader',
    readAt: '2026-12-02T12:00:01Z',
    fields: keys.map(([key]) => ({
      key,
      status: 'read',
      value: request[key],
      evidence: request[key],
      box: [1, 1, 200, 200],
    })),
  };
}

test('independent entered values align by case and spacing; quantity stays explicitly RFQ sourced', () => {
  const result = createEnquiryBrief({ ...request, material: ' aluminium ' }, context());
  assert.equal(result.disposition, 'for-estimator-check');
  assert.equal(result.drawing.openAI.state, 'not-requested');
  assert.equal(result.enquiry.quantity, 12);
  assert.equal(result.fields.find((row) => row.key === 'material').requested, 'aluminium');
  assert.equal(result.fields.find((row) => row.key === 'material').local.value, 'ALUMINIUM');
  assert.deepEqual(result.actions, []);
  assert.equal(result.schema, 'drawing-desk/provisional-enquiry-brief');
});

test('RFQ blanks, placeholder, disagreement and invalid quantity remain separate; original sources survive', () => {
  const result = createEnquiryBrief(
    { ...request, material: 'BRASS', revision: 'TBD', spec: '', quantity: '1.5' },
    context(),
  );
  assert.equal(result.disposition, 'held-for-clarification');
  assert.equal(result.fields.find((r) => r.key === 'material').state, 'mismatch');
  assert.equal(result.fields.find((r) => r.key === 'revision').state, 'unknown');
  assert.equal(result.fields.find((r) => r.key === 'spec').state, 'unknown');
  assert.equal(result.enquiry.quantity, null);
  assert.deepEqual(
    result.actions.map((a) => a.owner),
    ['Engineering', 'Engineering', 'Quality', 'Commercial'],
  );
  assert.equal(result.drawing.browserOcr.transcript, text);
});

test('conflicting OCR lines and a lost reading cannot silently clear a hold', () => {
  const c = context();
  c.local.text += '\nREVISION: B';
  c.local.fields = localFields(c.local.text);
  assert.equal(createEnquiryBrief(request, c).fields.find((r) => r.key === 'revision').state, 'unknown');
  c.local = context().local;
  c.modelAttempted = true;
  const result = createEnquiryBrief(request, c);
  assert.equal(result.disposition, 'held-for-clarification');
  assert.equal(result.actions[0].field, 'modelReading');
});

test('does not infer from model; disagreement, absent location or unread local source all require clarification', () => {
  const c = context();
  c.remote = model();
  assert.equal(createEnquiryBrief(request, c).disposition, 'for-estimator-check');
  c.remote.fields[2].value = 'BRASS';
  c.remote.fields[2].evidence = 'MATERIAL: BRASS';
  assert.equal(createEnquiryBrief(request, c).fields[2].state, 'mismatch');
  c.remote = model();
  c.remote.fields[2].box = null;
  assert.equal(createEnquiryBrief(request, c).fields[2].state, 'unknown');
  c.remote = model();
  c.local.fields = c.local.fields.filter((row) => row.key !== 'material');
  assert.equal(createEnquiryBrief(request, c).fields[2].state, 'unknown');
});

test('snapshot is immutable and independent of subsequent source, request and reader edits', () => {
  const c = context();
  c.remote = model();
  const edited = { ...request },
    result = createEnquiryBrief(edited, c);
  c.source.page = 3;
  edited.quantity = '30';
  c.remote.fields[0].box[0] = 50;
  assert.equal(result.source.page, 2);
  assert.equal(result.enquiry.quantity, 12);
  assert.equal(result.fields[0].model.box[0], 1);
  assert.throws(() => {
    result.enquiry.quantity = 99;
  }, TypeError);
  assert.throws(() => createEnquiryBrief(request, { ...c, local: null }), /Run browser OCR/);
});

test('text brief includes actionable owners, independent request, raw source lines, quantity and reviewer note', () => {
  const brief = createEnquiryBrief({ ...request, revision: 'B' }, context());
  const text = formatEnquiryBrief(brief);
  for (const part of [
    'Held for clarification',
    'Sample.pdf',
    'Customer RFQ: B',
    'REVISION: A',
    'Engineering',
    'Requested quantity: 12',
    request.notes,
  ]) {
    assert.ok(text.toLowerCase().includes(part.toLowerCase()));
  }
});

test('request for clarification quotes observed values and missing evidence without exposing reviewer notes', () => {
  const c = context(),
    brief = createEnquiryBrief({ ...request, revision: 'B', spec: '' }, c);
  const copy = clarificationQuestions(brief);
  for (const part of [
    'RFQ 12',
    'page 2 of 3',
    'Your enquiry lists B. The text reader found A',
    'missing from the enquiry',
    'controlling document',
  ])
    assert.ok(copy.includes(part));
  assert.ok(!copy.includes(request.notes));
  assert.equal(clarificationQuestions(createEnquiryBrief(request, c)), '');
});
test('sample RFQ comes from the independent original enquiry and keeps that provenance after hand edits', () => {
  const fixture = { rfqId: 'RFQ-104', rfqText: 'PART ID: PL-104\nREVISION: A\nSPEC: WS-12\nQUANTITY: 24' };
  const values = sampleCustomerRequest(fixture);
  assert.equal(values.revision, 'A');
  assert.equal(values.quantity, '24');
  assert.equal(values.material, '');
  const c = context();
  c.customerSource = {
    label: 'Reviewer-edited values from bundled customer enquiry',
    document: { reference: fixture.rfqId, text: fixture.rfqText },
  };
  const result = createEnquiryBrief({ ...values, revision: 'B' }, c);
  assert.equal(result.enquiry.fields.revision, 'B');
  assert.match(result.enquiry.sourceDocument.text, /REVISION: A/);
});

test('an optional model outage is an internal action and adds no request to the customer', () => {
  const c = context();
  c.modelAttempted = true;
  const internal = createEnquiryBrief(request, c);
  assert.equal(internal.disposition, 'held-for-clarification');
  assert.equal(internal.actions[0].owner, 'Reviewer');
  assert.equal(clarificationQuestions(internal), '');
  const mixed = clarificationQuestions(createEnquiryBrief({ ...request, revision: 'B' }, c));
  assert.ok(mixed.includes('Which revision'));
  assert.doesNotMatch(mixed, /model|provider|controlled copy|service unavailable/i);
});

test('a model quote must identify the field and its location must have a positive area', () => {
  const c = { ...context(), remote: model() };
  const revision = c.remote.fields.find((row) => row.key === 'revision');
  const check = () => createEnquiryBrief(request, c).fields.find((row) => row.key === 'revision').state;
  revision.evidence = 'MATERIAL: ALUMINIUM';
  assert.equal(check(), 'unknown');
  revision.evidence = 'REVISION: A';
  revision.box = [100, 100, 100, 110];
  assert.equal(check(), 'unknown');
  revision.box = [100, 100, 140, 110];
  assert.equal(check(), 'aligned');
});
