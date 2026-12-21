const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const root = path.resolve(__dirname, '..');

function read(relativePath) {
  return fs.readFileSync(path.join(root, relativePath), 'utf8');
}

test('pauses only at the approved human gates and auto-runs intermediate stages', () => {
  const skill = read('SKILL.md');
  const contract = read(path.join('references', 'output-contract.md'));

  assert.match(skill, /PART1_SETUP_PENDING[\s\S]*HOOK_SELECT[\s\S]*REVIEW_PART1[\s\S]*AUTO_PART2[\s\S]*PART3_SETUP_PENDING[\s\S]*AUTO_PART3_PART4[\s\S]*COVER_TEXT_OPTIONS[\s\S]*AUTO_COVER_FINAL/);
  assert.match(skill, /核心人工关口[\s\S]*异常暂停/);
  assert.match(contract, /第二部分[\s\S]*自动[\s\S]*第三部分视觉设置/);
  assert.match(contract, /第三部分[\s\S]*自动[\s\S]*第四部分/);
});

test('keeps all five deliverables while requiring only the approved content decisions', () => {
  const skill = read('SKILL.md');

  assert.match(skill, /第一至第五部分[\s\S]*(?:完整保留|全部保留)/);
  assert.match(skill, /创作模式[\s\S]*项目目录[\s\S]*Hook[\s\S]*第一部分[\s\S]*画幅[\s\S]*5种视觉风格[\s\S]*封面文字/);
  assert.match(skill, /REVIEW_PART1[^\n]*用户确认/);
  assert.doesNotMatch(skill, /每个阶段[\s\S]{0,80}阶段完成确认/);
});

test('defaults publishing to Douyin, WeChat Channels, and Xiaohongshu and auto-generates the cover', () => {
  const settings = read(path.join('config', 'settings.yaml'));
  const skill = read('SKILL.md');

  assert.match(settings, /platforms:\s*\["douyin", "wechat_channels", "xiaohongshu"\]/);
  assert.match(skill, /抖音[、／,，\s]*视频号[、／,，\s]*小红书/);
  assert.match(skill, /封面文字[\s\S]*10组[\s\S]*用户[\s\S]*单选[\s\S]*自动生成[\s\S]*自动导出/);
});

test('filters story candidates by recognizable protagonist safety and never pads to five', () => {
  const skill = read('SKILL.md');
  const rules = read(path.join('references', 'part1-rewriting.md'));
  const screening = read(path.join('references', 'sensitive-topic-screening.md'));

  assert.match(skill, /最多\s*5\s*组/);
  assert.match(rules, /不得[\s\S]*(?:凑数|补足到\s*5)/);
  assert.match(screening, /可辨识主角/);
  assert.match(screening, /只能[\s\S]*(?:背影|剪影|象征)[\s\S]*不得列入候选/);
  assert.match(screening, /人物题材[\s\S]*事件事实[\s\S]*文案角度[\s\S]*可辨识出镜[\s\S]*AI\s*标识[\s\S]*发布组合/);
});

test('uses Douyin as the strict baseline whenever it is a target platform', () => {
  const screening = read(path.join('references', 'sensitive-topic-screening.md'));
  const compliance = read(path.join('references', 'compliance-gates.md'));

  assert.match(screening, /目标平台[\s\S]*抖音[\s\S]*(?:整套|共同素材)[\s\S]*抖音[\s\S]*(?:风险基线|较严格)/);
  assert.match(compliance, /包含抖音[\s\S]*抖音[\s\S]*(?:风险基线|较严格)/);
});

test('shows a compact compliance card while retaining the detailed audit internally and in the report file', () => {
  const compliance = read(path.join('references', 'compliance-gates.md'));
  const contract = read(path.join('references', 'output-contract.md'));

  assert.match(compliance, /用户可见[\s\S]*是否(?:符合|可继续)[\s\S]*平台结论[\s\S]*必须修改[\s\S]*实际修改/);
  assert.match(compliance, /完整审核[\s\S]*(?:内部记录|内部保留)[\s\S]*合规审核报告\.txt/);
  assert.doesNotMatch(contract, /每个阶段先[\s\S]{0,120}展示完整审核报告/);
});

test('asks before applying repairable compliance edits and then re-reviews', () => {
  const compliance = read(path.join('references', 'compliance-gates.md'));

  assert.match(compliance, /REVISE[\s\S]*必须等待用户明确确认[\s\S]*确认后应用[\s\S]*重新审核/);
});
