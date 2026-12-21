const REQUIRED_DIMENSION_IDS = ['overall_viral_characteristics', 'topic_and_content_value', 'three_second_hook', 'structure_and_pacing', 'language_and_resonance'];
const TRANSFER_LEVELS = new Set(['core_required', 'conditional', 'supporting_optional']);
const CORE_PLACEMENTS = ['strategy', 'topic', 'hook', 'part1'];
const CONTENT_PLACEMENTS = new Set(CORE_PLACEMENTS);
const BOOK_PLACEMENTS = new Set(['book_segment', 'ending_cta', 'performance_review']);
const PERFORMANCE_STATUSES = new Set(['confirmed_hit', 'performance_unknown']);
const BOOK_APPLICABILITY = new Set(['present', 'absent']);
const PRICE_RELATED_PATTERN = /价格|低价|便宜|折扣|优惠|满减|包邮|免邮|到手价|性价比|price|discount|free shipping/i;
const ABSTRACT_TRANSFER_PATTERN = /^(?:制造悬念|增强共鸣|加快节奏|提升留存|引发好奇|已覆盖|已迁移|已体现)$/;
const REQUIRED_SUBPOINT_IDS = {
  overall_viral_characteristics: ['core_emotion', 'conflict_reversal_surprise', 'overall_pacing', 'retention_potential', 'sharing_interaction'],
  topic_and_content_value: ['target_audience', 'scarcity_viewpoint', 'need_satisfaction', 'sharing_value', 'product_bridge'],
  three_second_hook: ['first_second_information', 'anomaly_conflict_suspense', 'audience_question', 'answer_delay', 'stop_scroll_reason'],
  structure_and_pacing: ['arc', 'background_timing', 'conflict_escalation', 'new_information', 'section_hooks', 'climax_turn_ending', 'repetition_pause_function'],
  language_and_resonance: ['oral_clarity_relationship', 'breath_rhythm_actions', 'numbers_objects_analogy', 'proper_nouns_plain_language', 'information_release_connections', 'keyword_echo_memory', 'emotion_action_cinematic', 'interaction_conversion_language', 'formulaic_expression_function', 'middle_aged_listening_cost'],
};
const REQUIRED_BOOK_SUBPOINT_IDS = ['transition_position', 'unmet_need', 'story_book_bridge', 'story_to_history_need', 'use_scenarios', 'retention_protection', 'content_evidence_loop', 'trust_transfer', 'return_to_story', 'comment_share_click', 'non_cost_objections', 'data_validation'];
const RECORD_TEXT_FIELDS = ['audienceResponse', 'dataContribution', 'invariantMechanism', 'applicabilityConditions', 'forbiddenCopy', 'acceptanceEvidence'];

