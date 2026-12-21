const {
  validateCreativeStoryDirection,
  validateNarrativeAddress,
} = require('./validate-creative-story-direction');

const REQUIRED_DIMENSIONS = [
  'hook_fulfillment',
  'storytelling_tone',
  'retention_progression',
  'emotional_progression',
  'bounded_psychology',
  'sentence_continuity',
  'paragraph_progression',
  'story_delivery',
];

const ALLOWED_CONNECTION_TYPES = new Set([
  'subject',
  'action',
  'cause',
  'time',
  'space',
  'emotion',
  'information',
  'relationship',
  'clue',
  'state_change',
  'result',
  'contrast',
  'question_answer',
]);
const SENTENCE_CONTINUITY_MODES = new Set([
  'same_carrier_progression',
  'result_to_consequence',
  'clue_to_understanding',
  'relationship_response',
  'time_space_continuation',
  'causal_handoff',
  'question_answer',
  'deliberate_contrast',
  'other_material_driven',
]);
const CONTINUITY_ANCHOR_TYPES = new Set(['person', 'core_group', 'relationship', 'object', 'clue', 'place', 'task', 'situation', 'result', 'story_promise']);
const BARE_CONNECTOR_PATTERN = /^(?:后来|随后|于是|然后|可|但是|然而|与此同时|这时|那时|那一刻|最终|结果|接着)[，,。；;：:]?$/;
const GENERIC_CONTINUITY_EXPLANATION_PATTERN = /^(?:两句)?(?:相互承接|存在关联|有关联|属于同一主题|继续发展|继续推进|前后相连)[。！]?$/;

const PARAGRAPH_ROLES = new Set([
  'opening_promise',
  'context_setup',
  'action_progression',
  'pressure_escalation',
  'relationship_change',
  'clue_reveal',
  'understanding_change',
  'situation_change',
  'result_reveal',
  'emotional_aftermath',
  'book_conversion',
  'final_payoff',
  'transition',
]);
const GENERIC_PARAGRAPH_DEVELOPMENT_PATTERN = /^(继续|只是)?(解释|说明|补充|承接)(前文|背景|内容|信息|故事)?$|^(继续发展|推进故事|补充背景|承上启下)$/;
const EMOTIONAL_PROGRESSION_MODES = new Set([
  'pressure_escalation',
  'pressure_then_costly_result',
  'sustained_approach',
  'uncertainty_to_understanding',
  'misunderstanding_to_softening',
  'hope_cost_alternation',
  'result_impact',
  'restrained_aftermath',
  'unresolved_tension',
  'other_material_driven',
]);
const EMOTIONAL_NODE_FUNCTIONS = new Set(['build', 'intensify', 'shift', 'release', 'payoff', 'hold_high']);
const EPISODE_POSITIONS = new Set(['single', 'upper', 'middle', 'lower']);
const ENDING_EMOTIONAL_FUNCTIONS = new Set([
  'release',
  'impact',
  'regret',
  'understanding_payoff',
  'relationship_softening',
  'costly_payoff',
  'restrained_aftertaste',
  'staged_crisis',
]);
const RETENTION_MODES = new Set([
  'action_pressure',
  'result_suspense',
  'relationship_change',
  'clue_discovery',
  'understanding_correction',
  'character_fate',
  'key_object',
  'emotional_identification',
  'history_knowledge_gap',
  'other_material_driven',
]);
const RETENTION_RESOLUTION_STATUSES = new Set(['complete', 'staged']);
const GENERIC_RETENTION_STIMULUS_PATTERN = /^(?:(?:更危险|真正可怕)的是[，,]?)?(?:情况)?越来越糟[。！]?$|^(?:真正)?关键的?(?:还)?在后面[。！]?$|^(?:后面|接下来)(?:会)?更精彩[。！]?$|^(?:危机|冲突|悬念)(?:进一步)?升级[。！]?$/;

const APPROVED_HEDGES = ['或许', '也许', '可能', '仿佛', '那一刻他面对的是'];
const SENTENCE_TYPES = new Set(['scene', 'action', 'relationship', 'clue', 'result', 'exposition', 'evaluation', 'transition']);
const TRACKING_CENTER_TYPES = new Set(['person', 'core_group', 'relationship', 'object', 'clue', 'situation', 'result']);
const PROGRESSION_CARRIER_TYPES = new Set(['person', 'core_group', 'relationship', 'object', 'clue', 'situation', 'result', 'scene']);
const PSYCHOLOGY_KINDS = new Set(['sourced_inner_state', 'bounded_inference', 'artistic_reconstruction']);
const CHARACTER_PORTRAYAL_KINDS = new Set([
  'sourced_psychology',
  'bounded_psychology',
  'sourced_direct_dialogue',
  'sourced_indirect_dialogue',
  'narrative_aside',
]);
const CHARACTER_EVIDENCE_LEVELS = new Set(['explicit_source', 'situational_inference']);
const FIXED_WRITTEN_MARKERS = ['进行了', '开展了', '实现了', '发挥了', '体现了'];
const REQUIRED_STYLE_FLAGS = [
  'epicTrailerStyle',
  'adjectivePiling',
];
const LEGACY_STORY_STYLE_FLAGS = ['chronicleStyle', 'flatBiography'];
const STORY_DELIVERY_ROLES = new Set(['in_moment_progression', 'necessary_context', 'transition', 'result_aftermath']);
const ORAL_RISK_FLAGS = new Set([
  'parallelism',
  'summary_tone',
  'four_character_cluster',
  'documentary_voice',
  'relationship_unclear',
  'timeline_unclear',
]);
const ORAL_ENDING_TYPES = new Set(['person', 'core_group', 'action', 'object', 'relationship', 'visible_result', 'scene']);
const REFERENT_TYPES = new Set(['person', 'group', 'place', 'time', 'object', 'event']);
const GENERIC_REFERENT_LABELS = new Set(['他', '她', '他们', '她们', '人物', '队伍', '那里', '这里', '后来', '这时', '那时']);
const REFERENT_MARKER_PATTERN = /他们|她们|这支队伍|这支部队|这个人|那里|这里|那边|这时|那时|后来|随后|那一刻|他|她/g;
const TIME_MARKER_PATTERN = /\d{3,4}年|第二天|当天|天亮前|多年后|后来|随后|这时|那时|那一刻/g;
const REPEATED_EXPLANATION_PATTERNS = [
  { label: '这一步意味着', regex: /这一步意味着/g },
  { label: '真正关键的是', regex: /真正关键的是/g },
  { label: '这不是……而是……', regex: /这不是[^。！？]{0,30}而是/g },
];
const SOURCE_EXCLUSION_REASONS = new Set(['platform_cta', 'duplicate_boilerplate', 'non_narrative_metadata']);
const CONCRETE_CARRIER_TYPES = new Set(['object', 'scene']);
const MATERIAL_SUPPORT_TYPES = new Set(['new_action', 'new_obstacle', 'state_change', 'relationship_change', 'clue_reveal', 'understanding_change', 'situation_change', 'result_impact', 'scene_or_character_reaction', 'book_conversion_step', 'ending_resolution']);
const ABSTRACT_NARRATIVE_TERMS = ['部署', '局面', '方向', '关系', '作用', '优势', '空间', '态势', '形势', '位置', '压力', '联系', '战略', '战术', '意义', '价值', '影响'];
const ABSTRACT_GROUNDING_FIELDS = {
  action_tactical: ['concreteActor', 'concreteLocationOrObject', 'observableAction', 'visibleChange'],
  relationship_change: ['relationshipParties', 'triggerEvidence', 'beforeState', 'afterState'],
  clue_understanding: ['clueCarrier', 'visibleDetail', 'priorJudgment', 'newJudgment'],
  situation_result: ['affectedSubject', 'concreteConditionOrConsequence', 'beforeState', 'afterState'],
};
const HOOK_CONTINUATION_MODES = new Set([
  'current_action',
  'relationship_tension',
  'key_object_or_clue',
  'dialogue_or_psychology',
  'consequence_or_reversal',
  'scene_suspense',
  'context_intensification',
  'other_material_driven',
]);
const STORY_ENGINES = new Set([
  'task_under_pressure',
  'relationship_change',
  'clue_discovery',
  'consequence_or_reversal',
  'character_moment',
  'event_progression',
  'other_material_driven',
]);
const GENERIC_OVERVIEW_RESTART_PATTERN = /(事情发生在\d{3,4}年|让我们把时间拨回|要讲清.{0,12}先要从|下面先介绍|首先了解一下|先来了解一下|从历史背景说起)/;
const GENERIC_GROUNDING_VALUES = new Set([
  '部队', '中国军队', '日军', '有人', '他们', '各部', '各方',
  '位置', '方向', '局面', '关系', '作用', '结果', '那里', '这里',
  '行动', '部署', '推进', '发生变化', '发挥作用', '局面改变', '作用不同', '结果变化',
  '它', '这段经历', '意义', '价值', '影响', '压力', '联系', '具体后果', '新的状态',
]);
const PRICE_CONVERSION_PATTERN = /(价格|低价|便宜|折扣|优惠|满减|包邮|免邮|到手价|性价比|原价|现价|限时价|\d+(?:\.\d+)?元|[一二三四五六七八九]折)/;
const STRUCTURE_COMMENTARY_PATTERN = /(这一段最容易被(?:人)?忽略|观众追着看|这几步的顺序不能倒|看懂了这一层|开头那个问题.*有了答案|最有看点的地方|这里必须解释一下|这条行动线从头到尾)/;
const CONCRETE_STORY_VERB_PATTERN = /(走|跑|摸|攥|拿|递|推|翻|打开|关上|转身|回头|站|坐|停|送|回来|离开|进入|抵达|发现|看见|听见|问|回答|明白|知道|留下|截断|熄灭|断了|到达|交给|接住|抱住|抬起|放下)/;
const DOCUMENTARY_VOICE_PATTERN = /(让我们把时间拨回|历史的车轮|在历史的长河中|值得一提的是|纵观历史|翻开历史的画卷)/;
const MECHANICAL_VOICE_FRAMES = [
  { label: '真正可怕的是', regex: /真正(?:可怕|关键|重要)的是/g },
  { label: '这不是而是', regex: /这不是[^。！？]{0,35}而是/g },
  { label: '谁也没想到', regex: /谁也(?:没|没有)想到/g },
  { label: '也正是在这一刻', regex: /也?正是在这(?:一)?(?:刻|时)/g },
];
const STORY_VOICE_SEGMENT_TYPES = new Set(['story', 'background', 'character', 'book', 'ending', 'mixed']);
const FACT_EVIDENCE_MODES = new Set(['explicit_fact', 'situational_reconstruction']);

function nonEmptyString(value) {
  return typeof value === 'string' && value.trim().length > 0;
}

function objectRecord(value, label) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new TypeError(`${label} must be an object`);
  }
  return value;
}

function nonEmptyStringArray(value, label) {
  if (!Array.isArray(value) || value.length === 0 || value.some((item) => !nonEmptyString(item))) {
    throw new TypeError(`${label} must be a non-empty string array`);
  }
  return value;
}

function assertQuoteInText(quote, text, label) {
  if (!text.includes(quote)) {
    throw new TypeError(`${label} evidence quote must appear in copy`);
  }
}

function nonNegativeInteger(value, label) {
  if (!Number.isInteger(value) || value < 0) throw new TypeError(`${label} must be a non-negative integer`);
  return value;
}

function positiveInteger(value, label) {
  if (!Number.isInteger(value) || value < 1) throw new TypeError(`${label} must be a positive integer`);
  return value;
}

function validateIntegerRange(raw, label, allowZero = false) {
  const range = objectRecord(raw, label);
  const check = allowZero ? nonNegativeInteger : positiveInteger;
  check(range.min, `${label}.min`); check(range.max, `${label}.max`);
  if (range.min > range.max) throw new TypeError(`${label}.min must not exceed max`);
  return range;
}

function validateDimensions(payload) {
  if (!Array.isArray(payload.dimensions)) {
    throw new TypeError('dimensions must be an array');
  }
  const byId = new Map();
  for (const raw of payload.dimensions) {
    const dimension = objectRecord(raw, 'each dimension');
    if (!nonEmptyString(dimension.id) || byId.has(dimension.id)) {
      throw new TypeError('dimension ids must be non-empty and unique');
    }
    byId.set(dimension.id, dimension);
  }
  if (byId.has('anti_chronicle')) throw new TypeError('legacy anti_chronicle self-report is not allowed; use storyDeliveryRecords');
  if (byId.has('sentence_linkage')) throw new TypeError('legacy sentence_linkage self-report is not allowed; use sentence_continuity and sentenceContinuityRecords');
  for (const id of REQUIRED_DIMENSIONS) {
    const dimension = byId.get(id);
    if (!dimension) throw new TypeError(`missing required dimension: ${id}`);
    if (dimension.status !== 'PASS') throw new TypeError(`${id} status must be PASS`);
    const quotes = nonEmptyStringArray(dimension.evidenceQuotes, `${id} evidenceQuotes`);
    quotes.forEach((quote) => assertQuoteInText(quote, payload.copy, id));
  }
}

