const { cleanSource } = require('./validate-shots');

const SPLIT_REASONS = new Set([
  'opening', 'time_change', 'location_change', 'subject_change', 'action_change',
  'emotion_change', 'turn_change', 'result_change', 'new_information',
]);
const INDEPENDENT_VALUES = new Set([
  'new_person', 'new_action', 'new_fact', 'understanding_change',
  'relationship_change', 'clue_reveal', 'situation_change',
  'conflict_progress', 'turn_progress', 'result_progress',
]);
const PROGRESSION_BINDING_MODES = new Set(['direct', 'supporting']);
const INTERNAL_MARKER = /【(?:转|悬|果|书)】|\/\//;

function nonEmptyString(value) {
  return typeof value === 'string' && value.trim().length > 0;
}

function objectRecord(value, label) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new TypeError(`${label} must be an object`);
  return value;
}

function shotNumber(value) {
  const text = String(value ?? '').trim();
  if (!/^\d+$/.test(text)) throw new TypeError('shot number must contain digits only');
  return text.padStart(2, '0');
}

function stringArray(value, label, allowed) {
  if (!Array.isArray(value) || value.length === 0 || value.some((item) => !nonEmptyString(item))) {
    throw new TypeError(`${label} must be a non-empty string array`);
  }
  if (new Set(value).size !== value.length) throw new TypeError(`${label} must contain distinct values`);
  if (allowed && value.some((item) => !allowed.has(item))) throw new TypeError(`${label} contains an unsupported value`);
  return value;
}

function validateNarrativeUnits(payload) {
  objectRecord(payload, 'payload');
  if (typeof payload.source !== 'string') throw new TypeError('source must be a string');
  if (!Array.isArray(payload.shots) || payload.shots.length === 0) throw new TypeError('shots must be a non-empty array');
  if (!Array.isArray(payload.narrativeUnitDecisions)
    || payload.narrativeUnitDecisions.length !== payload.shots.length) {
    throw new TypeError('narrativeUnitDecisions count must equal shots count');
  }
  const storyProgressionBeatIds = stringArray(payload.storyProgressionBeatIds, 'storyProgressionBeatIds');
  const knownProgressionBeatIds = new Set(storyProgressionBeatIds);
  const directlyCoveredBeatIds = new Set();

  let attachedTextCount = 0;
  let previousInformation = null;
  const quotes = [];

  payload.shots.forEach((rawShot, index) => {
    const shot = objectRecord(rawShot, `shot ${index + 1}`);
    const decision = objectRecord(payload.narrativeUnitDecisions[index], `narrative unit ${index + 1}`);
    const expectedNumber = shotNumber(shot.number);
    if (shotNumber(decision.shotNumber) !== expectedNumber) {
      throw new TypeError(`narrative unit ${index + 1} must match shot number ${expectedNumber}`);
    }
    if (!nonEmptyString(shot.narration)) throw new TypeError(`shot ${expectedNumber} narration must be non-empty`);
    if (decision.sourceQuote !== shot.narration) throw new TypeError(`narrative unit ${expectedNumber} sourceQuote must equal narration`);
    if (INTERNAL_MARKER.test(shot.narration)) throw new TypeError(`shot ${expectedNumber} contains an internal split marker`);
    for (const field of ['primarySubject', 'primaryBeat', 'newInformation']) {
      if (!nonEmptyString(decision[field])) throw new TypeError(`narrative unit ${expectedNumber} ${field} must be non-empty`);
    }
    if (!knownProgressionBeatIds.has(decision.storyProgressionBeatId)) throw new TypeError(`narrative unit ${expectedNumber} references unknown storyProgressionBeatId`);
    if (!PROGRESSION_BINDING_MODES.has(decision.progressionBindingMode)) throw new TypeError(`narrative unit ${expectedNumber} progressionBindingMode is invalid`);
    if (decision.progressionBindingMode === 'direct') directlyCoveredBeatIds.add(decision.storyProgressionBeatId);
    if (decision.progressionBindingMode === 'supporting' && !nonEmptyString(decision.attachmentReason)) throw new TypeError(`narrative unit ${expectedNumber} supporting progression binding needs attachmentReason`);
    const reasons = stringArray(decision.splitReasons, `narrative unit ${expectedNumber} splitReasons`, SPLIT_REASONS);
    if (index === 0 && (reasons.length !== 1 || reasons[0] !== 'opening')) {
      throw new TypeError('first narrative unit splitReasons must be opening');
    }
    if (index > 0 && reasons.includes('opening')) throw new TypeError('only the first narrative unit may use opening');
    stringArray(decision.independentValue, `narrative unit ${expectedNumber} independentValue`, INDEPENDENT_VALUES);

    const normalizedInformation = decision.newInformation.trim().replace(/\s+/g, '');
    if (previousInformation === normalizedInformation) {
      throw new TypeError(`narrative unit ${expectedNumber} must not repeat adjacent newInformation`);
    }
    previousInformation = normalizedInformation;

    if (!Array.isArray(decision.attachedNonIndependentText)) {
      throw new TypeError(`narrative unit ${expectedNumber} attachedNonIndependentText must be an array`);
    }
    decision.attachedNonIndependentText.forEach((raw, attachedIndex) => {
      const attached = objectRecord(raw, `narrative unit ${expectedNumber} attached text ${attachedIndex + 1}`);
      if (!nonEmptyString(attached.text) || !nonEmptyString(attached.mergeReason)) {
        throw new TypeError(`narrative unit ${expectedNumber} attached text and mergeReason must be non-empty`);
      }
      if (!decision.sourceQuote.includes(attached.text)) {
        throw new TypeError(`narrative unit ${expectedNumber} attached text must appear in sourceQuote`);
      }
      attachedTextCount += 1;
    });
    quotes.push(decision.sourceQuote);
  });

  if (quotes.join('') !== cleanSource(payload.source)) {
    throw new TypeError('narrative unit sourceQuotes must conserve the cleaned source exactly');
  }
  storyProgressionBeatIds.forEach((beatId) => {
    if (!directlyCoveredBeatIds.has(beatId)) throw new TypeError(`story progression beat ${beatId} must be directly covered by at least one narrative unit`);
  });
  return { ok: true, checkedUnits: payload.shots.length, attachedTextCount };
}

if (require.main === module) {
  try {
    const payload = JSON.parse(require('node:fs').readFileSync(0, 'utf8'));
    process.stdout.write(`${JSON.stringify(validateNarrativeUnits(payload))}\n`);
  } catch (error) {
    process.stderr.write(`Narrative unit validation failed: ${error.message}\n`);
    process.exitCode = 1;
  }
}

module.exports = { validateNarrativeUnits };
