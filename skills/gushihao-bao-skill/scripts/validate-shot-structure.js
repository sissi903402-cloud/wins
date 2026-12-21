const { cleanSource } = require('./validate-shots');

function nonEmptyString(value) {
  return typeof value === 'string' && value.trim().length > 0;
}

function objectRecord(value, label) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new TypeError(`${label} must be an object`);
  }
  return value;
}

function nonEmptyUniqueStrings(value, label) {
  if (!Array.isArray(value) || value.length === 0 || value.some((item) => !nonEmptyString(item))) {
    throw new TypeError(`${label} must be a non-empty string array`);
  }
  if (new Set(value).size !== value.length) {
    throw new TypeError(`${label} must contain distinct values`);
  }
  return value;
}

function uniqueStrings(value, label) {
  if (!Array.isArray(value) || value.some((item) => !nonEmptyString(item))) {
    throw new TypeError(`${label} must be a string array`);
  }
  if (new Set(value).size !== value.length) throw new TypeError(`${label} must contain distinct values`);
  return value;
}

const VISUAL_PROGRESSION_TYPES = new Set([
  'action', 'relationship', 'clue', 'understanding', 'situation', 'result', 'character_reaction', 'object_state',
]);
const TRACKING_CARRIER_TYPES = new Set(['person', 'group', 'object', 'environment_state']);

function normalizeShotNumber(value, label) {
  if (typeof value !== 'number' && typeof value !== 'string') {
    throw new TypeError(`${label} must be a number or string`);
  }
  const text = String(value).trim();
  if (!/^\d+$/.test(text)) throw new TypeError(`${label} must contain digits only`);
  return text.padStart(2, '0');
}

function requireSourceQuote(quote, source, label) {
  if (!nonEmptyString(quote)) throw new TypeError(`${label} must be non-empty`);
  if (!source.includes(quote)) throw new TypeError(`${label} must appear in source`);
}

function buildShotMap(shots) {
  if (!Array.isArray(shots) || shots.length === 0) {
    throw new TypeError('shots must be a non-empty array');
  }
  const map = new Map();
  shots.forEach((raw, index) => {
    const shot = objectRecord(raw, `shot ${index + 1}`);
    const number = normalizeShotNumber(shot.number, `shot ${index + 1} number`);
    if (map.has(number)) throw new TypeError(`shot number ${number} must be unique`);
    if (!nonEmptyString(shot.narration)) throw new TypeError(`shot ${number} narration must be non-empty`);
    map.set(number, shot);
  });
  return map;
}

function validateCoreCharacters(coreCharacters, source) {
  if (!Array.isArray(coreCharacters)) throw new TypeError('coreCharacters must be an array');
  const characters = new Map();
  coreCharacters.forEach((raw, index) => {
    const character = objectRecord(raw, `core character ${index + 1}`);
    if (!nonEmptyString(character.id) || characters.has(character.id)) {
      throw new TypeError('core character ids must be non-empty and unique');
    }
    if (!nonEmptyString(character.name) || !source.includes(character.name)) {
      throw new TypeError(`character ${character.id} name must appear in source`);
    }
    if (!['lead', 'major_supporting'].includes(character.role)) {
      throw new TypeError(`character ${character.id} role must be lead or major_supporting`);
    }
    const importanceEvidence = nonEmptyUniqueStrings(
      character.importanceEvidence,
      `character ${character.id} importanceEvidence`,
    );
    importanceEvidence.forEach((quote) => requireSourceQuote(
      quote,
      source,
      `character ${character.id} importance evidence`,
    ));
    requireSourceQuote(character.firstMentionQuote, source, `character ${character.id} firstMentionQuote`);
    if (!character.firstMentionQuote.includes(character.name)) {
      throw new TypeError(`character ${character.id} firstMentionQuote must contain the character name`);
    }
    if (!['established', 'joint_event_exempt'].includes(character.status)) {
      throw new TypeError(`character ${character.id} status must be established or joint_event_exempt`);
    }
    characters.set(character.id, character);
  });
  return characters;
}