function validateStoryDelivery(payload) {
  if (!Array.isArray(payload.storyProgressionBeats) || payload.storyProgressionBeats.length === 0) throw new TypeError('storyDeliveryRecords require storyProgressionBeats');
  const beatIds = new Set(payload.storyProgressionBeats.map((beat) => beat && beat.id));
  if (beatIds.has(undefined) || beatIds.has('')) throw new TypeError('storyProgressionBeats need valid ids before story delivery validation');
  if (!Array.isArray(payload.storyDeliveryRecords) || payload.storyDeliveryRecords.length !== payload.sentences.length) {
    throw new TypeError('storyDeliveryRecords must cover every final sentence');
  }

  const records = payload.storyDeliveryRecords.map((raw, index) => {
    const label = `storyDeliveryRecords ${index + 1}`;
    const record = objectRecord(raw, label);
    if (record.sentenceIndex !== index + 1 || record.text !== payload.sentences[index]) throw new TypeError(`${label} must match its final sentence`);
    if (!STORY_DELIVERY_ROLES.has(record.role)) throw new TypeError(`${label}.role is invalid`);
    if (!Array.isArray(record.evidenceSentenceIndexes) || record.evidenceSentenceIndexes.length === 0) throw new TypeError(`${label}.evidenceSentenceIndexes must not be empty`);
    const indexes = record.evidenceSentenceIndexes;
    if (new Set(indexes).size !== indexes.length || indexes.some((value) => !Number.isInteger(value) || value < 1 || value > payload.sentences.length)) throw new TypeError(`${label}.evidenceSentenceIndexes must be unique valid sentence indexes`);
    for (let position = 1; position < indexes.length; position += 1) if (indexes[position] !== indexes[position - 1] + 1) throw new TypeError(`${label}.evidenceSentenceIndexes must be consecutive`);
    if (!indexes.includes(index + 1) || indexes.length > 2) throw new TypeError(`${label} evidence must stay in the current sentence and at most one adjacent sentence`);
    record.__evidenceText = indexes.map((value) => payload.sentences[value - 1]).join('');
    return record;
  });

  const inMomentCoverage = new Set();
  const requireBeatIds = (value, label) => {
    const ids = nonEmptyStringArray(value, label);
    if (new Set(ids).size !== ids.length) throw new TypeError(`${label} must be unique`);
    ids.forEach((id) => { if (!beatIds.has(id)) throw new TypeError(`${label} contains unknown story beat ${id}`); });
    return ids;
  };
  const requireQuotedDetail = (raw, label, evidenceText, descriptionField = 'description') => {
    const detail = objectRecord(raw, label);
    if (!nonEmptyString(detail[descriptionField]) || !nonEmptyString(detail.evidenceQuote)) throw new TypeError(`${label} needs ${descriptionField} and evidenceQuote`);
    if (!evidenceText.includes(detail.evidenceQuote)) throw new TypeError(`${label} evidence must appear in its current or adjacent story sentence`);
    return detail.evidenceQuote;
  };

  records.forEach((record, index) => {
    const label = `storyDeliveryRecords ${index + 1}`;
    const evidenceText = record.__evidenceText;
    if (record.role === 'in_moment_progression') {
      const ids = requireBeatIds(record.storyProgressionBeatIds, `${label}.storyProgressionBeatIds`);
      ids.forEach((id) => inMomentCoverage.add(id));
      const anchorQuote = requireQuotedDetail(record.trackingAnchor, `${label}.trackingAnchor`, evidenceText, 'label');
      const triggerQuote = requireQuotedDetail(record.trigger, `${label}.trigger`, evidenceText);
      const change = objectRecord(record.experiencedChange, `${label}.experiencedChange`);
      for (const field of ['before', 'beforeEvidenceQuote', 'after', 'afterEvidenceQuote']) if (!nonEmptyString(change[field])) throw new TypeError(`${label}.experiencedChange.${field} must be non-empty`);
      if (change.before.trim() === change.after.trim()) throw new TypeError(`${label}.experiencedChange must describe a real before-after change`);
      if (!evidenceText.includes(change.beforeEvidenceQuote) || !evidenceText.includes(change.afterEvidenceQuote)) throw new TypeError(`${label}.experiencedChange evidence must appear in its current or adjacent story sentence`);
      const landedQuote = requireQuotedDetail(record.landedState, `${label}.landedState`, evidenceText);
      const distinctQuotes = new Set([anchorQuote, triggerQuote, change.beforeEvidenceQuote, change.afterEvidenceQuote, landedQuote]);
      if (distinctQuotes.size < 3) throw new TypeError(`${label} needs distinct concrete story evidence; a chronicle recap cannot self-label one summary clause as anchor trigger change and result`);
    } else if (record.role === 'necessary_context') {
      requireBeatIds(record.servesBeatIds, `${label}.servesBeatIds`);
      if (!nonEmptyString(record.clarifies) || !nonEmptyString(record.evidenceQuote) || !payload.sentences[index].includes(record.evidenceQuote)) throw new TypeError(`${label} necessary background needs a concrete current-sentence explanation`);
      if (!Number.isInteger(record.returnSentenceIndex) || record.returnSentenceIndex <= index + 1 || record.returnSentenceIndex > payload.sentences.length) throw new TypeError(`${label} necessary background needs a later returnSentenceIndex`);
    } else if (record.role === 'transition') {
      if (!nonEmptyString(record.fromBeatId) || !beatIds.has(record.fromBeatId) || !nonEmptyString(record.toBeatId) || !beatIds.has(record.toBeatId)) throw new TypeError(`${label} transition must connect two known story beats`);
      const connection = objectRecord(record.connection, `${label}.connection`);
      if (!nonEmptyString(connection.description)) throw new TypeError(`${label}.connection.description must be non-empty`);
      const quotes = nonEmptyStringArray(connection.evidenceQuotes, `${label}.connection.evidenceQuotes`);
      if (new Set(quotes).size < 2 || quotes.some((quote) => !evidenceText.includes(quote))) throw new TypeError(`${label} transition needs two distinct pieces of adjacent story evidence`);
    } else {
      requireBeatIds(record.storyProgressionBeatIds, `${label}.storyProgressionBeatIds`);
      const quotes = [
        requireQuotedDetail(record.trackingAnchor, `${label}.trackingAnchor`, evidenceText, 'label'),
        requireQuotedDetail(record.result, `${label}.result`, evidenceText),
        requireQuotedDetail(record.landedState, `${label}.landedState`, evidenceText),
      ];
      if (new Set(quotes).size < 2) throw new TypeError(`${label} result or aftermath needs distinct concrete story evidence`);
    }
  });

  for (const beatId of beatIds) if (!inMomentCoverage.has(beatId)) throw new TypeError(`story beat ${beatId} lacks in-moment story delivery`);
  records.forEach((record, index) => {
    if (record.role !== 'necessary_context') return;
    const target = records[record.returnSentenceIndex - 1];
    const targetIds = target && target.role === 'in_moment_progression' ? target.storyProgressionBeatIds : [];
    if (!record.servesBeatIds.some((id) => targetIds.includes(id))) throw new TypeError(`storyDeliveryRecords ${index + 1} background must return to the same story beat it serves`);
  });
  records.forEach((record) => { delete record.__evidenceText; });
  return records.length;
}

function validateSentenceContinuity(payload) {
  if (Object.prototype.hasOwnProperty.call(payload, 'sentenceLinks')) throw new TypeError('legacy sentenceLinks are not allowed; use sentenceContinuityRecords');
  const plan = objectRecord(payload.sentenceContinuityPlan, 'sentenceContinuityPlan');
  if (plan.fixedContinuityFormulaApplied !== false) throw new TypeError('sentenceContinuityPlan.fixedContinuityFormulaApplied must be false');
  if (!nonEmptyString(plan.rationale)) throw new TypeError('sentenceContinuityPlan.rationale must explain the material-driven continuity choice');
  if (!Array.isArray(payload.sentenceContinuityRecords) || payload.sentenceContinuityRecords.length !== payload.sentences.length - 1) {
    throw new TypeError('sentenceContinuityRecords must cover every adjacent sentence pair');
  }

  const referentResolves = (sentenceIndex, quote, anchorId) => {
    if (!Array.isArray(payload.listeningClarityRecords)) return false;
    const record = payload.listeningClarityRecords[sentenceIndex - 1];
    return Boolean(record && Array.isArray(record.referentRecords) && record.referentRecords.some((referent) => referent.surface === quote && referent.resolvedTo === anchorId));
  };
  const normalizedAnchor = (value) => value.replace(/^(?:这个|这份|这张|这支|这些|那支|那个)/, '').replace(/[，。！？；：]/g, '');

  payload.sentenceContinuityRecords.forEach((raw, index) => {
    const label = `sentenceContinuityRecords ${index + 1}`;
    const record = objectRecord(raw, label);
    const fromSentence = payload.sentences[index];
    const toSentence = payload.sentences[index + 1];
    if (record.fromIndex !== index + 1 || record.toIndex !== index + 2) throw new TypeError(`${label} must match its adjacent sentence indexes`);
    if (!SENTENCE_CONTINUITY_MODES.has(record.mode)) throw new TypeError(`${label}.mode is invalid`);
    if (record.status !== 'PASS') throw new TypeError(`${label}.status must be PASS`);

    const fromCarry = objectRecord(record.fromCarry, `${label}.fromCarry`);
    const toDevelopment = objectRecord(record.toDevelopment, `${label}.toDevelopment`);
    for (const [detail, detailLabel, sentence] of [[fromCarry, 'fromCarry', fromSentence], [toDevelopment, 'toDevelopment', toSentence]]) {
      if (!nonEmptyString(detail.description) || !nonEmptyString(detail.evidenceQuote) || !sentence.includes(detail.evidenceQuote)) throw new TypeError(`${label}.${detailLabel} needs concrete evidence in its own sentence`);
      if (BARE_CONNECTOR_PATTERN.test(detail.evidenceQuote.trim())) throw new TypeError(`${label}.${detailLabel} connector word is not continuity evidence; bare connector cannot carry development`);
    }
    if (fromCarry.description.trim() === toDevelopment.description.trim()) throw new TypeError(`${label} target sentence must add a new development instead of repeating the source state`);

    const anchor = objectRecord(record.continuityAnchor, `${label}.continuityAnchor`);
    for (const field of ['id', 'label', 'fromEvidenceQuote', 'toEvidenceQuote']) if (!nonEmptyString(anchor[field])) throw new TypeError(`${label}.continuityAnchor.${field} must be non-empty`);
    if (!CONTINUITY_ANCHOR_TYPES.has(anchor.type)) throw new TypeError(`${label}.continuityAnchor.type is invalid`);
    if (!fromSentence.includes(anchor.fromEvidenceQuote)) throw new TypeError(`${label} source continuity anchor must appear in the source sentence`);
    if (!toSentence.includes(anchor.toEvidenceQuote)) throw new TypeError(`${label} target continuity anchor must appear in the target sentence`);
    if (BARE_CONNECTOR_PATTERN.test(anchor.fromEvidenceQuote.trim()) || BARE_CONNECTOR_PATTERN.test(anchor.toEvidenceQuote.trim())) throw new TypeError(`${label} connector word cannot be the continuity anchor`);

    const fromAnchor = normalizedAnchor(anchor.fromEvidenceQuote);
    const toAnchor = normalizedAnchor(anchor.toEvidenceQuote);
    const lexicalAnchorShared = fromAnchor.includes(toAnchor) || toAnchor.includes(fromAnchor);
    const referentAnchorShared = referentResolves(index + 1, anchor.fromEvidenceQuote, anchor.id) || referentResolves(index + 2, anchor.toEvidenceQuote, anchor.id);
    if (!['causal_handoff', 'deliberate_contrast', 'other_material_driven'].includes(record.mode) && !lexicalAnchorShared && !referentAnchorShared) {
      throw new TypeError(`${label} continuity anchor is not shared by the same story carrier; false connection labels are not allowed`);
    }

    if (!nonEmptyString(record.bridgeExplanation) || GENERIC_CONTINUITY_EXPLANATION_PATTERN.test(record.bridgeExplanation.trim())) throw new TypeError(`${label}.bridgeExplanation must specifically explain how the target catches the source`);
    if (record.mode === 'other_material_driven' && !nonEmptyString(record.materialDrivenReason)) throw new TypeError(`${label}.materialDrivenReason is required for other_material_driven continuity`);
    if (record.mode === 'causal_handoff') {
      const handoff = objectRecord(record.handoff, `${label}.handoff`);
      for (const field of ['fromCarrierId', 'toCarrierId', 'sharedPromise', 'fromResultEvidenceQuote', 'toEntryEvidenceQuote', 'causalExplanation']) if (!nonEmptyString(handoff[field])) throw new TypeError(`${label}.handoff.${field} must be non-empty`);
      if (handoff.fromCarrierId === handoff.toCarrierId) throw new TypeError(`${label}.handoff must describe a real carrier change`);
      if (!fromSentence.includes(handoff.fromResultEvidenceQuote) || !toSentence.includes(handoff.toEntryEvidenceQuote)) throw new TypeError(`${label}.handoff needs source-result and target-entry evidence`);
      if (BARE_CONNECTOR_PATTERN.test(handoff.toEntryEvidenceQuote.trim())) throw new TypeError(`${label}.handoff cannot rely on a bare connector`);
    }
  });
  return payload.sentenceContinuityRecords.length;
}

function validateSelectedStoryRealization(payload) {
  const registry = objectRecord(payload.factRegistry, 'factRegistry');
  if (!nonEmptyString(registry.revision) || !Array.isArray(registry.facts) || registry.facts.length === 0) throw new TypeError('factRegistry needs a revision and verified facts');
  const facts = new Map();
  registry.facts.forEach((raw, index) => {
    const fact = objectRecord(raw, `factRegistry fact ${index + 1}`);
    if (!nonEmptyString(fact.factId) || facts.has(fact.factId) || !nonEmptyString(fact.statement)) throw new TypeError('factRegistry facts need unique factId and statement');
    nonEmptyStringArray(fact.sourceIds, `factRegistry fact ${fact.factId} sourceIds`);
    facts.set(fact.factId, fact);
  });

  const handoff = objectRecord(payload.selectedStoryHandoff, 'selectedStoryHandoff');
  for (const field of ['selectedCandidateId', 'candidateRevision', 'factRegistryRevision', 'episodeId', 'mainlinePromise']) if (!nonEmptyString(handoff[field])) throw new TypeError(`selectedStoryHandoff.${field} must be non-empty`);
  if (handoff.status !== 'PASS') throw new TypeError('selectedStoryHandoff.status must be PASS');
  if (handoff.factRegistryRevision !== registry.revision) throw new TypeError('selectedStoryHandoff factRegistryRevision must match the locked fact registry');
  if (typeof handoff.bookConversionRequired !== 'boolean') throw new TypeError('selectedStoryHandoff.bookConversionRequired must be boolean');
  const nodeIds = nonEmptyStringArray(handoff.nodeIds, 'selectedStoryHandoff.nodeIds');
  if (new Set(nodeIds).size !== nodeIds.length) throw new TypeError('selectedStoryHandoff.nodeIds must be unique');
  if (!Array.isArray(handoff.protectedNarrativeSpaceIds) || handoff.protectedNarrativeSpaceIds.some((id) => !nonEmptyString(id))) throw new TypeError('selectedStoryHandoff.protectedNarrativeSpaceIds must be a string array');

  const map = objectRecord(payload.part1MaterialRealizationMap, 'part1MaterialRealizationMap');
  if (map.status !== 'PASS' || map.fixedStageFormulaApplied !== false) throw new TypeError('part1MaterialRealizationMap must PASS without a fixed stage formula');
  if (map.selectedCandidateId !== handoff.selectedCandidateId || map.candidateRevision !== handoff.candidateRevision) throw new TypeError('part1MaterialRealizationMap must bind the selected candidate revision');
  if (map.copyRevision !== payload.copyRevision) throw new TypeError('part1MaterialRealizationMap.copyRevision must match copyRevision');
  if (!Array.isArray(map.omittedNodeIds) || map.omittedNodeIds.length !== 0) throw new TypeError('selected story nodes cannot be silently omitted; return upstream when a node is invalid');
  if (!Array.isArray(map.nodes) || map.nodes.length !== nodeIds.length) throw new TypeError('part1MaterialRealizationMap must realize every selected story node');
  if (!Array.isArray(payload.storyProgressionBeats) || payload.storyProgressionBeats.length === 0) {
    throw new TypeError('storyProgressionBeats must be present; legacy actionBeats/actionOnlyRetell cannot replace the dynamic story progression contract');
  }
  const knownBeatIds = new Set(payload.storyProgressionBeats.map((beat) => beat && beat.id));
  const realized = new Set();
  map.nodes.forEach((raw, index) => {
    const record = objectRecord(raw, `part1MaterialRealizationMap node ${index + 1}`);
    if (!nodeIds.includes(record.nodeId) || realized.has(record.nodeId)) throw new TypeError(`unknown or duplicate selected story node ${record.nodeId}`);
    if (!facts.has(record.factId)) throw new TypeError(`selected story node ${record.nodeId} uses an unknown fact outside the verified fact registry`);
    if (!['direct', 'merged'].includes(record.realizationMode)) throw new TypeError(`selected story node ${record.nodeId} realizationMode is invalid`);
    const beatIds = nonEmptyStringArray(record.storyProgressionBeatIds, `selected story node ${record.nodeId} storyProgressionBeatIds`);
    if (beatIds.some((id) => !knownBeatIds.has(id))) throw new TypeError(`selected story node ${record.nodeId} must link current story progression beats`);
    if (!Array.isArray(record.sentenceIndexes) || record.sentenceIndexes.length === 0) throw new TypeError(`selected story node ${record.nodeId} needs sentence indexes`);
    const evidenceText = record.sentenceIndexes.map((sentenceIndex) => {
      if (!Number.isInteger(sentenceIndex) || sentenceIndex < 1 || sentenceIndex > payload.sentences.length) throw new TypeError(`selected story node ${record.nodeId} has an invalid sentence index`);
      return payload.sentences[sentenceIndex - 1];
    }).join('');
    nonEmptyStringArray(record.evidenceQuotes, `selected story node ${record.nodeId} evidenceQuotes`).forEach((quote) => {
      if (!evidenceText.includes(quote)) throw new TypeError(`selected story node ${record.nodeId} evidence must appear in its final sentences`);
    });
    if (!nonEmptyString(record.contribution)) throw new TypeError(`selected story node ${record.nodeId} contribution must be concrete`);
    realized.add(record.nodeId);
  });
  for (const nodeId of nodeIds) if (!realized.has(nodeId)) throw new TypeError(`every selected story node must be realized; missing ${nodeId}`);
  return { checkedSelectedStoryNodes: realized.size, selectedCandidateId: handoff.selectedCandidateId };
}

