const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const root = path.resolve(__dirname, '..');

function read(relativePath) {
  return fs.readFileSync(path.join(root, relativePath), 'utf8');
}

test('runs the wealth-first five-stage state sequence', () => {
  const skill = read('SKILL.md');

  assert.match(skill, /PART1_RESEARCH[\s\S]*TOPIC_SELECT[\s\S]*HOOK_RESEARCH[\s\S]*HOOK_SELECT[\s\S]*REVIEW_PART1[\s\S]*AUTO_PART2[\s\S]*PART3_SETUP_PENDING[\s\S]*AUTO_PART3_PART4[\s\S]*COVER_TEXT_OPTIONS[\s\S]*AUTO_COVER_FINAL/);
  assert.match(skill, /核心人工关口[\s\S]*异常暂停/);
});

test('does not draft narration before an explicit hook choice or auto-choice authorization', () => {
  const skill = read('SKILL.md');

  assert.match(skill, /未确认 Hook[\s\S]*未明确授权自动选择[\s\S]*不得[\s\S]*完整口播/);
});

test('invalidates every downstream artifact after a first-part change', () => {
  const skill = read('SKILL.md');

  assert.match(skill, /第一部分任何内容变化[\s\S]*全部第二部分[\s\S]*全部第三部分[\s\S]*全部第四部分[\s\S]*第五部分/);
  assert.match(skill, /失效内容[\s\S]*不得传给下游/);
});

test('keeps the three default publishing platforms and automatic cover', () => {
  const settings = read(path.join('config', 'settings.yaml'));
  const skill = read('SKILL.md');

  assert.match(settings, /platforms:\s*\["douyin", "wechat_channels", "xiaohongshu"\]/);
  assert.match(skill, /抖音[、／,，\s]*视频号[、／,，\s]*小红书/);
  assert.match(skill, /封面默认生成[\s\S]*10\s*组[\s\S]*用户单选[\s\S]*自动生成封面/);
});

test('routes wealth reference copy through 财富爆 instead of directly to its first-part dependency', () => {
  const skill = read('SKILL.md');

  assert.match(skill, /name:\s*wealth-viral-workflow/);
  assert.match(skill, /财富爆/);
  assert.match(skill, /第一至第五部分/);
  assert.match(skill, /wealth-content-studio[\s\S]*第一部分/);
});