function validateVisualTrackingCarriers(rawCarriers, storyHasSubjectOrGroup, source, shotMap, characters) {
  if (!Array.isArray(rawCarriers)) throw new TypeError('visualTrackingCarriers must be an array');
  if (storyHasSubjectOrGroup && rawCarriers.length === 0) {
    throw new TypeError('story with a subject or ensemble must have at least one visual tracking carrier');
  }
  const carriers = new Map();
  rawCarriers.forEach((raw, index) => {
    const carrier = objectRecord(raw, `visual tracking carrier ${index + 1}`);
    if (!nonEmptyString(carrier.id) || carriers.has(carrier.id)) {
      throw new TypeError('visual tracking carrier ids must be non-empty and unique');
    }
    if (!TRACKING_CARRIER_TYPES.has(carrier.carrierType)) {
      throw new TypeError(`visual tracking carrier ${carrier.id} carrierType is invalid`);
    }
    if (!nonEmptyString(carrier.label) || !nonEmptyString(carrier.continuityFunction)) {
      throw new TypeError(`visual tracking carrier ${carrier.id} label and continuityFunction must be non-empty`);
    }
    nonEmptyUniqueStrings(carrier.sourceQuotes, `visual tracking carrier ${carrier.id} sourceQuotes`)
      .forEach((quote) => requireSourceQuote(quote, source, `visual tracking carrier ${carrier.id} source quote`));
    uniqueStrings(carrier.relatedCharacterIds, `visual tracking carrier ${carrier.id} relatedCharacterIds`)
      .forEach((characterId) => {
        if (!characters.has(characterId)) throw new TypeError(`visual tracking carrier ${carrier.id} references unknown core character ${characterId}`);
      });
    const firstShotNumber = normalizeShotNumber(carrier.firstShotNumber, `visual tracking carrier ${carrier.id} firstShotNumber`);
    if (!shotMap.has(firstShotNumber)) throw new TypeError(`visual tracking carrier ${carrier.id} references unknown first shot ${firstShotNumber}`);
    for (const field of ['initialState', 'turningState', 'resultState']) {
      if (!nonEmptyString(carrier[field])) throw new TypeError(`visual tracking carrier ${carrier.id} ${field} must be non-empty`);
    }
    if (new Set([carrier.initialState, carrier.turningState, carrier.resultState]).size !== 3) {
      throw new TypeError(`visual tracking carrier ${carrier.id} must show three distinct story states`);
    }
    carriers.set(carrier.id, { ...carrier, firstShotNumber });
  });
  return carriers;
}

function validateVisualProgressions(visualProgressionDecisions, source, shotMap, characters, trackingCarriers = null) {
  if (!Array.isArray(visualProgressionDecisions)) throw new TypeError('visualProgressionDecisions must be an array');
  const progressions = new Map();
  const progressionByShot = new Map();
  visualProgressionDecisions.forEach((raw, index) => {
    const progression = objectRecord(raw, `visual progression ${index + 1}`);
    if (!nonEmptyString(progression.id) || progressions.has(progression.id)) throw new TypeError('visual progression ids must be non-empty and unique');
    if (!VISUAL_PROGRESSION_TYPES.has(progression.progressionType)) throw new TypeError(`visual progression ${progression.id} progressionType is invalid`);
    requireSourceQuote(progression.sourceQuote, source, `visual progression ${progression.id} sourceQuote`);
    const carrierIds = uniqueStrings(progression.carrierIds, `visual progression ${progression.id} carrierIds`);
    carrierIds.forEach((characterId) => {
      if (!characters.has(characterId)) throw new TypeError(`visual progression ${progression.id} references unknown core character ${characterId}`);
    });
    if (trackingCarriers) {
      const trackingCarrierIds = nonEmptyUniqueStrings(
        progression.trackingCarrierIds,
        `visual progression ${progression.id} trackingCarrierIds`,
      );
      trackingCarrierIds.forEach((carrierId) => {
        if (!trackingCarriers.has(carrierId)) throw new TypeError(`visual progression ${progression.id} references unknown visual tracking carrier ${carrierId}`);
      });
      progression.trackingCarrierIds = trackingCarrierIds;
    }
    for (const field of ['visualChange', 'beforeState', 'afterState', 'mainlineContribution']) {
      if (!nonEmptyString(progression[field])) throw new TypeError(`visual progression ${progression.id} ${field} must be non-empty`);
    }
    if (progression.beforeState === progression.afterState) throw new TypeError(`visual progression ${progression.id} must show a real before/after change`);
    if (progression.progressionType === 'action') {
      const actorIds = nonEmptyUniqueStrings(progression.actorIds, `action progression ${progression.id} actorIds`);
      actorIds.forEach((actorId) => {
        if (!characters.has(actorId)) throw new TypeError(`action progression ${progression.id} references unknown core character ${actorId}`);
      });
      for (const field of ['action', 'target', 'obstacle', 'visibleResult', 'stateChange']) {
        if (!nonEmptyString(progression[field])) throw new TypeError(`action progression ${progression.id} ${field} must be non-empty`);
      }
      if (!['independent', 'joint', 'micro_chain'].includes(progression.kind)) throw new TypeError(`action progression ${progression.id} kind must be independent, joint, or micro_chain`);
      if (progression.kind === 'independent' && actorIds.length !== 1) throw new TypeError(`independent action progression ${progression.id} must have exactly one actor`);
    }
    const shotNumber = normalizeShotNumber(progression.shotNumber, `visual progression ${progression.id} shotNumber`);
    const shot = shotMap.get(shotNumber);
    if (!shot) throw new TypeError(`visual progression ${progression.id} references unknown shot ${shotNumber}`);
    if (!shot.narration.includes(progression.sourceQuote)) throw new TypeError(`visual progression ${progression.id} sourceQuote must appear in narration for shot ${shotNumber}`);
    if (progressionByShot.has(shotNumber)) throw new TypeError(`shot ${shotNumber} must not carry more than one visual progression decision`);
    progression.shotNumber = shotNumber;
    progression.carrierIds = carrierIds;
    progressions.set(progression.id, progression);
    progressionByShot.set(shotNumber, progression);
  });
  return { progressions, progressionByShot };
}