function validateStoryVoice(payload) {
  const plan = objectRecord(payload.storyVoicePlan, 'storyVoicePlan');
  if (plan.status !== 'PASS' || plan.fixedVoiceFormulaApplied !== false) throw new TypeError('storyVoicePlan must PASS without a fixed voice formula');
  for (const field of ['voiceKey', 'audience', 'narrativeDistance', 'rhythmRationale', 'concreteLanguageRationale']) if (!nonEmptyString(plan[field])) throw new TypeError(`storyVoicePlan.${field} must be non-empty`);
  nonEmptyStringArray(plan.referenceMechanismIds, 'storyVoicePlan.referenceMechanismIds');
  if (DOCUMENTARY_VOICE_PATTERN.test(payload.copy)) throw new TypeError('documentary voice opening is not allowed in the final spoken story');
  for (const frame of MECHANICAL_VOICE_FRAMES) {
    if (allTextMatches(payload.copy, frame.regex).length >= 2) throw new TypeError(`copy repeats the mechanical AI transition frame ${frame.label}`);
  }
  if (!Array.isArray(payload.storyVoiceRealizationRecords) || payload.storyVoiceRealizationRecords.length !== payload.paragraphs.length) throw new TypeError('storyVoiceRealizationRecords must cover every final paragraph');
  payload.storyVoiceRealizationRecords.forEach((raw, index) => {
    const record = objectRecord(raw, `storyVoiceRealizationRecords ${index + 1}`);
    const paragraph = payload.paragraphs[index];
    if (record.paragraphIndex !== index + 1 || record.paragraphText !== paragraph) throw new TypeError(`storyVoiceRealizationRecords ${index + 1} must reproduce its paragraph`);
    if (record.voiceKey !== plan.voiceKey) throw new TypeError(`storyVoiceRealizationRecords ${index + 1} must keep the same narrator voice`);
    if (!STORY_VOICE_SEGMENT_TYPES.has(record.segmentType) || record.status !== 'PASS') throw new TypeError(`storyVoiceRealizationRecords ${index + 1} segmentType or status is invalid`);
    for (const field of ['concreteVerbEvidenceQuote', 'oralEvidenceQuote']) {
      if (!nonEmptyString(record[field]) || !paragraph.includes(record[field])) throw new TypeError(`storyVoiceRealizationRecords ${index + 1}.${field} must appear in the paragraph`);
    }
    if (!CONCRETE_STORY_VERB_PATTERN.test(record.concreteVerbEvidenceQuote)) throw new TypeError(`storyVoiceRealizationRecords ${index + 1} needs a concrete story verb instead of an abstract label`);
    if (!nonEmptyString(record.voiceContinuityExplanation) || /^(?:口语化|自然|保持一致|像人话)[。！]?$/.test(record.voiceContinuityExplanation.trim())) throw new TypeError(`storyVoiceRealizationRecords ${index + 1} needs a specific voice continuity explanation`);
  });
  return payload.storyVoiceRealizationRecords.length;
}

function validateBookConversion(payload) {
  if (PRICE_CONVERSION_PATTERN.test(payload.copy)) throw new TypeError('price, discount or shipping language is not allowed in Part 1 book conversion');
  const record = objectRecord(payload.bookConversionRealizationRecord, 'bookConversionRealizationRecord');
  const required = Boolean(payload.selectedStoryHandoff && payload.selectedStoryHandoff.bookConversionRequired);
  if (!['present', 'absent'].includes(record.applicability)) throw new TypeError('bookConversionRealizationRecord.applicability is invalid');
  if (record.applicability === 'absent') {
    if (required) throw new TypeError('book conversion is required by the selected story handoff');
    if (!Array.isArray(record.segmentSentenceIndexes) || record.segmentSentenceIndexes.length !== 0 || !nonEmptyString(record.reason)) throw new TypeError('absent book conversion needs an empty segment list and reason');
    return { applicability: 'absent', checkedUseScenarios: 0 };
  }
  if (!required) throw new TypeError('book conversion cannot be added when the selected story handoff marks it absent');
  if (record.status !== 'PASS' || record.fixedPlacementFormulaApplied !== false || record.noPriceContent !== true) throw new TypeError('book conversion must PASS without a fixed placement formula and without price content');
  if (!Array.isArray(record.segmentSentenceIndexes) || record.segmentSentenceIndexes.length === 0) throw new TypeError('book conversion segmentSentenceIndexes must not be empty');
  let prior = 0;
  record.segmentSentenceIndexes.forEach((sentenceIndex) => {
    if (!Number.isInteger(sentenceIndex) || sentenceIndex <= prior || sentenceIndex < 1 || sentenceIndex > payload.sentences.length) throw new TypeError('book conversion segment sentence indexes must be valid and ordered');
    prior = sentenceIndex;
  });
  const segmentText = record.segmentSentenceIndexes.map((index) => payload.sentences[index - 1]).join('');
  const beatIds = new Set(payload.storyProgressionBeats.map((beat) => beat && beat.id));
  const entry = objectRecord(record.storyEntry, 'book conversion storyEntry');
  if (!Number.isInteger(entry.sentenceIndex) || entry.sentenceIndex >= record.segmentSentenceIndexes[0] || !beatIds.has(entry.storyProgressionBeatId) || !nonEmptyString(entry.deliveredStoryValue) || !nonEmptyString(entry.evidenceQuote) || !payload.sentences[entry.sentenceIndex - 1].includes(entry.evidenceQuote)) throw new TypeError('book conversion storyEntry must follow delivered story value before the product segment');
  const unmet = objectRecord(record.unmetNeed, 'book conversion unmetNeed');
  if (!['knowledge', 'emotion', 'identity'].includes(unmet.type) || !nonEmptyString(unmet.description) || !nonEmptyString(unmet.evidenceQuote) || !payload.sentences[entry.sentenceIndex - 1].includes(unmet.evidenceQuote)) throw new TypeError('book conversion unmetNeed must be concrete in the pre-conversion story');
  for (const [field, fields] of [['productBridge', ['description', 'evidenceQuote']], ['desireShift', ['from', 'to', 'evidenceQuote']]]) {
    const detail = objectRecord(record[field], `book conversion ${field}`);
    fields.forEach((name) => { if (!nonEmptyString(detail[name])) throw new TypeError(`book conversion ${field}.${name} must be non-empty`); });
    if (!segmentText.includes(detail.evidenceQuote)) throw new TypeError(`book conversion ${field} evidence must appear in the product segment`);
  }
  if (record.desireShift.from.trim() === record.desireShift.to.trim()) throw new TypeError('book conversion desireShift must change from story interest to further understanding');
  if (!Array.isArray(record.useScenarios) || record.useScenarios.length === 0) throw new TypeError('book conversion needs at least one material-appropriate use scenario');
  record.useScenarios.forEach((raw, index) => {
    const scenario = objectRecord(raw, `book conversion useScenario ${index + 1}`);
    if (!nonEmptyString(scenario.scenario) || !nonEmptyString(scenario.evidenceQuote) || !segmentText.includes(scenario.evidenceQuote)) throw new TypeError(`book conversion useScenario ${index + 1} must appear in the segment`);
  });
  const retention = objectRecord(record.retentionProtection, 'book conversion retentionProtection');
  if (!nonEmptyString(retention.explanation) || !beatIds.has(retention.beforeStoryBeatId) || !beatIds.has(retention.returnStoryBeatId)) throw new TypeError('book conversion retentionProtection must bind the story before and after the product segment');
  const returnToStory = objectRecord(record.returnToStory, 'book conversion returnToStory');
  if (!Number.isInteger(returnToStory.sentenceIndex) || returnToStory.sentenceIndex <= record.segmentSentenceIndexes.at(-1) || !beatIds.has(returnToStory.storyProgressionBeatId) || returnToStory.storyProgressionBeatId !== retention.returnStoryBeatId || !nonEmptyString(returnToStory.evidenceQuote) || !payload.sentences[returnToStory.sentenceIndex - 1].includes(returnToStory.evidenceQuote)) throw new TypeError('book conversion must return to the story after the product segment');
  if (!nonEmptyString(record.emotionalClosureEvidenceQuote) || !payload.sentences.slice(returnToStory.sentenceIndex - 1).join('').includes(record.emotionalClosureEvidenceQuote)) throw new TypeError('book conversion needs emotional closure after returning to the story');
  return { applicability: 'present', checkedUseScenarios: record.useScenarios.length };
}

function validateEndingClosure(payload) {
  const record = objectRecord(payload.endingClosureRecord, 'endingClosureRecord');
  if (record.status !== 'PASS') throw new TypeError('endingClosureRecord.status must be PASS');
  if (!EPISODE_POSITIONS.has(record.episodePosition) || !['complete', 'staged'].includes(record.closureStatus)) throw new TypeError('endingClosureRecord episodePosition or closureStatus is invalid');
  if (record.hookTrackingPromise !== payload.hookContinuationRecord.trackingPromise) throw new TypeError('endingClosureRecord must bind the selected Hook tracking promise');
  const beatIds = new Set(payload.storyProgressionBeats.map((beat) => beat && beat.id));
  if (!beatIds.has(record.finalStoryProgressionBeatId)) throw new TypeError('endingClosureRecord must bind the final current story progression beat');
  const validateEndingDetail = (raw, label) => {
    const detail = objectRecord(raw, label);
    if (!nonEmptyString(detail.description) || !Number.isInteger(detail.sentenceIndex) || detail.sentenceIndex < 1 || detail.sentenceIndex > payload.sentences.length || !nonEmptyString(detail.evidenceQuote) || !payload.sentences[detail.sentenceIndex - 1].includes(detail.evidenceQuote)) throw new TypeError(`${label} needs actual evidence in its final story sentence`);
    return detail;
  };
  const answer = validateEndingDetail(record.answer, 'endingClosureRecord answer');
  const promiseTerms = nonEmptyStringArray(answer.promiseTerms, 'endingClosureRecord answer.promiseTerms');
  if (promiseTerms.some((term) => term.length < 2 || !record.hookTrackingPromise.includes(term) || !answer.evidenceQuote.includes(term))) throw new TypeError('endingClosureRecord answer evidence must answer the Hook promise with shared concrete terms');
  const consequence = validateEndingDetail(record.consequence, 'endingClosureRecord consequence');
  if (!ORAL_ENDING_TYPES.has(consequence.type)) throw new TypeError('endingClosureRecord consequence type is invalid');
  const finalImage = objectRecord(record.finalImage, 'endingClosureRecord finalImage');
  if (!ORAL_ENDING_TYPES.has(finalImage.type) || !nonEmptyString(finalImage.evidenceQuote) || !payload.sentences.at(-1).includes(finalImage.evidenceQuote)) throw new TypeError('endingClosureRecord finalImage must appear in the final sentence');
  if (record.episodePosition === 'single' || record.episodePosition === 'lower') {
    if (record.closureStatus !== 'complete' || record.remainingQuestion !== null) throw new TypeError('single and lower episodes need complete current-story closure');
  } else if (record.closureStatus !== 'staged' || !nonEmptyString(record.remainingQuestion)) {
    throw new TypeError('upper and middle episodes need a specific staged remaining question');
  }
  if (!payload.sentences[answer.sentenceIndex - 1].includes(payload.retentionProgressionRecord.endingResolution.evidenceQuote)) throw new TypeError('ending answer must align with the retention resolution evidence');
  if (!payload.sentences[consequence.sentenceIndex - 1].includes(payload.emotionalProgressionRecord.endingFunction.evidenceQuote)) throw new TypeError('ending consequence must align with the emotional payoff evidence');
  if (payload.bookConversionRealizationRecord.applicability === 'present') {
    const expected = payload.bookConversionRealizationRecord.returnToStory.evidenceQuote;
    if (record.bookReturnEvidenceQuote !== expected) throw new TypeError('endingClosureRecord must bind the actual return from the book segment to the story');
  } else if (record.bookReturnEvidenceQuote !== null) throw new TypeError('endingClosureRecord.bookReturnEvidenceQuote must be null when book conversion is absent');
  return record.closureStatus;
}

function validateFactRegistryBinding(payload) {
  const registry = objectRecord(payload.factRegistry, 'factRegistry');
  if (!nonEmptyString(registry.revision) || !Array.isArray(registry.facts) || registry.facts.length === 0) throw new TypeError('factRegistry needs a locked revision and facts');
  const facts = new Set();
  registry.facts.forEach((raw, index) => {
    const fact = objectRecord(raw, `factRegistry fact ${index + 1}`);
    if (!nonEmptyString(fact.factId) || facts.has(fact.factId) || !nonEmptyString(fact.statement)) throw new TypeError('factRegistry fact ids must be unique and statements non-empty');
    nonEmptyStringArray(fact.sourceIds, `factRegistry fact ${fact.factId} sourceIds`);
    facts.add(fact.factId);
  });
  if (!Array.isArray(payload.factToSceneRecords) || payload.factToSceneRecords.length === 0) throw new TypeError('factToSceneRecords must be non-empty');
  const sceneSentences = new Set(payload.sentenceAnalysis.filter((item) => item.type === 'scene').map((item) => item.sentenceIndex));
  const covered = new Set();
  payload.factToSceneRecords.forEach((raw, index) => {
    const record = objectRecord(raw, `factToSceneRecords ${index + 1}`);
    if (!facts.has(record.factId)) throw new TypeError(`factToSceneRecords ${index + 1} uses an unknown fact outside the locked fact registry`);
    if (!FACT_EVIDENCE_MODES.has(record.evidenceMode)) throw new TypeError(`factToSceneRecords ${index + 1} evidenceMode is invalid`);
    const basisFactIds = nonEmptyStringArray(record.basisFactIds, `factToSceneRecords ${index + 1} basisFactIds`);
    if (basisFactIds.some((id) => !facts.has(id)) || !basisFactIds.includes(record.factId)) throw new TypeError(`factToSceneRecords ${index + 1} basis facts must come from the locked fact registry`);
    if (!nonEmptyString(record.factualBasis) || !nonEmptyString(record.allowedReconstruction)) throw new TypeError(`factToSceneRecords ${index + 1} needs bounded factual basis and reconstruction`);
    if (record.forbiddenInferencePresent !== false) throw new TypeError(`factToSceneRecords ${index + 1}.forbiddenInferencePresent must be false`);
    if (record.evidenceMode === 'situational_reconstruction') {
      for (const field of ['introducesNewKeyFact', 'changesActionReason', 'changesCausality', 'changesOutcome']) if (record[field] !== false) throw new TypeError(`situational reconstruction cannot ${field}`);
    }
    nonEmptyStringArray(record.sceneEvidenceQuotes, `factToSceneRecords ${index + 1} sceneEvidenceQuotes`).forEach((quote) => {
      assertQuoteInText(quote, payload.copy, `factToSceneRecords ${index + 1}`);
      payload.sentences.forEach((sentence, sentenceIndex) => { if (sentence.includes(quote) || quote.includes(sentence)) covered.add(sentenceIndex + 1); });
    });
  });
  for (const sentenceIndex of sceneSentences) if (!covered.has(sentenceIndex)) throw new TypeError(`scene sentence ${sentenceIndex} lacks fact-registry-bound scene coverage`);
  return payload.factToSceneRecords.length;
}

