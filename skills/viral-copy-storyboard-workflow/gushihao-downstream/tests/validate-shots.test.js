const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const path = require('node:path');
const test = require('node:test');

const { cleanSource, validateShots } = require('../scripts/validate-shots');

const nodePath = process.execPath;
const cliPath = path.resolve(__dirname, '../scripts/validate-shots.js');

function numberedShots(narrations) {
  return narrations.map((narration, index) => ({
    number: index + 1,
    title: `镜头${index + 1}`,
    narration,
  }));
}

test('removes every newline representation without stripping spaces or tabs', () => {
  // Catches a cleaner that misses CR, LF, CRLF, or literal escape sequences, or wrongly trims layout characters.
  const raw = 'A\r\nB\rC\nD\\nE\\rF\\r\\nG \t😀';

  assert.equal(cleanSource(raw), 'ABCDEFG \t😀');
});

test('accepts exactly ten nonempty shots that conservatively concatenate to the source', () => {
  // Catches a validator that rejects the minimum legal count or fails exact conservation.
  const shots = numberedShots(['一', '二', '三', '四', '五', '六', '七', '八', '九', '十']);
  const result = validateShots('一二三四五六七八九十', shots);

  assert.deepEqual(result, {
    valid: true,
    cleanedSource: '一二三四五六七八九十',
    shotCount: 10,
    concatenated: '一二三四五六七八九十',
    errors: [],
    warnings: [],
    lengths: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
    averageLength: 1,
  });
});

test('reports a stable minimum-count error for nine otherwise conserved shots', () => {
  // Catches a validator that silently permits fewer than the required ten shots.
  const result = validateShots('一二三四五六七八九', numberedShots(['一', '二', '三', '四', '五', '六', '七', '八', '九']));

  assert.equal(result.valid, false);
  assert.deepEqual(result.errors, [{ code: 'MIN_SHOTS', actual: 9, minShots: 10 }]);
});

test('rejects an empty narration even when the other shots are present', () => {
  // Catches a validator that treats an empty string as a legal narration.
  const result = validateShots('一二三四五六七八九十', numberedShots(['一', '二', '', '四', '五', '六', '七', '八', '九', '十']));

  assert.equal(result.valid, false);
  assert.deepEqual(result.errors, [
    { code: 'EMPTY_NARRATION', index: 2, number: 3 },
    { code: 'MISMATCH', expected: '一二三四五六七八九十', actual: '一二四五六七八九十' },
  ]);
});

test('rejects a one-character substitution instead of accepting approximate text', () => {
  // Catches a validator that uses fuzzy rather than exact character comparison.
  const result = validateShots('甲乙丙丁戊己庚辛壬癸', numberedShots(['甲', '乙', '错', '丁', '戊', '己', '庚', '辛', '壬', '癸']));

  assert.equal(result.valid, false);
  assert.deepEqual(result.errors, [{ code: 'MISMATCH', expected: '甲乙丙丁戊己庚辛壬癸', actual: '甲乙错丁戊己庚辛壬癸' }]);
});

