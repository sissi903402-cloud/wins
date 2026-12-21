const { validateViralFactorBrief } = require('./validate-viral-factor-brief');

const GENERIC_EVIDENCE = /^(?:已体现|符合要求|已落实|符合策略|已完成)$/;

function nonEmptyString(value) {
  return typeof value === 'string' && value.trim().length > 0;
}

function assertObject(value, label) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new TypeError(`${label} must be an object`);
  }
}

function assertEmptyArray(value, label) {
  if (!Array.isArray(value)) {
    throw new TypeError(`${label} must be an array`);
  }
  if (value.length !== 0) {
    throw new TypeError(`${label} must be empty`);
  }
}

function validateRevisionSet(payload) {
  for (const field of ['sourceRevision', 'briefRevision', 'draftRevision']) {
    if (!nonEmptyString(payload[field])) {
      throw new TypeError(`${field} must be non-empty`);
    }
  }

  if (payload.transferBrief.sourceRevision !== payload.sourceRevision) {
    throw new TypeError('sourceRevision mismatch');
  }
  if (payload.transferBrief.briefRevision !== payload.briefRevision) {
    throw new TypeError('briefRevision mismatch');
  }

  for (const record of [payload.beatMap, payload.realization]) {
    if (record.sourceRevision !== payload.sourceRevision) {
      throw new TypeError('sourceRevision mismatch');
    }
    if (record.briefRevision !== payload.briefRevision) {
      throw new TypeError('briefRevision mismatch');
    }
    if (record.draftRevision !== payload.draftRevision) {
      throw new TypeError('draftRevision mismatch');
    }
  }
}

function indexUniqueRecords(records, idField, label) {
  if (!Array.isArray(records)) {
    throw new TypeError(`${label} must be an array`);
  }
  const indexed = new Map();
  for (const record of records) {
    assertObject(record, `each ${label} record`);
    if (!nonEmptyString(record[idField])) {
      throw new TypeError(`${label} ${idField} must be non-empty`);
    }
    if (indexed.has(record[idField])) {
      throw new TypeError(`duplicate ${label} for factor: ${record[idField]}`);
    }
    indexed.set(record[idField], record);
  }
  return indexed;
}

function validateViralFactorRealization(payload) {
  assertObject(payload, 'payload');
  assertObject(payload.transferBrief, 'transferBrief');
  assertObject(payload.beatMap, 'beatMap');
  assertObject(payload.realization, 'realization');
  if (!nonEmptyString(payload.narration)) {
    throw new TypeError('narration must be non-empty');
  }

  validateViralFactorBrief(payload.transferBrief);
  validateRevisionSet(payload);
  assertEmptyArray(payload.forbiddenMatches, 'forbiddenMatches');
  assertEmptyArray(payload.copiedSequences, 'copiedSequences');
  assertEmptyArray(payload.unverifiedFactDependencies, 'unverifiedFactDependencies');

  const knownFactorIds = new Set(payload.transferBrief.factors.map(({ factorId }) => factorId));
  const coreFactors = payload.transferBrief.factors.filter(({ transferLevel }) => transferLevel === 'core_required');
  const forbiddenFactors = payload.transferBrief.factors.filter(({ transferLevel }) => transferLevel === 'forbidden');
  if (!Array.isArray(payload.storyProgressionBeatIds) || payload.storyProgressionBeatIds.length === 0 || payload.storyProgressionBeatIds.some((id) => !nonEmptyString(id))) {
    throw new TypeError('storyProgressionBeatIds must be a non-empty string array');
  }
  const storyBeatIds = new Set(payload.storyProgressionBeatIds);
  const beats = indexUniqueRecords(payload.beatMap.beats, 'factorId', 'beat');
  const realizations = indexUniqueRecords(payload.realization.factors, 'factorId', 'realization');

  for (const factorId of [...beats.keys(), ...realizations.keys()]) {
    if (!knownFactorIds.has(factorId)) {
      throw new TypeError(`unknown factorId: ${factorId}`);
    }
  }

  for (const factor of coreFactors) {
    const beat = beats.get(factor.factorId);
    if (!beat) {
      throw new TypeError(`missing beat for core factor: ${factor.factorId}`);
    }
    if (!nonEmptyString(beat.beatId) || !nonEmptyString(beat.plannedExpression) || !nonEmptyString(beat.plannedFunction)) {
      throw new TypeError(`${factor.factorId} beatId, plannedExpression and plannedFunction must be non-empty`);
    }
    if (!Array.isArray(beat.linkedStoryBeatIds) || beat.linkedStoryBeatIds.length === 0 || beat.linkedStoryBeatIds.some((id) => !storyBeatIds.has(id))) throw new TypeError(`${factor.factorId} planned beat must link current story progression beats`);

    const record = realizations.get(factor.factorId);
    if (!record) {
      throw new TypeError(`missing realization for core factor: ${factor.factorId}`);
    }
    if (!nonEmptyString(record.evidenceQuote)) {
      throw new TypeError(`${factor.factorId} evidenceQuote must be non-empty`);
    }
    if (GENERIC_EVIDENCE.test(record.evidenceQuote.trim())) {
      throw new TypeError(`${factor.factorId} generic realization evidence is not allowed`);
    }
    if (!Number.isInteger(record.start) || !Number.isInteger(record.end)
      || record.start < 0 || record.end <= record.start || record.end > payload.narration.length) {
      throw new TypeError(`${factor.factorId} evidence offsets are invalid`);
    }
    if (payload.narration.slice(record.start, record.end) !== record.evidenceQuote) {
      throw new TypeError(`${factor.factorId} evidenceQuote does not match narration offsets`);
    }
    if (record.status !== 'PASS') {
      throw new TypeError(`${factor.factorId} status must be PASS`);
    }
    if (record.beatId !== beat.beatId) throw new TypeError(`${factor.factorId} realization beatId must match its planned beat`);
    if (record.sourceMechanism !== factor.invariantMechanism) throw new TypeError(`${factor.factorId} source mechanism must match the factor invariant mechanism`);
    for (const field of ['currentStoryMaterial', 'placement', 'audienceBefore', 'audienceAfter', 'functionalChange']) {
      if (!nonEmptyString(record[field])) throw new TypeError(`${factor.factorId} ${field} must be non-empty`);
    }
    if (record.audienceBefore.trim() === record.audienceAfter.trim()) throw new TypeError(`${factor.factorId} audience state must change from before to after`);
    if (!factor.requiredPlacements.includes(record.placement)) throw new TypeError(`${factor.factorId} placement must come from requiredPlacements`);
    if (!Array.isArray(record.linkedStoryBeatIds) || record.linkedStoryBeatIds.length === 0 || record.linkedStoryBeatIds.some((id) => !storyBeatIds.has(id) || !beat.linkedStoryBeatIds.includes(id))) {
      throw new TypeError(`${factor.factorId} realization must link its planned current story beats`);
    }
  }

  return {
    ok: true,
    checkedCoreFactors: coreFactors.length,
    checkedForbiddenFactors: forbiddenFactors.length,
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
      const result = validateViralFactorRealization(JSON.parse(input));
      process.stdout.write(`${JSON.stringify(result)}\n`);
    })
    .catch((error) => {
      process.stderr.write(`Viral factor realization validation failed: ${error.message}\n`);
      process.exitCode = 1;
    });
}

module.exports = { GENERIC_EVIDENCE, validateViralFactorRealization };

