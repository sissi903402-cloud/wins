const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const root = path.resolve(__dirname, '..');

function read(relativePath) {
  return fs.readFileSync(path.join(root, relativePath), 'utf8');
}

test('uses source theme, topic, hook, final narration, visual settings and cover text as the human gates', () => {
  const skill = read('SKILL.md');
  const interaction = read(path.join('references', 'stage-gated-interaction.md'));

  assert.match(skill, /核心人工关口/);
  assert.match(interaction, /第一步[：:]?原爆款关键词与主题确认[\s\S]*第二步[：:]?选题确认[\s\S]*第三步[：:]?Hook[\s\S]*第四步[：:]?第一部分逻辑延续复核与干净终稿/);
  assert.match(interaction, /第二部分[\s\S]*无需用户确认/);
  assert.match(interaction, /第三部分与第四部分自动完成[\s\S]*第四部分无需用户确认/);
});

test('exports wealth research separately from the confirmed narration', () => {
  const contract = read(path.join('references', 'output-contract.md'));

  assert.match(contract, /研究报告[\s\S]*双库证据[\s\S]*10\s*个选题[\s\S]*前三推荐/);
  assert.match(contract, /最终口播[\s\S]*证据附录[\s\S]*审核报告/);
  assert.match(contract, /10\s*个 Hook[\s\S]*Hook 选择/);
  assert.match(contract, /未确认(?:选题| Hook)[\s\S]*不得[\s\S]*(?:完整口播|第二部分|AUTO_PART2)/);
});

test('always displays a numeric source comparison with the final first-part narration', () => {
  const skill = read('SKILL.md');
  const contract = read(path.join('references', 'output-contract.md'));

  assert.match(skill, /第一部分初稿展示[\s\S]*完整口播[\s\S]*参考对比报告[\s\S]*证据附录[\s\S]*简版审核卡/);
  assert.match(contract, /字符相似度[\s\S]*工具语义相似度[\s\S]*总体差异度[\s\S]*原文长度／改写长度/);
  assert.match(contract, /compare-copy\.js/);
  assert.match(contract, /用户提供的爆款原文[\s\S]*当前最终口播/);
  assert.match(contract, /第一部分口播任何变化[\s\S]*重新计算/);
});

test('accepts a supplied completed narration only after review and confirmation', () => {
  const interaction = read(path.join('references', 'stage-gated-interaction.md'));

  assert.match(interaction, /用户声明第一部分已经完成[\s\S]*不重写/);
  assert.match(interaction, /事实[、，]原创性[、，]合规复核/);
  assert.match(interaction, /已有口播[\s\S]*`PART1_CONTINUITY_REVIEW`[\s\S]*`dontbesilent`/);
  assert.match(interaction, /用户确认[\s\S]*自动进入第二部分/);
});

test('requires confirmation for compliance rewrites that change visible narration', () => {
  const compliance = read(path.join('references', 'compliance-gates.md'));

  assert.match(compliance, /第一部分用户可见正文[\s\S]*等待用户明确确认/);
  assert.match(compliance, /确认后应用[\s\S]*重新审核/);
});

test('runs dontbesilent after the first-part draft and blocks part two until clean-copy confirmation', () => {
  const skill = read('SKILL.md');
  const interaction = read(path.join('references', 'stage-gated-interaction.md'));
  const contract = read(path.join('references', 'output-contract.md'));

  assert.match(skill, /REQUIRED SUB-SKILL[^\n]*`dontbesilent`/);
  assert.match(skill, /dontbesilent[^\n]*两处均不可用时停止[^\n]*不得自行模仿/);
  assert.match(skill, /REVIEW_PART1[\s\S]*PART1_CONTINUITY_REVIEW[\s\S]*PART1_REVISION_DECISION[\s\S]*PART1_FINAL_CONFIRM[\s\S]*AUTO_PART2/);
  assert.match(interaction, /先展示[^\n]*逻辑延续检查报告[\s\S]*不得自动应用/);
  assert.match(interaction, /标记式修改[\s\S]*删除线[\s\S]*🆕/);
  assert.match(interaction, /只确认某条建议[、，]标记稿或检查报告[，,]不等于确认终稿/);
  assert.match(contract, /干净终稿[\s\S]*用户明确确认[\s\S]*才[\s\S]*第二部分/);
  assert.match(contract, /拒绝全部建议[\s\S]*明确确认原稿作为干净终稿/);
});

test('keeps dontbesilent revisions expression-only and revalidates every narration change', () => {
  const skill = read('SKILL.md');
  const part1 = read(path.join('references', 'part1-wealth-content-studio.md'));

  assert.match(part1, /只调整[“"]怎么说[”"][\s\S]*不得改变[\s\S]*观点[、，][\s\S]*案例[、，][\s\S]*数据[、，][\s\S]*结论[、，][\s\S]*CTA/);
  assert.match(part1, /AI画面配口播[、，]非白板视频[\s\S]*用户明确说明/);
  assert.match(skill, /dontbesilent[\s\S]*口播(?:内容)?变化[\s\S]*重新[\s\S]*检查[\s\S]*审核/);
});

test('removes legacy confirmation paths that could bypass dontbesilent', () => {
  const part1 = read(path.join('references', 'part1-wealth-content-studio.md'));
  const contract = read(path.join('references', 'output-contract.md'));
  const compliance = read(path.join('references', 'compliance-gates.md'));

  assert.doesNotMatch(part1, /用户确认口播之后[\s\S]{0,80}进入 `AUTO_PART2`/);
  assert.match(part1, /`REVIEW_PART1`[\s\S]*`PART1_CONTINUITY_REVIEW`[\s\S]*`PART1_FINAL_CONFIRM`/);
  assert.match(contract, /`REVIEW_PART1`[\s\S]*初稿展示[\s\S]*逻辑延续检查报告/);
  assert.match(compliance, /第一部分口播[\s\S]*`PART1_CONTINUITY_REVIEW`/);
});

test('routes compliance rewrites of narration back through continuity review', () => {
  const compliance = read(path.join('references', 'compliance-gates.md'));

  assert.match(compliance, /合规审核修改第一部分(?:用户可见)?(?:正文|口播)[\s\S]*`PART1_CONTINUITY_REVIEW`[\s\S]*参考对比[\s\S]*干净终稿确认/);
});
