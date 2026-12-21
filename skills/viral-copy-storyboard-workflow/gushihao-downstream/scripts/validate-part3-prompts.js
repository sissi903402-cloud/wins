const ASIAN_FACE_RULE = '人物均为亚洲人面孔，不得出现西方人面孔或欧美五官。';
const CHARACTER_NEGATIVE_PROMPT = '生成的角色不要出现以下表现：劣质，低分辨率，画质模糊，人体结构畸变，解剖错误，肢体残缺，多余肢体，多余手指，缺少手指，手指粘连，手部扭曲变形，五官扭曲，斗鸡眼，大小眼，表情诡异，面部变形，比例失调，反关节，僵硬姿态，噪点，水印，文字，签名。';
const NO_TEXT_RULE = '画面中不要出现任何文字。';

function nonEmptyString(value) {
  return typeof value === 'string' && value.trim().length > 0;
}

function normalizedNumber(value) {
  if (typeof value !== 'string' && typeof value !== 'number') {
    throw new TypeError('shot number must be a string or number');
  }
  const normalized = String(value).trim();
  if (normalized.length === 0) {
    throw new TypeError('shot number must be non-empty');
  }
  return normalized;
}

function validatePart3Prompts(payload) {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    throw new TypeError('payload must be an object');
  }
  if (!Array.isArray(payload.shots) || payload.shots.length === 0) {
    throw new TypeError('shots must be a non-empty array');
  }
  if (!Array.isArray(payload.prompts)) {
    throw new TypeError('prompts must be an array');
  }
  if (payload.prompts.length !== payload.shots.length) {
    throw new TypeError('prompt count must equal shot count');
  }

  const rendered = [];
  const numbers = new Set();

  for (let index = 0; index < payload.shots.length; index += 1) {
    const shot = payload.shots[index];
    const prompt = payload.prompts[index];
    if (!shot || typeof shot !== 'object' || Array.isArray(shot)) {
      throw new TypeError(`shot at position ${index + 1} must be an object`);
    }
    if (!prompt || typeof prompt !== 'object' || Array.isArray(prompt)) {
      throw new TypeError(`prompt at position ${index + 1} must be an object`);
    }

    const shotNumber = normalizedNumber(shot.number);
    const promptNumber = normalizedNumber(prompt.number);
    if (numbers.has(shotNumber)) {
      throw new TypeError(`duplicate shot number: ${shotNumber}`);
    }
    numbers.add(shotNumber);
    if (promptNumber !== shotNumber) {
      throw new TypeError(`position ${index + 1} number must equal shot number ${shotNumber}`);
    }

    if (typeof shot.title !== 'string' || typeof prompt.title !== 'string') {
      throw new TypeError(`shot ${shotNumber} title must be a string`);
    }
    if (prompt.title !== shot.title) {
      throw new TypeError(`shot ${shotNumber} title must match the original title`);
    }
    if (!nonEmptyString(prompt.imagePrompt)) {
      throw new TypeError(`shot ${shotNumber} imagePrompt must be non-empty`);
    }
    if (prompt.imagePrompt.includes('同上')) {
      throw new TypeError(`shot ${shotNumber} imagePrompt must not use 同上`);
    }
    if (typeof prompt.hasPeople !== 'boolean') {
      throw new TypeError(`shot ${shotNumber} hasPeople must be a boolean`);
    }
    if (typeof prompt.verifiedNonAsianIdentity !== 'boolean') {
      throw new TypeError(`shot ${shotNumber} verifiedNonAsianIdentity must be a boolean`);
    }

    if (prompt.hasPeople && prompt.verifiedNonAsianIdentity) {
      if (!nonEmptyString(prompt.identityEvidence)) {
        throw new TypeError(`shot ${shotNumber} identityEvidence must be non-empty`);
      }
      if (prompt.imagePrompt.includes(ASIAN_FACE_RULE)) {
        throw new TypeError(`shot ${shotNumber} must not combine a non-Asian identity exception with the Asian-face rule`);
      }
    } else if (prompt.hasPeople && !prompt.imagePrompt.includes(ASIAN_FACE_RULE)) {
      throw new TypeError(`shot ${shotNumber} must include the Asian-face rule`);
    }
    if (prompt.hasPeople && !prompt.imagePrompt.includes(CHARACTER_NEGATIVE_PROMPT)) {
      throw new TypeError(`shot ${shotNumber} must include the fixed character negative prompt`);
    }
    if (!prompt.imagePrompt.includes(NO_TEXT_RULE)) {
      throw new TypeError(`shot ${shotNumber} must include the no-text rule`);
    }

    const lines = [`【分镜${shotNumber}】`];
    if (shot.title.length > 0) {
      lines.push(`镜头标题：${shot.title}`);
    }
    lines.push(`图片提示词：${prompt.imagePrompt.trim()}`);
    rendered.push(lines.join('\n'));
  }

  return {
    ok: true,
    count: payload.prompts.length,
    output: rendered.join('\n\n'),
  };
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
      const result = validatePart3Prompts(JSON.parse(input));
      process.stdout.write(`${JSON.stringify(result)}\n`);
    })
    .catch((error) => {
      process.stderr.write(`Part 3 prompt validation failed: ${error.message}\n`);
      process.exitCode = 1;
    });
}

module.exports = {
  ASIAN_FACE_RULE,
  CHARACTER_NEGATIVE_PROMPT,
  NO_TEXT_RULE,
  validatePart3Prompts,
};
