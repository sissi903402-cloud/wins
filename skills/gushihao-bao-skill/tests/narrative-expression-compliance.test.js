const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const storyRoot = path.resolve(__dirname, '..');
const complianceRoot = [
  path.resolve(storyRoot, '..', 'cn-content-compliance'),
  path.resolve(storyRoot, '..', '..', 'cn-content-compliance'),
].find((candidate) => fs.existsSync(candidate));
const readStory = (file) => fs.readFileSync(path.join(storyRoot, file), 'utf8');
const readCompliance = (file) => fs.readFileSync(path.join(complianceRoot, file), 'utf8');

test('preserves fact-grounded cinematic psychology, action and contextual dialogue', () => {
  const globalRules = readCompliance(path.join('references', 'review-rules.md'));
  const storyRules = readStory(path.join('references', 'hard-quality-gates.md'));
  const gates = readStory(path.join('references', 'compliance-gates.md'));
  const combined = `${globalRules}\n${storyRules}\n${gates}`;

  assert.match(combined, /适度影视化|影视化表达/);
  assert.match(combined, /不要求[^\n]*逐字记载|不以[^\n]*逐字记载[^\n]*必要条件/);
  assert.match(combined, /符合[^\n]*(人物|当时)[^\n]*处境/);
  assert.match(combined, /后续行动[^\n]*(一致|相符)/);
  assert.match(combined, /不改变[^\n]*(关键事实|事实链)[^\n]*(因果|行动原因|事件结果)/);
  assert.match(combined, /不得[^\n]*(机械|一律)[^\n]*(删除|降级|改平)/);
  assert.match(combined, /决定性命令|秘密动机|临终遗言/);
  assert.match(combined, /不必[^\n]*(每一句|逐句)[^\n]*(或许|可能)/);
});

test('allows scoped narrative superlatives and figurative exaggeration without weakening commercial truth rules', () => {
  const globalRules = readCompliance(path.join('references', 'review-rules.md'));
  const storyRules = readStory(path.join('references', 'part1-rewriting.md'));
  const gates = readStory(path.join('references', 'compliance-gates.md'));
  const combined = `${globalRules}\n${storyRules}\n${gates}`;

  assert.match(combined, /叙事性[“\"]?最[”\"]?字|情绪性[“\"]?最[”\"]?字/);
  assert.match(combined, /明确范围|限定范围/);
  assert.match(combined, /比喻[、，和与]*(感受|情绪强化)|感受[、，和与]*情绪强化/);
  assert.match(combined, /不得[^\n]*(只因|仅因)[^\n]*[“\"]最[”\"]?[^\n]*(修改|判定|风险)/);
  assert.match(combined, /客观排名|历史定性/);
  assert.match(combined, /商品[^\n]*(最好|第一|唯一|最权威)|销量第一/);
  assert.match(combined, /证据|依据/);
});