function validateParagraphProgressions(payload) {
  if (Object.prototype.hasOwnProperty.call(payload, 'paragraphLoops')) {
    throw new TypeError('legacy paragraphLoops are not allowed; use paragraphProgressionRecords');
  }
  if (!Array.isArray(payload.paragraphProgressionRecords) || payload.paragraphProgressionRecords.length !== payload.paragraphs.length) {
    throw new TypeError('paragraphProgressionRecords must cover every paragraph');
  }
  payload.paragraphProgressionRecords.forEach((raw, index) => {
    const record = objectRecord(raw, `paragraph progression ${index + 1}`);
    const paragraph = payload.paragraphs[index];
    if (record.paragraphIndex !== index + 1) throw new TypeError(`paragraph progression ${index + 1} index must match`);
    if (record.paragraphText !== paragraph) throw new TypeError(`paragraph progression ${index + 1} paragraphText must match its paragraph exactly`);
    if (!PARAGRAPH_ROLES.has(record.paragraphRole)) throw new TypeError(`paragraph progression ${index + 1} paragraphRole is invalid`);

    const entry = objectRecord(record.entryConnection, `paragraph progression ${index + 1} entryConnection`);
    if (index === 0) {
      if (entry.type !== 'hook_promise' || entry.continuesHookPromise !== true || entry.previousEvidenceQuote !== null) {
        throw new TypeError('first paragraph must continue the Hook promise without previous-paragraph evidence');
      }
    } else {
      if (!ALLOWED_CONNECTION_TYPES.has(entry.type)) {
        throw new TypeError(`paragraph progression ${index + 1} entryConnection type is invalid`);
      }
      if (!nonEmptyString(entry.previousEvidenceQuote) || !payload.paragraphs[index - 1].includes(entry.previousEvidenceQuote)) {
        throw new TypeError(`paragraph progression ${index + 1} previous evidence must appear in the previous paragraph`);
      }
    }
    if (!nonEmptyString(entry.currentEvidenceQuote) || !paragraph.includes(entry.currentEvidenceQuote)) {
      throw new TypeError(`paragraph progression ${index + 1} current entry evidence must appear in its paragraph`);
    }

    for (const field of ['newDevelopment', 'newStateOrUnderstanding', 'mainlineContribution']) {
      const detail = objectRecord(record[field], `paragraph progression ${index + 1} ${field}`);
      if (!nonEmptyString(detail.value) || GENERIC_PARAGRAPH_DEVELOPMENT_PATTERN.test(detail.value.trim())) {
        throw new TypeError(`paragraph progression ${index + 1} ${field} must name a specific development, not explanation-only wording`);
      }
      if (!nonEmptyString(detail.evidenceQuote) || !paragraph.includes(detail.evidenceQuote)) {
        throw new TypeError(`paragraph progression ${index + 1} ${field} evidence must appear in its paragraph`);
      }
    }

    if (record.exitPull !== null && record.exitPull !== undefined) {
      const exitPull = objectRecord(record.exitPull, `paragraph progression ${index + 1} exitPull`);
      if (exitPull.necessary !== true || !nonEmptyString(exitPull.value)) {
        throw new TypeError(`paragraph progression ${index + 1} exitPull must be genuinely necessary when used`);
      }
      if (!nonEmptyString(exitPull.evidenceQuote) || !paragraph.includes(exitPull.evidenceQuote)) {
        throw new TypeError(`paragraph progression ${index + 1} exitPull evidence must appear in its paragraph`);
      }
    }
    if (record.status !== 'PASS') throw new TypeError(`paragraph progression ${index + 1} status must be PASS`);
  });
  return payload.paragraphProgressionRecords.length;
}

function validateEmotionalProgression(payload) {
  if (Object.prototype.hasOwnProperty.call(payload, 'emotionCurve')) {
    throw new TypeError('legacy emotionCurve is not allowed; use emotionalProgressionRecord');
  }
  const record = objectRecord(payload.emotionalProgressionRecord, 'emotionalProgressionRecord');
  if (record.status !== 'PASS') throw new TypeError('emotionalProgressionRecord status must be PASS');
  if (!EPISODE_POSITIONS.has(record.episodePosition)) throw new TypeError('emotionalProgressionRecord episodePosition is invalid');
  if (!EMOTIONAL_PROGRESSION_MODES.has(record.progressionMode)) throw new TypeError('emotionalProgressionRecord progressionMode is invalid');
  if (record.fixedThreeStageFormulaApplied !== false) throw new TypeError('emotionalProgressionRecord must not apply a fixed three-stage formula');
  if (!nonEmptyString(record.rationale)) throw new TypeError('emotionalProgressionRecord rationale must explain the current story mechanism');
  if (!Array.isArray(record.nodes) || record.nodes.length < 2) {
    throw new TypeError('emotionalProgressionRecord needs at least two material-backed change nodes');
  }

  const beatById = new Map((payload.storyProgressionBeats || []).map((beat) => [beat.id, beat]));
  const ids = new Set();
  let previousSentenceIndex = 0;
  record.nodes.forEach((raw, index) => {
    const node = objectRecord(raw, `emotional progression node ${index + 1}`);
    if (!nonEmptyString(node.id) || ids.has(node.id)) throw new TypeError('emotional progression node ids must be non-empty and unique');
    ids.add(node.id);
    if (!Number.isInteger(node.sentenceIndex) || node.sentenceIndex < 1 || node.sentenceIndex > payload.sentences.length || node.sentenceIndex < previousSentenceIndex) {
      throw new TypeError(`emotional progression node ${index + 1} sentenceIndex must follow copy order`);
    }
    previousSentenceIndex = node.sentenceIndex;
    const beat = beatById.get(node.storyProgressionBeatId);
    if (!beat || !Array.isArray(beat.sentenceIndexes) || !beat.sentenceIndexes.includes(node.sentenceIndex)) {
      throw new TypeError(`emotional progression node ${index + 1} must bind a matching storyProgressionBeatId`);
    }
    if (!nonEmptyString(node.triggerEvidenceQuote) || !payload.sentences[node.sentenceIndex - 1].includes(node.triggerEvidenceQuote)) {
      throw new TypeError(`emotional progression node ${index + 1} trigger evidence must appear in its sentence`);
    }
    for (const field of ['audienceBefore', 'audienceAfter', 'changeReason']) {
      if (!nonEmptyString(node[field])) throw new TypeError(`emotional progression node ${index + 1} ${field} must be specific`);
    }
    if (node.audienceBefore.trim() === node.audienceAfter.trim()) {
      throw new TypeError(`emotional progression node ${index + 1} audienceBefore and audienceAfter must show an audience state change`);
    }
    if (!EMOTIONAL_NODE_FUNCTIONS.has(node.function)) throw new TypeError(`emotional progression node ${index + 1} function is invalid`);
    if (Object.prototype.hasOwnProperty.call(node, 'intensity')) throw new TypeError('emotional progression nodes must not use numeric intensity as proof');
  });

  const ending = objectRecord(record.endingFunction, 'emotionalProgressionRecord endingFunction');
  if (!ENDING_EMOTIONAL_FUNCTIONS.has(ending.type)) throw new TypeError('emotional ending function type is invalid');
  if (!nonEmptyString(ending.evidenceQuote) || !payload.sentences.at(-1).includes(ending.evidenceQuote)) {
    throw new TypeError('emotional ending evidence must appear in the final sentence');
  }
  if (!nonEmptyString(ending.stagePromisePayoff)) throw new TypeError('emotional ending must explain the stage promise payoff');
  const serialLead = record.episodePosition === 'upper' || record.episodePosition === 'middle';
  if (serialLead) {
    if (ending.type === 'staged_crisis' && ending.opensNextEpisode !== true) throw new TypeError('a staged crisis must explicitly open the next episode');
  } else {
    if (ending.type === 'staged_crisis' || ending.opensNextEpisode !== false) throw new TypeError('single and lower episodes need a current-story emotional payoff');
  }
  return record.nodes.length;
}

function validateRetentionProgression(payload) {
  const record = objectRecord(payload.retentionProgressionRecord, 'retentionProgressionRecord');
  if (record.status !== 'PASS') throw new TypeError('retentionProgressionRecord status must be PASS');
  if (!EPISODE_POSITIONS.has(record.episodePosition)) throw new TypeError('retentionProgressionRecord episodePosition is invalid');
  if (!RETENTION_MODES.has(record.retentionMode)) throw new TypeError('retentionProgressionRecord retentionMode is invalid');
  if (record.fixedTensionFormulaApplied !== false) throw new TypeError('retentionProgressionRecord must not apply a fixed tension formula');
  if (!nonEmptyString(record.coreTrackingQuestion) || !nonEmptyString(record.rationale)) {
    throw new TypeError('retentionProgressionRecord needs a concrete tracking question and rationale');
  }
  if (!Array.isArray(record.nodes) || record.nodes.length < 2) {
    throw new TypeError('retentionProgressionRecord needs at least two material-backed information nodes');
  }

  const beatById = new Map((payload.storyProgressionBeats || []).map((beat) => [beat.id, beat]));
  const ids = new Set();
  const evidenceSeen = new Set();
  const informationSeen = new Set();
  let previousSentenceIndex = 0;
  record.nodes.forEach((raw, index) => {
    const node = objectRecord(raw, `retention progression node ${index + 1}`);
    if (!nonEmptyString(node.id) || ids.has(node.id)) throw new TypeError('retention progression node ids must be non-empty and unique');
    ids.add(node.id);
    if (!Number.isInteger(node.sentenceIndex) || node.sentenceIndex < 1 || node.sentenceIndex > payload.sentences.length || node.sentenceIndex < previousSentenceIndex) {
      throw new TypeError(`retention progression node ${index + 1} sentenceIndex must follow copy order`);
    }
    previousSentenceIndex = node.sentenceIndex;
    const beat = beatById.get(node.storyProgressionBeatId);
    if (!beat || !Array.isArray(beat.sentenceIndexes) || !beat.sentenceIndexes.includes(node.sentenceIndex)) {
      throw new TypeError(`retention progression node ${index + 1} must bind a matching storyProgressionBeatId`);
    }
    if (!nonEmptyString(node.evidenceQuote) || !payload.sentences[node.sentenceIndex - 1].includes(node.evidenceQuote)) {
      throw new TypeError(`retention progression node ${index + 1} evidence must appear in its sentence`);
    }
    if (evidenceSeen.has(node.evidenceQuote)) throw new TypeError('retention progression nodes must deliver distinct evidence');
    evidenceSeen.add(node.evidenceQuote);
    for (const field of ['knownBefore', 'openQuestionBefore', 'newInformation', 'questionMovement', 'openQuestionAfter']) {
      if (!nonEmptyString(node[field])) throw new TypeError(`retention progression node ${index + 1} ${field} must be specific`);
    }
    if (GENERIC_RETENTION_STIMULUS_PATTERN.test(node.newInformation.trim()) || GENERIC_RETENTION_STIMULUS_PATTERN.test(node.questionMovement.trim())) {
      throw new TypeError(`retention progression node ${index + 1} uses stimulus wording without concrete new information`);
    }
    if (informationSeen.has(node.newInformation.trim())) throw new TypeError('retention progression nodes must not repeat the same new information');
    informationSeen.add(node.newInformation.trim());
    if (node.knownBefore.trim() === node.newInformation.trim() || node.openQuestionBefore.trim() === node.openQuestionAfter.trim()) {
      throw new TypeError(`retention progression node ${index + 1} must move the tracking question with real new information`);
    }
  });

  const ending = objectRecord(record.endingResolution, 'retentionProgressionRecord endingResolution');
  if (!RETENTION_RESOLUTION_STATUSES.has(ending.status)) throw new TypeError('retention ending resolution status is invalid');
  if (!nonEmptyString(ending.evidenceQuote) || !payload.sentences.at(-1).includes(ending.evidenceQuote)) {
    throw new TypeError('retention ending evidence must appear in the final sentence');
  }
  if (!nonEmptyString(ending.answeredNow)) throw new TypeError('retention ending must state what was answered now');
  const serialLead = record.episodePosition === 'upper' || record.episodePosition === 'middle';
  if (serialLead) {
    if (ending.status !== 'staged' || !nonEmptyString(ending.remainingForNext)) {
      throw new TypeError('upper and middle episodes must name a specific remaining question for the next episode');
    }
  } else if (ending.status !== 'complete' || ending.remainingForNext !== null) {
    throw new TypeError('single and lower episodes must completely resolve the current tracking question');
  }
  return record.nodes.length;
}

function validatePsychology(payload) {
  if (!Array.isArray(payload.psychologyInferences)) {
    throw new TypeError('psychologyInferences must be an array');
  }
  payload.psychologyInferences.forEach((raw, index) => {
    const inference = objectRecord(raw, `psychology inference ${index + 1}`);
    if (!Number.isInteger(inference.sentenceIndex) || inference.sentenceIndex < 1 || inference.sentenceIndex > payload.sentences.length) {
      throw new TypeError(`psychology inference ${index + 1} sentenceIndex is invalid`);
    }
    if (!nonEmptyString(inference.text) || !payload.sentences[inference.sentenceIndex - 1].includes(inference.text)) {
      throw new TypeError(`psychology inference ${index + 1} text must appear in its sentence`);
    }
    if (inference.requiresHedge !== false && (!APPROVED_HEDGES.includes(inference.hedge) || !inference.text.includes(inference.hedge))) {
      throw new TypeError(`psychology inference ${index + 1} must use an approved hedge`);
    }
    if (!nonEmptyString(inference.factualBasis)) {
      throw new TypeError(`psychology inference ${index + 1} factualBasis must be non-empty`);
    }
    if (!PSYCHOLOGY_KINDS.has(inference.kind)) throw new TypeError(`psychology inference ${index + 1} kind is invalid`);
    if (!nonEmptyString(inference.situationalBasis)) throw new TypeError(`psychology inference ${index + 1} situationalBasis must be non-empty`);
    if (!nonEmptyString(inference.narrativeFunction)) throw new TypeError(`psychology inference ${index + 1} narrativeFunction must be non-empty`);
    if (inference.removableWithoutFactChange !== true) throw new TypeError(`psychology inference ${index + 1} removableWithoutFactChange must be true`);
    if (inference.changesCausality !== false) throw new TypeError(`psychology inference ${index + 1} changesCausality must be false`);
    if (inference.directQuote !== false) throw new TypeError(`psychology inference ${index + 1} directQuote must be false`);
    if (inference.politicalMotive !== false) throw new TypeError(`psychology inference ${index + 1} politicalMotive must be false`);
    if (inference.kind === 'sourced_inner_state' && !nonEmptyString(inference.factualBasis)) {
      throw new TypeError(`psychology inference ${index + 1} sourced inner state needs factualBasis`);
    }
  });
}

