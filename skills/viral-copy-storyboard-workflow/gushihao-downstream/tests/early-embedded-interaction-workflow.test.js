const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const root = path.resolve(__dirname, '..');
const read = (relative) => fs.readFileSync(path.join(root, relative), 'utf8');

test('keeps source-adaptive interaction optional and inside the story', () => {
  const engine = read('references/part1-creative-engine.md');
  assert.match(engine, /源稿[\s\S]*前置互动[\s\S]*迁移其功能与时机/);
  assert.match(engine, /最多一处[\s\S]*故事线索之后[\s\S]*下一件具体事件/);
  assert.match(engine, /互动不是默认项/);
});

test('does not turn interaction into a reusable CTA template', () => {
  const engine = read('references/part1-creative-engine.md');
  assert.match(engine, /不能固化为固定模板[\s\S]*不能固定使用同一句/);
  assert.match(engine, /关注、收藏、转发[\s\S]*禁止/);
});
