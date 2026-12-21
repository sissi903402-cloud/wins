const SOCIAL_CTA_PATTERN = /(点个关注|关注一下|点一下关注|留个小红心|点亮(?:小)?红心|点个赞|留个赞|点赞(?:支持|一下)?|评论区|留言区|留个言|说说你的感受|把这(?:条|段)(?:视频|故事)?转发|转发给|分享给|收藏一下)/;

const ADDRESS_FUNCTIONS = new Set([
  'listener_confirmation',
  'comprehension_bridge',
  'question_proxy',
  'escalation_turn',
  'episode_recap',
  'emotional_companionship',
  'book_objection_bridge',
]);
const ADDRESS_MODES = new Set(['direct', 'implicit']);
const CARRIER_TYPES = new Set(['person', 'core_group', 'relationship', 'object', 'clue', 'situation', 'result']);
const EXPERIENCE_TYPES = new Set(['scene', 'action', 'reaction', 'dialogue', 'object_or_clue', 'result', 'necessary_context', 'explanation', 'evaluation', 'book']);
const EXPLANATION_TYPES = new Set(['explanation', 'evaluation']);
const SOURCE_STRENGTH_DIMENSIONS = [
  'zero_context_entry',
  'visible_abnormality',
  'tracking_continuity',
  'memorable_set_pieces',
  'retention_progression',
  'storyteller_listener_relation',
  'ending_image',
];
const ACCEPTABLE_STRENGTH = new Set(['meet_or_exceed', 'stronger']);

function nonEmptyString(value) {
  return typeof value === 'string' && value.trim().length > 0;
}

function objectRecord(value, label) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new TypeError(`${label} must be an object`);
  return value;
}

function nonEmptyStringArray(value, label) {
  if (!Array.isArray(value) || value.length === 0 || value.some((item) => !nonEmptyString(item))) throw new TypeError(`${label} must be a non-empty string array`);
  return value;
}

function assertQuote(quote, text, label) {
  if (!nonEmptyString(quote) || !text.includes(quote)) throw new TypeError(`${label} evidence quote must appear in the relevant text`);
}

function validateDraftingSequence(payload) {
  const record = objectRecord(payload.draftingSequenceRecord, 'draftingSequenceRecord');
  if (record.status !== 'PASS' || record.naturalDraftCreatedBeforeAuditRecords !== true) {
    throw new TypeError('a complete natural draft must be created before audit records and creative quality checks');
  }
  for (const field of ['naturalDraftRevision', 'creativeRevision', 'naturalDraftCopy', 'revisionReason']) {
    if (!nonEmptyString(record[field])) throw new TypeError(`draftingSequenceRecord.${field} must be non-empty`);
  }
  return record.creativeRevision;
}

function validateCreativeBlueprint(payload) {
  const blueprint = objectRecord(payload.creativeStoryBlueprint, 'creativeStoryBlueprint');
  if (blueprint.status !== 'PASS' || blueprint.fixedFormulaApplied !== false) throw new TypeError('creativeStoryBlueprint must PASS without a fixed formula');
  if (!nonEmptyString(blueprint.centralMemory) || !nonEmptyString(blueprint.endingImagePlan)) throw new TypeError('creativeStoryBlueprint needs a central memory and ending image plan');
  const carrier = objectRecord(blueprint.trackingCarrier, 'creativeStoryBlueprint.trackingCarrier');
  if (!CARRIER_TYPES.has(carrier.type) || !nonEmptyString(carrier.id) || !nonEmptyString(carrier.label)) throw new TypeError('creativeStoryBlueprint needs a concrete tracking carrier');
  const relationship = objectRecord(blueprint.storytellerRelationship, 'creativeStoryBlueprint.storytellerRelationship');
  if (!ADDRESS_MODES.has(relationship.mode)) throw new TypeError('storytellerRelationship.mode must be direct or implicit');
  for (const field of ['audience', 'attitude', 'rationale']) if (!nonEmptyString(relationship[field])) throw new TypeError(`storytellerRelationship.${field} must be non-empty`);
  nonEmptyStringArray(blueprint.sourceMechanismIds, 'creativeStoryBlueprint.sourceMechanismIds');
  nonEmptyStringArray(blueprint.memorableSetPieceIds, 'creativeStoryBlueprint.memorableSetPieceIds');
  nonEmptyStringArray(blueprint.retentionEventIds, 'creativeStoryBlueprint.retentionEventIds');
  return blueprint;
}

