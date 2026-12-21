const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const root = path.resolve(__dirname, '..');

function read(relativePath) {
  return fs.readFileSync(path.join(root, relativePath), 'utf8');
}

test('routes source analysis through an explicit theme confirmation gate', () => {
  const skill = read('SKILL.md');
  const workflow = read(path.join('references', 'workflow.md'));
  const state = read(path.join('references', 'auto-routing-and-state.md'));

  assert.match(skill, /原爆款关键词与主题确认卡[\s\S]*用户明确确认[\s\S]*双库检索/);
  assert.match(workflow, /主题确认轮[\s\S]*双库研究与选题轮/);
  assert.match(state, /theme_planned[\s\S]*theme_approved[\s\S]*retrieved[\s\S]*planned/);
});

test('topic planning is constrained by the frozen source vocabulary', () => {
  const planning = read(path.join('references', 'topic-planning.md'));
  const rule = read(path.join('references', 'source-theme-confirmation.md'));

  assert.match(planning, /canonical_core_keyword[\s\S]*theme_keywords[\s\S]*confirmed_source_topic/);
  assert.match(planning, /选题名称[\s\S]*规范核心关键词[\s\S]*至少\s*1\s*个[\s\S]*主题关键词/);
  assert.match(rule, /目标人群[\s\S]*核心痛点[\s\S]*核心矛盾[\s\S]*原文已有角度/);
});
