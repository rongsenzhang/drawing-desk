import { keys, localFields } from './upload-reading.mjs';

const unknowns = new Set([
  '',
  '-',
  '?',
  'N/A',
  'NA',
  'TBC',
  'TBD',
  'NONE',
  'UNKNOWN',
  'NOT SPECIFIED',
  'NOT PROVIDED',
  'UNREADABLE',
]);
const normal = (value) =>
  String(value ?? '')
    .trim()
    .replace(/\s+/g, ' ')
    .toUpperCase();
const usable = (value) => !unknowns.has(normal(value)) && /[\p{L}\p{N}]/u.test(normal(value));
const owner = {
  partId: 'Engineering',
  revision: 'Engineering',
  material: 'Engineering',
  finish: 'Quality',
  spec: 'Quality',
};

function freezeTree(value) {
  if (value && typeof value === 'object') {
    for (const child of Object.values(value)) freezeTree(child);
    Object.freeze(value);
  }
  return value;
}

function fieldCheck(key, label, entered, local, remote, modelState) {
  const requested = usable(entered);
  const ocr = local?.status === 'read' && usable(local.value);
  const model = remote?.status === 'read' && usable(remote.value);
  const reasons = [];
  let differs = false;
  if (!requested) reasons.push('Customer enquiry value is missing or uncertain.');
  if (!ocr) reasons.push('Browser OCR found missing or uncertain evidence on this page.');
  if (requested && ocr && normal(entered) !== normal(local.value)) {
    reasons.push('Customer enquiry and browser OCR give different values.');
    differs = true;
  }
  if (modelState === 'complete') {
    if (!model) reasons.push('The model found missing or uncertain evidence on this page.');
    else {
      const quoted = localFields(remote.evidence || '').find((field) => field.key === key);
      const supported =
        normal(remote.evidence) === normal(remote.value) ||
        (quoted?.status === 'read' && normal(quoted.value) === normal(remote.value));
      const box = remote.box;
      const located =
        Array.isArray(box) &&
        box.length === 4 &&
        box.every((n) => Number.isFinite(n) && n >= 0 && n <= 1000) &&
        box[2] > box[0] &&
        box[3] > box[1];
      if (!supported || !located)
        reasons.push('The model reading has insufficient quoted or located evidence.');
      if (requested && normal(remote.value) !== normal(entered)) {
        reasons.push('Customer enquiry and the model give different values.');
        differs = true;
      }
      if (ocr && normal(remote.value) !== normal(local.value)) {
        reasons.push('Browser OCR and the model give different values.');
        differs = true;
      }
    }
  }
  const state = differs ? 'mismatch' : reasons.length ? 'unknown' : 'aligned';
  return {
    key,
    label,
    requested: entered,
    local: local || null,
    model: remote || null,
    state,
    reasons,
    owner: owner[key],
  };
}

export function createEnquiryBrief(request, context, createdAt = new Date().toISOString()) {
  if (!context.source?.name || !context.local || !Array.isArray(context.local.fields))
    throw Error('Run browser OCR on the current source page before comparing.');
  const modelState = context.remote ? 'complete' : context.modelAttempted ? 'unavailable' : 'not-requested';
  const read = (reading, key) => reading?.fields?.find((field) => field.key === key);
  const rows = keys.map(([key, label]) =>
    fieldCheck(
      key,
      label,
      String(request[key] ?? '').trim(),
      read(context.local, key),
      read(context.remote, key),
      modelState,
    ),
  );
  const quantityEntered = String(request.quantity ?? '').trim();
  const quantity =
    /^[1-9]\d*$/.test(quantityEntered) && Number.isSafeInteger(Number(quantityEntered))
      ? Number(quantityEntered)
      : null;
  const actions = rows
    .filter((row) => row.state !== 'aligned')
    .map((row) => ({
      field: row.key,
      owner: row.owner,
      question:
        'Please confirm the ' +
        row.label.toLowerCase() +
        ' for this enquiry and provide the controlling source.',
      reasons: row.reasons,
    }));
  if (!quantity)
    actions.push({
      field: 'quantity',
      owner: 'Commercial',
      question: 'Please confirm the requested quantity as one positive whole number.',
    });
  if (modelState === 'unavailable')
    actions.push({
      field: 'modelReading',
      owner: 'Reviewer',
      question:
        'The requested model reading is unavailable. Obtain a new reading or independently verify the page.',
    });
  return freezeTree(
    structuredClone({
      schema: 'drawing-desk/provisional-enquiry-brief',
      schemaVersion: 1,
      createdAt,
      disposition: actions.length ? 'held-for-clarification' : 'for-estimator-check',
      scope:
        'Preliminary comparison for human review. The estimator must establish the applicable specification, manufacturing capability and pricing separately.',
      source: context.source,
      enquiry: {
        source: context.customerSource?.label || 'Independently entered customer enquiry',
        sourceDocument: context.customerSource?.document || null,
        reference: String(request.reference || '').trim(),
        fields: Object.fromEntries(rows.map((row) => [row.key, row.requested])),
        quantityEntered,
        quantity,
      },
      drawing: {
        browserOcr: {
          reader: 'Tesseract English',
          readAt: context.local.readAt,
          transcript: context.local.text,
        },
        openAI: {
          state: modelState,
          model: context.remote?.model || null,
          readAt: context.remote?.readAt || null,
        },
      },
      fields: rows,
      actions,
      reviewerNotes: String(request.notes || '').trim(),
    }),
  );
}

