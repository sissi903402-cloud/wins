const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const root = path.resolve(__dirname, '..');

test('auto-runs platform publishing after part 3 and before cover text selection', () => {
  const skill = fs.readFileSync(path.join(root, 'SKILL.md'), 'utf8');
  const contract = fs.readFileSync(path.join(root, 'references', 'output-contract.md'), 'utf8');
  const part4Path = path.join(root, 'references', 'part4-platform-publishing.md');

  assert.equal(fs.existsSync(part4Path), true, 'part 4 reference must exist');
  assert.match(skill, /AUTO_PART2[\s\S]*AUTO_PART3_PART4[\s\S]*COVER_TEXT_OPTIONS/);
  assert.doesNotMatch(skill, /`PART3_SETUP_PENDING`/);
  assert.match(skill, /part4-platform-publishing\.md/);
  assert.match(contract, /平台发布内容\.txt/);
});

test('uses the three fixed default platforms without a part 4 confirmation gate', () => {
  const skill = fs.readFileSync(path.join(root, 'SKILL.md'), 'utf8');
  const part4 = fs.readFileSync(
    path.join(root, 'references', 'part4-platform-publishing.md'),
    'utf8',
  );

  assert.match(skill, /抖音[、／,，\s]*视频号[、／,，\s]*小红书/);
  assert.match(part4, /固定[\s\S]*抖音[\s\S]*视频号[\s\S]*小红书/);
  assert.match(part4, /无需用户确认[\s\S]*自动保存/);
});

test('declares part 4 as depending only on the confirmed part 1 copy', () => {
  const skill = fs.readFileSync(path.join(root, 'SKILL.md'), 'utf8');
  const part4 = fs.readFileSync(
    path.join(root, 'references', 'part4-platform-publishing.md'),
    'utf8',
  );

  assert.match(skill, /第四部分[\s\S]*只依赖[\s\S]*第一部分/);
  assert.match(part4, /视频号/);
  assert.match(part4, /小红书/);
  assert.match(part4, /抖音/);
});

test('exports the first three valid parts and continues automatically to platform copy', () => {
  const skill = fs.readFileSync(path.join(root, 'SKILL.md'), 'utf8');
  const contract = fs.readFileSync(path.join(root, 'references', 'output-contract.md'), 'utf8');

  assert.match(skill, /AUTO_PART3_PART4[\s\S]*保存前三部分[\s\S]*平台发布内容/);
  assert.match(contract, /"scope": "part1to3"/);
  assert.match(contract, /保存成功后[\s\S]*自动进入第四部分/);
  assert.match(contract, /保存失败[\s\S]*异常暂停/);
  assert.match(contract, /后续[\s\S]*再次有效[\s\S]*覆盖/);
});
