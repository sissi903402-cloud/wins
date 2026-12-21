function cleanSource(text) {
  if (typeof text !== 'string') {
    throw new TypeError('source must be a string');
  }

  return text.replace(/\r\n|\r|\n|\\r\\n|\\r|\\n/g, '');
}

function isWellFormedUnicode(text) {
  for (const character of text) {
    const codeUnit = character.charCodeAt(0);
    if (character.length === 1 && codeUnit >= 0xD800 && codeUnit <= 0xDFFF) {
      return false;
    }
  }
  return true;
}

// Advisory only. A short dramatic beat can merit its own image.
function reviewDensity(lengths, units) {
  const total = lengths.reduce((a, b) => a + b, 0);
  const min = Math.max(10, Math.ceil(total / 65));
  const max = Math.max(min, Math.round(total / 45));
  const adjacent = [];
  for (let i = 1; i < lengths.length; i++) {
    const shortPair = lengths[i - 1] < 45 && lengths[i] < 45 && lengths[i - 1] + lengths[i] <= 65;
    const subject = units?.[i]?.primarySubject;
    const sameSubject = Boolean(subject && subject === units[i - 1]?.primarySubject);
    if (shortPair || sameSubject) adjacent.push({ shots: [i, i + 1], shortPair, sameSubject });
  }
  return { mode: 'balanced', referenceShots: [min, max], reviewHighCount: lengths.length > max,
    imagesBeforeSubstitution: lengths.length, adjacent };
}

function validateShots(source, shots, options = {}) {
  if (typeof source !== 'string') {
    throw new TypeError('source must be a string');
  }
  if (!Array.isArray(shots)) {
    throw new TypeError('shots must be an array');
  }

  const minShots = options.minShots === undefined ? 10 : options.minShots;
  const cleanedSource = cleanSource(source);
  const errors = [];
  const warnings = [];
  const narrations = [];
  const lengths = [];

  if (!isWellFormedUnicode(cleanedSource)) {
    errors.push({ code: 'INVALID_SOURCE_UNICODE' });
  }

  if (shots.length < minShots) {
    errors.push({ code: 'MIN_SHOTS', actual: shots.length, minShots });
  }

  shots.forEach((shot, index) => {
    const narration = shot && shot.narration;
    const number = shot && shot.number;

    if (typeof narration !== 'string') {
      errors.push({ code: 'INVALID_NARRATION', index, number, actualType: typeof narration });
      narrations.push('');
      lengths.push(0);
      return;
    }

    narrations.push(narration);
    lengths.push(narration.length);
    if (!isWellFormedUnicode(narration)) {
      errors.push({ code: 'INVALID_NARRATION_UNICODE', index, number });
    }
    if (narration.length === 0) {
      errors.push({ code: 'EMPTY_NARRATION', index, number });
    }
  });

  const concatenated = narrations.join('');
  const averageLength = lengths.length === 0
    ? 0
    : lengths.reduce((total, length) => total + length, 0) / lengths.length;

  if (concatenated !== cleanedSource) {
    errors.push({ code: 'MISMATCH', expected: cleanedSource, actual: concatenated });
  }

  if (averageLength > 0) {
    const lowerBound = averageLength * 0.6;
    const upperBound = averageLength * 1.4;
    lengths.forEach((length, index) => {
      if (length > 0 && (length < lowerBound || length > upperBound)) {
        const shot = shots[index];
        warnings.push({
          code: 'BALANCE',
          index,
          number: shot && shot.number,
          length,
          averageLength,
          lowerBound,
          upperBound,
        });
      }
    });
  }

  return {
    valid: errors.length === 0,
    ...(options.reviewDensity ? { densityReview: reviewDensity(lengths, options.narrativeUnitDecisions) } : {}),
    cleanedSource,
    shotCount: shots.length,
    concatenated,
    errors,
    warnings,
    lengths,
    averageLength,
  };
}

function runCli() {
  const input = JSON.parse(require('node:fs').readFileSync(0, 'utf8'));
  if (!input || typeof input !== 'object' || Array.isArray(input)
    || typeof input.source !== 'string' || !Array.isArray(input.shots)) {
    throw new TypeError('input must be an object with a string source and an array of shots');
  }
  input.shots.forEach((shot, index) => {
    const position = index + 1;
    if (!shot || typeof shot !== 'object' || Array.isArray(shot)) {
      throw new TypeError(`shot ${position} must be an object`);
    }
    if (typeof shot.number !== 'number' && typeof shot.number !== 'string') {
      throw new TypeError(`shot ${position} number must be a number or string`);
    }
    if (typeof shot.title !== 'string') {
      throw new TypeError(`shot ${position} title must be a string`);
    }
    if (typeof shot.narration !== 'string') {
      throw new TypeError(`shot ${position} narration must be a string`);
    }
  });

  const result = validateShots(input.source, input.shots, { reviewDensity: input.reviewDensity === true || Array.isArray(input.narrativeUnitDecisions), narrativeUnitDecisions: input.narrativeUnitDecisions });
  process.stdout.write(`${JSON.stringify(result)}\n`);
  if (!result.valid) {
    process.exitCode = 1;
  }
}

if (require.main === module) {
  try {
    runCli();
  } catch (error) {
    process.stderr.write(`Invalid shot validation input: ${error.message}\n`);
    process.exitCode = 1;
  }
}

module.exports = { cleanSource, validateShots };