function validateNarrativeAddress(payload, blueprint = validateCreativeBlueprint(payload)) {
  if (!Array.isArray(payload.socialCtaRecords) || payload.socialCtaRecords.length !== 0) throw new TypeError('social CTA records must be empty');
  if (SOCIAL_CTA_PATTERN.test(payload.copy)) throw new TypeError('social interaction CTA is not allowed in Part 1');
  const plan = objectRecord(payload.narrativeAddressPlan, 'narrativeAddressPlan');
  if (plan.status !== 'PASS' || plan.fixedCountApplied !== false || !ADDRESS_MODES.has(plan.mode) || !nonEmptyString(plan.rationale)) {
    throw new TypeError('narrativeAddressPlan must use a material-driven direct or implicit mode without fixed counts');
  }
  if (plan.mode !== blueprint.storytellerRelationship.mode) throw new TypeError('narrativeAddressPlan mode must match the creative blueprint storyteller relationship');
  if (!Array.isArray(plan.requiredFunctions) || plan.requiredFunctions.some((item) => !ADDRESS_FUNCTIONS.has(item))) throw new TypeError('narrativeAddressPlan.requiredFunctions contains an invalid function');
  if (!Array.isArray(payload.narrativeAddressRecords)) throw new TypeError('narrativeAddressRecords must be an array');
  if (plan.mode === 'implicit') {
    if (plan.requiredFunctions.length !== 0 || payload.narrativeAddressRecords.length !== 0) throw new TypeError('implicit listener presence must not fabricate direct narrative address records');
    return { checkedNarrativeAddresses: 0, mode: 'implicit' };
  }
  if (payload.narrativeAddressRecords.length === 0) throw new TypeError('direct storyteller-listener relationship needs functional narrative address evidence');
  const covered = new Set();
  payload.narrativeAddressRecords.forEach((raw, index) => {
    const record = objectRecord(raw, `narrativeAddressRecords ${index + 1}`);
    if (!Number.isInteger(record.sentenceIndex) || record.sentenceIndex < 1 || record.sentenceIndex > payload.sentences.length) throw new TypeError(`narrativeAddressRecords ${index + 1}.sentenceIndex is invalid`);
    assertQuote(record.evidenceQuote, payload.sentences[record.sentenceIndex - 1], `narrativeAddressRecords ${index + 1}`);
    if (!ADDRESS_FUNCTIONS.has(record.function)) throw new TypeError(`narrativeAddressRecords ${index + 1}.function is invalid`);
    if (!nonEmptyString(record.audienceBefore) || !nonEmptyString(record.audienceAfter) || record.audienceBefore.trim() === record.audienceAfter.trim()) {
      throw new TypeError(`narrativeAddressRecords ${index + 1} must show a real audience before-after understanding change`);
    }
    if (record.advancesStory !== true) throw new TypeError(`narrativeAddressRecords ${index + 1} must advance understanding or story progression`);
    nonEmptyStringArray(record.linkedStoryBeatIds, `narrativeAddressRecords ${index + 1}.linkedStoryBeatIds`);
    covered.add(record.function);
  });
  for (const required of plan.requiredFunctions) if (!covered.has(required)) throw new TypeError(`narrative address function ${required} lacks final-copy evidence`);
  return { checkedNarrativeAddresses: payload.narrativeAddressRecords.length, mode: 'direct' };
}

