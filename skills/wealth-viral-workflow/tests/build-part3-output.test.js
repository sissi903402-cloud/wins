const assert = require('node:assert/strict');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const test = require('node:test');

const { buildPart3Output } = require('../scripts/build-part3-output');

const prompts = [
  '【分镜1】',
  '镜头标题：夜读',
  '图片提示词：烛光下的古代书斋。',
].join('\n');
const topic = '普通人第二收入';
const zipRequest = `图片全部生成后统一打包，压缩包必须命名为“${topic}.zip”。不得使用“图片合集”“未命名”、纯日期或随机编号等通用名称。`;

test('adds the real-person reference instruction once before all storyboard prompts', () => {
  const output = buildPart3Output({
    realPersonStory: true,
    topic,
    prompts,
  });

  const instruction =
    `根据以下每个分镜分别给我生成对应的图片，其中涉及的角色人物形象外貌要参考网络资料。${zipRequest}`;

  assert.equal(output, `${instruction}\n\n${prompts}`);
  assert.equal(output.split(instruction).length - 1, 1);
});

test('omits the real-person reference clause for fictional, generic-person, and non-person stories', () => {
  const output = buildPart3Output({
    realPersonStory: false,
    topic,
    prompts,
  });

  assert.equal(
    output,
    `根据以下每个分镜分别给我生成对应的图片。${zipRequest}\n\n${prompts}`,
  );
  assert.doesNotMatch(output, /人物形象外貌要参考网络资料/);
});

test('uses the locked character description when no public likeness is available', () => {
  const output = buildPart3Output({
    realPersonStory: true,
    characterReferenceMode: 'described_reconstruction',
    topic,
    prompts,
  });

  assert.equal(
    output,
    `根据以下每个分镜分别给我生成对应的图片，其中涉及的角色人物形象要严格依据下方提示词中的角色档案保持一致；这是艺术化近似设计，不冒充真实复原。${zipRequest}\n\n${prompts}`,
  );
  assert.doesNotMatch(output, /参考网络资料/);
});

test('uses non-likeness symbolic visuals for restricted sensitive people', () => {
  const output = buildPart3Output({
    realPersonStory: true,
    characterReferenceMode: 'restricted_symbolic',
    topic,
    prompts,
  });

  assert.equal(
    output,
    `根据以下每个分镜分别生成对应图片。受限敏感人物不得生成可辨识正脸、仿真肖像或冒充档案原照；改用经审核允许的建筑、场景、物件、背影或群体关系表达，并保持庄重、克制、事实可核验。${zipRequest}\n\n${prompts}`,
  );
  assert.doesNotMatch(output, /人物形象外貌要参考网络资料/);
});

test('keeps restricted people faceless without hiding low-risk characters in a mixed cast', () => {
  const output = buildPart3Output({
    realPersonStory: true,
    characterReferenceMode: 'mixed',
    topic,
    prompts,
  });

  assert.equal(
    output,
    `根据以下每个分镜分别生成对应图片，并按逐角色标注执行：敏感人物和国家领导人不得生成可辨识正脸、仿真肖像或冒充档案原照；其他低风险角色可依据可靠公开资料或下方稳定角色档案，以自然正面或三分之二侧面出镜。无可靠照片时可使用明确标注的AI艺术化人物形象，但不得冒充真实复原。${zipRequest}\n\n${prompts}`,
  );
});

test('requires a real-person story for restricted symbolic mode', () => {
  assert.throws(() => buildPart3Output({
    realPersonStory: false,
    characterReferenceMode: 'restricted_symbolic',
    topic,
    prompts,
  }), /restricted_symbolic requires realPersonStory true/);
});

test('requires a real-person story for mixed mode', () => {
  assert.throws(() => buildPart3Output({
    realPersonStory: false,
    characterReferenceMode: 'mixed',
    topic,
    prompts,
  }), /mixed requires realPersonStory true/);
});

test('rejects unsupported character reference modes instead of silently choosing one', () => {
  assert.throws(() => buildPart3Output({
    realPersonStory: true,
    characterReferenceMode: 'hide-the-face',
    topic,
    prompts,
  }), /characterReferenceMode/);
});

test('uses the confirmed topic and sanitizes invalid filename characters', () => {
  const output = buildPart3Output({
    realPersonStory: false,
    topic: '普通人：第二收入/起步？ ',
    prompts,
  });

  assert.match(output, /压缩包必须命名为“普通人 第二收入 起步\.zip”/);
});

test('falls back to copy keywords when the topic is missing or generic', () => {
  const output = buildPart3Output({
    realPersonStory: false,
    topic: '图片合集',
    copy: '很多人不知道，普通人建立第二收入，关键不是辞职，而是先积累可重复交付的能力。',
    prompts,
  });

  assert.match(output, /压缩包必须命名为“普通人建立第二收入\.zip”/);
});

test('skips question hooks, opener colons, and leading ellipses when deriving copy keywords', () => {
  const questionHook = buildPart3Output({
    realPersonStory: false,
    copy: '你敢相信吗？……普通人建立第二收入，关键在于积累可重复交付的能力。',
    prompts,
  });
  const colonHook = buildPart3Output({
    realPersonStory: false,
    copy: '很多人不知道：普通人建立第二收入，关键在于积累可重复交付的能力。',
    prompts,
  });

  assert.match(questionHook, /压缩包必须命名为“普通人建立第二收入\.zip”/);
  assert.match(colonHook, /压缩包必须命名为“普通人建立第二收入\.zip”/);
});

test('falls back from localized dates and generated identifiers', () => {
  const copy = '普通人建立第二收入，关键在于积累可重复交付的能力。';
  for (const invalidTopic of [
    '2026年12月05日',
    '550e8400-e29b-41d4-a716-446655440000',
    '6f1ed002ab5595859014ebf0951522d9',
  ]) {
    const output = buildPart3Output({
      realPersonStory: false,
      topic: invalidTopic,
      copy,
      prompts,
    });
    assert.match(output, /压缩包必须命名为“普通人建立第二收入\.zip”/);
  }
});

test('falls back from Windows reserved device names', () => {
  const copy = '普通人建立第二收入，关键在于积累可重复交付的能力。';
  for (const invalidTopic of ['CON', 'nul', 'COM1']) {
    const output = buildPart3Output({
      realPersonStory: false,
      topic: invalidTopic,
      copy,
      prompts,
    });
    assert.match(output, /压缩包必须命名为“普通人建立第二收入\.zip”/);
  }
});

test('rejects the build when neither a usable topic nor copy keywords exist', () => {
  assert.throws(() => buildPart3Output({
    realPersonStory: false,
    topic: '未命名',
    copy: '！！！',
    prompts,
  }), /topic or copy must provide a usable ZIP filename/);
});

test('CLI returns the composed third-part text with the exact ZIP filename', () => {
  const script = path.join(__dirname, '..', 'scripts', 'build-part3-output.js');
  const result = spawnSync(process.execPath, [script], {
    input: JSON.stringify({ realPersonStory: false, topic, prompts }),
    encoding: 'utf8',
  });

  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(JSON.parse(result.stdout), {
    output:
      `根据以下每个分镜分别给我生成对应的图片。${zipRequest}\n\n${prompts}`,
  });
});
