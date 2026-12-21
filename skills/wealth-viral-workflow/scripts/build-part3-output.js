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

const GENERIC_ZIP_NAMES = new Set([
  '图片',
  '图片合集',
  '合集',
  '未命名',
  '未命名图片',
]);
const GENERIC_COPY_OPENERS = new Set([
  '很多人不知道',
  '你知道吗',
  '我告诉你',
  '请记住',
  '说一个扎心的事实',
]);

function sanitizeZipBase(value) {
  if (typeof value !== 'string') return '';
  return value
    .replace(/\.zip$/iu, '')
    .replace(/[\\/:：*?？"“”<>|]+/gu, ' ')
    .replace(/[\u0000-\u001f]/gu, ' ')
    .replace(/^[\s.…·—-]+/gu, '')
    .replace(/\s+/gu, ' ')
    .replace(/[.。\s]+$/gu, '')
    .trim();
}

function isUsableZipBase(value) {
  if (!value || GENERIC_ZIP_NAMES.has(value)) return false;
  if (/^(?:con|prn|aux|nul|com[1-9]|lpt[1-9])$/iu.test(value)) return false;
  if (/^\d+$/u.test(value)) return false;
  if (/^\d{4}[\s._-]?\d{1,2}(?:[\s._-]?\d{1,2})?$/u.test(value)) return false;
  if (/^\d{4}年\d{1,2}月(?:\d{1,2}日)?$/u.test(value)) return false;
  if (/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/iu.test(value)) return false;
  if (/^[0-9a-f]{16,}$/iu.test(value)) return false;
  return /[\p{Script=Han}\p{L}]/u.test(value);
}

function deriveCopyKeywords(copy) {
  if (typeof copy !== 'string') return '';
  const segments = copy
    .replace(/[#*_`【】\[\]]/gu, ' ')
    .split(/[，。！？；：,.!?;:\r\n]+/u)
    .map((segment) => sanitizeZipBase(segment))
    .filter(Boolean);

  for (const segment of segments) {
    if (GENERIC_COPY_OPENERS.has(segment)) continue;
    if (segment.length <= 12 && /(?:吗|么|呢)$|相信|知道|想到|发现|敢信|听说/u.test(segment)) continue;
    const withoutOpener = sanitizeZipBase(
      segment.replace(/^(?:很多人以为|很多人觉得|其实|真正重要的是|这篇文案讲的是)/u, ''),
    );
    const candidate = sanitizeZipBase(withoutOpener.slice(0, 18));
    if (isUsableZipBase(candidate)) return candidate;
  }
  return '';
}

function resolveZipFilename({ topic, copy }) {
  const preferred = sanitizeZipBase(topic);
  const base = isUsableZipBase(preferred) ? preferred : deriveCopyKeywords(copy);
  if (!isUsableZipBase(base)) {
    throw new TypeError('topic or copy must provide a usable ZIP filename.');
  }
  return `${base}.zip`;
}

function buildPart3Output({ realPersonStory, characterReferenceMode, prompts, topic, copy }) {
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

  const instruction = resolvedReferenceMode === 'public_sources'
    ? REAL_PERSON_INSTRUCTION
    : resolvedReferenceMode === 'described_reconstruction'
      ? DESCRIBED_RECONSTRUCTION_INSTRUCTION
      : resolvedReferenceMode === 'restricted_symbolic'
        ? RESTRICTED_SYMBOLIC_INSTRUCTION
        : resolvedReferenceMode === 'mixed'
          ? MIXED_REFERENCE_INSTRUCTION
          : GENERAL_INSTRUCTION;
  const zipFilename = resolveZipFilename({ topic, copy });
  const zipRequest = `图片全部生成后统一打包，压缩包必须命名为“${zipFilename}”。不得使用“图片合集”“未命名”、纯日期或随机编号等通用名称。`;
  return `${instruction}${zipRequest}\n\n${prompts}`;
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

module.exports = { buildPart3Output, deriveCopyKeywords, resolveZipFilename, sanitizeZipBase };
