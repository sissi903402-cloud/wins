const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const root = path.resolve(__dirname, '..');

function read(relativePath) {
  const filePath = path.join(root, relativePath);
  return fs.existsSync(filePath) ? fs.readFileSync(filePath, 'utf8') : '';
}

test('uses wealth-content-studio as the only first-part engine', () => {
  const skill = read('SKILL.md');
  const part1 = read(path.join('references', 'part1-wealth-content-studio.md'));

  assert.match(skill, /REQUIRED SUB-SKILL[^\n]*`wealth-content-studio`/);
  assert.match(part1, /wealth-viral-strategy[\s\S]*book-knowledge/);
  assert.match(part1, /只读/);
  assert.match(skill, /HOOK_RESEARCH[\s\S]*HOOK_SELECT/);
  assert.doesNotMatch(skill, /REPLICATION_STRATEGY_SELECT|CHARACTER_SCREEN/);
  assert.doesNotMatch(skill, /二创、伪原创|伪原创2\.0|故事爆款复刻/);
});

test('stops after dual-library research and ten topics until the user confirms one', () => {
  const skill = read('SKILL.md');
  const part1 = read(path.join('references', 'part1-wealth-content-studio.md'));

  assert.match(skill, /PART1_RESEARCH[\s\S]*TOPIC_SELECT[\s\S]*HOOK_RESEARCH[\s\S]*HOOK_SELECT[\s\S]*REVIEW_PART1[\s\S]*AUTO_PART2/);
  assert.match(part1, /研究报告[\s\S]*双库证据[\s\S]*恰好\s*10\s*个[\s\S]*前三推荐/);
  assert.match(part1, /选题[^\n]*确认[\s\S]*恰好\s*10\s*个[\s\S]*Hook/);
  assert.match(part1, /编号[\s\S]*Hook 文案[\s\S]*类型[\s\S]*知识卡 ID[\s\S]*证据状态[\s\S]*连接理由[\s\S]*承接方向[\s\S]*风险/);
  assert.match(part1, /用户[^\n]*(?:选择|确认)[^\n]*Hook[\s\S]*(?:才|之后)[^\n]*完整口播/);
  assert.match(part1, /未确认[^\n]*Hook[^\n]*不得[^\n]*(?:完整口播|AUTO_PART2|第二部分)/);
});

test('deconstructs the reference copy before research and derives narration length from it', () => {
  const part1 = read(path.join('references', 'part1-wealth-content-studio.md'));

  assert.match(part1, /调用 `wealth-content-studio`[\s\S]*先拆解爆款文案/);
  assert.match(part1, /原文字数[\s\S]*预计口播时长[\s\S]*段落结构[\s\S]*信息密度[\s\S]*节奏/);
  assert.match(part1, /目标字数[\s\S]*爆款原文[\s\S]*(?:不得|不再)[\s\S]*90[–-]150/);
});

test('treats multiple references as sources of one wealth task instead of trilogy episodes', () => {
  const skill = read('SKILL.md');

  assert.match(skill, /多篇[^\n]*同一[^\n]*任务[^\n]*多个来源/);
  assert.doesNotMatch(skill, /SERIES_SETUP|series_continuity_brief|三集连载模式/);
});

test('hands only the confirmed reviewed narration to automatic part two', () => {
  const skill = read('SKILL.md');
  const part1 = read(path.join('references', 'part1-wealth-content-studio.md'));

  assert.match(part1, /事实[、，]?(?:出处)?[、，]?原创性[、，]?逻辑[、，]?语言[、，]?平台风险/);
  assert.match(part1, /口播[\s\S]*证据附录[\s\S]*审核报告/);
  assert.match(skill, /REVIEW_PART1[\s\S]*PART1_CONTINUITY_REVIEW[\s\S]*PART1_FINAL_CONFIRM[\s\S]*AUTO_PART2/);
  assert.match(part1, /dontbesilent[\s\S]*逻辑延续检查报告[\s\S]*用户[\s\S]*干净终稿[\s\S]*确认/);
});

test('requires a pre-draft creation brief and a passing scored review', () => {
  const part1 = read(path.join('references', 'part1-wealth-content-studio.md'));

  assert.match(part1, /script-brief\.md/);
  assert.match(part1, /段落推进表/);
  assert.match(part1, /底层逻辑链/);
  assert.match(part1, /解释取舍/);
  assert.match(part1, /Hook[^\r\n]*兑现/);
  assert.match(part1, /硬性门槛[\s\S]*语言与逻辑[\s\S]*8\s*维[\s\S]*64\s*\/\s*80/);
  assert.match(part1, /通俗|大白话/);
  assert.match(part1, /最少解释|只解释/);
  assert.match(part1, /任一[^\r\n]*低于\s*7[^\r\n]*(?:重写|修订)/);
});

test('persists the source macro-theme through topics hooks and narration', () => {
  const skill = read('SKILL.md');
  const part1 = read(path.join('references', 'part1-wealth-content-studio.md'));

  assert.match(part1, /source-theme-brief\.md/);
  assert.match(part1, /macro_topic[\s\S]*core_question[\s\S]*topic_level/);
  assert.match(part1, /10\s*个[\s\S]*全部[\s\S]*(?:同一|相同)[\s\S]*主题层级/);
  assert.match(part1, /案例[、，]?人物[、，]?方法[、，]?技巧[和、，]?工具[\s\S]*(?:不得|不能)[\s\S]*(?:升格|替代)/);
  assert.match(part1, /Hook[\s\S]*口播[\s\S]*core_question/);
  assert.match(part1, /主题守恒[\s\S]*(?:失败|FAIL)[\s\S]*(?:退回|重写|不得进入)/);
  assert.match(skill, /PART1_RESEARCH[\s\S]*source_theme_brief[\s\S]*TOPIC_SELECT/);
  assert.match(skill, /source_theme_brief[\s\S]*第四部分[\s\S]*第五部分/);
});

test('keeps the source theme summary internal in the first-round output contract', () => {
  const contract = read(path.join('references', 'output-contract.md'));

  assert.match(contract, /第一轮按固定顺序交付[\s\S]*source_theme_brief[\s\S]*双库证据[\s\S]*10\s*个选题/);
});
