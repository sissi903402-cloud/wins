const REAL_PERSON_INSTRUCTION =
  '根据以下每个分镜分别给我生成对应的图片，其中涉及的角色人物形象外貌要参考网络资料。';
const DESCRIBED_RECONSTRUCTION_INSTRUCTION =
  '根据以下每个分镜分别给我生成对应的图片，其中涉及的角色人物形象要严格依据下方提示词中的角色档案保持一致；这是艺术化近似设计，不冒充真实复原。';
const RESTRICTED_SYMBOLIC_INSTRUCTION =
  '根据以下每个分镜分别生成对应图片。受限敏感人物不得生成可辨识正脸、仿真肖像或冒充档案原照；改用经审核允许的建筑、场景、物件、背影或群体关系表达，并保持庄重、克制、事实可核验。';
const MIXED_REFERENCE_INSTRUCTION =
  '根据以下每个分镜分别生成对应图片，并按逐角色标注执行：敏感人物和国家领导人不得生成可辨识正脸、仿真肖像或冒充档案原照；其他低风险角色可依据可靠公开资料或下方稳定角色档案，以自然正面或三分之二侧面出镜。无可靠照片时可使用明确标注的AI艺术化人物形象，但不得冒充真实复原。';
const GENERAL_INSTRUCTION =
  '根据以下每个分镜分别给我生成对应的图片。';

function resolveArchiveName({ topicTitle, copyKeywords }) {
  if (topicTitle != null && typeof topicTitle !== 'string') {
    throw new TypeError('topicTitle must be a string when provided.');
  }
  if (copyKeywords != null && typeof copyKeywords !== 'string') {
    throw new TypeError('copyKeywords must be a string when provided.');
  }

  const sourceName = topicTitle?.trim() || copyKeywords?.trim();
  if (!sourceName) {
    throw new TypeError('topicTitle is required; when no topic title exists, copyKeywords is required.');
  }

  return `${sourceName}.zip`;
}

function buildPart3Output({ realPersonStory, characterReferenceMode, topicTitle, copyKeywords, prompts }) {
  if (typeof realPersonStory !== 'boolean') {
    throw new TypeError('realPersonStory must be a boolean.');
  }
  const resolvedReferenceMode = characterReferenceMode
    ?? (realPersonStory ? 'public_sources' : 'none');
  if (!['public_sources', 'described_reconstruction', 'restricted_symbolic', 'mixed', 'none'].includes(resolvedReferenceMode)) {
    throw new TypeError('characterReferenceMode must be public_sources, described_reconstruction, restricted_symbolic, mixed, or none.');
  }
  if (resolvedReferenceMode === 'public_sources' && !realPersonStory) {
    throw new TypeError('characterReferenceMode public_sources requires realPersonStory true.');
  }
  if (resolvedReferenceMode === 'restricted_symbolic' && !realPersonStory) {
    throw new TypeError('characterReferenceMode restricted_symbolic requires realPersonStory true.');
  }
  if (resolvedReferenceMode === 'mixed' && !realPersonStory) {
    throw new TypeError('characterReferenceMode mixed requires realPersonStory true.');
  }
  if (typeof prompts !== 'string' || prompts.trim().length === 0) {
    throw new TypeError('prompts must be a non-empty string.');
  }
  const archiveName = resolveArchiveName({ topicTitle, copyKeywords });

  const instruction = resolvedReferenceMode === 'public_sources'
    ? REAL_PERSON_INSTRUCTION
    : resolvedReferenceMode === 'described_reconstruction'
      ? DESCRIBED_RECONSTRUCTION_INSTRUCTION
      : resolvedReferenceMode === 'restricted_symbolic'
        ? RESTRICTED_SYMBOLIC_INSTRUCTION
        : resolvedReferenceMode === 'mixed'
          ? MIXED_REFERENCE_INSTRUCTION
          : GENERAL_INSTRUCTION;
  const packagingInstruction = `先给我生成，最后将全部图片整合为压缩包，压缩包命名为“${archiveName}”。`;
  return `${instruction}${packagingInstruction}\n\n${prompts}`;
}

function readStdin() {
  return new Promise((resolve, reject) => {
    let input = '';
    process.stdin.setEncoding('utf8');
    process.stdin.on('data', (chunk) => { input += chunk; });
    process.stdin.on('end', () => resolve(input));
    process.stdin.on('error', reject);
  });
}

if (require.main === module) {
  readStdin()
    .then((input) => {
      const payload = JSON.parse(input);
      const output = buildPart3Output(payload);
      process.stdout.write(`${JSON.stringify({ output })}\n`);
    })
    .catch((error) => {
      process.stderr.write(`Part 3 output build failed: ${error.message}\n`);
      process.exitCode = 1;
    });
}

module.exports = { buildPart3Output };
