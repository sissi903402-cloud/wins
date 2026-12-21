const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const root = path.resolve(__dirname, '..');

function read(relativePath) {
  return fs.readFileSync(path.join(root, relativePath), 'utf8');
}

test('requires the compliance sub-skill and routes every generated deliverable through it', () => {
  const skill = read('SKILL.md');
  const settings = read(path.join('config', 'settings.yaml'));
  const compliance = read(path.join('references', 'compliance-gates.md'));

  assert.match(skill, /REQUIRED SUB-SKILL：`cn-content-compliance`/);
  assert.match(settings, /compliance:[\s\S]*name: "cn-content-compliance"/);
  assert.match(skill, /compliance-gates\.md/);
  assert.match(compliance, /第一部分[\s\S]*口播/);
  assert.match(compliance, /第二部分[\s\S]*分镜/);
  assert.match(compliance, /第三部分[\s\S]*图片提示词/);
  assert.match(compliance, /第四部分[\s\S]*平台发布/);
  assert.match(compliance, /第五部分[\s\S]*封面/);
  assert.match(compliance, /publication_ready/);
});

test('uses four-platform balanced review with a compact visible card and a two-round limit', () => {
  const compliance = read(path.join('references', 'compliance-gates.md'));

  assert.match(compliance, /xiaohongshu/);
  assert.match(compliance, /douyin/);
  assert.match(compliance, /wechat_channels/);
  assert.match(compliance, /kuaishou/);
  assert.match(compliance, /完整审核内部保留/);
  assert.match(compliance, /简版审核卡/);
  assert.match(compliance, /最小必要修改/);
  assert.match(compliance, /max_rounds[^\n]*2/);
  assert.match(compliance, /最多[^\n]*2[^\n]*轮/);
  assert.match(compliance, /PASS[\s\S]*进入/);
  assert.match(compliance, /REVIEW[\s\S]*BLOCK[\s\S]*停止/);
});

test('locks creative invariants and invalidates downstream work when compliance changes upstream copy', () => {
  const skill = read('SKILL.md');
  const compliance = read(path.join('references', 'compliance-gates.md'));

  assert.match(compliance, /人物[\s\S]*史实[\s\S]*年代[\s\S]*镜头编号[\s\S]*顺序[\s\S]*画幅[\s\S]*核心情节[\s\S]*创作意图/);
  assert.match(compliance, /锁定内容本身有风险[\s\S]*REVIEW/);
  assert.match(skill, /合规审核修改第一部分[\s\S]*全部第二部分[\s\S]*全部第三部分[\s\S]*全部第四部分[\s\S]*第五部分/);
});

test('audits generic assets across four platforms and platform-specific copy only for its target', () => {
  const compliance = read(path.join('references', 'compliance-gates.md'));

  assert.match(compliance, /口播、分镜、图片提示词和通用封面[\s\S]*四个平台/);
  assert.match(compliance, /平台专属发布文案[\s\S]*对应平台/);
});

test('audits all ten hook candidates as one four-platform group before selection', () => {
  const compliance = read(path.join('references', 'compliance-gates.md'));

  assert.match(compliance, /10\s*个 Hook[\s\S]*同一候选组[\s\S]*四个平台/);
  assert.match(compliance, /审核通过[\s\S]*(?:展示|用户选择)/);
});

test('changing the selected hook invalidates narration and all downstream artifacts', () => {
  const skill = read('SKILL.md');

  assert.match(skill, /更换 Hook[\s\S]*旧 Hook 确认[\s\S]*口播[\s\S]*审核[\s\S]*第二部分[\s\S]*第五部分[\s\S]*失效/);
});

test('requires a fresh PASS after every content change and preserves reports for final export', () => {
  const skill = read('SKILL.md');
  const contract = read(path.join('references', 'output-contract.md'));

  assert.match(skill, /任何待审内容变化[\s\S]*旧审核失效/);
  assert.match(contract, /合规审核报告\.txt/);
  assert.match(contract, /原始结论[\s\S]*风险点[\s\S]*修改记录[\s\S]*复审结论[\s\S]*最终版本/);
});
