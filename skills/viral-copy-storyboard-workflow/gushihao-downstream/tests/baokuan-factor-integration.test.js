const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const root = path.resolve(__dirname, '..');
const read = (relativePath) => fs.readFileSync(path.join(root, relativePath), 'utf8');

test('extracts a lightweight current-source narrative blueprint before routing', () => {
  const skill = read('SKILL.md');
  const integration = read(path.join('references', 'baokuan-factor-integration.md'));
  const combined = `${skill}\n${integration}`;
  assert.match(skill, /SOURCE_ANALYSIS[\s\S]*SUBJECT_ROUTE/);
  assert.match(combined, /sourceNarrativeBlueprint/);
  for (const field of ['trackingSubject', 'openingFunction', 'paragraphDevelopments', 'revealOrder', 'emotionalCurve', 'climaxPayoff', 'voiceRhythm', 'endingResponse', 'mustPreserveMechanisms', 'adjustableMechanisms', 'factInapplicableMechanisms']) assert.match(integration, new RegExp(field));
});

test('keeps source evidence and migration conditions without a strategy-topic-Hook handoff', () => {
  const integration = read(path.join('references', 'baokuan-factor-integration.md'));
  assert.match(integration, /sourceEvidence[\s\S]*migrationCondition/);
  assert.match(integration, /当前参考稿[\s\S]*事实来源/);
  assert.doesNotMatch(integration, /factor_absorption_record|viral_factor_transfer_brief|四套策略|15个选题|10个 Hook/);
});

test('does not require a long six-dimension report or confirmation before drafting', () => {
  const combined = [read('SKILL.md'), read(path.join('references', 'stage-gated-interaction.md')), read(path.join('references', 'baokuan-factor-integration.md'))].join('\n');
  assert.doesNotMatch(combined, /完整六维长报告|六维各一句|5张核心迁移卡/);
  assert.doesNotMatch(combined, /爆款分析确认/);
  assert.match(combined, /内部创作依据/);
});

test('analyzes a successful source without treating it as verified new-subject history', () => {
  const integration = read(path.join('references', 'baokuan-factor-integration.md'));
  assert.match(integration, /成功样本[\s\S]*有效机制/);
  assert.match(integration, /不对参考稿[\s\S]*史实核验/);
  assert.match(integration, /新题材[\s\S]*factBoundary/);
});
