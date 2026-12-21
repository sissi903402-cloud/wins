const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const root = path.resolve(__dirname, '..');

function read(relativePath) {
  return fs.readFileSync(path.join(root, relativePath), 'utf8');
}

test('confirms the source theme before research and topic generation', () => {
  const skill = read('SKILL.md');
  const rule = read(path.join('references', 'source-theme-confirmation.md'));
  const part1 = read(path.join('references', 'part1-wealth-content-studio.md'));

  assert.match(skill, /SOURCE_THEME_REVIEW[\s\S]*SOURCE_THEME_CONFIRM[\s\S]*PART1_RESEARCH[\s\S]*TOPIC_SELECT/);
  assert.match(part1, /原爆款关键词与主题确认卡[\s\S]*用户明确确认[\s\S]*双库检索[\s\S]*10\s*个选题/);
  assert.match(rule, /核心关键词[\s\S]*主题关键词[\s\S]*支撑关键词[\s\S]*一句话原爆款主题[\s\S]*原文最终观点/);
});

test('requires traceable evidence and keeps semantic layers separate', () => {
  const rule = read(path.join('references', 'source-theme-confirmation.md'));

  assert.match(rule, /Hook[\s\S]*正文主要论证[\s\S]*(?:结尾|CTA)/);
  assert.match(rule, /核心关键词[\s\S]*主题关键词[\s\S]*支撑关键词[\s\S]*Hook／角度／观点/);
  assert.match(rule, /删除测试[\s\S]*同级清单测试[\s\S]*全文覆盖测试/);
  assert.match(rule, /不得[\s\S]*(?:IP|用户经历|外部案例|新选题)/);
});

test('freezes the confirmed vocabulary and invalidates downstream work on change', () => {
  const skill = read('SKILL.md');
  const rule = read(path.join('references', 'source-theme-confirmation.md'));

  assert.match(rule, /canonical_core_keyword[\s\S]*theme_keywords[\s\S]*supporting_keywords[\s\S]*confirmed_source_topic/);
  assert.match(rule, /仅展示两行[\s\S]*核心关键词：[\s\S]*一句话原爆款主题：[\s\S]*两项明确确认/);
  assert.match(skill, /冻结主题[\s\S]*变化[\s\S]*全部选题[、，]Hook[、，]口播/);
});

test('preserves the existing ten-topic contract after source-theme confirmation', () => {
  const rule = read(path.join('references', 'source-theme-confirmation.md'));
  const contract = read(path.join('references', 'output-contract.md'));

  assert.match(rule, /恰好\s*10\s*个/);
  assert.match(rule, /不[得能][\s\S]*新增[\s\S]*主题关键词/);
  assert.match(contract, /原爆款关键词与主题确认卡[\s\S]*研究报告[\s\S]*10\s*个选题/);
});
