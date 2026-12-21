const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const root = path.resolve(__dirname, '..');

function read(relativePath) {
  return fs.readFileSync(path.join(root, relativePath), 'utf8');
}

test('routes story-based pseudo-original work through automatic character screening before hooks', () => {
  const skill = read('SKILL.md');
  const rules = read(path.join('references', 'part1-rewriting.md'));
  const contract = read(path.join('references', 'output-contract.md'));

  assert.match(skill, /CHARACTER_SCREEN/);
  assert.match(rules, /故事类必须先完成人物筛选，再进入 Hook/);
  assert.match(rules, /自动采用排序第一/);
  assert.match(skill, /自动采用排序第一[\s\S]*用户最终在 `REVIEW_PART1` 把关/);
  assert.match(skill, /新人物使旧 Hook[\s\S]*必须重新预检/);
});

test('allows up to five verified candidates ordered by evidence, risk, and story fit', () => {
  const rules = read(path.join('references', 'part1-rewriting.md'));
  const contract = read(path.join('references', 'output-contract.md'));

  assert.match(rules, /最多\s*5\s*组/);
  assert.match(rules, /同一历史时期[\s\S]*知名度[\s\S]*权威资料[\s\S]*(?:适配|故事功能)/);
  assert.match(rules, /邻近时期[\s\S]*不得[\s\S]*补足到 5 组/);
  assert.match(rules, /不得[\s\S]*原故事[\s\S]*(?:主要人物|核心事件)/);
  assert.match(contract, /人物[\s\S]*时期[\s\S]*代表事件[\s\S]*适合(?:改写的)?理由[\s\S]*主要差异[\s\S]*权威来源[\s\S]*可辨识出镜/);
});

test('skips character options for non-story pseudo-original content', () => {
  const skill = read('SKILL.md');
  const rules = read(path.join('references', 'part1-rewriting.md'));

  assert.match(skill, /非故事类不进入人物筛选，直接进入 Hook 选择/);
  assert.match(rules, /非故事类[\s\S]*不进入人物候选关口/);
});

test('rebuilds trilogy continuity and invalidates old hooks after a shared character changes', () => {
  const skill = read('SKILL.md');
  const trilogy = read(path.join('references', 'trilogy-mode.md'));

  assert.match(skill, /新人物使旧 Hook、旧题材预检及其 `safe_scope_brief` 失效，必须重新预检/);
  assert.match(trilogy, /三集共享人物筛选并自动采用排序第一/);
  assert.match(trilogy, /采用人物[\s\S]*三集全部旧 Hook[\s\S]*失效[\s\S]*重建并锁定 `series_continuity_brief`[\s\S]*三集整体 `TOPIC_SCREEN`/);
});

test('stops when candidates cannot be verified or cannot support the full story', () => {
  const rules = read(path.join('references', 'part1-rewriting.md'));

  assert.match(rules, /候选[\s\S]*(?:可靠来源|权威来源)[\s\S]*核实/);
  assert.match(rules, /无法[^\n]*(?:支撑|承载)[^\n]*(?:完整故事|三集)[\s\S]*不得列入/);
  assert.match(rules, /素材核实不足/);
});

test('closes rerouting, duplicate-candidate, safety, and mixed-content loopholes', () => {
  const skill = read('SKILL.md');
  const rules = read(path.join('references', 'part1-rewriting.md'));
  const contract = read(path.join('references', 'output-contract.md'));
  const screening = read(path.join('references', 'sensitive-topic-screening.md'));

  assert.match(rules, /重新执行 `TOPIC_SCREEN`[^\n]*T0\/T1[^\n]*Hook选择关口/);
  assert.match(rules, /候选人物互不重复/);
  assert.match(rules, /混合类[^\n]*(?:具体人物|人物与事件)[^\n]*(?:主要信息|主要推进|主要内容)[^\n]*故事类/);
  assert.match(contract, /T2\/T3[\s\S]*2–3\s*个安全方向/);
  assert.match(skill, /T0\/T1 进入第一部分开始关口/);
  assert.match(screening, /回到触发预检的核心人工关口或自动状态/);
});
