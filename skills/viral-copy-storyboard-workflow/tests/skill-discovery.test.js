const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const skillPath = path.resolve(__dirname, '..', 'SKILL.md');

test('advertises explicit and natural-language 来财 invocation phrases', () => {
  const skill = fs.readFileSync(skillPath, 'utf8');
  const frontmatter = skill.match(/^---\r?\n([\s\S]*?)\r?\n---/);

  assert.ok(frontmatter, 'SKILL.md must contain YAML frontmatter');
  assert.match(frontmatter[1], /^name:\s*viral-copy-storyboard-workflow\s*$/m);
  assert.match(frontmatter[1], /description:[^\n]*调用来财[^\n]*skill/i);
  assert.match(frontmatter[1], /description:[^\n]*使用来财/);
  assert.match(frontmatter[1], /description:[^\n]*二创[^\n]*伪原创/);
});
