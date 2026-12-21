const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const root = path.resolve(__dirname, '..');

function read(relativePath) {
  return fs.readFileSync(path.join(root, relativePath), 'utf8');
}

test('routes every supported request through one direct-body mode', () => {
  const skill = read('SKILL.md');
  const rules = read(path.join('references', 'part1-rewriting.md'));
  const contract = read(path.join('references', 'output-contract.md'));

  assert.doesNotMatch(skill, /CHARACTER_SCREEN|PART1_SETUP_PENDING/);
  assert.doesNotMatch(rules, /^## (?:二创|伪原创|伪原创2\.0)\s*$/m);
  assert.doesNotMatch(contract, /人物候选关口/);
  assert.match(skill, /SOURCE_ANALYSIS[\s\S]*PROJECT_SETUP[\s\S]*SUBJECT_ROUTE[\s\S]*FACT_BOUNDARY[\s\S]*DIRECT_DRAFT/);
  assert.match(skill, /same_subject_rewrite[\s\S]*specified_subject_replication[\s\S]*automatic_subject_replication/);
});

test('pauses when the locked subject cannot carry the source mechanisms', () => {
  const skill = read('SKILL.md');
  const rules = read(path.join('references', 'part1-rewriting.md'));

  assert.match(skill, /无法承载[\s\S]*核心[\s\S]*机制[\s\S]*暂停/);
  assert.match(rules, /不得[\s\S]*(?:缩水|说明稿|普通写法)/);
});

test('locks the account scope to the approved red-history and humanities directions', () => {
  const skill = read('SKILL.md');
  const replication = read(path.join('references', 'part1-viral-story-replication.md'));

  assert.match(skill, /红色历史[\s\S]*革命人物[\s\S]*英烈人物[\s\S]*人文历史[\s\S]*人文思政[\s\S]*固定/);
  assert.match(replication, /账号方向[\s\S]*固定[\s\S]*不得[\s\S]*改成/);
});