test('rejects a duplicated span instead of accepting repeated narration', () => {
  // Catches a validator that overlooks duplicate text when total shot count is correct.
  const result = validateShots('甲乙丙丁戊己庚辛壬癸', numberedShots(['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '壬']));

  assert.equal(result.valid, false);
  assert.deepEqual(result.errors, [{ code: 'MISMATCH', expected: '甲乙丙丁戊己庚辛壬癸', actual: '甲乙丙丁戊己庚辛壬壬' }]);
});

test('rejects reordered spans instead of accepting the right text in the wrong order', () => {
  // Catches a validator that compares an unordered collection instead of narration sequence.
  const result = validateShots('甲乙丙丁戊己庚辛壬癸', numberedShots(['乙', '甲', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸']));

  assert.equal(result.valid, false);
  assert.deepEqual(result.errors, [{ code: 'MISMATCH', expected: '甲乙丙丁戊己庚辛壬癸', actual: '乙甲丙丁戊己庚辛壬癸' }]);
});

test('preserves emoji and ASCII through cleaning and exact comparison', () => {
  // Catches Unicode corruption or a cleaner that removes ordinary ASCII while normalizing escapes.
  const result = validateShots('A😀B\\nCDEFGHI', numberedShots(['A', '😀', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I']));

  assert.equal(result.valid, true);
  assert.equal(result.cleanedSource, 'A😀BCDEFGHI');
  assert.equal(result.concatenated, 'A😀BCDEFGHI');
  assert.deepEqual(result.lengths, [1, 2, 1, 1, 1, 1, 1, 1, 1, 1]);
  assert.equal(result.averageLength, 1.1);
});

test('rejects Unicode surrogate halves split across ten otherwise conserved API shots', () => {
  // Catches checking only concatenation, which silently repairs two broken per-shot strings.
  const source = '甲乙丙丁戊己庚辛😀';
  const result = validateShots(source, numberedShots(source.split('')));

  assert.equal(result.valid, false);
  assert.equal(result.shotCount, 10);
  assert.equal(result.concatenated, source);
  assert.deepEqual(result.errors, [
    { code: 'INVALID_NARRATION_UNICODE', index: 8, number: 9 },
    { code: 'INVALID_NARRATION_UNICODE', index: 9, number: 10 },
  ]);
  assert.deepEqual(result.lengths, [1, 1, 1, 1, 1, 1, 1, 1, 1, 1]);
  assert.equal(result.averageLength, 1);
});

test('CLI rejects Unicode surrogate halves split across ten otherwise conserved shots', () => {
  // Catches a CLI that reports success when separate narrations contain isolated surrogates.
  const source = '甲乙丙丁戊己庚辛😀';
  const shots = numberedShots(source.split(''));
  const run = spawnSync(nodePath, [cliPath], {
    input: JSON.stringify({ source, shots }),
    encoding: 'utf8',
  });

  assert.equal(run.status, 1);
  assert.equal(run.stderr, '');
  const result = JSON.parse(run.stdout);
  assert.equal(result.valid, false);
  assert.deepEqual(result.errors, [
    { code: 'INVALID_NARRATION_UNICODE', index: 8, number: 9 },
    { code: 'INVALID_NARRATION_UNICODE', index: 9, number: 10 },
  ]);
  assert.deepEqual(result, validateShots(source, shots));
});

for (const [label, surrogate] of [['high', '\uD800'], ['low', '\uDC00']]) {
  test(`rejects an isolated ${label} Unicode surrogate in the cleaned source`, () => {
    // Catches a validator that checks narrations but never validates the cleaned source itself.
    const narrations = ['一', '二', '三', '四', '五', '六', '七', '八', '九', '十'];
    const result = validateShots(`一二三四五六七八九十\r\n${surrogate}`, numberedShots(narrations));

    assert.equal(result.valid, false);
    assert.equal(result.cleanedSource, `一二三四五六七八九十${surrogate}`);
    assert.deepEqual(result.errors, [
      { code: 'INVALID_SOURCE_UNICODE' },
      { code: 'MISMATCH', expected: `一二三四五六七八九十${surrogate}`, actual: '一二三四五六七八九十' },
    ]);
  });

  test(`rejects an isolated ${label} Unicode surrogate in a narration`, () => {
    // Catches either surrogate range being omitted from per-narration validation.
    const shots = numberedShots(['一', '二', '三', '四', '五', '六', '七', '八', '九', `十${surrogate}`]);
    const result = validateShots('一二三四五六七八九十', shots);

    assert.equal(result.valid, false);
    assert.deepEqual(result.errors, [
      { code: 'INVALID_NARRATION_UNICODE', index: 9, number: 10 },
      { code: 'MISMATCH', expected: '一二三四五六七八九十', actual: `一二三四五六七八九十${surrogate}` },
    ]);
    assert.deepEqual(result.lengths, [1, 1, 1, 1, 1, 1, 1, 1, 1, 2]);
  });
}

test('CLI returns hard Unicode errors for malformed source and narration inputs', () => {
  // Catches losing the stable error codes or JSON report while crossing the CLI boundary.
  for (const surrogate of ['\uD800', '\uDC00']) {
    for (const target of ['source', 'narration']) {
      const input = {
        source: '一二三四五六七八九十',
        shots: numberedShots(['一', '二', '三', '四', '五', '六', '七', '八', '九', '十']),
      };
      if (target === 'source') input.source += surrogate;
      else input.shots[9].narration += surrogate;
      const run = spawnSync(nodePath, [cliPath], { input: JSON.stringify(input), encoding: 'utf8' });

      assert.equal(run.status, 1);
      assert.equal(run.stderr, '');
      const result = JSON.parse(run.stdout);
      assert.equal(result.valid, false);
      assert.ok(result.errors.some((error) => error.code === (target === 'source'
        ? 'INVALID_SOURCE_UNICODE' : 'INVALID_NARRATION_UNICODE')));
      assert.deepEqual(result, validateShots(input.source, input.shots));
    }
  }
});

test('accepts ten intact Unicode shots through both API and CLI with UTF-16 lengths', () => {
  // Catches rejecting valid surrogate pairs or changing the established code-unit length convention.
  const source = '甲乙丙丁戊己庚辛壬😀';
  const shots = numberedShots(['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '😀']);
  const result = validateShots(source, shots);

  assert.equal(result.valid, true);
  assert.deepEqual(result.errors, []);
  assert.equal(result.concatenated, source);
  assert.deepEqual(result.lengths, [1, 1, 1, 1, 1, 1, 1, 1, 1, 2]);
  assert.equal(result.averageLength, 1.1);

  const run = spawnSync(nodePath, [cliPath], {
    input: JSON.stringify({ source, shots }),
    encoding: 'utf8',
  });
  assert.equal(run.status, 0, run.stderr);
  assert.equal(run.stderr, '');
  assert.deepEqual(JSON.parse(run.stdout), result);
});

test('keeps exactly conserved but extremely uneven shots hard-valid and warns about balance', () => {
  // Catches a validator that turns balance heuristics into hard validation failures.
  const result = validateShots('abcdefghijklmnopqrst123456789', numberedShots([
    'abcdefghijklmnopqrst', '1', '2', '3', '4', '5', '6', '7', '8', '9',
  ]));

  assert.equal(result.valid, true);
  assert.deepEqual(result.errors, []);
  assert.deepEqual(result.lengths, [20, 1, 1, 1, 1, 1, 1, 1, 1, 1]);
  assert.equal(result.averageLength, 2.9);
  assert.ok(result.warnings.some((warning) => warning.code === 'BALANCE'));
});

test('does not fabricate segments when a short source cannot support ten nonempty conserved narrations', () => {
  // Catches a validator that invents, repeats, or repairs narration to make an undersized source pass.
  const result = validateShots('abcdefghi', numberedShots(['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', '?', '']));

  assert.equal(result.valid, false);
  assert.equal(result.shotCount, 10);
  assert.equal(result.concatenated, 'abcdefgh?');
  assert.deepEqual(result.errors, [
    { code: 'EMPTY_NARRATION', index: 9, number: 10 },
    { code: 'MISMATCH', expected: 'abcdefghi', actual: 'abcdefgh?' },
  ]);
});

test('CLI matches the API for valid input and returns JSON plus nonzero status for invalid input', () => {
  // Catches a CLI wrapper that diverges from the module result or suppresses JSON on a validation failure.
  const validInput = {
    source: '一二三四五六七八九十',
    shots: numberedShots(['一', '二', '三', '四', '五', '六', '七', '八', '九', '十']),
  };
  const validRun = spawnSync(nodePath, [cliPath], { input: JSON.stringify(validInput), encoding: 'utf8' });

  assert.equal(validRun.status, 0, validRun.stderr);
  assert.deepEqual(JSON.parse(validRun.stdout), validateShots(validInput.source, validInput.shots));

  const invalidInput = {
    source: '一二三四五六七八九',
    shots: numberedShots(['一', '二', '三', '四', '五', '六', '七', '八', '九']),
  };
  const invalidRun = spawnSync(nodePath, [cliPath], { input: JSON.stringify(invalidInput), encoding: 'utf8' });

  assert.notEqual(invalidRun.status, 0);
  assert.deepEqual(JSON.parse(invalidRun.stdout), validateShots(invalidInput.source, invalidInput.shots));
});

test('CLI rejects malformed shot objects instead of treating missing required fields as semantic validation', () => {
  // Catches CLI input-shape validation that accepts shots without a number, string title, or string narration.
  const cases = [
    {
      label: 'missing number',
      mutate(shots) { delete shots[0].number; },
      message: /shot 1 number must be a number or string/,
    },
    {
      label: 'non-string title',
      mutate(shots) { shots[0].title = 1; },
      message: /shot 1 title must be a string/,
    },
    {
      label: 'missing narration',
      mutate(shots) { delete shots[0].narration; },
      message: /shot 1 narration must be a string/,
    },
  ];

  for (const malformed of cases) {
    const shots = numberedShots(['一', '二', '三', '四', '五', '六', '七', '八', '九', '十']);
    malformed.mutate(shots);
    const run = spawnSync(nodePath, [cliPath], {
      input: JSON.stringify({ source: '一二三四五六七八九十', shots }),
      encoding: 'utf8',
    });

    assert.notEqual(run.status, 0, malformed.label);
    assert.equal(run.stdout, '', malformed.label);
    assert.match(run.stderr, malformed.message, malformed.label);
  }
});
