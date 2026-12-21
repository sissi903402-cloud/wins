const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const root = path.resolve(__dirname, '..');

function read(relativePath) {
  return fs.readFileSync(path.join(root, relativePath), 'utf8');
}

test('automatically prepares character references before generating part 3 prompts', () => {
  const skill = read(path.join('references', 'part3-visual-composition.md'));

  assert.match(skill, /没有上传角色参考图[\s\S]*不询问/);
  assert.match(skill, /历史人物、名人或公众人物[\s\S]*自动联网[\s\S]*公开形象/);
  assert.match(skill, /没有可靠或年龄阶段匹配的公开形象[\s\S]*AI艺术化人物形象/);
  assert.match(skill, /低风险普通、虚构或合成人物[\s\S]*文字描述[\s\S]*角色档案/);
});

test('passes the resolved reference mode into the visual sub-skill and output builder', () => {
  const skill = read(path.join('references', 'part3-visual-composition.md'));
  const contract = read(path.join('references', 'output-contract.md'));

  assert.match(skill, /reference_mode/);
  assert.match(skill, /public_sources[\s\S]*described_reconstruction/);
  assert.match(contract, /characterReferenceMode/);
  assert.match(contract, /described_reconstruction/);
});

test('requires an identifying face shot and rejects an all-hidden storyboard prompt set', () => {
  const skill = read(path.join('references', 'part3-visual-composition.md'));

  assert.match(skill, /每个低风险主要角色[\s\S]*正面[\s\S]*三分之二侧面/);
  assert.match(skill, /整套[\s\S]*背影[\s\S]*局部特写[\s\S]*不露脸[\s\S]*重新生成/);
});

test('classifies face visibility per character instead of blanketing a sensitive story', () => {
  const skill = read(path.join('references', 'part3-visual-composition.md'));
  const screening = read(path.join('references', 'sensitive-topic-screening.md'));
  const composition = read(path.join('references', 'part3-visual-composition.md'));
  const contract = read(path.join('references', 'output-contract.md'));

  for (const text of [skill, composition]) {
    assert.match(text, /逐角色/);
    assert.match(text, /国家领导人[\s\S]*不(?:得|出现)[\s\S]*正脸/);
    assert.match(text, /低风险[\s\S]*(?:自然正面|三分之二侧面)/);
    assert.match(text, /AI艺术化人物形象/);
  }
  assert.match(screening, /受限敏感人物[\s\S]*restricted_symbolic/);
  assert.match(contract, /characterReferenceMode[\s\S]*mixed/);
});

test('requires a clear early face shot for low-risk leads in character-led stories', () => {
  const composition = read(path.join('references', 'part3-visual-composition.md'));

  assert.match(composition, /人物故事类[\s\S]*低风险主要角色[\s\S]*叙事前段[\s\S]*自然正面或三分之二侧面/);
  assert.match(composition, /混合场景[\s\S]*不得[\s\S]*整组人物[\s\S]*不露脸/);
});
