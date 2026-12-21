const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const root = path.resolve(__dirname, '..');
const read = (relative) => fs.readFileSync(path.join(root, relative), 'utf8');

test('routes two or three ordered TXT files without merging episode boundaries', () => {
  const trilogy = read('references/trilogy-mode.md');
  assert.match(trilogy, /两份 TXT[\s\S]*upper[\s\S]*lower/);
  assert.match(trilogy, /三份 TXT[\s\S]*upper[\s\S]*middle[\s\S]*lower/);
  assert.match(trilogy, /无法唯一确定[\s\S]*询问顺序/);
  assert.match(trilogy, /必须读完[\s\S]*不能拼成一篇/);
});

test('uses one series blueprint and route but direct-drafts every episode', () => {
  const trilogy = read('references/trilogy-mode.md');
  assert.match(trilogy, /sourceNarrativeBlueprint[\s\S]*subjectRoute[\s\S]*series_continuity_brief/);
  assert.match(trilogy, /不生成[\s\S]*策略[\s\S]*15个选题[\s\S]*10个 Hook/);
  assert.match(trilogy, /每集[\s\S]*factBoundary[\s\S]*直接写完整正文/);
});

test('gives each episode independent cold start and its own two reports', () => {
  const trilogy = read('references/trilogy-mode.md');
  assert.match(trilogy, /每集[\s\S]*独立冷启动/);
  assert.match(trilogy, /viralQualityComparison[\s\S]*compare-copy\.js/);
  assert.match(trilogy, /一集通过[\s\S]*不能替代/);
  assert.match(trilogy, /整批展示[\s\S]*一次确认/);
});

test('preserves one shared visual style and existing downstream stages', () => {
  const trilogy = read('references/trilogy-mode.md');
  assert.match(trilogy, /VISUAL_STYLE_SELECT[\s\S]*恰好4种[\s\S]*只选择1次/);
  assert.match(trilogy, /visual_style_brief[\s\S]*共享[\s\S]*禁止单集使用不同风格/);
  assert.match(trilogy, /第二部分分镜[\s\S]*第三部分[\s\S]*第四部分[\s\S]*第五部分/);
});

test('exports every episode to its own child directory', () => {
  const trilogy = read('references/trilogy-mode.md');
  for (const name of ['二创文案.txt', '分镜头.txt', '提示词.txt', '平台发布内容.txt', '合规审核报告.txt', '通用封面.png']) assert.match(trilogy, new RegExp(name.replace('.', '\\.')));
  assert.match(trilogy, /上[、`]*下[\s\S]*上[、`]*中[、`]*下[\s\S]*子目录/);
  assert.match(trilogy, /publication_ready/);
});