function validateCharacterPortrayals(payload) {
  const budget = objectRecord(payload.characterPortrayalBudget, 'characterPortrayalBudget');
  const range = validateIntegerRange(budget.targetRange, 'characterPortrayalBudget.targetRange');
  if (!nonEmptyString(budget.rationale)) throw new TypeError('characterPortrayalBudget.rationale must be non-empty');
  if (!Array.isArray(payload.characterPortrayals)) throw new TypeError('characterPortrayals must be an array');
  if (payload.characterPortrayals.length < range.min || payload.characterPortrayals.length > range.max) {
    throw new TypeError('characterPortrayals count must stay within the dynamic characterPortrayalBudget targetRange');
  }

  payload.characterPortrayals.forEach((raw, index) => {
    const portrayal = objectRecord(raw, `character portrayal ${index + 1}`);
    if (!Number.isInteger(portrayal.sentenceIndex) || portrayal.sentenceIndex < 1 || portrayal.sentenceIndex > payload.sentences.length) {
      throw new TypeError(`character portrayal ${index + 1} sentenceIndex is invalid`);
    }
    if (!nonEmptyString(portrayal.text) || !payload.sentences[portrayal.sentenceIndex - 1].includes(portrayal.text)) {
      throw new TypeError(`character portrayal ${index + 1} text must appear in its sentence`);
    }
    if (!CHARACTER_PORTRAYAL_KINDS.has(portrayal.kind)) throw new TypeError(`character portrayal ${index + 1} kind is invalid`);
    if (!CHARACTER_EVIDENCE_LEVELS.has(portrayal.evidenceLevel)) throw new TypeError(`character portrayal ${index + 1} evidenceLevel is invalid`);
    for (const field of ['factualBasis', 'situationalBasis', 'narrativeFunction']) {
      if (!nonEmptyString(portrayal[field])) throw new TypeError(`character portrayal ${index + 1} ${field} must be non-empty`);
    }
    if (portrayal.introducesNewFact !== false) throw new TypeError(`character portrayal ${index + 1} introducesNewFact must be false`);
    if (portrayal.changesCausality !== false) throw new TypeError(`character portrayal ${index + 1} changesCausality must be false`);
    if (typeof portrayal.quotedAsExactWords !== 'boolean') throw new TypeError(`character portrayal ${index + 1} quotedAsExactWords must be boolean`);

    if (portrayal.evidenceLevel === 'explicit_source' && !nonEmptyString(portrayal.sourceLocator)) {
      throw new TypeError(`character portrayal ${index + 1} explicit source needs sourceLocator`);
    }
    if (portrayal.kind === 'sourced_direct_dialogue') {
      if (portrayal.evidenceLevel !== 'explicit_source') throw new TypeError('direct dialogue requires explicit source');
      if (portrayal.quotedAsExactWords !== true) throw new TypeError('direct dialogue must be marked as exact sourced words');
    } else if (portrayal.quotedAsExactWords !== false) {
      throw new TypeError(`character portrayal ${index + 1} cannot use exact quotation marks without sourced direct dialogue`);
    }
    if (portrayal.kind === 'sourced_indirect_dialogue' && portrayal.evidenceLevel !== 'explicit_source') {
      throw new TypeError('indirect dialogue requires explicit source');
    }
    if (portrayal.kind === 'bounded_psychology') {
      if (portrayal.evidenceLevel !== 'situational_inference') throw new TypeError('bounded psychology must use situational inference');
      if (portrayal.requiresHedge !== false && !APPROVED_HEDGES.some((hedge) => portrayal.text.includes(hedge))) throw new TypeError('bounded psychology must use an approved hedge');
    }
  });
  return payload.characterPortrayals.length;
}

function validateSourceLengthContract(payload) {
  if (!nonEmptyString(payload.sourceCopy)) throw new TypeError('sourceCopy must be non-empty');
  if (!nonEmptyString(payload.copy)) throw new TypeError('copy must be non-empty');
  if (!Array.isArray(payload.sourceExclusions)) throw new TypeError('sourceExclusions must be an array');

  let excludedLength = 0;
  let priorEnd = 0;
  const exclusions = [...payload.sourceExclusions].sort((left, right) => left.start - right.start);
  exclusions.forEach((raw, index) => {
    const exclusion = objectRecord(raw, `source exclusion ${index + 1}`);
    if (!Number.isInteger(exclusion.start) || !Number.isInteger(exclusion.end) || exclusion.start < 0 || exclusion.end <= exclusion.start || exclusion.end > payload.sourceCopy.length) {
      throw new TypeError(`source exclusion ${index + 1} offsets are invalid`);
    }
    if (!SOURCE_EXCLUSION_REASONS.has(exclusion.reason)) throw new TypeError(`source exclusion ${index + 1} reason is invalid`);
    if (!nonEmptyString(exclusion.text) || payload.sourceCopy.slice(exclusion.start, exclusion.end) !== exclusion.text) {
      throw new TypeError(`source exclusion ${index + 1} text must exactly match its UTF-16 offsets`);
    }
    if (index > 0 && exclusion.start < priorEnd) throw new TypeError('source exclusions must not overlap');
    priorEnd = exclusion.end;
    excludedLength += exclusion.end - exclusion.start;
  });
  if (excludedLength / payload.sourceCopy.length > 0.25) throw new TypeError('source exclusions cannot remove more than 25% of sourceCopy');

  const effectiveSourceLength = payload.sourceCopy.length - excludedLength;
  if (effectiveSourceLength < 1) throw new TypeError('effective source length must be positive');
  const sourceBenchmarkMinimum = Math.ceil(effectiveSourceLength * 0.8);
  const sourceBenchmarkMaximum = Math.floor(effectiveSourceLength * 1.2);
  const copyLength = payload.copy.length;
  return {
    effectiveSourceLength,
    sourceBenchmarkMinimum,
    sourceBenchmarkMaximum,
    excludedLength,
    copyLength,
    copyToSourceRatio: copyLength / effectiveSourceLength,
    withinSourceBenchmark: copyLength >= sourceBenchmarkMinimum && copyLength <= sourceBenchmarkMaximum,
    sourceLengthTreatment: 'soft_benchmark_only',
  };
}

function validateSourceNarrativeFingerprint(payload) {
  const fingerprint = objectRecord(payload.sourceNarrativeFingerprint, 'sourceNarrativeFingerprint');
  const lengthContract = validateSourceLengthContract(payload);
  positiveInteger(fingerprint.sourceLength, 'sourceNarrativeFingerprint.sourceLength');
  if (fingerprint.sourceLength !== lengthContract.effectiveSourceLength) throw new TypeError('sourceNarrativeFingerprint.sourceLength must equal recomputed effective source length');
  if (fingerprint.sourceLengthTreatment !== 'soft_benchmark_only') throw new TypeError('sourceNarrativeFingerprint.sourceLengthTreatment must be soft_benchmark_only');
  const range = validateIntegerRange(fingerprint.sourceBenchmarkRange, 'sourceNarrativeFingerprint.sourceBenchmarkRange');
  if (range.min !== lengthContract.sourceBenchmarkMinimum || range.max !== lengthContract.sourceBenchmarkMaximum) {
    throw new TypeError('sourceNarrativeFingerprint.sourceBenchmarkRange must mirror the derived 80%-120% comparison range without acting as a hard target');
  }
  positiveInteger(fingerprint.openingSceneSentenceLimit, 'sourceNarrativeFingerprint.openingSceneSentenceLimit');
  if (fingerprint.openingSceneSentenceLimit > payload.sentences.length) throw new TypeError('openingSceneSentenceLimit exceeds sentence count');
  positiveInteger(fingerprint.minimumActionBeatCount, 'sourceNarrativeFingerprint.minimumActionBeatCount');
  nonNegativeInteger(fingerprint.maxNewProperNounsPerSentence, 'sourceNarrativeFingerprint.maxNewProperNounsPerSentence');
  nonNegativeInteger(fingerprint.maxConsecutiveExpositionSentences, 'sourceNarrativeFingerprint.maxConsecutiveExpositionSentences');
  nonNegativeInteger(fingerprint.maxWrittenRegisterMarkers, 'sourceNarrativeFingerprint.maxWrittenRegisterMarkers');
  nonEmptyStringArray(fingerprint.referenceTraits, 'sourceNarrativeFingerprint.referenceTraits');
  return { fingerprint, lengthContract };
}

function validateMaterialLengthRecord(payload) {
  const material = objectRecord(payload.materialLengthRecord, 'materialLengthRecord');
  if (material.status !== 'PASS') throw new TypeError('materialLengthRecord must be PASS');
  if (material.sourceLengthTreatment !== 'soft_benchmark_only') throw new TypeError('materialLengthRecord must treat source length as a soft benchmark only');
  if (!Array.isArray(material.paragraphSupportRecords) || material.paragraphSupportRecords.length !== payload.paragraphs.length) {
    throw new TypeError('materialLengthRecord paragraph support must cover every paragraph exactly once');
  }
  const developmentIds = new Set();
  const primaryMaterialIds = new Set();
  material.paragraphSupportRecords.forEach((raw, index) => {
    const support = objectRecord(raw, `materialLengthRecord paragraph ${index + 1}`);
    if (support.paragraphIndex !== index + 1) throw new TypeError(`materialLengthRecord paragraph ${index + 1} index must match`);
    if (support.paragraphText !== payload.paragraphs[index]) throw new TypeError(`materialLengthRecord paragraph ${index + 1} must reproduce the paragraph exactly`);
    if (!MATERIAL_SUPPORT_TYPES.has(support.supportType)) throw new TypeError(`materialLengthRecord paragraph ${index + 1} has invalid supportType`);
    if (!nonEmptyString(support.developmentId) || developmentIds.has(support.developmentId)) throw new TypeError('materialLengthRecord developmentId values must be non-empty and unique');
    if (!nonEmptyString(support.primaryMaterialId) || primaryMaterialIds.has(support.primaryMaterialId)) throw new TypeError('materialLengthRecord primaryMaterialId values must be unique so repeated explanation cannot masquerade as new material');
    if (!nonEmptyStringArray(support.linkedFactOrBeatIds, `materialLengthRecord paragraph ${index + 1} linkedFactOrBeatIds`).includes(support.primaryMaterialId)) {
      throw new TypeError(`materialLengthRecord paragraph ${index + 1} must include primaryMaterialId in linkedFactOrBeatIds`);
    }
    if (!nonEmptyString(support.newInformationClaim)) throw new TypeError(`materialLengthRecord paragraph ${index + 1} needs a concrete newInformationClaim`);
    if (!nonEmptyString(support.evidenceQuote) || !support.paragraphText.includes(support.evidenceQuote)) throw new TypeError(`materialLengthRecord paragraph ${index + 1} evidenceQuote must appear in the paragraph`);
    if (support.explanationOnly !== false || support.duplicateDevelopment !== false || support.structureCommentary !== false) {
      throw new TypeError(`materialLengthRecord paragraph ${index + 1} cannot be explanation-only, duplicate development, or structure commentary`);
    }
    if (STRUCTURE_COMMENTARY_PATTERN.test(support.paragraphText)) throw new TypeError(`materialLengthRecord paragraph ${index + 1} contains creator-facing structure commentary instead of story progress`);
    developmentIds.add(support.developmentId);
    primaryMaterialIds.add(support.primaryMaterialId);
  });
  const repetition = objectRecord(material.repetitionAudit, 'materialLengthRecord.repetitionAudit');
  if (repetition.status !== 'PASS') throw new TypeError('materialLengthRecord.repetitionAudit must be PASS');
  for (const field of ['duplicateDevelopmentPairs', 'explanationOnlyParagraphIndexes', 'structureCommentaryParagraphIndexes']) {
    if (!Array.isArray(repetition[field]) || repetition[field].length !== 0) throw new TypeError(`materialLengthRecord.repetitionAudit.${field} must be empty`);
  }
  return material.paragraphSupportRecords.length;
}

function validateAbstractGrounding(payload) {
  const audit = objectRecord(payload.abstractionGroundingRecord, 'abstractionGroundingRecord');
  if (audit.status !== 'PASS') throw new TypeError('abstractionGroundingRecord must be PASS');
  if (!Array.isArray(audit.sentenceRecords)) throw new TypeError('abstractionGroundingRecord.sentenceRecords must be an array');

  const expected = payload.sentences
    .map((sentence, index) => ({
      sentenceIndex: index + 1,
      sentence,
      terms: ABSTRACT_NARRATIVE_TERMS.filter((term) => sentence.includes(term)),
    }))
    .filter((item) => item.terms.length > 0);
  if (audit.sentenceRecords.length !== expected.length) {
    throw new TypeError('abstractionGroundingRecord must cover every abstract strategy sentence exactly once');
  }

  audit.sentenceRecords.forEach((raw, index) => {
    const record = objectRecord(raw, `abstractionGroundingRecord sentence ${index + 1}`);
    const target = expected[index];
    if (record.abstractSentenceIndex !== target.sentenceIndex || record.abstractSentenceText !== target.sentence) {
      throw new TypeError(`abstractionGroundingRecord sentence ${index + 1} must reproduce the abstract sentence in order`);
    }
    if (!Array.isArray(record.abstractTerms) || record.abstractTerms.length !== target.terms.length || record.abstractTerms.some((term, termIndex) => term !== target.terms[termIndex])) {
      throw new TypeError(`abstractionGroundingRecord sentence ${index + 1} must list every detected abstract term`);
    }
    const linkedIds = nonEmptyStringArray(record.linkedFactOrBeatIds, `abstractionGroundingRecord sentence ${index + 1} linkedFactOrBeatIds`);
    const knownIds = new Set([
      ...(Array.isArray(payload.factToSceneRecords) ? payload.factToSceneRecords.map((item) => item && item.factId).filter(nonEmptyString) : []),
      ...(Array.isArray(payload.storyProgressionBeats) ? payload.storyProgressionBeats.map((item) => item && item.id).filter(nonEmptyString) : []),
    ]);
    if (knownIds.size > 0 && linkedIds.some((id) => !knownIds.has(id))) {
      throw new TypeError(`abstractionGroundingRecord sentence ${index + 1} must link only verified facts or current storyProgressionBeats`);
    }
    const requiredFields = ABSTRACT_GROUNDING_FIELDS[record.groundingMode];
    if (!requiredFields) throw new TypeError(`abstractionGroundingRecord sentence ${index + 1} groundingMode is invalid`);
    if (!Array.isArray(record.groundingSentenceIndexes) || record.groundingSentenceIndexes.length === 0 || record.groundingSentenceIndexes.length > 2) {
      throw new TypeError(`abstractionGroundingRecord sentence ${index + 1} needs one or two grounding sentence indexes`);
    }
    let prior = 0;
    record.groundingSentenceIndexes.forEach((sentenceIndex) => {
      if (!Number.isInteger(sentenceIndex) || sentenceIndex <= prior || ![target.sentenceIndex, target.sentenceIndex + 1].includes(sentenceIndex) || sentenceIndex > payload.sentences.length) {
        throw new TypeError(`abstractionGroundingRecord sentence ${index + 1} grounding must appear in the same or immediately following sentence`);
      }
      prior = sentenceIndex;
    });
    const groundingText = record.groundingSentenceIndexes.map((sentenceIndex) => payload.sentences[sentenceIndex - 1]).join('');
    for (const field of requiredFields) {
      const detail = objectRecord(record[field], `abstractionGroundingRecord sentence ${index + 1} ${field}`);
      if (!nonEmptyString(detail.value) || GENERIC_GROUNDING_VALUES.has(detail.value.trim())) {
        throw new TypeError(`abstractionGroundingRecord sentence ${index + 1} ${field} must provide a concrete actor or other mode-specific grounding, not a generic grounding label`);
      }
      if (!nonEmptyString(detail.evidenceQuote) || !groundingText.includes(detail.evidenceQuote)) {
        throw new TypeError(`abstractionGroundingRecord sentence ${index + 1} ${field} evidence must appear in the same or next sentence`);
      }
      if (field === 'concreteActor' && !detail.evidenceQuote.includes(detail.value) && !detail.value.includes(detail.evidenceQuote)) {
        throw new TypeError(`abstractionGroundingRecord sentence ${index + 1} concrete actor evidence must name the recorded actor`);
      }
    }
    if (record.groundingMode === 'relationship_change' && record.beforeState.value.trim() === record.afterState.value.trim()) {
      throw new TypeError(`abstractionGroundingRecord sentence ${index + 1} relationship grounding must show a real before-after change`);
    }
    if (record.groundingMode === 'clue_understanding' && record.priorJudgment.value.trim() === record.newJudgment.value.trim()) {
      throw new TypeError(`abstractionGroundingRecord sentence ${index + 1} clue grounding must change the judgment`);
    }
    if (record.groundingMode === 'situation_result' && record.beforeState.value.trim() === record.afterState.value.trim()) {
      throw new TypeError(`abstractionGroundingRecord sentence ${index + 1} result grounding must show a real before-after change and concrete consequence`);
    }
  });
  return audit.sentenceRecords.length;
}

