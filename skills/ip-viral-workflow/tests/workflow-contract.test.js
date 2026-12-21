const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const skillRoot = path.resolve(__dirname, '..');

function read(relativePath) {
  return fs.readFileSync(path.join(skillRoot, relativePath), 'utf8');
}

test('main skill routes reference inputs through COPY_COMPARE', () => {
  const skill = read('SKILL.md');

  assert.match(skill, /references\/copy-comparison\.md/);
  assert.match(skill, /`COPY_COMPARE`/);
  assert.match(skill, /FINALIZE.*COPY_COMPARE/s);
  assert.doesNotMatch(skill, /不生成[^\n]*相似度报告/);
});

test('settings and output contract define the conditional third file', () => {
  const settings = read('config/settings.yaml');
  const output = read('references/output-contract.md');

  assert.match(settings, /comparison_script:\s*"scripts\/compare-copy\.js"/);
  assert.match(settings, /comparison_filename:\s*"爆款对照报告\.md"/);
  assert.match(output, /`爆款对照报告\.md`/);
  assert.match(output, /纯选题入口/);
  assert.match(output, /爆款文案入口/);
  assert.match(output, /视频入口/);
});

test('comparison reference specifies metrics, human review, and invalidation', () => {
  const referencePath = path.join(skillRoot, 'references', 'copy-comparison.md');
  assert.equal(fs.existsSync(referencePath), true, 'copy-comparison.md must exist');
  const reference = fs.readFileSync(referencePath, 'utf8');

  assert.match(reference, /字符相似度/);
  assert.match(reference, /工具语义相似度/);
  assert.match(reference, /总体差异度/);
  assert.match(reference, /人工原创性审核/);
  assert.match(reference, /终稿[^\n]*变化[^\n]*重新计算/);
  assert.match(reference, /纯选题入口[^\n]*跳过/);
});

