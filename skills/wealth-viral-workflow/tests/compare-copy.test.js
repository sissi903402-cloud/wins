const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const path = require('node:path');
const test = require('node:test');

const {
  compareTexts,
  findLcs,
} = require('../scripts/compare-copy');

const nodePath = process.execPath;
const cliPath = path.resolve(__dirname, '../scripts/compare-copy.js');

test('exports findLcs as the public LCS function', () => {
  // Catches a public API export whose capitalization does not match the required findLcs name.
  assert.equal(typeof findLcs, 'function');
  assert.deepEqual(findLcs('abcd', 'acd'), [
    { char: 'a', pos1: 0, pos2: 0 },
    { char: 'c', pos1: 2, pos2: 1 },
    { char: 'd', pos1: 3, pos2: 2 },
  ]);
});

test('returns the hand-checked scores for the supplied weather-and-parents sample', () => {
  // Catches a wrong LCS, tokenization, semantic-average, or difference formula.
  const result = compareTexts(
    '天气冷了，记得给爸妈添一件保暖外套。',
    '降温以后，别忘了为父母准备一件暖和的外套。',
  );

  assert.equal(result.character, 36);
  assert.equal(result.semantic, 11);
  assert.equal(result.difference, 76);
});

test('returns full similarity and no difference for identical nonempty text', () => {
  // Catches a similarity calculation that fails to recognize identical input.
  const result = compareTexts('给爸妈添一件保暖外套', '给爸妈添一件保暖外套');

  assert.equal(result.character, 100);
  assert.equal(result.semantic, 100);
  assert.equal(result.difference, 0);
});

test('rejects blank and whitespace-only input instead of inventing comparison metrics', () => {
  // Catches missing input validation that would report metrics for empty copy.
  assert.throws(() => compareTexts('', '有效文案'), /blank|empty|non-empty/i);
  assert.throws(() => compareTexts('  \t\n', '有效文案'), /blank|empty|non-empty/i);
});

test('rejects non-string values in either comparison argument without coercing them', () => {
  // Catches omitted type checks, coercion, or validation of only one comparison argument.
  const nonStrings = [undefined, null, 0, 42, true, false, [], {}, new String('有效文案')];
  for (const value of nonStrings) {
    assert.throws(() => compareTexts(value, '有效文案'), {
      name: 'TypeError',
      message: 'text1 must be a non-empty string.',
    });
    assert.throws(() => compareTexts('有效文案', value), {
      name: 'TypeError',
      message: 'text2 must be a non-empty string.',
    });
  }
});

test('CLI rejects non-string comparison fields without writing fabricated metrics', () => {
  // Catches success exit codes or JSON scores emitted for a missing or non-string input field.
  for (const value of [undefined, null, 0, 42, true, false, [], {}]) {
    for (const field of ['text1', 'text2']) {
      const input = { text1: '有效原文', text2: '有效改写', [field]: value };
      const run = spawnSync(nodePath, [cliPath], { input: JSON.stringify(input), encoding: 'utf8' });

      assert.equal(run.status, 1);
      assert.equal(run.stdout, '');
      assert.equal(run.stderr.trim(), `Invalid comparison input: ${field} must be a non-empty string.`);
    }
  }
});

test('preserves JavaScript string lengths and JSON integrity for Chinese punctuation and emoji', () => {
  // Catches Unicode handling that crashes, corrupts the result, or counts code points instead of JS string units.
  const result = compareTexts('你好，世界！😀', '世界😀');

  assert.equal(result.text1Length, 8);
  assert.equal(result.text2Length, 4);
  assert.equal(typeof JSON.stringify(result), 'string');
  assert.doesNotThrow(() => JSON.parse(JSON.stringify(result)));
});

test('CLI reads stdin JSON and writes the same result as the module API', () => {
  // Catches a CLI wrapper that ignores stdin, serializes a different shape, or diverges from compareTexts.
  const text1 = '天气冷了，记得给爸妈添一件保暖外套。';
  const text2 = '降温以后，别忘了为父母准备一件暖和的外套。';
  const expected = compareTexts(text1, text2);
  const run = spawnSync(nodePath, [cliPath], {
    input: JSON.stringify({ text1, text2 }),
    encoding: 'utf8',
  });

  assert.equal(run.status, 0, run.stderr);
  assert.deepEqual(JSON.parse(run.stdout), expected);
});
