const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const test = require('node:test');

const { buildPart3Output } = require('../scripts/build-part3-output');

const prompts = [
  '【分镜1】',
  '镜头标题：夜读',
  '图片提示词：烛光下的古代书斋。',
].join('\n');
const topicTitle = '夜读';

test('adds the real-person reference instruction once before all storyboard prompts', () => {
  const output = buildPart3Output({
    realPersonStory: true,
    topicTitle,
    prompts,
  });

  const instruction =
    '根据以下每个分镜分别给我生成对应的图片，其中涉及的角色人物形象外貌要参考网络资料。先给我生成，最后将全部图片整合为压缩包，压缩包命名为“夜读.zip”。';

  assert.equal(output, `${instruction}\n\n${prompts}`);
  assert.equal(output.split(instruction).length - 1, 1);
});

test('omits the real-person reference clause for fictional, generic-person, and non-person stories', () => {
  const output = buildPart3Output({
    realPersonStory: false,
    topicTitle,
    prompts,
  });

  assert.equal(
    output,
    `根据以下每个分镜分别给我生成对应的图片。先给我生成，最后将全部图片整合为压缩包，压缩包命名为“夜读.zip”。\n\n${prompts}`,
  );
  assert.doesNotMatch(output, /人物形象外貌要参考网络资料/);
});

test('uses the locked character description when no public likeness is available', () => {
  const output = buildPart3Output({
    realPersonStory: true,
    characterReferenceMode: 'described_reconstruction',
    topicTitle,
    prompts,
  });

  assert.equal(
    output,
    `根据以下每个分镜分别给我生成对应的图片，其中涉及的角色人物形象要严格依据下方提示词中的角色档案保持一致；这是艺术化近似设计，不冒充真实复原。先给我生成，最后将全部图片整合为压缩包，压缩包命名为“夜读.zip”。\n\n${prompts}`,
  );
  assert.doesNotMatch(output, /参考网络资料/);
});

test('uses non-likeness symbolic visuals for restricted sensitive people', () => {
  const output = buildPart3Output({
    realPersonStory: true,
    characterReferenceMode: 'restricted_symbolic',
    topicTitle,
    prompts,
  });

  assert.equal(
    output,
    `根据以下每个分镜分别生成对应图片。受限敏感人物不得生成可辨识正脸、仿真肖像或冒充档案原照；改用经审核允许的建筑、场景、物件、背影或群体关系表达，并保持庄重、克制、事实可核验。先给我生成，最后将全部图片整合为压缩包，压缩包命名为“夜读.zip”。\n\n${prompts}`,
  );
  assert.doesNotMatch(output, /人物形象外貌要参考网络资料/);
});

test('keeps restricted people faceless without hiding low-risk characters in a mixed cast', () => {
  const output = buildPart3Output({
    realPersonStory: true,
    characterReferenceMode: 'mixed',
    topicTitle,
    prompts,
  });

  assert.equal(
    output,
    `根据以下每个分镜分别生成对应图片，并按逐角色标注执行：敏感人物和国家领导人不得生成可辨识正脸、仿真肖像或冒充档案原照；其他低风险角色可依据可靠公开资料或下方稳定角色档案，以自然正面或三分之二侧面出镜。无可靠照片时可使用明确标注的AI艺术化人物形象，但不得冒充真实复原。先给我生成，最后将全部图片整合为压缩包，压缩包命名为“夜读.zip”。\n\n${prompts}`,
  );
});

test('requires a real-person story for restricted symbolic mode', () => {
  assert.throws(() => buildPart3Output({
    realPersonStory: false,
    characterReferenceMode: 'restricted_symbolic',
    topicTitle,
    prompts,
  }), /restricted_symbolic requires realPersonStory true/);
});

test('requires a real-person story for mixed mode', () => {
  assert.throws(() => buildPart3Output({
    realPersonStory: false,
    characterReferenceMode: 'mixed',
    topicTitle,
    prompts,
  }), /mixed requires realPersonStory true/);
});

test('rejects unsupported character reference modes instead of silently choosing one', () => {
  assert.throws(() => buildPart3Output({
    realPersonStory: true,
    characterReferenceMode: 'hide-the-face',
    topicTitle,
    prompts,
  }), /characterReferenceMode/);
});

test('CLI returns the composed third-part text for the workflow to review and export', () => {
  const script = path.join(__dirname, '..', 'scripts', 'build-part3-output.js');
  const result = spawnSync(process.execPath, [script], {
    input: JSON.stringify({ realPersonStory: false, topicTitle, prompts }),
    encoding: 'utf8',
  });

  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(JSON.parse(result.stdout), {
    output:
      `根据以下每个分镜分别给我生成对应的图片。先给我生成，最后将全部图片整合为压缩包，压缩包命名为“夜读.zip”。\n\n${prompts}`,
  });
});

test('names the image archive after the selected topic title', () => {
  const output = buildPart3Output({
    realPersonStory: false,
    topicTitle: '一封迟到七十年的家书',
    copyKeywords: '家书与等待',
    prompts,
  });

  assert.match(output, /压缩包命名为“一封迟到七十年的家书\.zip”/);
  assert.doesNotMatch(output, /家书与等待\.zip/);
});

test('falls back to copy keywords when no topic title exists', () => {
  const output = buildPart3Output({
    realPersonStory: false,
    copyKeywords: '雪山送粮',
    prompts,
  });

  assert.match(output, /压缩包命名为“雪山送粮\.zip”/);
});

test('rejects an unnamed archive when both topic title and copy keywords are missing', () => {
  assert.throws(() => buildPart3Output({
    realPersonStory: false,
    prompts,
  }), /topicTitle.*copyKeywords/);
});

test('documents topic-first archive naming with a copy-keyword fallback', () => {
  const skill = fs.readFileSync(path.join(__dirname, '..', 'SKILL.md'), 'utf8');
  const contract = fs.readFileSync(path.join(__dirname, '..', 'references', 'output-contract.md'), 'utf8');

  for (const text of [skill, contract]) {
    assert.match(text, /压缩包[\s\S]*选题(?:标题|名称)[\s\S]*优先/);
    assert.match(text, /缺少[\s\S]*主题[\s\S]*文案[\s\S]*关键词/);
  }
});
