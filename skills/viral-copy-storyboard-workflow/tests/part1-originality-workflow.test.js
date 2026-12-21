const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const root = path.resolve(__dirname, '..');

function read(relativePath) {
  return fs.readFileSync(path.join(root, relativePath), 'utf8');
}

test('keeps legacy pseudo-original mode and adds a separate 2.0 mode', () => {
  const rules = read(path.join('references', 'part1-rewriting.md'));

  assert.match(rules, /## 伪原创\s[\s\S]*保持段落数[\s\S]*段落功能[\s\S]*情绪弧线/);
  assert.match(rules, /## 伪原创（同一人物）/);
  assert.match(rules, /受众需求/);
  assert.match(rules, /传播机制/);
  assert.match(rules, /信息路径/);
  assert.match(rules, /论证顺序/);
  assert.match(rules, /段落功能[\s\S]*不得[\s\S]*逐段对应/);
});

test('pseudo-original 2.0 requires substantive novelty and a five-pass internal review', () => {
  const rules = read(path.join('references', 'part1-rewriting.md'));

  assert.match(rules, /独立信息价值/);
  assert.match(rules, /新论据/);
  assert.match(rules, /新案例|新场景/);
  assert.match(rules, /逻辑[\s\S]*事实[\s\S]*原创独立[\s\S]*朗读自然[\s\S]*格式与字数/);
});

test('first-part output stays clean while internal strategy remains hidden', () => {
  const rules = read(path.join('references', 'part1-rewriting.md'));
  const contract = read(path.join('references', 'output-contract.md'));

  assert.match(rules, /内部[\s\S]*不展示/);
  assert.match(contract, /完整的最终改写文案，仅含文案正文/);
  assert.doesNotMatch(contract, /【原创策略】/);
});

test('entrypoint routes pseudo-original writing through the strengthened originality review', () => {
  const skill = read('SKILL.md');
  const rules = read(path.join('references', 'part1-rewriting.md'));

  assert.match(skill, /PART1_SETUP_PENDING[\s\S]*创作模式[\s\S]*项目目录/);
  assert.match(skill, /REVIEW_PART1[\s\S]*等待用户确认或调整/);
  assert.match(skill, /伪原创（同一人物）/);
  assert.match(rules, /原创独立/);
  assert.match(rules, /信息路径/);
  assert.match(rules, /五轮自检/);
});
