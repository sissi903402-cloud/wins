const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const root = path.resolve(__dirname, '..');

function read(relativePath) {
  return fs.readFileSync(path.join(root, relativePath), 'utf8');
}

test('creates the opening inside the complete draft from the source blueprint', () => {
  const skill = read('SKILL.md');
  const contract = read(path.join('references', 'output-contract.md'));

  assert.match(skill, /sourceNarrativeBlueprint[\s\S]*DIRECT_DRAFT/);
  assert.match(contract, /开头停留力[\s\S]*完整正文/);
  assert.doesNotMatch(`${skill}\n${contract}`, /恰好10个新 Hook|1[＋+]2[＋+]7|sourceStructureClone/);
});

test('cleans creator identity without deleting supported story first-person narration', () => {
  const rules = read(path.join('references', 'part1-rewriting.md'));

  assert.match(rules, /creator_identity/);
  assert.match(rules, /story_first_person/);
  assert.match(rules, /账号名[\s\S]*作者署名[\s\S]*栏目自称[\s\S]*关注引导/);
  assert.match(rules, /故事人物[\s\S]*第一人称[\s\S]*保留/);
});

test('keeps fact verification language out of the final narration', () => {
  const rules = read(path.join('references', 'part1-rewriting.md'));

  assert.match(rules, /真实人物[\s\S]*历史事件[\s\S]*数据[\s\S]*具体事实/);
  assert.match(rules, /根据资料[\s\S]*据公开资料[\s\S]*公开显示[\s\S]*经证实[\s\S]*有证据表明/);
  assert.match(rules, /最终(?:口播|文案)正文[\s\S]*(?:不得|禁止)/);
  assert.match(rules, /素材核实不足/);
});

test('reviews opening strength as part of the final-copy comparison', () => {
  const compliance = read(path.join('references', 'compliance-gates.md'));
  const contract = read(path.join('references', 'output-contract.md'));

  assert.match(contract, /爆款质量对照[\s\S]*开头停留力/);
  assert.match(contract, /原稿[\s\S]*新稿[\s\S]*弱[\s\S]*改进/);
  assert.doesNotMatch(compliance, /10个候选Hook[\s\S]*用户单选/);
  assert.match(read(path.join('references', 'part1-rewriting.md')), /历史节目导语[\s\S]*宏观讲道理[\s\S]*任务说明[\s\S]*总结口吻/);
});
