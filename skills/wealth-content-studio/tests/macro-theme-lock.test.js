const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const root = path.resolve(__dirname, '..');

function read(relativePath) {
  return fs.readFileSync(path.join(root, relativePath), 'utf8');
}

test('creates one source theme brief before research and topic generation', () => {
  const skill = read('SKILL.md');
  const workflow = read(path.join('references', 'workflow.md'));

  assert.match(skill, /source-theme-brief\.md/);
  assert.match(skill, /macro_topic[\s\S]*core_question[\s\S]*core_claim[\s\S]*topic_level/);
  assert.match(skill, /topic_variants[\s\S]*local_examples[\s\S]*forbidden_promotions/);
  assert.match(workflow, /爆款拆解[\s\S]*source-theme-brief\.md[\s\S]*双库检索[\s\S]*选题/);
});

test('keeps all ten topics at the source macro-topic level', () => {
  const skill = read('SKILL.md');
  const planning = read(path.join('references', 'topic-planning.md'));

  assert.match(skill, /10\s*个[\s\S]*全部[\s\S]*(?:同一|相同)[\s\S]*主题层级/);
  assert.match(planning, /A[\s\S]*同一[\s\S]*core_question/);
  assert.match(planning, /B[\s\S]*同一[\s\S]*core_question/);
  assert.match(planning, /C[\s\S]*同一[\s\S]*core_question/);
  assert.doesNotMatch(planning, /主题与表达独立/);
});

test('treats methods cases people and tools as evidence only', () => {
  const planning = read(path.join('references', 'topic-planning.md'));

  assert.match(planning, /案例[、，]?人物[、，]?方法[、，]?技巧[和、，]?工具[\s\S]*(?:不得|不能)[\s\S]*(?:升格|替代)/);
  assert.match(planning, /记账[\s\S]*三账户[\s\S]*少喝奶茶[\s\S]*备用金[\s\S]*投资[\s\S]*第二收入/);
  assert.match(planning, /macro_topic_match[\s\S]*topic_level[\s\S]*case_role/);
  assert.match(planning, /任一[\s\S]*(?:FAIL|失败)[\s\S]*(?:退回|重写)/);
});

test('keeps hooks briefs and final scripts under the source theme', () => {
  const skill = read('SKILL.md');
  const workflow = read(path.join('references', 'workflow.md'));

  assert.match(skill, /Hook[\s\S]*source_theme_brief[\s\S]*script-brief\.md[\s\S]*(?:口播|正文)/);
  assert.match(workflow, /core_question[\s\S]*(?:Hook|script-brief\.md)[\s\S]*(?:结尾|口播)/);
  assert.match(workflow, /删除[\s\S]*案例名[\s\S]*技巧名[\s\S]*仍[\s\S]*macro_topic/);
});

