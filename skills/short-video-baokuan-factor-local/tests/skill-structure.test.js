const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');

test('declares a standalone local confirmed-hit viral-factor skill', () => {
  const skill = fs.readFileSync(path.join(root, 'SKILL.md'), 'utf8');
  assert.match(skill, /^name:\s*short-video-baokuan-factor-local$/m);
  assert.match(skill, /已确认爆款|confirmed_hit/);
  assert.match(skill, /独立调用|任意.*流程/);
  for (const ref of ['analysis-contract.md', 'six-dimensions.md', 'output-contract.md', 'knowledge-maintenance.md']) {
    assert.match(skill, new RegExp(ref.replace('.', '\\.')));
  }
  assert.doesNotMatch(skill, /store_client|breakout-skill-store|提取商城|复制商城/);
});

test('provides discoverable UI metadata with implicit invocation enabled', () => {
  const ui = fs.readFileSync(path.join(root, 'agents', 'openai.yaml'), 'utf8');
  assert.match(ui, /display_name:\s*["']?本地短视频爆款因子分析/);
  assert.match(ui, /allow_implicit_invocation:\s*true/);
  assert.match(ui, /default_prompt:/);
});
