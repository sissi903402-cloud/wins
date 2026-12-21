function nonEmptyString(value) {
  return typeof value === 'string' && value.trim().length > 0;
}

function validateCoverTextOptions(payload) {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    throw new TypeError('payload must be an object');
  }
  if (!nonEmptyString(payload.subjectLabel)) {
    throw new TypeError('subjectLabel must be a non-empty string');
  }
  if (!Array.isArray(payload.options) || payload.options.length !== 10) {
    throw new TypeError('options must contain exactly 10 items');
  }

  const subjectLabel = payload.subjectLabel.trim();
  const ids = new Set();
  const combinations = new Set();

  for (const option of payload.options) {
    if (!option || typeof option !== 'object' || Array.isArray(option)) {
      throw new TypeError('each option must be an object');
    }
    const displayId = nonEmptyString(option.id) ? option.id.trim() : '(missing)';
    if (!nonEmptyString(option.id)) {
      throw new TypeError('option id must be non-empty');
    }
    if (ids.has(displayId)) {
      throw new TypeError(`duplicate option id: ${displayId}`);
    }
    ids.add(displayId);

    if (!nonEmptyString(option.headline)) {
      throw new TypeError(`option ${displayId} headline must be non-empty`);
    }
    if (!option.headline.includes(subjectLabel)) {
      throw new TypeError(`option ${displayId} headline must include subjectLabel: ${subjectLabel}`);
    }
    if (!nonEmptyString(option.suspense)) {
      throw new TypeError(`option ${displayId} suspense must be non-empty`);
    }

    const combination = `${option.headline.trim()}\u0000${option.suspense.trim()}`;
    if (combinations.has(combination)) {
      throw new TypeError(`duplicate cover option: ${displayId}`);
    }
    combinations.add(combination);
  }

  return { ok: true, count: payload.options.length };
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
      const result = validateCoverTextOptions(JSON.parse(input));
      process.stdout.write(`${JSON.stringify(result)}\n`);
    })
    .catch((error) => {
      process.stderr.write(`Cover text option validation failed: ${error.message}\n`);
      process.exitCode = 1;
    });
}

module.exports = { validateCoverTextOptions };
