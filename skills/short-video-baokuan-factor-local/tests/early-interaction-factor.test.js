const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const root = path.resolve(__dirname, '..');
const read = (relativePath) => fs.readFileSync(path.join(root, relativePath), 'utf8');

test('extracts early social interaction as a reusable mechanism instead of discarding or copying it', () => {
  const skill = read('SKILL.md');
  const dimensions = read('references/six-dimensions.md');
  const contract = read('references/output-contract.md');
  const combined = `${skill}\n${dimensions}\n${contract}`;

  assert.match(combined, /互动(?:开始)?位置[\s\S]*互动前[\s\S]*互动后[\s\S]*(作用|功能)/);
  assert.match(combined, /(全文比例|段落位置)[\s\S]*(动作数量|互动动作)/);
  assert.match(combined, /第一层(?:答案|线索)[\s\S]*(大段背景|背景展开)/);
  assert.match(combined, /实际互动动作[\s\S]*评论内容（如有）/);
  assert.match(combined, /不互动[、，][\s\S]*只点赞[、，][\s\S]*只评论[、，][\s\S]*点赞[＋+、与和]评论/);
  assert.match(combined, /不能因为源稿有评论就强制新稿评论|不能默认评论/);
  assert.match(combined, /下游[\s\S]*(是否启用|启用条件)[\s\S]*(不得|不能)[\s\S]*照搬/);
});
