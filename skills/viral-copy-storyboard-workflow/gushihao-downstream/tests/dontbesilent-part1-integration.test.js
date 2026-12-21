const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const root = path.resolve(__dirname, '..');
const read = (relative) => fs.readFileSync(path.join(root, relative), 'utf8');

test('declares dontbesilent as required and stops if it cannot run', () => {
  const skill = read('SKILL.md');
  assert.match(skill, /REQUIRED SUB-SKILL：`dontbesilent`/);
  assert.match(skill, /找不到[、，]不可读[\s\S]*停止/);
  assert.match(skill, /不得自行模仿/);
});

test('runs revision-bound continuity after fact and compliance and before difference checking', () => {
  const skill = read('SKILL.md');
  assert.match(skill, /事实边界与 `cn-content-compliance`[\s\S]*dontbesilent[\s\S]*validate-logic-continuity-review\.js[\s\S]*compare-copy\.js/);
  assert.match(skill, /同一正文 revision/);
});

test('requires structured oral-story fields and no unresolved repairs', () => {
  const engine = read('references/part1-creative-engine.md');
  assert.match(engine, /spokenStoryGate/);
  for (const field of ['plainSpeech', 'spokenTone', 'sentenceCarry', 'timeSpaceOrder', 'characterReference', 'causeAndEffect', 'formulaicVoice']) assert.match(engine, new RegExp(field));
  assert.match(engine, /unresolvedIssues[\s\S]*unsupportedRepairs[\s\S]*非 `PASS`[\s\S]*不得展示/);
});

test('logic repair creates a new revision and invalidates both reports and downstream work', () => {
  const interaction = read('references/stage-gated-interaction.md');
  assert.match(interaction, /逻辑延续修复[\s\S]*新 revision/);
  assert.match(interaction, /两类对比报告[\s\S]*全部下游失效/);
});

test('reviews each series episode and cross-episode continuity before batch confirmation', () => {
  const trilogy = read('references/trilogy-mode.md');
  assert.match(trilogy, /每集分别[\s\S]*逻辑延续检查/);
  assert.match(trilogy, /相邻篇承接/);
  assert.match(trilogy, /一集通过不能替代/);
  assert.match(trilogy, /整批展示/);
});
