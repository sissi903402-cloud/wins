const fs = require('node:fs');

const REQUIRED_CHECKS = [
  'plainSpeech',
  'spokenTone',
  'sentenceCarry',
  'timeSpaceOrder',
  'characterReference',
  'causeAndEffect',
  'formulaicVoice',
];

function nonEmptyString(value) {
  return typeof value === 'string' && value.trim().length > 0;
}

function objectRecord(value, label) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new TypeError(`${label} must be an object`);
  }
  return value;
}

function requireEmptyArray(value, label) {
  if (!Array.isArray(value) || value.length !== 0) {
    throw new TypeError(`${label} must be an empty array before final copy can be displayed`);
  }
}

function validateLogicContinuityReview(payload) {
  objectRecord(payload, 'payload');
  if (!Number.isInteger(payload.copyRevision) || payload.copyRevision < 1) {
    throw new TypeError('copyRevision must be a positive integer');
  }
  if (!nonEmptyString(payload.copy)) throw new TypeError('copy must be non-empty');

  const review = objectRecord(payload.logicContinuityReview, 'logicContinuityReview');
  if (review.revision !== payload.copyRevision) throw new TypeError('logicContinuityReview revision must match copyRevision');
  if (review.status !== 'PASS') throw new TypeError('logicContinuityReview status must be PASS');
  if (review.reviewer !== 'dontbesilent') throw new TypeError('logicContinuityReview reviewer must be dontbesilent');

  requireEmptyArray(review.unresolvedIssues, 'logicContinuityReview.unresolvedIssues');
  requireEmptyArray(review.unsupportedRepairs, 'logicContinuityReview.unsupportedRepairs');

  const checks = objectRecord(review.checks, 'logicContinuityReview.checks');
  for (const name of REQUIRED_CHECKS) {
    const check = objectRecord(checks[name], `logicContinuityReview.checks.${name}`);
    if (check.status !== 'PASS') throw new TypeError(`logicContinuityReview.checks.${name} must be PASS`);
    if (!nonEmptyString(check.evidenceQuote) || !payload.copy.includes(check.evidenceQuote)) {
      throw new TypeError(`logicContinuityReview.checks.${name}.evidenceQuote must appear in copy`);
    }
    if (!nonEmptyString(check.reason)) throw new TypeError(`logicContinuityReview.checks.${name}.reason must be non-empty`);
  }

  const extraChecks = Object.keys(checks).filter((name) => !REQUIRED_CHECKS.includes(name));
  if (extraChecks.length > 0) throw new TypeError(`unsupported logic continuity checks: ${extraChecks.join(', ')}`);

  return {
    ok: true,
    revision: payload.copyRevision,
    reviewer: review.reviewer,
    checkedDimensions: REQUIRED_CHECKS.length,
  };
}

function runCli() {
  const input = fs.readFileSync(0, 'utf8');
  try {
    const payload = JSON.parse(input);
    process.stdout.write(`${JSON.stringify(validateLogicContinuityReview(payload))}\n`);
  } catch (error) {
    process.stderr.write(`${error.message}\n`);
    process.exitCode = 1;
  }
}

if (require.main === module) runCli();

module.exports = {
  REQUIRED_CHECKS,
  validateLogicContinuityReview,
};
