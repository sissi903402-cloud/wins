const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const root = path.resolve(__dirname, '..');

function read(relativePath) {
  return fs.readFileSync(path.join(root, relativePath), 'utf8');
}

test('audits and locks the opening hook before generating the complete rewrite', () => {
  const skill = read('SKILL.md');
  const contract = read(path.join('references', 'output-contract.md'));

  assert.match(skill, /PART1_SETUP_PENDING[\s\S]*HOOK_SELECT[\s\S]*REVIEW_PART1/);
  assert.match(skill, /原文第一句话[\s\S]*原文开头段落[\s\S]*恰好 10 个 Hook/);
  assert.match(contract, /恰好10个[\s\S]*用户单选/);
  assert.match(contract, /第一句话[\s\S]*完整展示[\s\S]*开头段落[\s\S]*句数[\s\S]*字数[\s\S]*相同[\s\S]*合并/);
});

test('locks the exact original opening and stops if compliance would require changing it', () => {
  const rules = read(path.join('references', 'part1-rewriting.md'));
  const compliance = read(path.join('references', 'compliance-gates.md'));

  assert.match(rules, /逐字[\s\S]*展示[\s\S]*精确原文锁定[\s\S]*不得[\s\S]*(?:改写|缩短|替换)/);
  assert.match(compliance, /锁定[\s\S]*(?:第一句话|开头段落)[\s\S]*风险[\s\S]*(?:暂停|REVIEW)/);
});

test('cleans creator identity without deleting supported story first-person narration', () => {
  const rules = read(path.join('references', 'part1-rewriting.md'));

  assert.match(rules, /creator_identity/);
  assert.match(rules, /story_first_person/);
  assert.match(rules, /账号名[\s\S]*作者署名[\s\S]*栏目自称[\s\S]*关注引导/);
  assert.match(rules, /故事人物[\s\S]*第一人称[\s\S]*保留/);
  assert.match(rules, /无法判断[\s\S]*故事主体[\s\S]*询问/);
});

test('pre-checks and then verbatim-locks the selected original opening', () => {
  const rules = read(path.join('references', 'part1-rewriting.md'));
  const compliance = read(path.join('references', 'compliance-gates.md'));

  assert.match(rules, /锁定前[\s\S]*合规[\s\S]*事实检查/);
  assert.match(rules, /(?:必须修改[\s\S]*不得自动修订|不得自动修订[\s\S]*必须修改)/);
  assert.match(compliance, /原文第一句话[\s\S]*原文开头段落[\s\S]*10个候选Hook[\s\S]*用户选定Hook[\s\S]*revision/);
});

test('verifies facts in all three rewrite modes while keeping verification language out of final copy', () => {
  const rules = read(path.join('references', 'part1-rewriting.md'));

  assert.match(rules, /二创、伪原创、伪原创（同一人物）和故事爆款复刻[\s\S]*真实人物[\s\S]*历史事件[\s\S]*数据[\s\S]*具体事实/);
  assert.match(rules, /二创[\s\S]*纠错[\s\S]*必要背景/);
  assert.match(rules, /伪原创[\s\S]*新的真实素材/);
  assert.match(rules, /根据资料[\s\S]*据公开资料[\s\S]*公开显示[\s\S]*经证实[\s\S]*有证据表明/);
  assert.match(rules, /最终(?:口播|文案)正文[\s\S]*(?:不得|禁止)/);
  assert.match(rules, /素材核实不足/);
});

test('reviews all ten alternative hooks before the user selects one', () => {
  const compliance = read(path.join('references', 'compliance-gates.md'));
  const contract = read(path.join('references', 'output-contract.md'));

  assert.match(compliance, /10个候选Hook[\s\S]*完整审核[\s\S]*用户单选/);
  assert.match(contract, /结果前置[\s\S]*关系冲突[\s\S]*异常细节[\s\S]*认知反差/);
  assert.match(contract, /简单同义改写/);
  assert.match(contract, /用户单选[\s\S]*锁定/);
});
