const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const root = path.resolve(__dirname, '..');

function read(relativePath) {
  return fs.readFileSync(path.join(root, relativePath), 'utf8');
}

test('collects mode and project directory first and uses only core human gates', () => {
  const skill = read('SKILL.md');
  const interaction = read(path.join('references', 'stage-gated-interaction.md'));
  assert.match(skill, /核心人工关口/);
  assert.match(interaction, /第一步[\s\S]*创作模式[\s\S]*项目目录/);
  assert.match(interaction, /第二部分[\s\S]*无需用户确认/);
  assert.match(interaction, /第四部分[\s\S]*无需用户确认/);
});

test('derives non-critical preferences while keeping required selections explicit', () => {
  const interaction = read(path.join('references', 'stage-gated-interaction.md'));
  assert.match(interaction, /创作模式[\s\S]*项目目录[\s\S]*不得[\s\S]*推断/);
  assert.match(interaction, /受众[\s\S]*用途[\s\S]*强度[\s\S]*视角[\s\S]*(?:由系统分析|系统分析)/);
  assert.match(interaction, /结构化选择[\s\S]*(?:单选卡|目录选择器)[\s\S]*编号/);
});

test('stops for Part 1, visual settings, and cover text but not intermediate outputs', () => {
  const skill = read('SKILL.md');
  const contract = read(path.join('references', 'output-contract.md'));
  assert.match(skill, /REVIEW_PART1[^\n]*用户确认/);
  assert.match(skill, /PART3_SETUP_PENDING[^\n]*(?:画幅|尺寸)[^\n]*5种视觉风格/);
  assert.match(skill, /COVER_TEXT_OPTIONS[^\n]*10组[^\n]*用户单选/);
  assert.match(contract, /第一部分[\s\S]*最终文案[\s\S]*独立对比报告[\s\S]*简版审核卡[\s\S]*等待用户确认/);
  assert.match(contract, /中间自动阶段[\s\S]*校验失败[\s\S]*暂停/);
});

test('keeps a user-supplied completed Part 1 and auto-runs Part 2 after confirmation', () => {
  const interaction = read(path.join('references', 'stage-gated-interaction.md'));
  assert.match(interaction, /用户声明第一部分已完成/);
  assert.match(interaction, /不重写[\s\S]*合规复核/);
  assert.match(interaction, /确认[\s\S]*自动进入第二部分/);
});

test('requires confirmation for compliance rewrites that change user-visible content', () => {
  const compliance = read(path.join('references', 'compliance-gates.md'));
  assert.match(compliance, /候选 A[\s\S]*最小必要修改/);
  assert.match(compliance, /第一部分用户可见正文[\s\S]*锁定字段[\s\S]*等待用户明确确认/);
  assert.match(compliance, /自动生成且未锁定[\s\S]*自动应用[\s\S]*重新审核/);
});

