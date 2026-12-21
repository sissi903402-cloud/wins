const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const root = path.resolve(__dirname, '..');

function read(relativePath) {
  return fs.readFileSync(path.join(root, relativePath), 'utf8');
}

test('automatically resolves missing character references without asking for an upload', () => {
  const skill = read('SKILL.md');
  const characters = read(path.join('references', 'characters.md'));

  assert.match(skill, /没有上传[^\n]*角色参考图[\s\S]*自动/);
  assert.match(characters, /真实人物[\s\S]*自动联网[\s\S]*公开形象/);
  assert.match(characters, /不询问[\s\S]*上传参考图/);
  assert.match(characters, /普通或虚构角色[\s\S]*角色档案/);
});

test('falls back to a stable artistic reconstruction when no public likeness exists', () => {
  const characters = read(path.join('references', 'characters.md'));

  assert.match(characters, /没有可用公开形象[\s\S]*年龄[\s\S]*身份[\s\S]*年代[\s\S]*气质[\s\S]*外貌描述/);
  assert.match(characters, /艺术化[\s\S]*不[^\n]*真实复原/);
  assert.match(characters, /角色ID[\s\S]*跨镜/);
});

test('requires recognizable face coverage instead of hiding every character', () => {
  const skill = read('SKILL.md');
  const quality = read(path.join('references', 'quality.md'));

  assert.match(skill, /主要角色[\s\S]*正面[\s\S]*三分之二侧面/);
  assert.match(skill, /不得[\s\S]*整套[\s\S]*背影[\s\S]*局部特写[\s\S]*不露脸/);
  assert.match(quality, /每个主要角色[\s\S]*清晰识别五官/);
  assert.match(quality, /背影、手部或局部特写[\s\S]*默认回避方案/);
});

test('asks only for genuine identity ambiguity or impossible exact-fidelity requirements', () => {
  const characters = read(path.join('references', 'characters.md'));

  assert.match(characters, /身份确有歧义/);
  assert.match(characters, /高度还原[\s\S]*公开资料不足/);
});