function validateHookContinuation(payload) {
  const record = objectRecord(payload.hookContinuationRecord, 'hookContinuationRecord');
  if (record.status !== 'PASS') throw new TypeError('hookContinuationRecord must be PASS');
  if (!nonEmptyString(record.selectedHookText) || !payload.copy.startsWith(record.selectedHookText)) {
    throw new TypeError('hookContinuationRecord.selectedHookText must be the exact opening of copy');
  }
  positiveInteger(record.hookSentenceCount, 'hookContinuationRecord.hookSentenceCount');
  if (record.hookSentenceCount >= payload.sentences.length || payload.sentences.slice(0, record.hookSentenceCount).join('') !== record.selectedHookText) {
    throw new TypeError('hookContinuationRecord hookSentenceCount must reconstruct the selected Hook and leave body content');
  }
  if (!nonEmptyString(record.trackingPromise) || !nonEmptyString(record.sourceAdaptiveRationale)) {
    throw new TypeError('hookContinuationRecord needs a concrete trackingPromise and sourceAdaptiveRationale');
  }
  if (!HOOK_CONTINUATION_MODES.has(record.continuationMode)) throw new TypeError('hookContinuationRecord continuationMode is invalid');
  if (record.fixedOpeningFormulaApplied !== false) throw new TypeError('hookContinuationRecord cannot apply one fixed opening formula across stories');

  const unit = objectRecord(record.firstMeaningfulUnit, 'hookContinuationRecord.firstMeaningfulUnit');
  if (!Array.isArray(unit.sentenceIndexes) || unit.sentenceIndexes.length === 0) {
    throw new TypeError('hookContinuationRecord firstMeaningfulUnit needs sentence indexes');
  }
  let prior = record.hookSentenceCount;
  unit.sentenceIndexes.forEach((sentenceIndex, index) => {
    if (!Number.isInteger(sentenceIndex) || sentenceIndex !== prior + 1 || sentenceIndex > payload.sentences.length) {
      throw new TypeError('hookContinuationRecord firstMeaningfulUnit must begin immediately after the Hook and stay contiguous');
    }
    if (index === 0 && sentenceIndex !== record.hookSentenceCount + 1) {
      throw new TypeError('hookContinuationRecord firstMeaningfulUnit must be the first body content after the Hook');
    }
    prior = sentenceIndex;
  });
  const unitText = unit.sentenceIndexes.map((sentenceIndex) => payload.sentences[sentenceIndex - 1]).join('');
  if (unit.text !== unitText) throw new TypeError('hookContinuationRecord firstMeaningfulUnit.text must reproduce its body sentences exactly');
  nonEmptyStringArray(unit.evidenceQuotes, 'hookContinuationRecord firstMeaningfulUnit.evidenceQuotes').forEach((quote) => {
    if (!unitText.includes(quote)) throw new TypeError('hookContinuationRecord evidence must appear in the first meaningful body unit');
  });
  for (const field of ['newInformationClaim', 'promiseAdvance']) {
    if (!nonEmptyString(unit[field])) throw new TypeError(`hookContinuationRecord firstMeaningfulUnit.${field} must be concrete`);
  }
  nonEmptyStringArray(unit.linkedFactOrBeatIds, 'hookContinuationRecord firstMeaningfulUnit.linkedFactOrBeatIds');
  if (unit.addsNewInformation !== true || unit.continuesSamePromise !== true || unit.repeatsHookOnly !== false || unit.restartsGenericOverview !== false) {
    throw new TypeError('hookContinuationRecord must add new information, continue the same promise, and avoid repetition or a generic overview restart');
  }

  const background = objectRecord(record.backgroundUse, 'hookContinuationRecord.backgroundUse');
  if (typeof background.used !== 'boolean') throw new TypeError('hookContinuationRecord.backgroundUse.used must be boolean');
  const bodyOpeningSentence = payload.sentences[record.hookSentenceCount];
  if (GENERIC_OVERVIEW_RESTART_PATTERN.test(bodyOpeningSentence) && record.continuationMode !== 'context_intensification') {
    throw new TypeError('body restarts a generic overview instead of using a material-driven Hook continuation; necessary background must use context_intensification');
  }
  if (record.continuationMode === 'context_intensification' && background.used !== true) {
    throw new TypeError('context_intensification requires a grounded backgroundUse record');
  }
  if (background.used) {
    if (background.directlyIntensifiesHook !== true) throw new TypeError('background must directly intensify the current Hook promise');
    for (const field of ['contextEvidenceQuote', 'returnToPromiseEvidenceQuote']) {
      if (!nonEmptyString(background[field]) || !unitText.includes(background[field])) {
        throw new TypeError(`hookContinuationRecord.backgroundUse.${field} must appear in the first meaningful unit`);
      }
    }
  }
  return record.continuationMode;
}

function validateStoryability(payload) {
  const story = objectRecord(payload.storyability, 'storyability');
  if ('leadType' in story || 'actionEvidence' in story || 'obstacleEvidence' in story) throw new TypeError('legacy action-only storyability fields are not allowed; use a dynamic tracking center and progression evidence');
  if (!TRACKING_CENTER_TYPES.has(story.trackingCenterType)) throw new TypeError('storyability.trackingCenterType is invalid');
  for (const field of ['trackingCenterId', 'trackingCenterLabel']) if (!nonEmptyString(story[field])) throw new TypeError(`storyability.${field} must be non-empty`);
  for (const field of ['evidenceQuotes', 'progressionEvidence', 'payoffEvidence']) {
    nonEmptyStringArray(story[field], `storyability.${field}`).forEach((quote) => assertQuoteInText(quote, payload.copy, `storyability.${field}`));
  }
  if (story.status !== 'PASS') throw new TypeError('storyability.status must be PASS');
  return story;
}

function validateEvidenceRecord(raw, label, copy) {
  const record = objectRecord(raw, label);
  nonEmptyStringArray(record.evidenceQuotes, `${label}.evidenceQuotes`).forEach((quote) => assertQuoteInText(quote, copy, label));
  return record;
}

function validateStoryDepth(payload) {
  const plan = objectRecord(payload.storyDepthPlan, 'storyDepthPlan');
  if (plan.status !== 'PASS') throw new TypeError('storyDepthPlan.status must be PASS');
  if (!STORY_ENGINES.has(plan.storyEngine)) throw new TypeError('storyDepthPlan.storyEngine is invalid');
  if (plan.fixedGlobalFormulaApplied !== false) throw new TypeError('storyDepthPlan.fixedGlobalFormulaApplied must be false; do not apply a fixed global formula');
  const basis = objectRecord(plan.derivationBasis, 'storyDepthPlan.derivationBasis');
  if (!nonEmptyString(basis.targetFormat)) throw new TypeError('storyDepthPlan.derivationBasis.targetFormat must be non-empty');
  nonEmptyStringArray(basis.currentStoryMaterialIds, 'storyDepthPlan.derivationBasis.currentStoryMaterialIds');
  nonEmptyStringArray(basis.referenceMechanisms, 'storyDepthPlan.derivationBasis.referenceMechanisms');
  if (typeof plan.requiresImmediateTask !== 'boolean' || typeof plan.requiresSourcedChoice !== 'boolean') throw new TypeError('storyDepthPlan task and choice requirements must be boolean');
  nonNegativeInteger(plan.requiredObstacleCount, 'storyDepthPlan.requiredObstacleCount');
  nonNegativeInteger(plan.requiredStateChangeCount, 'storyDepthPlan.requiredStateChangeCount');
  positiveInteger(plan.requiredCarrierCount, 'storyDepthPlan.requiredCarrierCount');
  positiveInteger(plan.requiredProgressionBeatCount, 'storyDepthPlan.requiredProgressionBeatCount');
  const requiredDevelopmentTypes = nonEmptyStringArray(plan.requiredDevelopmentTypes, 'storyDepthPlan.requiredDevelopmentTypes');
  if (!nonEmptyString(plan.rationale)) throw new TypeError('storyDepthPlan.rationale must explain why these requirements fit the current material');

  const depth = objectRecord(payload.storyDepthRecord, 'storyDepthRecord');
  validateEvidenceRecord(depth.lead, 'storyDepthRecord.lead', payload.copy);
  if (plan.requiresImmediateTask) validateEvidenceRecord(depth.immediateTask, 'storyDepthRecord.immediateTask', payload.copy);
  else if (depth.immediateTask !== undefined) validateEvidenceRecord(depth.immediateTask, 'storyDepthRecord.immediateTask', payload.copy);

  if (!Array.isArray(depth.escalatingObstacles) || depth.escalatingObstacles.length < plan.requiredObstacleCount) throw new TypeError(`storyDepthRecord.escalatingObstacles must satisfy the current plan count of ${plan.requiredObstacleCount}`);
  let priorSentenceIndex = 0;
  depth.escalatingObstacles.forEach((raw, index) => {
    const obstacle = validateEvidenceRecord(raw, `storyDepthRecord.escalatingObstacles ${index + 1}`, payload.copy);
    if (obstacle.stage !== index + 1) throw new TypeError('storyDepthRecord escalating obstacle stages must be sequential');
    if (!Number.isInteger(obstacle.sentenceIndex) || obstacle.sentenceIndex <= priorSentenceIndex || obstacle.sentenceIndex < 1 || obstacle.sentenceIndex > payload.sentences.length) {
      throw new TypeError('storyDepthRecord escalating obstacles must advance through ordered sentence indexes');
    }
    priorSentenceIndex = obstacle.sentenceIndex;
  });

  if (plan.requiresSourcedChoice || depth.choiceOrDisposition !== undefined) {
    const choice = validateEvidenceRecord(depth.choiceOrDisposition, 'storyDepthRecord.choiceOrDisposition', payload.copy);
    if (choice.sourced !== true || !nonEmptyString(choice.factId)) throw new TypeError('storyDepthRecord.choiceOrDisposition must be a sourced choice with factId');
  }

  if (!Array.isArray(depth.stateChanges) || depth.stateChanges.length < plan.requiredStateChangeCount) throw new TypeError(`storyDepthRecord.stateChanges must satisfy the current plan count of ${plan.requiredStateChangeCount}`);
  depth.stateChanges.forEach((raw, index) => {
    const change = validateEvidenceRecord(raw, `storyDepthRecord.stateChanges ${index + 1}`, payload.copy);
    if (!nonEmptyString(change.before) || !nonEmptyString(change.after) || change.before === change.after) throw new TypeError(`storyDepthRecord.stateChanges ${index + 1} needs distinct before and after states`);
  });

  if (!Array.isArray(depth.concreteCarriers) || depth.concreteCarriers.length < plan.requiredCarrierCount) throw new TypeError(`storyDepthRecord.concreteCarriers must satisfy the current plan count of ${plan.requiredCarrierCount}`);
  depth.concreteCarriers.forEach((raw, index) => {
    const carrier = validateEvidenceRecord(raw, `storyDepthRecord.concreteCarriers ${index + 1}`, payload.copy);
    if (!CONCRETE_CARRIER_TYPES.has(carrier.type)) throw new TypeError(`storyDepthRecord.concreteCarriers ${index + 1} type is invalid`);
  });

  if (!Array.isArray(depth.adaptiveDevelopments) || depth.adaptiveDevelopments.length === 0) throw new TypeError('storyDepthRecord.adaptiveDevelopments must contain material-driven development');
  const coveredDevelopmentTypes = new Set();
  const developmentIds = new Set();
  depth.adaptiveDevelopments.forEach((raw, index) => {
    const development = validateEvidenceRecord(raw, `storyDepthRecord.adaptiveDevelopments ${index + 1}`, payload.copy);
    if (!nonEmptyString(development.id) || developmentIds.has(development.id)) throw new TypeError('storyDepthRecord.adaptiveDevelopments ids must be non-empty and unique');
    if (!nonEmptyString(development.type)) throw new TypeError('storyDepthRecord.adaptiveDevelopments type must be non-empty');
    developmentIds.add(development.id);
    coveredDevelopmentTypes.add(development.type);
  });
  requiredDevelopmentTypes.forEach((type) => {
    if (!coveredDevelopmentTypes.has(type)) throw new TypeError(`storyDepthRecord.adaptiveDevelopments must cover required type ${type}`);
  });

  const endingPayoff = validateEvidenceRecord(depth.endingPayoff, 'storyDepthRecord.endingPayoff', payload.copy);
  if (!nonEmptyString(endingPayoff.trackingQuestion) || !nonEmptyString(endingPayoff.resolution)) {
    throw new TypeError('storyDepthRecord.endingPayoff must name the trackingQuestion and its resolution');
  }
  return {
    storyEngine: plan.storyEngine,
    requiredObstacleCount: plan.requiredObstacleCount,
    requiredStateChangeCount: plan.requiredStateChangeCount,
    requiredCarrierCount: plan.requiredCarrierCount,
    requiredProgressionBeatCount: plan.requiredProgressionBeatCount,
  };
}

