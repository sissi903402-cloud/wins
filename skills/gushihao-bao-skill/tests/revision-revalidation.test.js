const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const root = path.resolve(__dirname, '..');
const read = (relative) => fs.readFileSync(path.join(root, relative), 'utf8');

test('invalidates all current Part 1 evidence and downstream work after copy changes', () => {
  const skill = read('SKILL.md');
  const compliance = read('references/compliance-gates.md');
  assert.match(skill, /第一部分改字[\s\S]*爆款质量对照[\s\S]*差异化报告[\s\S]*第二至第五部分失效/);
  assert.match(compliance, /第一部分正文变化[\s\S]*viralQualityComparison[\s\S]*差异化报告[\s\S]*dontbesilent[\s\S]*compare-copy\.js/);
});

test('reruns prompt validation and building after Part 3 changes', () => {
  const compliance = read('references/compliance-gates.md');
  const contract = read('references/output-contract.md');
  assert.match(compliance, /第三部分提示词变化[\s\S]*失效/);
  assert.match(contract, /validate-part3-prompts\.js[\s\S]*build-part3-output\.js/);
});

test('reruns cover validation after cover text changes', () => {
  const compliance = read('references/compliance-gates.md');
  assert.match(compliance, /当前采用文字[\s\S]*新 revision[\s\S]*旧审核失效[\s\S]*重新审核/);
});

test('invalidates source blueprint and downstream work when the source changes', () => {
  const skill = read('SKILL.md');
  assert.match(skill, /替换参考爆款[\s\S]*sourceNarrativeBlueprint[\s\S]*全部下游失效/);
});
