const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const test = require('node:test');

const scriptPath = path.resolve(__dirname, '..', 'scripts', 'compare-copy.js');

function loadComparator() {
  assert.equal(fs.existsSync(scriptPath), true, 'compare-copy.js must exist');
  delete require.cache[scriptPath];
  return require(scriptPath);
}

test('identical text returns 100/100 similarity and 0 difference', () => {
  const { compareTexts } = loadComparator();
  const result = compareTexts('离职后我开始重新选择', '离职后我开始重新选择');

  assert.equal(result.character, 100);
  assert.equal(result.semantic, 100);
  assert.equal(result.difference, 0);
  assert.equal(result.text1Length, '离职后我开始重新选择'.length);
  assert.equal(result.text2Length, '离职后我开始重新选择'.length);
});

test('texts with no shared characters return 0/0 similarity and 100 difference', () => {
  const { compareTexts } = loadComparator();
  const result = compareTexts('甲乙丙丁', '春夏秋冬');

  assert.equal(result.character, 0);
  assert.equal(result.semantic, 0);
  assert.equal(result.difference, 100);
});

test('blank text is rejected', () => {
  const { compareTexts } = loadComparator();
  assert.throws(() => compareTexts('  ', '有效文本'), TypeError);
  assert.throws(() => compareTexts('有效文本', ''), TypeError);
});

test('CLI accepts JSON on stdin and returns all report fields', () => {
  assert.equal(fs.existsSync(scriptPath), true, 'compare-copy.js must exist');
  const result = spawnSync(process.execPath, [scriptPath], {
    input: JSON.stringify({ text1: '不是没有机会', text2: '我想讲的不是机会' }),
    encoding: 'utf8',
  });

  assert.equal(result.status, 0, result.stderr);
  const output = JSON.parse(result.stdout);
  assert.deepEqual(Object.keys(output).sort(), [
    'character',
    'commonKeywords',
    'difference',
    'semantic',
    'text1Length',
    'text2Length',
    'uniqueKeywords1',
    'uniqueKeywords2',
  ].sort());
});

