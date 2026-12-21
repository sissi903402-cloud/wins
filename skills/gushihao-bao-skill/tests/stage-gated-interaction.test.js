const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const root = path.resolve(__dirname, '..');

function read(relativePath) {
  return fs.readFileSync(path.join(root, relativePath), 'utf8');
}

test('builds a source blueprint and fact boundary before drafting directly', () => {
  const skill = read('SKILL.md');
  const interaction = read(path.join('references', 'stage-gated-interaction.md'));
  assert.match(skill, /核心人工关口/);
  assert.match(interaction, /SOURCE_ANALYSIS[\s\S]*PROJECT_SETUP[\s\S]*SUBJECT_ROUTE[\s\S]*FACT_BOUNDARY[\s\S]*DIRECT_DRAFT/);
  assert.match(interaction, /参考稿叙事蓝图/);
  assert.doesNotMatch(interaction, /选择创作模式/);
  assert.match(interaction, /第二部分[\s\S]*无需用户确认/);
  assert.match(interaction, /第四部分[\s\S]*无需用户确认/);
});

test('locks one subject without showing a topic candidate list', () => {
  const skill = read('SKILL.md');
  const interaction = read(path.join('references', 'stage-gated-interaction.md'));

  assert.match(skill, /specified_subject_replication[\s\S]*直接锁定/);
  assert.match(interaction, /automatic_subject_replication[\s\S]*最多[\s\S]*(?:一个|1个)[\s\S]*备选/);
  assert.doesNotMatch(`${skill}\n${interaction}`, /恰好15个|三组各5个/);
});

test('writes the opening as part of the complete draft without a Hook checkpoint', () => {
  const skill = read('SKILL.md');
  const interaction = read(path.join('references', 'stage-gated-interaction.md'));
  assert.match(skill, /开头[\s\S]*完整正文[\s\S]*一起创作/);
  assert.match(interaction, /DIRECT_DRAFT[\s\S]*完整正文/);
  assert.doesNotMatch(`${skill}\n${interaction}`, /HOOK_SELECT/);
});

test('requires independent cold starts for every episode before Hook display', () => {
  const interaction = read(path.join('references', 'stage-gated-interaction.md'));
  assert.match(interaction, /上篇[\s\S]*下篇[\s\S]*独立冷启动/);
  assert.match(interaction, /第一次刷到[\s\S]*听懂/);
  assert.match(interaction, /上集说到/);
});

test('derives non-critical preferences while keeping the project directory explicit', () => {
  const interaction = read(path.join('references', 'stage-gated-interaction.md'));
  assert.match(interaction, /项目目录[\s\S]*不得[\s\S]*推断/);
  assert.match(interaction, /受众[\s\S]*用途[\s\S]*讲述角度[\s\S]*(?:由系统分析|系统分析)/);
  assert.match(interaction, /项目目录[\s\S]*正文[\s\S]*整体确认/);
});

test('uses a per-source narrative blueprint instead of a reusable strategy set', () => {
  const skill = read('SKILL.md');
  const interaction = read(path.join('references', 'stage-gated-interaction.md'));
  assert.match(`${skill}\n${interaction}`, /sourceNarrativeBlueprint/);
  assert.match(interaction, /只服务[\s\S]*当前参考稿/);
  assert.doesNotMatch(`${skill}\n${interaction}`, /factor_absorption_record|knowledge_guided|direct_factor_translation/);
});

test('stops for first-part content decisions and cover text but not intermediate outputs', () => {
  const skill = read('SKILL.md');
  const contract = read(path.join('references', 'output-contract.md'));
  assert.match(skill, /REVIEW_PART1[^\n]*用户确认/);
  assert.match(skill, /COVER_TEXT_OPTIONS[^\n]*10组[^\n]*用户单选/);
  assert.match(contract, /第一部分[\s\S]*最终文案[\s\S]*独立对比报告[\s\S]*简版审核卡[\s\S]*等待用户确认/);
  assert.match(contract, /中间自动阶段[\s\S]*校验失败[\s\S]*暂停/);
});

test('reviews a supplied completed Part 1 without recreating retired candidate gates', () => {
  const interaction = read(path.join('references', 'stage-gated-interaction.md'));
  assert.match(interaction, /已完成[\s\S]*第一部分[\s\S]*两类对照[\s\S]*确认/);
  assert.doesNotMatch(interaction, /不得[\s\S]*跳过[\s\S]*策略[\s\S]*选题/);
});

test('requires confirmation for compliance rewrites that change user-visible content', () => {
  const compliance = read(path.join('references', 'compliance-gates.md'));
  assert.match(compliance, /候选 A[\s\S]*最小必要修改/);
  assert.match(compliance, /第一部分用户可见正文[\s\S]*锁定字段[\s\S]*等待用户明确确认/);
  assert.match(compliance, /自动生成且未锁定[\s\S]*自动应用[\s\S]*重新审核/);
});

test('requires a four-way visual style choice before part 3', () => {
  const skill = read('SKILL.md');
  const interaction = read(path.join('references', 'stage-gated-interaction.md'));

  assert.match(skill, /AUTO_PART2[\s\S]*VISUAL_STYLE_SELECT[\s\S]*AUTO_PART3_PART4/);
  assert.match(interaction, /VISUAL_STYLE_SELECT[\s\S]*恰好4种[\s\S]*用户单选/);
  assert.match(interaction, /推荐[\s\S]*不得[\s\S]*代替用户选择/);
  assert.match(interaction, /visual_style_brief[\s\S]*revision/);
  assert.doesNotMatch(interaction, /默认视觉设置[\s\S]*自动锁定/);
});