function validateStorySetPieces(payload, blueprint) {
  if (!Array.isArray(payload.storySetPieceRecords) || payload.storySetPieceRecords.length === 0) throw new TypeError('the creative story needs concrete memorable set piece records instead of a summary-only progression');
  const plannedIds = new Set(blueprint.memorableSetPieceIds);
  const realizedIds = new Set();
  payload.storySetPieceRecords.forEach((raw, index) => {
    const record = objectRecord(raw, `storySetPieceRecords ${index + 1}`);
    if (!nonEmptyString(record.id) || !plannedIds.has(record.id) || realizedIds.has(record.id)) throw new TypeError(`storySetPieceRecords ${index + 1} must realize one unique planned set piece`);
    realizedIds.add(record.id);
    nonEmptyStringArray(record.storyProgressionBeatIds, `storySetPieceRecords ${index + 1}.storyProgressionBeatIds`);
    if (!Array.isArray(record.sentenceIndexes) || record.sentenceIndexes.length === 0 || record.sentenceIndexes.some((value) => !Number.isInteger(value) || value < 1 || value > payload.sentences.length)) throw new TypeError(`storySetPieceRecords ${index + 1}.sentenceIndexes are invalid`);
    const sceneText = record.sentenceIndexes.map((value) => payload.sentences[value - 1]).join('');
    const carrier = objectRecord(record.carrier, `storySetPieceRecords ${index + 1}.carrier`);
    if (!CARRIER_TYPES.has(carrier.type) || !nonEmptyString(carrier.id)) throw new TypeError(`storySetPieceRecords ${index + 1} needs a concrete carrier`);
    for (const [field, quote] of Object.entries({ carrierEvidenceQuote: carrier.evidenceQuote, situationEvidenceQuote: record.situationEvidenceQuote, triggerEvidenceQuote: record.triggerEvidenceQuote, memorableEvidenceQuote: record.memorableEvidenceQuote })) assertQuote(quote, sceneText, `storySetPieceRecords ${index + 1}.${field}`);
    if (!nonEmptyString(record.beforeState) || !nonEmptyString(record.afterState) || record.beforeState.trim() === record.afterState.trim()) throw new TypeError(`storySetPieceRecords ${index + 1} needs a real before-after change`);
    const changeQuotes = nonEmptyStringArray(record.changeEvidenceQuotes, `storySetPieceRecords ${index + 1}.changeEvidenceQuotes`);
    changeQuotes.forEach((quote) => assertQuote(quote, sceneText, `storySetPieceRecords ${index + 1}.changeEvidenceQuotes`));
    if (!nonEmptyString(record.nextDevelopment)) throw new TypeError(`storySetPieceRecords ${index + 1}.nextDevelopment must be non-empty`);
  });
  for (const id of plannedIds) if (!realizedIds.has(id)) throw new TypeError(`planned set piece ${id} is missing from the final copy`);
  return realizedIds.size;
}

function validateRetentionEventChain(payload, blueprint) {
  const chain = objectRecord(payload.retentionEventChain, 'retentionEventChain');
  if (chain.status !== 'PASS' || chain.fixedCountApplied !== false || !nonEmptyString(chain.rationale)) throw new TypeError('retentionEventChain must be material-driven and PASS');
  if (!Array.isArray(chain.events) || chain.events.length === 0) throw new TypeError('retentionEventChain needs real events');
  const planned = new Set(blueprint.retentionEventIds);
  const realized = new Set();
  chain.events.forEach((raw, index) => {
    const event = objectRecord(raw, `retentionEventChain.events ${index + 1}`);
    if (!nonEmptyString(event.id) || !planned.has(event.id) || realized.has(event.id)) throw new TypeError(`retention event ${index + 1} must realize one unique planned event`);
    realized.add(event.id);
    if (!Number.isInteger(event.sentenceIndex) || event.sentenceIndex < 1 || event.sentenceIndex > payload.sentences.length) throw new TypeError(`retention event ${event.id} sentenceIndex is invalid`);
    assertQuote(event.evidenceQuote, payload.sentences[event.sentenceIndex - 1], `retention event ${event.id}`);
    for (const field of ['newEvent', 'audienceQuestionBefore', 'audienceQuestionAfter']) if (!nonEmptyString(event[field])) throw new TypeError(`retention event ${event.id}.${field} must be non-empty`);
    if (event.audienceQuestionBefore.trim() === event.audienceQuestionAfter.trim()) throw new TypeError(`retention event ${event.id} must move the audience question`);
    nonEmptyStringArray(event.storyProgressionBeatIds, `retention event ${event.id}.storyProgressionBeatIds`);
  });
  for (const id of planned) if (!realized.has(id)) throw new TypeError(`planned retention event ${id} is missing`);
  return realized.size;
}

