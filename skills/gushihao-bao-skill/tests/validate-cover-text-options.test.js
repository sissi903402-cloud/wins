const test = require('node:test');
const assert = require('node:assert/strict');

const { validateCoverTextOptions } = require('../scripts/validate-cover-text-options');

function validPayload() {
  return {
    subjectLabel: '赵一曼',
    options: Array.from({ length: 10 }, (_, index) => ({
      id: String(index + 1).padStart(2, '0'),
      headline: `赵一曼·命运抉择${index + 1}`,
      suspense: `她在关键时刻留下了什么？${index + 1}`,
    })),
  };
}

test('accepts exactly ten subject-anchored cover options', () => {
  assert.deepEqual(validateCoverTextOptions(validPayload()), { ok: true, count: 10 });
});

test('rejects a generic headline without the locked subject', () => {
  const payload = validPayload();
  payload.options[3].headline = '那一刻改变了命运';
  assert.throws(() => validateCoverTextOptions(payload), /option 04 headline must include subjectLabel/);
});

test('rejects a candidate count other than ten', () => {
  const payload = validPayload();
  payload.options.pop();
  assert.throws(() => validateCoverTextOptions(payload), /options must contain exactly 10 items/);
});

test('rejects an empty suspense line', () => {
  const payload = validPayload();
  payload.options[5].suspense = '  ';
  assert.throws(() => validateCoverTextOptions(payload), /option 06 suspense must be non-empty/);
});

test('rejects duplicate headline and suspense combinations', () => {
  const payload = validPayload();
  payload.options[9].headline = payload.options[0].headline;
  payload.options[9].suspense = payload.options[0].suspense;
  assert.throws(() => validateCoverTextOptions(payload), /duplicate cover option/);
});