function validateCharacterCoverage(characters, source, shotMap, progressions) {
  let establishedCharacters = 0;
  let exemptCharacters = 0;
  characters.forEach((character, characterId) => {
    if (character.status === 'established') {
      if (!['identity', 'independent_action'].includes(character.establishmentKind)) {
        throw new TypeError(`character ${characterId} establishmentKind must be identity or independent_action`);
      }
      const shotNumber = normalizeShotNumber(
        character.establishmentShotNumber,
        `character ${characterId} establishmentShotNumber`,
      );
      const shot = shotMap.get(shotNumber);
      if (!shot) throw new TypeError(`character ${characterId} references unknown establishment shot ${shotNumber}`);
      requireSourceQuote(
        character.establishmentEvidenceQuote,
        source,
        `character ${characterId} establishmentEvidenceQuote`,
      );
      if (!shot.narration.includes(character.establishmentEvidenceQuote)) {
        throw new TypeError(`character ${characterId} establishment evidence must appear in narration for shot ${shotNumber}`);
      }
      if (character.establishmentKind === 'independent_action') {
        const match = [...progressions.values()].find((progression) => progression.shotNumber === shotNumber
          && progression.progressionType === 'action'
          && progression.kind === 'independent'
          && progression.actorIds.length === 1
          && progression.actorIds[0] === characterId);
        if (!match) {
          throw new TypeError(`character ${characterId} independent-action establishment must use an independent action progression`);
        }
      }
      establishedCharacters += 1;
      return;
    }

    requireSourceQuote(
      character.exemptionEvidenceQuote,
      source,
      `character ${characterId} exemptionEvidenceQuote`,
    );
    if (!nonEmptyString(character.exemptionRationale)) {
      throw new TypeError(`character ${characterId} exemptionRationale must be non-empty`);
    }
    const independentBeat = [...progressions.values()].find((progression) => progression.progressionType === 'action'
      && progression.kind === 'independent' && progression.actorIds.includes(characterId));
    if (independentBeat) {
      throw new TypeError(`character ${characterId} cannot be exempt because an independent beat exists`);
    }
    const groundedJointBeat = [...progressions.values()].find((progression) => progression.progressionType === 'action'
      && progression.kind === 'joint' && progression.actorIds.includes(characterId)
      && progression.sourceQuote.includes(character.exemptionEvidenceQuote));
    if (!groundedJointBeat) {
      throw new TypeError(`character ${characterId} exemption must be grounded in a joint action beat`);
    }
    exemptCharacters += 1;
  });
  return { establishedCharacters, exemptCharacters };
}

function validateShotStructure(payload) {
  objectRecord(payload, 'payload');
  if (typeof payload.source !== 'string') throw new TypeError('source must be a string');
  const source = cleanSource(payload.source);
  const shotMap = buildShotMap(payload.shots);
  const characters = validateCoreCharacters(payload.coreCharacters, source);
  const trackingEnabled = Object.prototype.hasOwnProperty.call(payload, 'storyHasSubjectOrGroup');
  if (trackingEnabled && typeof payload.storyHasSubjectOrGroup !== 'boolean') {
    throw new TypeError('storyHasSubjectOrGroup must be a boolean');
  }
  const trackingCarriers = trackingEnabled
    ? validateVisualTrackingCarriers(
      payload.visualTrackingCarriers,
      payload.storyHasSubjectOrGroup,
      source,
      shotMap,
      characters,
    )
    : null;
  if ('actionBeatDecisions' in payload) throw new TypeError('legacy actionBeatDecisions are not allowed; use visualProgressionDecisions');
  const { progressions } = validateVisualProgressions(
    payload.visualProgressionDecisions,
    source,
    shotMap,
    characters,
    trackingCarriers,
  );
  const coverage = validateCharacterCoverage(characters, source, shotMap, progressions);
  const result = {
    ok: true,
    checkedCoreCharacters: characters.size,
    checkedVisualProgressions: progressions.size,
    establishedCharacters: coverage.establishedCharacters,
    exemptCharacters: coverage.exemptCharacters,
  };
  if (trackingCarriers) result.checkedVisualTrackingCarriers = trackingCarriers.size;
  return result;
}

function runCli() {
  const input = JSON.parse(require('node:fs').readFileSync(0, 'utf8'));
  process.stdout.write(`${JSON.stringify(validateShotStructure(input))}\n`);
}

if (require.main === module) {
  try {
    runCli();
  } catch (error) {
    process.stderr.write(`Shot structure validation failed: ${error.message}\n`);
    process.exitCode = 1;
  }
}

module.exports = { validateShotStructure };