function validatePsychologyBudget(payload) {
  const budget = objectRecord(payload.psychologyBudget, 'psychologyBudget');
  nonNegativeInteger(budget.sourcePsychologyCount, 'psychologyBudget.sourcePsychologyCount');
  const range = validateIntegerRange(budget.targetRange, 'psychologyBudget.targetRange', true);
  if (!Array.isArray(budget.turningPointSentenceIndexes) || budget.turningPointSentenceIndexes.some((value) => !Number.isInteger(value) || value < 1 || value > payload.sentences.length)) {
    throw new TypeError('psychologyBudget.turningPointSentenceIndexes must contain valid sentence indexes');
  }
  for (const field of ['subjectSensitivity', 'evidenceStrength', 'rationale']) if (!nonEmptyString(budget[field])) throw new TypeError(`psychologyBudget.${field} must be non-empty`);
  if (payload.psychologyInferences.length < range.min || payload.psychologyInferences.length > range.max) {
    throw new TypeError('psychologyInferences count exceeds the current psychologyBudget targetRange');
  }
  return budget;
}

function validateSentenceAnalysis(payload, fingerprint) {
  if (!Array.isArray(payload.sentenceAnalysis) || payload.sentenceAnalysis.length !== payload.sentences.length) {
    throw new TypeError('sentenceAnalysis must cover every sentence and reconstruct the copy');
  }
  if (!Array.isArray(payload.entityLedger)) throw new TypeError('entityLedger must be an array');
  const entityIds = new Set(); const terms = new Map();
  payload.entityLedger.forEach((raw, index) => {
    const entity = objectRecord(raw, `entityLedger ${index + 1}`);
    if (!nonEmptyString(entity.id) || entityIds.has(entity.id)) throw new TypeError('entityLedger ids must be non-empty and unique');
    entityIds.add(entity.id);
    if (!nonEmptyString(entity.canonical) || !nonEmptyString(entity.type) || !Array.isArray(entity.aliases) || entity.aliases.some((x) => !nonEmptyString(x))) throw new TypeError(`entityLedger ${index + 1} is invalid`);
    [entity.canonical, ...entity.aliases].forEach((term) => terms.set(term, entity.id));
  });
  let firstSceneOrAction = null; let expositionRun = 0; let writtenCount = 0;
  payload.sentenceAnalysis.forEach((raw, index) => {
    const item = objectRecord(raw, `sentenceAnalysis ${index + 1}`);
    if (item.sentenceIndex !== index + 1 || item.text !== payload.sentences[index]) throw new TypeError(`sentenceAnalysis ${index + 1} must match and reconstruct its source sentence`);
    if (!SENTENCE_TYPES.has(item.type)) throw new TypeError(`sentenceAnalysis ${index + 1} type is invalid`);
    if (typeof item.trackingCenterAdvanced !== 'boolean') throw new TypeError(`sentenceAnalysis ${index + 1} trackingCenterAdvanced must be boolean`);
    if (!Array.isArray(item.properNouns) || !Array.isArray(item.writtenRegisterMarkers)) throw new TypeError(`sentenceAnalysis ${index + 1} arrays are required`);
    if ((item.type === 'scene' || item.type === 'action') && firstSceneOrAction === null) firstSceneOrAction = index + 1;
    expositionRun = (item.type === 'exposition' || item.type === 'evaluation') ? expositionRun + 1 : 0;
    if (expositionRun > fingerprint.maxConsecutiveExpositionSentences) throw new TypeError('consecutive exposition or evaluation exceeds configured limit');
    if (item.properNouns.length > fingerprint.maxNewProperNounsPerSentence) throw new TypeError('proper nouns exceed source-adaptive per-sentence limit');
    for (const noun of item.properNouns) {
      if (!nonEmptyString(noun) || !item.text.includes(noun) || !terms.has(noun)) throw new TypeError(`sentenceAnalysis ${index + 1} properNouns must occur in text and entityLedger`);
    }
    const actualTerms = [...terms.keys()].filter((term) => item.text.includes(term));
    if (actualTerms.some((term) => !item.properNouns.includes(term))) throw new TypeError(`entity occurrence omitted from sentenceAnalysis ${index + 1} properNouns`);
    for (const marker of item.writtenRegisterMarkers) if (!nonEmptyString(marker) || !item.text.includes(marker)) throw new TypeError(`sentenceAnalysis ${index + 1} writtenRegisterMarkers must occur in text`);
    for (const marker of FIXED_WRITTEN_MARKERS) if (item.text.includes(marker) && !item.writtenRegisterMarkers.includes(marker)) throw new TypeError(`sentenceAnalysis ${index + 1} omitted written-register marker ${marker}`);
    writtenCount += item.writtenRegisterMarkers.length;
  });
  if (firstSceneOrAction === null || firstSceneOrAction > fingerprint.openingSceneSentenceLimit) throw new TypeError('history recap rejected: scene entry exceeds openingSceneSentenceLimit');
  if (writtenCount > fingerprint.maxWrittenRegisterMarkers) throw new TypeError('written-register markers exceed source-adaptive limit');
}

function validateFactToSceneRecords(payload) {
  if (!Array.isArray(payload.factToSceneRecords) || payload.factToSceneRecords.length === 0) throw new TypeError('factToSceneRecords must be non-empty');
  const sceneSentences = new Set(payload.sentenceAnalysis.filter((x) => x.type === 'scene').map((x) => x.sentenceIndex));
  const covered = new Set(); const ids = new Set();
  payload.factToSceneRecords.forEach((raw, index) => {
    const record = objectRecord(raw, `factToSceneRecords ${index + 1}`);
    if (!nonEmptyString(record.factId) || ids.has(record.factId)) throw new TypeError('factToSceneRecords factId must be unique'); ids.add(record.factId);
    if (!nonEmptyString(record.factualBasis) || !nonEmptyString(record.allowedReconstruction)) throw new TypeError(`factToSceneRecords ${index + 1} factualBasis and allowedReconstruction are required`);
    if (record.forbiddenInferencePresent !== false) throw new TypeError(`factToSceneRecords ${index + 1} forbiddenInferencePresent must be false`);
    nonEmptyStringArray(record.sceneEvidenceQuotes, `factToSceneRecords ${index + 1} sceneEvidenceQuotes`).forEach((quote) => {
      assertQuoteInText(quote, payload.copy, `factToSceneRecords ${index + 1}`);
      payload.sentences.forEach((sentence, sentenceIndex) => { if (sentence.includes(quote) || quote.includes(sentence)) covered.add(sentenceIndex + 1); });
    });
  });
  for (const index of sceneSentences) if (!covered.has(index)) throw new TypeError(`scene sentence ${index} lacks factToSceneRecords coverage`);
}

function validateStoryProgression(payload, fingerprint, plan, story) {
  if ('actionBeats' in payload || 'actionOnlyRetell' in payload) throw new TypeError('legacy actionBeats/actionOnlyRetell are not allowed; use storyProgressionBeats/mainlineRetell');
  if (!Array.isArray(payload.storyProgressionBeats) || payload.storyProgressionBeats.length < plan.requiredProgressionBeatCount) {
    throw new TypeError(`story progression beat count is below the current storyDepthPlan requirement of ${plan.requiredProgressionBeatCount}`);
  }
  const ids = new Set(); const covered = new Set(); const actionCovered = new Set();
  let openingProgress = false; let middleProgress = false; let actionBeatCount = 0;
  payload.storyProgressionBeats.forEach((raw, index) => {
    const beat = objectRecord(raw, `story progression beat ${index + 1}`);
    if (!nonEmptyString(beat.id) || ids.has(beat.id)) throw new TypeError('story progression beat ids must be unique');
    ids.add(beat.id);
    if (!PROGRESSION_CARRIER_TYPES.has(beat.carrierType)) throw new TypeError(`story progression beat ${index + 1} carrierType is invalid`);
    for (const field of ['carrierId', 'developmentType', 'development', 'newStateOrUnderstanding', 'mainlineContribution']) {
      if (!nonEmptyString(beat[field])) throw new TypeError(`story progression beat ${index + 1} ${field} must be non-empty`);
    }
    if (beat.advancesMainline !== true) throw new TypeError(`story progression beat ${index + 1} must advance the same mainline`);
    if (!Array.isArray(beat.sentenceIndexes) || beat.sentenceIndexes.length === 0) throw new TypeError(`story progression beat ${index + 1} sentenceIndexes are required`);
    const quoted = nonEmptyStringArray(beat.evidenceQuotes, `story progression beat ${index + 1} evidenceQuotes`);
    let prior = 0;
    beat.sentenceIndexes.forEach((sentenceIndex) => {
      if (!Number.isInteger(sentenceIndex) || sentenceIndex <= prior || sentenceIndex < 1 || sentenceIndex > payload.sentences.length) throw new TypeError(`story progression beat ${index + 1} sentenceIndexes must be valid, unique and sorted`);
      prior = sentenceIndex; covered.add(sentenceIndex);
      if (sentenceIndex <= Math.ceil(payload.sentences.length / 3)) openingProgress = true;
      if (sentenceIndex > Math.ceil(payload.sentences.length / 3) && sentenceIndex <= Math.ceil(payload.sentences.length * 2 / 3)) middleProgress = true;
    });
    quoted.forEach((quote) => {
      if (!beat.sentenceIndexes.some((sentenceIndex) => payload.sentences[sentenceIndex - 1].includes(quote))) throw new TypeError(`story progression beat ${index + 1} evidence quote must occur in its indexed sentences`);
    });
    if (beat.developmentType === 'action_progression') {
      actionBeatCount += 1;
      for (const field of ['action', 'obstacle', 'visibleResult']) if (!nonEmptyString(beat[field])) throw new TypeError(`action progression beat ${index + 1} ${field} must be non-empty`);
      beat.sentenceIndexes.forEach((sentenceIndex) => actionCovered.add(sentenceIndex));
    }
  });
  for (const item of payload.sentenceAnalysis.filter((x) => x.type === 'action')) if (!actionCovered.has(item.sentenceIndex)) throw new TypeError(`action sentence ${item.sentenceIndex} lacks action progression coverage`);
  if (plan.storyEngine === 'task_under_pressure' && actionBeatCount < fingerprint.minimumActionBeatCount) throw new TypeError('action-driven story progression is below the source-adaptive minimumActionBeatCount');
  const openingTracked = payload.sentenceAnalysis.slice(0, Math.ceil(payload.sentences.length / 3)).some((x) => x.trackingCenterAdvanced);
  const middleTracked = payload.sentenceAnalysis.slice(Math.ceil(payload.sentences.length / 3), Math.ceil(payload.sentences.length * 2 / 3)).some((x) => x.trackingCenterAdvanced);
  if (!openingTracked || !openingProgress || !middleTracked || !middleProgress) throw new TypeError(`tracking center ${story.trackingCenterId} must keep advancing in the opening and middle narration`);

  const retell = objectRecord(payload.mainlineRetell, 'mainlineRetell');
  if (retell.status !== 'PASS' || !Array.isArray(retell.sentenceIndexes)) throw new TypeError('mainlineRetell must contain indexes and PASS');
  const selected = new Set(); let prior = 0;
  for (const sentenceIndex of retell.sentenceIndexes) {
    if (!Number.isInteger(sentenceIndex) || sentenceIndex <= prior || sentenceIndex < 1 || sentenceIndex > payload.sentences.length) throw new TypeError('mainlineRetell indexes must be valid and ordered');
    prior = sentenceIndex; selected.add(sentenceIndex);
    if (payload.sentenceAnalysis[sentenceIndex - 1].type === 'evaluation') throw new TypeError('mainlineRetell cannot rely on pure evaluation sentences');
  }
  const retellBeatIdList = nonEmptyStringArray(retell.beatIds, 'mainlineRetell.beatIds');
  const retoldBeatIds = new Set(retellBeatIdList);
  if (retoldBeatIds.size !== retellBeatIdList.length) throw new TypeError('mainlineRetell.beatIds must be unique');
  for (const beatId of retoldBeatIds) if (!ids.has(beatId)) throw new TypeError(`mainlineRetell contains unknown story progression beat ${beatId}`);
  for (const beat of payload.storyProgressionBeats) {
    if (!retoldBeatIds.has(beat.id)) throw new TypeError(`mainlineRetell must name story progression beat ${beat.id}`);
    for (const sentenceIndex of beat.sentenceIndexes) if (!selected.has(sentenceIndex)) throw new TypeError('mainlineRetell must cover every story progression sentence');
  }
  return payload.storyProgressionBeats.length;
}

function validateAudienceRelationship(payload) {
  return validateNarrativeAddress(payload);
}

const validateInteractionRecords = validateAudienceRelationship;

function validateImmersiveNarrative(payload) {
  const { fingerprint, lengthContract } = validateSourceNarrativeFingerprint(payload);
  const materialBackedParagraphCount = validateMaterialLengthRecord(payload);
  const story = validateStoryability(payload);
  const storyDepth = validateStoryDepth(payload);
  validatePsychologyBudget(payload);
  validateSentenceAnalysis(payload, fingerprint);
  validateFactRegistryBinding(payload);
  const checkedStoryProgressionBeats = validateStoryProgression(payload, fingerprint, storyDepth, story);
  return { ...lengthContract, materialBackedParagraphCount, storyDepth, checkedStoryProgressionBeats };
}

function detectOralRisks(sentence) {
  const risks = [];
  const listItems = sentence.split('、').map((item) => item.replace(/[，。！？；：]/g, '').trim()).filter(Boolean);
  if (listItems.length >= 4 && listItems.filter((item) => item.length <= 8).length >= 4) risks.push('parallelism');
  const clauses = sentence.split(/[，；。！？]/).map((item) => item.trim()).filter(Boolean);
  if (clauses.length >= 4 && clauses.filter((item) => item.length >= 4 && item.length <= 6).length >= 4) risks.push('four_character_cluster');
  if (/(体现了|发挥了|意义在于|这条行动线|现在再回头看|答案就清楚了|这件事告诉我们|伟大精神)/.test(sentence)) risks.push('summary_tone');
  return risks;
}

function allTextMatches(text, pattern) {
  const regex = new RegExp(pattern.source, pattern.flags.includes('g') ? pattern.flags : `${pattern.flags}g`);
  return Array.from(text.matchAll(regex), (match) => ({
    start: match.index,
    end: match.index + match[0].length,
    surface: match[0],
  }));
}

function sortedUniqueStrings(value, label) {
  if (!Array.isArray(value) || value.some((item) => !nonEmptyString(item))) throw new TypeError(`${label} must be a string array`);
  if (new Set(value).size !== value.length) throw new TypeError(`${label} must not contain duplicates`);
  return [...value].sort();
}

