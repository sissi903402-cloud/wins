const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const root = path.resolve(__dirname, '..');
const read = (relative) => fs.readFileSync(path.join(root, relative), 'utf8');

test('uses the direct-body state sequence and only four normal human gates', () => {
  const skill = read('SKILL.md');
  assert.match(skill, /SOURCE_ANALYSIS[\s\S]*PROJECT_SETUP[\s\S]*SUBJECT_ROUTE[\s\S]*FACT_BOUNDARY[\s\S]*DIRECT_DRAFT[\s\S]*REVIEW_PART1/);
  assert.match(skill, /项目目录[\s\S]*REVIEW_PART1[\s\S]*VISUAL_STYLE_SELECT[\s\S]*COVER_TEXT_OPTIONS/);
  assert.doesNotMatch(skill, /REPLICATION_STRATEGY_SELECT|REPLICATION_TOPIC_SELECT|HOOK_SELECT/);
});

test('auto-runs storyboard prompts and publishing after Part 1 confirmation', () => {
  const interaction = read('references/stage-gated-interaction.md');
  assert.match(interaction, /AUTO_PART2[\s\S]*VISUAL_STYLE_SELECT[\s\S]*AUTO_PART3_PART4/);
  assert.match(interaction, /第二部分[\s\S]*无需用户确认/);
  assert.match(interaction, /第四部分[\s\S]*无需用户确认/);
});

test('keeps the approved default publishing platforms and automatic cover completion', () => {
  const settings = read('config/settings.yaml');
  const skill = read('SKILL.md');
  assert.match(settings, /platforms:\s*\["douyin", "wechat_channels", "xiaohongshu"\]/);
  assert.match(skill, /抖音[\s\S]*视频号[\s\S]*小红书/);
  assert.match(skill, /10组[\s\S]*用户单选[\s\S]*自动生成封面/);
});

test('keeps compact compliance review and asks before locked visible edits', () => {
  const compliance = read('references/compliance-gates.md');
  assert.match(compliance, /完整审核内部保留[\s\S]*简版审核卡/);
  assert.match(compliance, /候选 A[\s\S]*最小必要修改/);
  assert.match(compliance, /第一部分用户可见正文[\s\S]*等待用户明确确认/);
});