// Plain-text companion for an estimator who needs to read the evidence directly.
export function formatEnquiryBrief(brief) {
  const { source, enquiry, drawing } = brief;
  const lines = [
    'DRAWING DESK · PROVISIONAL ENQUIRY BRIEF',
    brief.disposition === 'held-for-clarification' ? 'Held for clarification' : 'For estimator check',
    'Created: ' + brief.createdAt,
    '',
    'Customer enquiry: ' + (enquiry.reference || 'Reference not supplied'),
    'Requested quantity: ' +
      (enquiry.quantity ?? 'Missing or invalid (' + (enquiry.quantityEntered || 'blank') + ')'),
    'Drawing: ' + source.name + ' · page ' + source.page + ' of ' + source.pages,
    'Prepared view: ' +
      source.width +
      ' × ' +
      source.height +
      ' px · rotation ' +
      source.rotationDegrees +
      '°',
    'Prepared image SHA-256: ' + (source.preparedImageSha256 || 'Unavailable'),
    'Local reading: ' + drawing.browserOcr.reader + ' · ' + drawing.browserOcr.readAt,
    'OpenAI reading: ' +
      (drawing.openAI.model ? drawing.openAI.model + ' · ' + drawing.openAI.readAt : drawing.openAI.state),
    '',
    'FIELD COMPARISON',
  ];
  for (const row of brief.fields) {
    lines.push(
      row.label + ' — ' + row.state,
      '  Customer RFQ: ' + (row.requested || 'Unknown'),
      '  Browser OCR: ' + (row.local?.value || row.local?.status || 'Unread'),
      '  OCR evidence: ' + (row.local?.evidence || 'No source line available'),
    );
    if (row.model) {
      lines.push(
        '  OpenAI: ' + (row.model.value || row.model.status),
        '  Model evidence: ' + (row.model.evidence || 'No source line available'),
      );
    }
    for (const reason of row.reasons) lines.push('  ' + reason);
  }
  if (brief.actions.length) {
    lines.push('', 'CLARIFICATION REQUESTS');
    for (const action of brief.actions) lines.push(action.owner + ' — ' + action.question);
  }
  lines.push('', 'Reviewer notes: ' + (brief.reviewerNotes || 'None provided'), '', brief.scope);
  return lines.join('\n') + '\n';
}

export function sampleCustomerRequest(sample) {
  if (!sample || typeof sample.rfqText !== 'string' || !sample.rfqId) return null;
  const matches = [...sample.rfqText.matchAll(/^\s*QUANTITY\s*:\s*(\d+)\s*$/gim)];
  const fields = localFields(sample.rfqText).map((row) => [
    row.key,
    row.status === 'read' ? row.value : '',
  ]);
  return {
    reference: sample.rfqId,
    ...Object.fromEntries(fields),
    quantity: matches.length === 1 ? matches[0][1] : '',
  };
}

export function clarificationQuestions(brief) {
  const customerActions = brief?.actions?.filter((action) => action.field !== 'modelReading') || [];
  if (!customerActions.length) return '';
  const where = brief.source.name + ' (page ' + brief.source.page + ' of ' + brief.source.pages + ')';
  const lines = [
    'We are reviewing ' +
      (brief.enquiry.reference ? 'enquiry ' + brief.enquiry.reference : 'your enquiry') +
      ' against ' +
      where +
      '. Could you clarify the following?',
    '',
  ];
  for (const action of customerActions) {
    const row = brief.fields.find((item) => item.key === action.field);
    if (row) {
      const name = row.label.toLowerCase();
      const statements = [];
      if (usable(row.requested)) statements.push('Your enquiry lists ' + row.requested + '.');
      else if (row.requested)
        statements.push('Your enquiry lists ' + row.requested + ', so the requested value is unclear.');
      else statements.push('The value is missing from the enquiry.');
      if (row.local?.status === 'read' && usable(row.local.value))
        statements.push('The text reader found ' + row.local.value + ' on the drawing.');
      else if (row.local?.status === 'uncertain')
        statements.push('The text reader could not reliably read this value on the drawing.');
      else statements.push('This value is missing from the text reading of the drawing.');
      if (row.model) {
        if (row.model.status === 'read' && usable(row.model.value))
          statements.push('A second reading of the image found ' + row.model.value + '.');
        else statements.push('A second reading of the image could not confirm this value.');
      }
      lines.push(
        '• ' + row.label + '. ' + statements.join(' ') + ' Which ' + name + ' should the estimator use?',
      );
    } else if (action.field === 'quantity') {
      lines.push(
        '• Quantity. The enquiry quantity is ' +
          (brief.enquiry.quantityEntered
            ? 'recorded as “' + brief.enquiry.quantityEntered + '”'
            : 'missing') +
          '. How many units should we estimate?',
      );
    }
  }
  lines.push('', 'Please provide the controlling document and its revision for the items above.');
  return lines.join('\n');
}