function nonEmptyString(value) { return typeof value === 'string' && value.trim().length > 0; }
function assertObject(value, label) { if (!value || typeof value !== 'object' || Array.isArray(value)) throw new TypeError(`${label} must be an object`); }
function assertNonEmptyStringArray(value, label) { if (!Array.isArray(value) || value.length === 0 || value.some((item) => !nonEmptyString(item))) throw new TypeError(`${label} must be a non-empty string array`); }
function assertExactIds(actualValue, required, label) {
  assertNonEmptyStringArray(actualValue, label);
  const actual = new Set(actualValue);
  if (actual.size !== actualValue.length) throw new TypeError(`${label} contains duplicate ids`);
  for (const id of required) if (!actual.has(id)) throw new TypeError(`missing required subpoint: ${id}`);
  for (const id of actual) if (!required.includes(id)) throw new TypeError(`unsupported subpoint: ${id}`);
}
function assertAnchors(anchors, label) {
  if (!Array.isArray(anchors) || anchors.length === 0) throw new TypeError(`${label} sourceAnchors must be non-empty`);
  for (const anchor of anchors) {
    assertObject(anchor, `${label} sourceAnchor`);
    for (const field of ['episodeId', 'paragraphId', 'evidence']) if (!nonEmptyString(anchor[field])) throw new TypeError(`${label} sourceAnchor ${field} must be non-empty`);
  }
}
function assertPlacements(value, allowed, label) {
  assertNonEmptyStringArray(value, `${label} placements`);
  for (const placement of value) if (!allowed.has(placement)) throw new TypeError(`${label} unsupported placement: ${placement}`);
}
function containsPriceRelatedText(value) {
  if (typeof value === 'string') return PRICE_RELATED_PATTERN.test(value);
  if (Array.isArray(value)) return value.some(containsPriceRelatedText);
  if (value && typeof value === 'object') return Object.values(value).some(containsPriceRelatedText);
  return false;
}
function validateRecord(record, allowedPlacements, label, requireFactors) {
  assertObject(record, label);
  if (!nonEmptyString(record.subpointId)) throw new TypeError(`${label} subpointId must be non-empty`);
  assertAnchors(record.sourceAnchors, label);
  for (const field of RECORD_TEXT_FIELDS) if (!nonEmptyString(record[field])) throw new TypeError(`${label} ${field} must be non-empty`);
  assertNonEmptyStringArray(record.implementationSteps, `${label} implementationSteps`);
  if (!Array.isArray(record.factorIds) || (requireFactors && record.factorIds.length === 0) || record.factorIds.some((id) => !nonEmptyString(id))) throw new TypeError(`${label} factorIds ${requireFactors ? 'must be a non-empty string array' : 'must be a string array'}`);
  assertPlacements(record.downstreamPlacements, allowedPlacements, label);
}
function validateSeriesMechanism(series) {
  assertObject(series, 'seriesMechanism');
  for (const field of ['trackingQuestion', 'informationDelay', 'actionChain', 'emotionCurve', 'endingCallback']) if (!nonEmptyString(series[field])) throw new TypeError(`seriesMechanism ${field} must be non-empty`);
  assertNonEmptyStringArray(series.keyObjects, 'seriesMechanism keyObjects');
  if (!Array.isArray(series.episodeFunctions) || series.episodeFunctions.length < 2) throw new TypeError('seriesMechanism episodeFunctions must contain at least two episodes');
  const ids = new Set();
  for (const episode of series.episodeFunctions) {
    assertObject(episode, 'each episodeFunction');
    if (!nonEmptyString(episode.episodeId) || !nonEmptyString(episode.function)) throw new TypeError('each episodeFunction needs episodeId and function');
    if (ids.has(episode.episodeId)) throw new TypeError(`duplicate episodeFunction: ${episode.episodeId}`);
    ids.add(episode.episodeId);
  }
}
function validateFactorBase(factor, label, allowedPlacements) {
  assertObject(factor, label);
  if (!nonEmptyString(factor.factorId)) throw new TypeError(`${label} factorId must be non-empty`);
  if (!TRANSFER_LEVELS.has(factor.transferLevel)) throw new TypeError(`${factor.factorId} invalid transferLevel`);
  assertNonEmptyStringArray(factor.subpointIds, `${factor.factorId} subpointIds`);
  for (const field of ['sourceEvidence', 'audienceResponse', 'dataContribution', 'invariantMechanism', 'applicabilityConditions', 'acceptanceEvidence', 'forbiddenCopy']) if (!nonEmptyString(factor[field])) throw new TypeError(`${factor.factorId} ${field} must be non-empty`);
  assertNonEmptyStringArray(factor.implementationSteps, `${factor.factorId} implementationSteps`);
  assertPlacements(factor.requiredPlacements, allowedPlacements, factor.factorId);
}
function validateMatrix(rows, factors, bookFactorIds) {
  if (!Array.isArray(rows)) throw new TypeError('creativeRealizationMatrix must be an array');
  const expected = new Set(factors.map((factor) => factor.factorId)); const seen = new Set();
  for (const row of rows) {
    assertObject(row, 'each realization matrix row');
    if (!expected.has(row.factorId)) throw new TypeError(`unexpected realization matrix row: ${row.factorId}`);
    if (seen.has(row.factorId)) throw new TypeError(`duplicate realization matrix row: ${row.factorId}`);
    seen.add(row.factorId);
    const fields = bookFactorIds.has(row.factorId) ? ['bookSegmentPlacement', 'endingRequirement', 'performanceReview', 'acceptanceEvidence'] : ['strategyRequirement', 'topicCondition', 'hookRequirement', 'part1Placement', 'acceptanceEvidence'];
    for (const field of fields) if (!nonEmptyString(row[field])) throw new TypeError(`${row.factorId} realization ${field} must be non-empty`);
  }
  for (const factorId of expected) if (!seen.has(factorId)) throw new TypeError(`missing realization matrix row: ${factorId}`);
}

