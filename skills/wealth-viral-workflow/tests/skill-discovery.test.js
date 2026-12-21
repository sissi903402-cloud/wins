const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const root = path.resolve(__dirname, '..');

test('discovers the project skill as wealth-viral-workflow with 财富爆 invocation', () => {
  const skill = fs.readFileSync(path.join(root, 'SKILL.md'), 'utf8');
  const ui = fs.readFileSync(path.join(root, 'agents', 'openai.yaml'), 'utf8');
  const frontmatter = skill.match(/^---\r?\n([\s\S]*?)\r?\n---/);

  assert.ok(frontmatter, 'SKILL.md must contain YAML frontmatter');
  assert.match(frontmatter[1], /^name:\s*wealth-viral-workflow\s*$/m);
  assert.match(frontmatter[1], /description:[^\n]*财富爆/);
  assert.match(frontmatter[1], /description:[^\n]*(?:财富|金钱|储蓄|消费|收入|商业|金融)/);
  assert.match(ui, /display_name:\s*"财富爆"/);
  assert.match(ui, /\$wealth-viral-workflow/);
});