function validateExperienceExplanation(payload) {
  const audit = objectRecord(payload.experienceExplanationAudit, 'experienceExplanationAudit');
  if (audit.status !== 'PASS' || audit.fixedRatioApplied !== false || !Number.isInteger(audit.maxConsecutiveExplanationSentences) || audit.maxConsecutiveExplanationSentences < 0 || !nonEmptyString(audit.sourceAdaptiveRationale)) {
    throw new TypeError('experienceExplanationAudit must use a source-adaptive non-fixed ratio plan');
  }
  if (!Array.isArray(audit.sentenceRecords) || audit.sentenceRecords.length !== payload.sentences.length) throw new TypeError('experienceExplanationAudit must cover every final sentence');
  let run = 0;
  audit.sentenceRecords.forEach((raw, index) => {
    const record = objectRecord(raw, `experienceExplanationAudit.sentenceRecords ${index + 1}`);
    if (record.sentenceIndex !== index + 1 || record.text !== payload.sentences[index] || !EXPERIENCE_TYPES.has(record.type)) throw new TypeError(`experienceExplanationAudit sentence ${index + 1} must match final copy and use a valid type`);
    if (EXPLANATION_TYPES.has(record.type)) {
      run += 1;
      if (!Array.isArray(record.concreteSupportSentenceIndexes) || record.concreteSupportSentenceIndexes.length === 0 || !Array.isArray(record.supportEvidenceQuotes) || record.supportEvidenceQuotes.length === 0) throw new TypeError(`explanation or evaluation sentence ${index + 1} needs adjacent concrete experience evidence`);
      const supportText = record.concreteSupportSentenceIndexes.map((value) => {
        if (!Number.isInteger(value) || value < Math.max(1, index) || value > Math.min(payload.sentences.length, index + 2)) throw new TypeError(`explanation sentence ${index + 1} support must stay in the current or adjacent sentence`);
        return payload.sentences[value - 1];
      }).join('');
      record.supportEvidenceQuotes.forEach((quote) => assertQuote(quote, supportText, `explanation sentence ${index + 1}`));
    } else {
      run = 0;
    }
    if (run > audit.maxConsecutiveExplanationSentences) throw new TypeError('copy contains too many consecutive explanation or evaluation sentences for its source-adaptive plan');
  });
  return audit.sentenceRecords.length;
}

function validateSourceStrengthComparison(payload) {
  const comparison = objectRecord(payload.sourceStrengthComparison, 'sourceStrengthComparison');
  if (comparison.status !== 'PASS' || !ACCEPTABLE_STRENGTH.has(comparison.overall)) throw new TypeError('source strength comparison cannot pass when the final story is weaker or 明显更弱');
  if (!nonEmptyString(comparison.sourceCopy)) throw new TypeError('sourceStrengthComparison.sourceCopy must be non-empty');
  if (!Array.isArray(comparison.dimensions)) throw new TypeError('sourceStrengthComparison.dimensions must be an array');
  const byId = new Map(comparison.dimensions.map((item) => [item && item.id, item]));
  for (const id of SOURCE_STRENGTH_DIMENSIONS) {
    const raw = byId.get(id);
    const dimension = objectRecord(raw, `sourceStrengthComparison dimension ${id}`);
    if (!ACCEPTABLE_STRENGTH.has(dimension.status) || !nonEmptyString(dimension.rationale)) throw new TypeError(`source strength dimension ${id} must meet or exceed the source mechanism`);
    assertQuote(dimension.sourceEvidenceQuote, comparison.sourceCopy, `source strength dimension ${id} source`);
    assertQuote(dimension.draftEvidenceQuote, payload.copy, `source strength dimension ${id} draft`);
  }
  return comparison.overall;
}

function validateCreativeStoryDirection(payload) {
  if (!nonEmptyString(payload.copy) || !Array.isArray(payload.sentences) || payload.sentences.join('') !== payload.copy) throw new TypeError('copy and sentences must be non-empty and reconstruct exactly');
  validateDraftingSequence(payload);
  const blueprint = validateCreativeBlueprint(payload);
  const narrativeAddress = validateNarrativeAddress(payload, blueprint);
  const checkedSetPieces = validateStorySetPieces(payload, blueprint);
  const checkedRetentionEvents = validateRetentionEventChain(payload, blueprint);
  const checkedExperienceSentences = validateExperienceExplanation(payload);
  const sourceStrengthOverall = validateSourceStrengthComparison(payload);
  return {
    storytellerMode: narrativeAddress.mode,
    checkedNarrativeAddresses: narrativeAddress.checkedNarrativeAddresses,
    checkedSetPieces,
    checkedRetentionEvents,
    checkedExperienceSentences,
    sourceStrengthOverall,
  };
}

module.exports = {
  validateCreativeStoryDirection,
  validateNarrativeAddress,
  validateDraftingSequence,
  validateCreativeBlueprint,
  validateStorySetPieces,
  validateRetentionEventChain,
  validateExperienceExplanation,
  validateSourceStrengthComparison,
};

