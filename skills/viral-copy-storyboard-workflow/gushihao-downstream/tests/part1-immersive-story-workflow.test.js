const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const root = path.resolve(__dirname, '..');
const read = (relative) => fs.readFileSync(path.join(root, relative), 'utf8');

test('writes a natural complete draft from blueprint route and fact boundary before review', () => {
  const engine = read('references/part1-creative-engine.md');
  assert.match(engine, /sourceNarrativeBlueprint[\s\S]*subjectRoute[\s\S]*factBoundary[\s\S]*part1CreativeBrief/);
  assert.match(engine, /DIRECT_DRAFT[\s\S]*完整正文/);
  assert.match(engine, /storyProgressionBeats[\s\S]*part1ReviewCard/);
  assert.match(engine, /不生成策略实现表[\s\S]*Hook 候选表/);
});

test('requires eight evidence-backed viral quality dimensions and blocks weaker work', () => {
  const engine = read('references/part1-creative-engine.md');
  for (const field of ['openingRetention', 'trackingPull', 'eventProgression', 'informationRelease', 'emotionalEscalation', 'spokenRhythm', 'climaxPayoff', 'endingAftertaste']) assert.match(engine, new RegExp(field));
  assert.match(engine, /sourceEvidence[\s\S]*copyEvidence[\s\S]*status[\s\S]*weaknessExplanation[\s\S]*appliedImprovement/);
  assert.match(engine, /status: weaker[\s\S]*不得通过/);
});

test('caps substantive internal rewrites at two and discloses unresolved mismatches', () => {
  const engine = read('references/part1-creative-engine.md');
  const contract = read('references/output-contract.md');
  assert.match(`${engine}\n${contract}`, /最多两轮|最多内部重写两轮/);
  assert.match(engine, /unresolvedMismatches/);
  assert.match(contract, /仍未解决的差距/);
});

test('keeps surface difference checking separate from viral quality', () => {
  const engine = read('references/part1-creative-engine.md');
  const contract = read('references/output-contract.md');
  assert.match(engine, /compare-copy\.js[\s\S]*表层重合[\s\S]*不能代替/);
  assert.match(contract, /两类独立对比报告/);
  assert.match(contract, /不设跨[\s\S]*统一通过阈值/);
});

test('preserves fact-bounded psychology action dialogue and oral storytelling', () => {
  const engine = read('references/part1-creative-engine.md');
  assert.match(engine, /动作过程[、，]即时反应[、，]克制心理[、，]短对话[和与、]情境转述/);
  assert.match(engine, /无依据人物原话[\s\S]*不得写成事实/);
  assert.match(engine, /历史节目导语[\s\S]*教师腔/);
});
