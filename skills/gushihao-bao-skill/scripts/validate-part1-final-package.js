const fs = require('node:fs');
const { compareTexts } = require('./compare-copy');

function objectRecord(value, label) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new TypeError(`${label} must be an object`);
  return value;
}

function nonEmptyString(value) {
  return typeof value === 'string' && value.trim().length > 0;
}

function validatePart1FinalPackage(payload) {
  objectRecord(payload, 'payload');
  if (!Number.isInteger(payload.sourceRevision) || payload.sourceRevision < 1) throw new TypeError('sourceRevision must be a positive integer');
  if (!Number.isInteger(payload.copyRevision) || payload.copyRevision < 1) throw new TypeError('copyRevision must be a positive integer');
  if (!nonEmptyString(payload.sourceText) || !nonEmptyString(payload.copy)) throw new TypeError('sourceText and copy must be non-empty');

  const report = objectRecord(payload.differenceReport, 'differenceReport');
  if (report.sourceRevision !== payload.sourceRevision || report.copyRevision !== payload.copyRevision) {
    throw new TypeError('differenceReport revision must match sourceRevision and copyRevision');
  }
  const result = objectRecord(report.result, 'differenceReport.result');
  const expected = compareTexts(payload.sourceText, payload.copy);
  if (JSON.stringify(result) !== JSON.stringify(expected)) {
    throw new TypeError('differenceReport must be freshly generated from the current sourceText and copy');
  }
  return { ok: true, sourceRevision: payload.sourceRevision, copyRevision: payload.copyRevision };
}

function runCli() {
  try {
    const payload = JSON.parse(fs.readFileSync(0, 'utf8'));
    process.stdout.write(`${JSON.stringify(validatePart1FinalPackage(payload))}\n`);
  } catch (error) {
    process.stderr.write(`${error.message}\n`);
    process.exitCode = 1;
  }
}

if (require.main === module) runCli();

module.exports = { validatePart1FinalPackage };