function validateListeningClarity(payload) {
  if (!Array.isArray(payload.listeningClarityRecords) || payload.listeningClarityRecords.length !== payload.sentences.length) {
    throw new TypeError('listeningClarityRecords must cover every final sentence');
  }
  const ledger = Array.isArray(payload.entityLedger) ? payload.entityLedger : [];

  payload.listeningClarityRecords.forEach((raw, index) => {
    const label = `listeningClarityRecords ${index + 1}`;
    const record = objectRecord(raw, label);
    const sentence = payload.sentences[index];
    if (record.sentenceIndex !== index + 1 || record.text !== sentence) throw new TypeError(`${label} must match its final sentence`);

    if (!Array.isArray(record.oralUnits) || record.oralUnits.length === 0) throw new TypeError(`${label}.oralUnits must not be empty`);
    const unitTexts = [];
    const primaryInformation = new Set();
    const newEvidence = new Set();
    record.oralUnits.forEach((rawUnit, unitIndex) => {
      const unit = objectRecord(rawUnit, `${label}.oralUnits ${unitIndex + 1}`);
      for (const field of ['text', 'listenerAnchor', 'anchorEvidenceQuote', 'primaryInformation', 'newInformationEvidenceQuote']) {
        if (!nonEmptyString(unit[field])) throw new TypeError(`${label}.oralUnits ${unitIndex + 1}.${field} must be non-empty`);
      }
      unitTexts.push(unit.text);
      if (!unit.text.includes(unit.newInformationEvidenceQuote)) throw new TypeError(`${label}.oralUnits ${unitIndex + 1} new-information evidence must appear in that oral unit`);
      const availableAnchorText = `${payload.sentences[index - 1] || ''}${unitTexts.join('')}`;
      if (!availableAnchorText.includes(unit.anchorEvidenceQuote)) throw new TypeError(`${label}.oralUnits ${unitIndex + 1} listener anchor needs audible evidence in this or the previous sentence`);
      if (primaryInformation.has(unit.primaryInformation) || newEvidence.has(unit.newInformationEvidenceQuote)) {
        throw new TypeError(`${label}.oralUnits cannot mechanically split one piece of information into repeated units`);
      }
      primaryInformation.add(unit.primaryInformation);
      newEvidence.add(unit.newInformationEvidenceQuote);
    });
    if (unitTexts.join('') !== sentence) throw new TypeError(`${label}.oralUnits must reconstruct the final sentence exactly`);

    if (!Array.isArray(record.referentRecords)) throw new TypeError(`${label}.referentRecords must be an array`);
    const expectedReferents = allTextMatches(sentence, REFERENT_MARKER_PATTERN);
    if (record.referentRecords.length !== expectedReferents.length) throw new TypeError(`${label}.referentRecords must cover every audible referent`);
    record.referentRecords.forEach((rawReferent, referentIndex) => {
      const referent = objectRecord(rawReferent, `${label}.referentRecords ${referentIndex + 1}`);
      const expected = expectedReferents[referentIndex];
      if (referent.start !== expected.start || referent.end !== expected.end || referent.surface !== expected.surface) {
        throw new TypeError(`${label}.referentRecords must match each referent's exact position and wording`);
      }
      if (!REFERENT_TYPES.has(referent.type)) throw new TypeError(`${label}.referentRecords ${referentIndex + 1} has an invalid type`);
      for (const field of ['resolvedTo', 'resolutionLabel', 'basisQuote']) {
        if (!nonEmptyString(referent[field])) throw new TypeError(`${label}.referentRecords ${referentIndex + 1}.${field} must be non-empty`);
      }
      if (GENERIC_REFERENT_LABELS.has(referent.resolutionLabel.trim())) throw new TypeError(`${label}.referentRecords ${referentIndex + 1} must resolve to a concrete listener-facing label`);
      const basisText = `${payload.sentences[index - 1] || ''}${sentence}`;
      if (!basisText.includes(referent.basisQuote) || referent.basisQuote.length <= referent.surface.length) {
        throw new TypeError(`${label}.referentRecords ${referentIndex + 1} needs audible resolution evidence in this or the previous sentence`);
      }
    });

    const load = objectRecord(record.listenerLoadRecord, `${label}.listenerLoadRecord`);
    const declaredNewEntities = sortedUniqueStrings(load.newEntityIds, `${label}.listenerLoadRecord.newEntityIds`);
    const previousText = payload.sentences.slice(0, index).join('');
    const expectedNewEntities = ledger.filter((entity) => {
      if (!entity || !nonEmptyString(entity.id) || !nonEmptyString(entity.canonical)) return false;
      const names = [entity.canonical, ...(Array.isArray(entity.aliases) ? entity.aliases : [])].filter(nonEmptyString);
      return names.some((name) => sentence.includes(name)) && !names.some((name) => previousText.includes(name));
    }).map((entity) => entity.id).sort();
    if (declaredNewEntities.join('|') !== expectedNewEntities.join('|')) throw new TypeError(`${label}.listenerLoadRecord.newEntityIds must match newly heard entities`);

    const declaredTimes = sortedUniqueStrings(load.timeMarkers, `${label}.listenerLoadRecord.timeMarkers`);
    const expectedTimes = [...new Set(allTextMatches(sentence, TIME_MARKER_PATTERN).map((match) => match.surface))].sort();
    if (declaredTimes.join('|') !== expectedTimes.join('|')) throw new TypeError(`${label}.listenerLoadRecord.timeMarkers must match audible time changes`);
    const relationshipChanges = sortedUniqueStrings(load.relationshipChanges, `${label}.listenerLoadRecord.relationshipChanges`);
    if (typeof load.subjectSwitch !== 'boolean') throw new TypeError(`${label}.listenerLoadRecord.subjectSwitch must be boolean`);
    const bridgeEvidenceQuotes = sortedUniqueStrings(load.bridgeEvidenceQuotes, `${label}.listenerLoadRecord.bridgeEvidenceQuotes`);
    bridgeEvidenceQuotes.forEach((quote) => assertQuoteInText(quote, sentence, `${label}.listenerLoadRecord`));

    const loadScore = expectedNewEntities.length + expectedTimes.length + relationshipChanges.length + (load.subjectSwitch ? 1 : 0);
    if (loadScore >= 3 && bridgeEvidenceQuotes.length === 0) throw new TypeError(`${label} has too much new listener load without an audible bridge`);
    const clauseCount = sentence.split(/[，；。！？]/).map((item) => item.trim()).filter(Boolean).length;
    if (loadScore >= 2 && clauseCount >= 4 && record.oralUnits.length < 2) throw new TypeError(`${label} needs more than one clear oral unit for its listener load`);
  });

  for (const { label, regex } of REPEATED_EXPLANATION_PATTERNS) {
    if (allTextMatches(payload.copy, regex).length >= 2) throw new TypeError(`copy repeats the explanatory phrase ${label}`);
  }
  return payload.listeningClarityRecords.length;
}

function validateOralReadthrough(payload) {
  if (!Number.isInteger(payload.copyRevision) || payload.copyRevision < 1) throw new TypeError('copyRevision must be a positive integer');
  if (payload.oralReadthroughRevision !== payload.copyRevision) throw new TypeError('oralReadthroughRevision must match copyRevision');
  const revisionManifest = objectRecord(payload.recordRevisionManifest, 'recordRevisionManifest');
  for (const family of ['dimensions', 'sentenceContinuityPlan', 'sentenceContinuityRecords', 'paragraphProgressionRecords', 'emotionalProgressionRecord', 'retentionProgressionRecord', 'storyability', 'storyDepthPlan', 'sentenceAnalysis', 'factToSceneRecords', 'storyProgressionBeats', 'mainlineRetell', 'psychologyInferences', 'characterPortrayals', 'materialLengthRecord', 'abstractionGroundingRecord', 'hookContinuationRecord', 'listeningClarityRecords', 'storyDeliveryRecords', 'part1MaterialRealizationMap', 'storyVoicePlan', 'storyVoiceRealizationRecords', 'bookConversionRealizationRecord', 'endingClosureRecord', 'draftingSequenceRecord', 'creativeStoryBlueprint', 'narrativeAddressPlan', 'narrativeAddressRecords', 'storySetPieceRecords', 'retentionEventChain', 'experienceExplanationAudit', 'sourceStrengthComparison']) {
    if (revisionManifest[family] !== payload.copyRevision) throw new TypeError(`recordRevisionManifest.${family} must match copyRevision`);
  }
  if (!nonEmptyString(payload.draftCopy)) throw new TypeError('draftCopy must be non-empty');
  if (!Array.isArray(payload.oralReadthroughRecords) || payload.oralReadthroughRecords.length !== payload.sentences.length) {
    throw new TypeError('oralReadthroughRecords must cover every final sentence');
  }

  const draftParts = [];
  const finalParts = [];
  payload.oralReadthroughRecords.forEach((raw, index) => {
    const record = objectRecord(raw, `oralReadthroughRecords ${index + 1}`);
    if (record.sentenceIndex !== index + 1) throw new TypeError(`oralReadthroughRecords ${index + 1} sentenceIndex must match`);
    if (!nonEmptyString(record.draftText) || !nonEmptyString(record.finalText)) throw new TypeError(`oralReadthroughRecords ${index + 1} needs draftText and finalText`);
    if (!Array.isArray(record.riskFlags) || record.riskFlags.some((risk) => !ORAL_RISK_FLAGS.has(risk))) throw new TypeError(`oralReadthroughRecords ${index + 1} has invalid riskFlags`);
    if (typeof record.rewriteApplied !== 'boolean') throw new TypeError(`oralReadthroughRecords ${index + 1} rewriteApplied must be boolean`);
    if (record.riskFlags.length > 0 && record.rewriteApplied !== true) throw new TypeError(`oralReadthroughRecords ${index + 1} risk requires an applied rewrite`);
    if (record.rewriteApplied && record.draftText === record.finalText) throw new TypeError(`oralReadthroughRecords ${index + 1} draftText and finalText must differ after rewrite`);
    const remainingRisks = detectOralRisks(record.finalText);
    if (remainingRisks.length > 0) throw new TypeError(`oralReadthroughRecords ${index + 1} finalText still has ${remainingRisks.join(', ')}`);
    draftParts.push(record.draftText);
    finalParts.push(record.finalText);
  });
  if (draftParts.join('') !== payload.draftCopy) throw new TypeError('oral draftText must reconstruct draftCopy exactly');
  if (finalParts.join('') !== payload.copy) throw new TypeError('oral finalText must reconstruct copy exactly');

  const ending = objectRecord(payload.oralEnding, 'oralEnding');
  if (ending.sentenceIndex !== payload.sentences.length) throw new TypeError('oralEnding must point to the final sentence');
  if (!ORAL_ENDING_TYPES.has(ending.type)) throw new TypeError('oralEnding must land on a person, group, action, object, relationship, visible result or scene');
  if (!nonEmptyString(ending.evidenceQuote) || !finalParts.at(-1).includes(ending.evidenceQuote)) throw new TypeError('oralEnding evidenceQuote must appear in the final sentence');
  if (/(精神财富|伟大精神|历史意义|深刻启示|宝贵财富|重要价值|这就是.*留给我们|值得.*(?:铭记|纪念|学习)|令人敬佩|让人动容|不能忘记|永远记住)/.test(finalParts.at(-1))) throw new TypeError('oralEnding cannot be an abstract summary or evaluation');
}

function validatePart1StoryQuality(payload) {
  objectRecord(payload, 'payload');
  if (payload.level !== 'B') throw new TypeError('level must be B');
  if (!nonEmptyString(payload.copy)) throw new TypeError('copy must be non-empty');
  nonEmptyStringArray(payload.sentences, 'sentences');
  nonEmptyStringArray(payload.paragraphs, 'paragraphs');
  validateOralReadthrough(payload);
  if (payload.sentences.join('') !== payload.copy) throw new TypeError('sentences must reconstruct copy exactly');
  if (payload.paragraphs.join('') !== payload.copy) throw new TypeError('paragraphs must reconstruct copy exactly');
  const checkedListeningClaritySentences = validateListeningClarity(payload);
  const selectedStoryRealization = validateSelectedStoryRealization(payload);
  const hookContinuationMode = validateHookContinuation(payload);
  const checkedAbstractSentences = validateAbstractGrounding(payload);
  validateDimensions(payload);
  const checkedSentenceContinuities = validateSentenceContinuity(payload);
  const checkedParagraphProgressions = validateParagraphProgressions(payload);
  validatePsychology(payload);
  const checkedCharacterPortrayals = validateCharacterPortrayals(payload);
  const lengthContract = validateImmersiveNarrative(payload);
  const checkedStoryDeliverySentences = validateStoryDelivery(payload);
  const checkedEmotionalProgressionNodes = validateEmotionalProgression(payload);
  const checkedRetentionProgressionNodes = validateRetentionProgression(payload);
  const checkedStoryVoiceParagraphs = validateStoryVoice(payload);
  const bookConversion = validateBookConversion(payload);
  const endingClosureStatus = validateEndingClosure(payload);

  objectRecord(payload.styleFlags, 'styleFlags');
  for (const flag of LEGACY_STORY_STYLE_FLAGS) {
    if (Object.prototype.hasOwnProperty.call(payload.styleFlags, flag)) throw new TypeError(`legacy ${flag} self-report is not allowed; use storyDeliveryRecords`);
  }
  for (const flag of REQUIRED_STYLE_FLAGS) {
    if (payload.styleFlags[flag] !== false) throw new TypeError(`${flag} must be false`);
  }
  const creativeDirection = validateCreativeStoryDirection(payload);

  return {
    ok: true,
    level: 'B',
    checkedDimensions: REQUIRED_DIMENSIONS.length,
    checkedSentenceContinuities,
    checkedParagraphProgressions,
    checkedEmotionalProgressionNodes,
    checkedRetentionProgressionNodes,
    checkedSentences: payload.sentenceAnalysis.length,
    checkedEntities: payload.entityLedger.length,
    checkedStoryProgressionBeats: lengthContract.checkedStoryProgressionBeats,
    checkedFactToSceneRecords: payload.factToSceneRecords.length,
    checkedOralReadthroughSentences: payload.oralReadthroughRecords.length,
    checkedListeningClaritySentences,
    checkedStoryDeliverySentences,
    storytellerMode: creativeDirection.storytellerMode,
    checkedNarrativeAddresses: creativeDirection.checkedNarrativeAddresses,
    checkedSetPieces: creativeDirection.checkedSetPieces,
    checkedCreativeRetentionEvents: creativeDirection.checkedRetentionEvents,
    sourceStrengthOverall: creativeDirection.sourceStrengthOverall,
    checkedCharacterPortrayals,
    checkedSelectedStoryNodes: selectedStoryRealization.checkedSelectedStoryNodes,
    checkedStoryVoiceParagraphs,
    bookConversionApplicability: bookConversion.applicability,
    checkedBookUseScenarios: bookConversion.checkedUseScenarios,
    endingClosureStatus,
    checkedAbstractSentences,
    hookContinuationMode,
    storyDepthEngine: lengthContract.storyDepth.storyEngine,
    effectiveSourceLength: lengthContract.effectiveSourceLength,
    sourceBenchmarkMinimum: lengthContract.sourceBenchmarkMinimum,
    sourceBenchmarkMaximum: lengthContract.sourceBenchmarkMaximum,
    copyLength: lengthContract.copyLength,
    copyToSourceRatio: lengthContract.copyToSourceRatio,
    withinSourceBenchmark: lengthContract.withinSourceBenchmark,
    materialBackedParagraphCount: lengthContract.materialBackedParagraphCount,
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
      const result = validatePart1StoryQuality(JSON.parse(input));
      process.stdout.write(`${JSON.stringify(result)}\n`);
    })
    .catch((error) => {
      process.stderr.write(`Part 1 story quality validation failed: ${error.message}\n`);
      process.exitCode = 1;
    });
}

module.exports = { REQUIRED_DIMENSIONS, validateSourceLengthContract, validateImmersiveNarrative, validateOralReadthrough, validateListeningClarity, validateStoryDelivery, validateAudienceRelationship, validateInteractionRecords, validateAbstractGrounding, validateHookContinuation, validateStoryDepth, validateStoryProgression, validateParagraphProgressions, validateSentenceContinuity, validateSelectedStoryRealization, validateStoryVoice, validateBookConversion, validateEndingClosure, validateFactRegistryBinding, validateEmotionalProgression, validateRetentionProgression, validatePart1StoryQuality };
