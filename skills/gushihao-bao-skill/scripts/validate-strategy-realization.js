const REQUIRED_IDS = [
  'topic',
  'hook',
  'information_structure',
  'pacing',
  'emotion',
  'tone',
  'interaction',
  'ending',
  'must_keep',
  'forbidden',
];
const ABSENCE_IDS = new Set(['interaction', 'forbidden']);
const SEQUENCE_IDS = new Set(['information_structure', 'pacing', 'emotion', 'tone']);

function nonEmptyString(value) {
  return typeof value === 'string' && value.trim().length > 0;
}

function validateStrategyRealization(payload) {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    throw new TypeError('payload must be an object');
  }
  if (!nonEmptyString(payload.copy)) throw new TypeError('copy must be non-empty');
  if (!Number.isInteger(payload.copyRevision) || payload.copyRevision < 1) throw new TypeError('copyRevision must be a positive integer');
  if (!nonEmptyString(payload.strategyRevision)) throw new TypeError('strategyRevision must be non-empty');
  if (!nonEmptyString(payload.selectedStrategyId)) throw new TypeError('selectedStrategyId must be non-empty');
  if (!Array.isArray(payload.storyProgressionBeatIds) || payload.storyProgressionBeatIds.length === 0 || payload.storyProgressionBeatIds.some((id) => !nonEmptyString(id))) {
    throw new TypeError('storyProgressionBeatIds must be a non-empty string array');
  }
  const knownBeatIds = new Set(payload.storyProgressionBeatIds);
  if (!Array.isArray(payload.dimensions)) {
    throw new TypeError('dimensions must be an array');
  }

  const byId = new Map();
  for (const dimension of payload.dimensions) {
    if (!dimension || typeof dimension !== 'object' || Array.isArray(dimension)) {
      throw new TypeError('each dimension must be an object');
    }
    if (!nonEmptyString(dimension.id)) {
      throw new TypeError('dimension id must be non-empty');
    }
    if (byId.has(dimension.id)) {
      throw new TypeError(`duplicate dimension: ${dimension.id}`);
    }
    byId.set(dimension.id, dimension);
  }

  for (const id of REQUIRED_IDS) {
    if (!byId.has(id)) {
      throw new TypeError(`missing required dimension: ${id}`);
    }
    const dimension = byId.get(id);
    if (!nonEmptyString(dimension.requirement)) {
      throw new TypeError(`${id} requirement must be non-empty`);
    }
    if (dimension.status !== 'PASS') {
      throw new TypeError(`${id} status must be PASS`);
    }
    if (!nonEmptyString(dimension.actualFunction)) throw new TypeError(`${id} actualFunction must be non-empty`);
    if (!Array.isArray(dimension.linkedStoryBeatIds) || dimension.linkedStoryBeatIds.some((beatId) => !knownBeatIds.has(beatId))) {
      throw new TypeError(`${id} linkedStoryBeatIds must use current story beats`);
    }
    if (ABSENCE_IDS.has(id)) {
      if (dimension.verificationMode !== 'absence') throw new TypeError(`${id} must use absence verification`);
      if (!Array.isArray(dimension.prohibitedMatches) || dimension.prohibitedMatches.length !== 0) throw new TypeError(`${id} prohibitedMatches must be empty`);
      continue;
    }
    if (dimension.verificationMode !== 'presence') throw new TypeError(`${id} must use presence verification`);
    for (const field of ['mechanism', 'audienceBefore', 'audienceAfter']) if (!nonEmptyString(dimension[field])) throw new TypeError(`${id} ${field} must be non-empty`);
    if (dimension.audienceBefore.trim() === dimension.audienceAfter.trim()) throw new TypeError(`${id} audience state must change from before to after`);
    if (dimension.linkedStoryBeatIds.length === 0) throw new TypeError(`${id} must link current story beats`);
    const minimumSpans = SEQUENCE_IDS.has(id) ? 2 : 1;
    if (!Array.isArray(dimension.evidenceSpans) || dimension.evidenceSpans.length < minimumSpans) throw new TypeError(`${id} evidenceSpans must contain at least ${minimumSpans} current-copy span(s)`);
    dimension.evidenceSpans.forEach((span, index) => {
      if (!span || typeof span !== 'object' || !nonEmptyString(span.quote)) throw new TypeError(`${id} evidence span ${index + 1} is invalid`);
      if (!Number.isInteger(span.start) || !Number.isInteger(span.end) || span.start < 0 || span.end <= span.start || span.end > payload.copy.length) throw new TypeError(`${id} evidence span offsets are invalid`);
      if (payload.copy.slice(span.start, span.end) !== span.quote) throw new TypeError(`${id} evidence span must match the current copy offsets`);
    });
  }

  return { ok: true, checked: REQUIRED_IDS.length };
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
      const result = validateStrategyRealization(JSON.parse(input));
      process.stdout.write(`${JSON.stringify(result)}\n`);
    })
    .catch((error) => {
      process.stderr.write(`Strategy realization validation failed: ${error.message}\n`);
      process.exitCode = 1;
    });
}

module.exports = { REQUIRED_IDS, validateStrategyRealization };