function validateViralFactorBrief(payload) {
  assertObject(payload, 'payload');
  for (const field of ['sourceRevision', 'briefRevision', 'analysisVersion']) if (!nonEmptyString(payload[field])) throw new TypeError(`${field} must be non-empty`);
  assertObject(payload.sourcePerformance, 'sourcePerformance');
  if (!PERFORMANCE_STATUSES.has(payload.sourcePerformance.status)) throw new TypeError('sourcePerformance status must be confirmed_hit or performance_unknown');
  if (!nonEmptyString(payload.sourcePerformance.evidence)) throw new TypeError('sourcePerformance evidence must be non-empty');
  if (!Array.isArray(payload.dimensions)) throw new TypeError('dimensions must be an array');

  const dimensions = new Map(); const contentRecords = new Map();
  for (const dimension of payload.dimensions) {
    assertObject(dimension, 'each dimension');
    if (!REQUIRED_DIMENSION_IDS.includes(dimension.id)) throw new TypeError(`unsupported dimension: ${dimension.id}`);
    if (dimensions.has(dimension.id)) throw new TypeError(`duplicate dimension: ${dimension.id}`);
    for (const field of ['analysis', 'modelAssessment', 'transferGuidance']) if (!nonEmptyString(dimension[field])) throw new TypeError(`${dimension.id} ${field} must be non-empty`);
    assertExactIds(dimension.coveredSubpoints, REQUIRED_SUBPOINT_IDS[dimension.id], `${dimension.id} coveredSubpoints`);
    if (!Array.isArray(dimension.subpointRecords)) throw new TypeError(`${dimension.id} subpointRecords must be an array`);
    const records = new Map();
    for (const record of dimension.subpointRecords) {
      validateRecord(record, CONTENT_PLACEMENTS, `${dimension.id} subpoint record`, true);
      if (!REQUIRED_SUBPOINT_IDS[dimension.id].includes(record.subpointId)) throw new TypeError(`unsupported subpoint record: ${record.subpointId}`);
      if (records.has(record.subpointId)) throw new TypeError(`duplicate subpoint record: ${record.subpointId}`);
      records.set(record.subpointId, record); contentRecords.set(`${dimension.id}:${record.subpointId}`, record);
    }
    for (const id of REQUIRED_SUBPOINT_IDS[dimension.id]) if (!records.has(id)) throw new TypeError(`missing subpoint record: ${id}`);
    dimensions.set(dimension.id, dimension);
  }
  for (const id of REQUIRED_DIMENSION_IDS) if (!dimensions.has(id)) throw new TypeError(`missing required dimension: ${id}`);

  if (!Array.isArray(payload.factors) || payload.factors.length === 0) throw new TypeError('factors must be a non-empty array');
  const factorById = new Map(); let coreFactors = 0;
  for (const factor of payload.factors) {
    validateFactorBase(factor, 'each content factor', CONTENT_PLACEMENTS);
    if (factorById.has(factor.factorId)) throw new TypeError(`duplicate factorId: ${factor.factorId}`);
    if (!REQUIRED_DIMENSION_IDS.includes(factor.dimensionId)) throw new TypeError(`${factor.factorId} dimensionId must reference a required dimension`);
    if (!nonEmptyString(factor.model) || !nonEmptyString(factor.effectHypothesis)) throw new TypeError(`${factor.factorId} model and effectHypothesis must be non-empty`);
    if (!nonEmptyString(factor.targetTransfer) || ABSTRACT_TRANSFER_PATTERN.test(factor.targetTransfer.trim()) || factor.targetTransfer.trim().length < 20) throw new TypeError(`${factor.factorId} targetTransfer is abstract and must describe concrete implementation`);
    if (factor.transferLevel === 'core_required') { coreFactors += 1; for (const placement of CORE_PLACEMENTS) if (!factor.requiredPlacements.includes(placement)) throw new TypeError(`${factor.factorId} missing required placement: ${placement}`); }
    for (const subpointId of factor.subpointIds) {
      const record = contentRecords.get(`${factor.dimensionId}:${subpointId}`);
      if (!record) throw new TypeError(`${factor.factorId} references missing subpoint record: ${subpointId}`);
      if (!record.factorIds.includes(factor.factorId)) throw new TypeError(`${factor.factorId} bidirectional mapping missing from subpoint record: ${subpointId}`);
    }
    factorById.set(factor.factorId, factor);
  }
  if (coreFactors === 0) throw new TypeError('at least one core_required factor is required');
  for (const [key, record] of contentRecords) {
    const [dimensionId, subpointId] = key.split(':');
    for (const factorId of record.factorIds) {
      const factor = factorById.get(factorId);
      if (!factor || factor.dimensionId !== dimensionId || !factor.subpointIds.includes(subpointId)) throw new TypeError(`${subpointId} reverse mapping is not bidirectional with factor ${factorId}`);
    }
  }

  assertObject(payload.bookConversionAnalysis, 'bookConversionAnalysis'); const book = payload.bookConversionAnalysis;
  if (!BOOK_APPLICABILITY.has(book.applicability)) throw new TypeError('bookConversionAnalysis applicability must be present or absent');
  for (const field of ['analysis', 'sourceEvidence', 'acceptanceEvidence']) if (!nonEmptyString(book[field])) throw new TypeError(`bookConversionAnalysis ${field} must be non-empty`);
  assertNonEmptyStringArray(book.migrationSteps, 'bookConversionAnalysis migrationSteps');
  assertExactIds(book.coveredSubpoints, REQUIRED_BOOK_SUBPOINT_IDS, 'bookConversionAnalysis coveredSubpoints');
  if (book.noPriceContent !== true) throw new TypeError('bookConversionAnalysis noPriceContent must be true');
  if (containsPriceRelatedText(book)) throw new TypeError('bookConversionAnalysis contains price-related content');
  if (!Array.isArray(book.subpointRecords)) throw new TypeError('bookConversionAnalysis subpointRecords must be an array');
  const bookRecords = new Map();
  for (const record of book.subpointRecords) {
    validateRecord(record, BOOK_PLACEMENTS, 'book subpoint record', book.applicability === 'present');
    if (!REQUIRED_BOOK_SUBPOINT_IDS.includes(record.subpointId)) throw new TypeError(`unsupported book subpoint record: ${record.subpointId}`);
    if (bookRecords.has(record.subpointId)) throw new TypeError(`duplicate book subpoint record: ${record.subpointId}`);
    bookRecords.set(record.subpointId, record);
  }
  for (const id of REQUIRED_BOOK_SUBPOINT_IDS) if (!bookRecords.has(id)) throw new TypeError(`missing book subpoint record: ${id}`);

  if (!Array.isArray(payload.bookConversionFactors)) throw new TypeError('bookConversionFactors must be an array');
  const bookFactorIds = new Set();
  if (book.applicability === 'absent' && payload.bookConversionFactors.length !== 0) throw new TypeError('bookConversionFactors must be empty when product is absent');
  for (const factor of payload.bookConversionFactors) {
    validateFactorBase(factor, 'each book factor', BOOK_PLACEMENTS); assertAnchors(factor.sourceAnchors, factor.factorId);
    if (factorById.has(factor.factorId)) throw new TypeError(`duplicate factorId: ${factor.factorId}`);
    for (const subpointId of factor.subpointIds) {
      const record = bookRecords.get(subpointId);
      if (!record) throw new TypeError(`${factor.factorId} references missing book subpoint: ${subpointId}`);
      if (!record.factorIds.includes(factor.factorId)) throw new TypeError(`${factor.factorId} bidirectional book mapping missing: ${subpointId}`);
    }
    factorById.set(factor.factorId, factor); bookFactorIds.add(factor.factorId);
  }
  if (book.applicability === 'present' && payload.bookConversionFactors.length === 0) throw new TypeError('at least one book factor is required');
  for (const [subpointId, record] of bookRecords) for (const factorId of record.factorIds) {
    const factor = factorById.get(factorId);
    if (!factor || !bookFactorIds.has(factorId) || !factor.subpointIds.includes(subpointId)) throw new TypeError(`${subpointId} reverse mapping is not bidirectional with book factor ${factorId}`);
  }

  validateMatrix(payload.creativeRealizationMatrix, [...payload.factors, ...payload.bookConversionFactors], bookFactorIds);
  if (payload.seriesMechanism !== undefined) validateSeriesMechanism(payload.seriesMechanism);
  return {ok: true, dimensions: 5, subpoints: contentRecords.size, factors: payload.factors.length, coreFactors, bookFactors: payload.bookConversionFactors.length};
}

function readStdin() { return new Promise((resolve, reject) => { let input = ''; process.stdin.setEncoding('utf8'); process.stdin.on('data', (chunk) => { input += chunk; }); process.stdin.on('end', () => resolve(input)); process.stdin.on('error', reject); }); }
if (require.main === module) readStdin().then((input) => process.stdout.write(`${JSON.stringify(validateViralFactorBrief(JSON.parse(input)))}\n`)).catch((error) => { process.stderr.write(`Viral factor brief validation failed: ${error.message}\n`); process.exitCode = 1; });
module.exports = {CORE_PLACEMENTS, REQUIRED_DIMENSION_IDS, REQUIRED_SUBPOINT_IDS, REQUIRED_BOOK_SUBPOINT_IDS, validateViralFactorBrief};
