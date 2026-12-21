const fs = require('node:fs');

const TEACHER_VOICE_PATTERN = /(这里必须(?:说清楚|说明)|说到这里[^。！？]{0,24}(?:就能|应该能|自然能)?明白|您(?:只)?需要记住|您(?:先|得先)?记下|你得先明白|您把[^。！？]{0,20}记住|别忘了|要知道|先说结论|问题出在哪|这就解释了|说白了|先看(?:看)?[^。！？]{0,24}(?:决定|问题|原因)|到这里[^。！？]{0,24}(?:第一层)?答案|这意味着|准确地说|换句话说|从某种意义上说|名字听着[^。！？]{0,24}(?:不用记|不必记))/;
const SOCIAL_CTA_PATTERN = /(点个关注|关注一下|点赞|点个赞|小红心|收藏一下|评论区|留言区|留个言|转发给|分享给)/;
const FORBIDDEN_EARLY_INTERACTION_ACTION_PATTERN = /(点个关注|关注一下|收藏一下|转发给|分享给)/;
const PRICE_PATTERN = /(价格|折扣|便宜|到手价|包邮|优惠券|立减|仅需\s*\d|只要\s*\d)/;
const ABSTRACT_REPORT_TERM_PATTERN = /(部署|局势|态势|战略|战术|压力|方向|作用|意义|价值|优势|空间|位置|区域|联络|推进|形成|完成)/g;
const CONCRETE_STORY_CHANGE_PATTERN = /(钻进|走进|跑到|冲上|绕到|堵住|拦住|咬住|打下|拿下|抢到|发现|看见|听见|抬头|低头|抓住|推开|拉住|背起|抬起|写下|读到|问道|回答|下令|拒绝|同意|离开|回来|落下|升起|停下|断掉|打开|关上|烧起|炸开|倒下|躲进|追上|退回|进入|出去|守住|攻下|抵达|救出|送到|接到|失去|得到|认出|误会|相信|怀疑|哭了|笑了)/;
const DIRECT_AUDIENCE_PATTERN = /(您|咱们|各位|老朋友|你(?:看|想|听|说|别|先|得|可))/;
const HUMAN_MOMENT_TYPES = new Set(['individual_action', 'group_reaction', 'bounded_psychology', 'short_dialogue', 'choice', 'object_interaction']);
const HUMAN_MOMENT_SIGNAL_PATTERN = /(看见|听见|抬头|低头|停下|抓住|松开|转身|回头|犹豫|迟疑|吃惊|愣住|紧张|害怕|松了口气|下定决心|拒绝|答应|问道|回答|喊道|哭了|笑了|走丢|失去|得到|改变|决定|选择)/;
const ACCEPTABLE_STRENGTH = new Set(['meet_or_exceed', 'stronger']);
const VIRAL_QUALITY_FIELDS = [
  'openingRetention',
  'trackingPull',
  'eventProgression',
  'informationRelease',
  'emotionalEscalation',
  'spokenRhythm',
  'climaxPayoff',
  'endingAftertaste',
];
const ADDRESS_FUNCTIONS = new Set(['listener_confirmation', 'question_proxy', 'emotional_companionship', 'context_bridge', 'episode_recap', 'book_objection_bridge']);
const SUBJECT_ROUTE_MODES = new Set(['same_subject_rewrite', 'specified_subject_replication', 'automatic_subject_replication']);

function countMatches(text, pattern) {
  return (text.match(pattern) || []).length;
}

function collectFormulaicOralRisks(copy, paragraphs) {
  const risks = [];
  const compactLength = Math.max(1, copy.replace(/\s/g, '').length);

  const stockSuspenseCount = countMatches(
    copy,
    /(?:付出(?:了)?什么代价|难关还没过去|事情(?:还)?没结束|真正的[^。！？]{0,18}才刚刚开始|接下来(?:会)?发生什么|最后(?:会)?怎么样|谁也没想到)/g,
  );
  if (stockSuspenseCount >= 2) {
    risks.push(`标准悬念句或标准收尾重复 ${stockSuspenseCount} 次`);
  }

  const mirrorCount = [
    /前一刻[^。！？]{0,60}(?:这会儿|下一刻|转眼)/g,
    /不是[^。！？]{1,45}而是/g,
    /留在了[^。！？]{0,30}[。！？]\s*(?:可|但|却)[^。！？]{0,45}(?:没|没有)/g,
  ].reduce((total, pattern) => total + countMatches(copy, pattern), 0);
  if (mirrorCount >= 2) {
    risks.push(`镜像对称或刻意反差句式集中出现 ${mirrorCount} 次`);
  }

  const contrastCount = countMatches(copy, /(?:但是|但|可是|可|却|反而|而是|已经|终于|甚至)/g);
  const contrastPerHundred = contrastCount * 100 / compactLength;
  if (contrastCount >= 12 && contrastPerHundred >= 2.4) {
    risks.push(`转折词和结果词密度过高：${contrastCount} 次，约每百字 ${contrastPerHundred.toFixed(1)} 次`);
  }

  const polishedEndingCount = paragraphs.filter((paragraph) => {
    const sentences = paragraph.split(/(?<=[。！？])/).filter((item) => item.trim());
    const ending = sentences.at(-1) || paragraph;
    return /(?:什么代价|难关还没过去|才刚刚开始|前一刻|这会儿|不是[^。！？]{1,45}而是|(?:可|但|却)[^。！？]{0,45}(?:没|没有|已经|终于|倒下|昏迷|受伤))/.test(ending);
  }).length;
  if (paragraphs.length >= 5 && polishedEndingCount >= 4 && polishedEndingCount / paragraphs.length >= 0.5) {
    risks.push(`段尾过度工整：${polishedEndingCount}/${paragraphs.length} 段用反转、悬念或总结式收口`);
  }

  return risks;
}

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

function emptyArray(value, label) {
  if (!Array.isArray(value) || value.length !== 0) {
    throw new TypeError(`${label} must be an empty array`);
  }
}

function validateReferenceContext(payload) {
  if (!Number.isInteger(payload.sourceRevision) || payload.sourceRevision < 1) throw new TypeError('sourceRevision must be a positive integer');
  if (!nonEmptyString(payload.sourceText)) throw new TypeError('sourceText / 原稿全文 must be non-empty');

  const route = objectRecord(payload.subjectRoute, 'subjectRoute');
  if (!SUBJECT_ROUTE_MODES.has(route.mode)) throw new TypeError('subjectRoute.mode is unsupported');
  if (!nonEmptyString(route.lockedSubject)) throw new TypeError('subjectRoute.lockedSubject must be non-empty');
  if (!Number.isInteger(route.automaticAttemptCount) || route.automaticAttemptCount < 0 || route.automaticAttemptCount > 2) {
    throw new TypeError('subjectRoute.automaticAttemptCount must be an integer from 0 to 2');
  }
  if (route.mode === 'automatic_subject_replication' && route.automaticAttemptCount < 1) {
    throw new TypeError('automatic subjectRoute requires one current automatic attempt');
  }
  if (route.mode !== 'automatic_subject_replication' && route.automaticAttemptCount !== 0) {
    throw new TypeError('only automatic subjectRoute may use a backup attempt');
  }

  const blueprint = objectRecord(payload.sourceNarrativeBlueprint, 'sourceNarrativeBlueprint');
  if (blueprint.sourceRevision !== payload.sourceRevision) throw new TypeError('sourceNarrativeBlueprint sourceRevision must match sourceRevision');
  const dimensions = objectRecord(blueprint.dimensions, 'sourceNarrativeBlueprint.dimensions');
  for (const field of VIRAL_QUALITY_FIELDS) {
    const dimension = objectRecord(dimensions[field], `sourceNarrativeBlueprint.dimensions.${field}`);
    const quotes = nonEmptyStringArray(dimension.evidenceQuotes, `sourceNarrativeBlueprint.dimensions.${field}.evidenceQuotes`);
    for (const quote of quotes) {
      if (!payload.sourceText.includes(quote)) throw new TypeError(`sourceNarrativeBlueprint.${field} evidence must appear in source text / 原稿`);
    }
  }

  if (!Number.isInteger(payload.rewriteCount) || payload.rewriteCount < 0 || payload.rewriteCount > 2) {
    throw new TypeError('rewriteCount must be an integer from 0 to 2 / 最多两轮');
  }
  emptyArray(payload.unresolvedMismatches, 'unresolvedMismatches');
  return blueprint;
}

function validateEarlyInteraction(payload) {
  if (!Array.isArray(payload.socialCtaRecords)) throw new TypeError('socialCtaRecords must be an array');
  if (payload.socialCtaRecords.length > 1) throw new TypeError('only one early embedded interaction / 每篇最多一处前置互动 is allowed');

  if (payload.socialCtaRecords.length === 0) {
    if (SOCIAL_CTA_PATTERN.test(payload.copy)) throw new TypeError('unregistered social CTA / 未登记的社交互动 detected in final copy');
    return 0;
  }

  const record = objectRecord(payload.socialCtaRecords[0], 'socialCtaRecords 1');
  if (record.mode !== 'early_embedded') throw new TypeError('socialCtaRecords 1 mode must be early_embedded');
  for (const field of ['quote', 'previousStoryAnchorQuote', 'nextStoryActionQuote']) {
    if (!nonEmptyString(record[field])) throw new TypeError(`socialCtaRecords 1.${field} must be non-empty`);
  }
  if (!Number.isInteger(record.paragraphIndex) || record.paragraphIndex < 1 || record.paragraphIndex > payload.paragraphs.length) {
    throw new TypeError('early interaction paragraph position / 前置互动段落位置 is invalid');
  }

  const paragraph = payload.paragraphs[record.paragraphIndex - 1];
  const anchorIndex = paragraph.indexOf(record.previousStoryAnchorQuote);
  const quoteIndex = paragraph.indexOf(record.quote);
  const nextActionIndex = paragraph.indexOf(record.nextStoryActionQuote);
  if (quoteIndex < 0) throw new TypeError('early interaction quote must appear in its recorded paragraph');
  if (anchorIndex < 0 || anchorIndex >= quoteIndex) {
    throw new TypeError('early interaction would interrupt the story: a previous story clue / 互动前故事线索 is required');
  }
  if (nextActionIndex < quoteIndex + record.quote.length) {
    throw new TypeError('early interaction requires an immediate next story action / 互动后必须立即继续讲故事');
  }
  if (!CONCRETE_STORY_CHANGE_PATTERN.test(record.nextStoryActionQuote)) {
    throw new TypeError('next story action after interaction must contain a concrete event / 互动后下一件事必须具体发生');
  }

  const paragraphLimit = Math.max(1, Math.ceil(payload.paragraphs.length * 0.18));
  const absoluteStart = payload.copy.indexOf(record.quote);
  const withinOpeningText = absoluteStart >= 0 && (absoluteStart / payload.copy.length <= 0.18 || absoluteStart <= 180);
  if (record.paragraphIndex > paragraphLimit || !withinOpeningText) {
    throw new TypeError('early interaction position is too late / 前置互动必须靠前，位于开头故事展开前');
  }

  if (!Array.isArray(record.actions) || record.actions.length < 1 || record.actions.length > 2) {
    throw new TypeError('early interaction allows one or two actions / 前置互动最多两个动作');
  }
  const allowedActions = new Set(['like', 'comment']);
  if (record.actions.some((action) => !allowedActions.has(action))) {
    throw new TypeError('follow, save and share are not allowed in early interaction / 前置互动不得堆叠关注、收藏或转发');
  }
  if (FORBIDDEN_EARLY_INTERACTION_ACTION_PATTERN.test(record.quote)) {
    throw new TypeError('follow, save and share wording is not allowed in early interaction / 前置互动不得出现关注、收藏或转发');
  }
  if (record.actions.includes('comment')) {
    if (!nonEmptyString(record.commentPrompt) || !record.quote.includes(record.commentPrompt)) {
      throw new TypeError('comment interaction requires a story-specific commentPrompt contained in the interaction quote');
    }
  }

  const copyWithoutRegisteredInteraction = payload.copy.replace(record.quote, '');
  if (SOCIAL_CTA_PATTERN.test(copyWithoutRegisteredInteraction)) {
    throw new TypeError('additional or unregistered social CTA / 正文中出现第二处互动');
  }
  return 1;
}

function validateCreativeBrief(payload) {
  const brief = objectRecord(payload.part1CreativeBrief, 'part1CreativeBrief');
  if (brief.revision !== payload.copyRevision) throw new TypeError('part1CreativeBrief revision must match copyRevision');
  for (const field of ['mainlinePromise', 'trackingCarrier', 'hookPromise', 'endingImage']) {
    if (!nonEmptyString(brief[field])) throw new TypeError(`part1CreativeBrief.${field} must be non-empty`);
  }

  const boundary = objectRecord(brief.factBoundary, 'part1CreativeBrief.factBoundary');
  nonEmptyStringArray(boundary.directFactIds, 'factBoundary.directFactIds');
  if (!Array.isArray(boundary.boundedReconstructionIds)) throw new TypeError('factBoundary.boundedReconstructionIds must be an array');
  nonEmptyStringArray(boundary.forbiddenInferences, 'factBoundary.forbiddenInferences');

  const fingerprint = objectRecord(brief.sourceVoiceFingerprint, 'part1CreativeBrief.sourceVoiceFingerprint');
  for (const field of ['narratorStance', 'sentenceRhythm', 'listenerRelationship', 'metaphorHandling']) {
    if (!nonEmptyString(fingerprint[field])) throw new TypeError(`sourceVoiceFingerprint.${field} must be non-empty`);
  }
  nonEmptyStringArray(fingerprint.verbTexture, 'sourceVoiceFingerprint.verbTexture');
  nonEmptyStringArray(fingerprint.emotionalCarriers, 'sourceVoiceFingerprint.emotionalCarriers');
  nonEmptyStringArray(fingerprint.doNotCopy, 'sourceVoiceFingerprint.doNotCopy');
  nonEmptyStringArray(fingerprint.evidenceQuotes, 'sourceVoiceFingerprint.evidenceQuotes');

  const voicePlan = objectRecord(brief.voicePlan, 'part1CreativeBrief.voicePlan');
  for (const field of ['narrativeDistance', 'narratorAttitude', 'oralLanguageMethod']) {
    if (!nonEmptyString(voicePlan[field])) throw new TypeError(`voicePlan.${field} must be non-empty`);
  }
  if (!['direct', 'implicit'].includes(voicePlan.audienceAddressMode)) {
    throw new TypeError('voicePlan.audienceAddressMode must be direct or implicit');
  }

  if (!Array.isArray(brief.humanMomentEvidence) || brief.humanMomentEvidence.length === 0) {
    throw new TypeError('part1CreativeBrief requires at least one fact-bounded human moment / 人物时刻或人物反应');
  }
  const allowedBasisIds = new Set([...boundary.directFactIds, ...boundary.boundedReconstructionIds]);
  brief.humanMomentEvidence.forEach((raw, index) => {
    const moment = objectRecord(raw, `humanMomentEvidence ${index + 1}`);
    for (const field of ['type', 'quote', 'basisId', 'function']) {
      if (!nonEmptyString(moment[field])) throw new TypeError(`humanMomentEvidence ${index + 1}.${field} must be non-empty`);
    }
    if (!HUMAN_MOMENT_TYPES.has(moment.type)) throw new TypeError(`humanMomentEvidence ${index + 1} has an unsupported type`);
    if (!payload.copy.includes(moment.quote)) throw new TypeError(`humanMomentEvidence ${index + 1} quote must appear in copy`);
    if (!allowedBasisIds.has(moment.basisId)) throw new TypeError(`humanMomentEvidence ${index + 1} must bind to a fact or bounded reconstruction`);
    if (!HUMAN_MOMENT_SIGNAL_PATTERN.test(moment.quote)) throw new TypeError(`humanMomentEvidence ${index + 1} must show a real reaction, choice, action, dialogue, or changed state`);
  });

  if (!Array.isArray(brief.audienceAddressEvidence)) throw new TypeError('part1CreativeBrief.audienceAddressEvidence must be an array');
  if (voicePlan.audienceAddressMode === 'direct' && brief.audienceAddressEvidence.length === 0) {
    throw new TypeError('direct audience address mode requires actual storyteller address evidence');
  }
  if (voicePlan.audienceAddressMode === 'implicit' && brief.audienceAddressEvidence.length !== 0) {
    throw new TypeError('implicit audience address mode cannot contain direct address evidence');
  }
  if (voicePlan.audienceAddressMode === 'implicit' && DIRECT_AUDIENCE_PATTERN.test(payload.copy)) {
    throw new TypeError('implicit audience mode conflicts with direct listener address in copy');
  }
  brief.audienceAddressEvidence.forEach((raw, index) => {
    const address = objectRecord(raw, `audienceAddressEvidence ${index + 1}`);
    if (!nonEmptyString(address.quote) || !payload.copy.includes(address.quote)) throw new TypeError(`audienceAddressEvidence ${index + 1} quote must appear in copy`);
    if (!ADDRESS_FUNCTIONS.has(address.function)) throw new TypeError(`audienceAddressEvidence ${index + 1} has an unsupported function`);
    if (!nonEmptyString(address.effect)) throw new TypeError(`audienceAddressEvidence ${index + 1}.effect must be non-empty`);
  });
  return brief;
}

function validateProgression(payload) {
  if (!Array.isArray(payload.storyProgressionBeats) || payload.storyProgressionBeats.length === 0) {
    throw new TypeError('storyProgressionBeats must be a non-empty array');
  }
  const ids = new Set();
  payload.storyProgressionBeats.forEach((raw, index) => {
    const beat = objectRecord(raw, `storyProgressionBeats ${index + 1}`);
    for (const field of ['id', 'development', 'evidenceQuote']) {
      if (!nonEmptyString(beat[field])) throw new TypeError(`storyProgressionBeats ${index + 1}.${field} must be non-empty`);
    }
    if (ids.has(beat.id)) throw new TypeError(`duplicate story progression beat ${beat.id}`);
    ids.add(beat.id);
    if (!Number.isInteger(beat.paragraphIndex) || beat.paragraphIndex < 1 || beat.paragraphIndex > payload.paragraphs.length) {
      throw new TypeError(`storyProgressionBeats ${beat.id} has an invalid paragraphIndex`);
    }
    if (!payload.paragraphs[beat.paragraphIndex - 1].includes(beat.evidenceQuote)) {
      throw new TypeError(`storyProgressionBeats ${beat.id} evidence must appear in its paragraph`);
    }
  });
  return ids;
}

function validateReviewCard(payload, beatIds) {
  const card = objectRecord(payload.part1ReviewCard, 'part1ReviewCard');
  if (card.revision !== payload.copyRevision || card.status !== 'PASS') {
    throw new TypeError('part1ReviewCard must PASS and match copyRevision');
  }
  for (const field of ['teacherVoiceMatches', 'abstractOnlyParagraphs', 'repeatedFormulaMatches', 'socialCtaMatches', 'priceMatches']) {
    emptyArray(card[field], `part1ReviewCard.${field}`);
  }

  const spokenGate = objectRecord(card.spokenStoryGate, 'part1ReviewCard.spokenStoryGate');
  if (spokenGate.status !== 'PASS' || spokenGate.readAloudMode !== 'one_listener') {
    throw new TypeError('spokenStoryGate / 真人口语检查 must PASS in one_listener mode');
  }
  for (const field of ['plainSpeechEvidenceQuotes', 'functionalSpokenLanguageEvidenceQuotes']) {
    const quotes = nonEmptyStringArray(spokenGate[field], `spokenStoryGate.${field}`);
    if (quotes.length < 2) throw new TypeError(`spokenStoryGate.${field} requires at least two final-copy evidence quotes`);
    for (const quote of quotes) {
      if (!payload.copy.includes(quote)) throw new TypeError(`spokenStoryGate.${field} evidence must appear in final copy`);
    }
  }
  emptyArray(spokenGate.formulaicOralRisks, 'spokenStoryGate.formulaicOralRisks');
  const sequence = objectRecord(spokenGate.sequenceCheck, 'spokenStoryGate.sequenceCheck');
  if (sequence.status !== 'PASS' || !nonEmptyString(sequence.orderSummary)) {
    throw new TypeError('spokenStoryGate.sequenceCheck / 大白话顺序检查 must PASS with an orderSummary');
  }
  for (const field of ['unresolvedPronouns', 'unresolvedTimeOrPlaceJumps', 'unsupportedCausalLinks', 'connectorOnlyRepairs']) {
    emptyArray(sequence[field], `spokenStoryGate.sequenceCheck.${field}`);
  }
  if (!Array.isArray(card.paragraphChecks) || card.paragraphChecks.length !== payload.paragraphs.length) {
    throw new TypeError('part1ReviewCard.paragraphChecks must cover every paragraph');
  }
  card.paragraphChecks.forEach((raw, index) => {
    const check = objectRecord(raw, `paragraphChecks ${index + 1}`);
    const paragraph = payload.paragraphs[index];
    if (check.paragraphIndex !== index + 1) throw new TypeError(`paragraphChecks ${index + 1} has an invalid paragraphIndex`);
    for (const field of ['newDevelopment', 'concreteStoryEvidenceQuote', 'listenerEffect']) {
      if (!nonEmptyString(check[field])) throw new TypeError(`paragraphChecks ${index + 1}.${field} must be non-empty`);
    }
    if (!paragraph.includes(check.concreteStoryEvidenceQuote)) {
      throw new TypeError(`paragraphChecks ${index + 1} concrete story evidence must appear in the paragraph`);
    }
    nonEmptyStringArray(check.beatIds, `paragraphChecks ${index + 1}.beatIds`);
    for (const id of check.beatIds) if (!beatIds.has(id)) throw new TypeError(`paragraphChecks ${index + 1} references unknown beat ${id}`);
  });

  const comparison = objectRecord(card.viralQualityComparison, 'viralQualityComparison');
  const fingerprintEvidence = payload.part1CreativeBrief.sourceVoiceFingerprint.evidenceQuotes;
  for (const quote of fingerprintEvidence) {
    if (!payload.sourceText.includes(quote)) throw new TypeError('sourceVoiceFingerprint evidence must appear in source text / 原稿');
  }
  const copyEvidenceValues = [];
  for (const field of VIRAL_QUALITY_FIELDS) {
    const dimension = objectRecord(comparison[field], `viralQualityComparison.${field}`);
    if (!ACCEPTABLE_STRENGTH.has(dimension.status)) {
      throw new TypeError(`viralQualityComparison.${field} is weaker than the viral source`);
    }
    for (const evidenceField of ['sourceEvidence', 'copyEvidence', 'weaknessExplanation', 'appliedImprovement']) {
      if (!nonEmptyString(dimension[evidenceField])) throw new TypeError(`viralQualityComparison.${field}.${evidenceField} must be non-empty`);
    }
    if (!payload.copy.includes(dimension.copyEvidence)) throw new TypeError(`viralQualityComparison.${field}.copyEvidence must appear in copy`);
    const blueprintQuotes = payload.sourceNarrativeBlueprint.dimensions[field].evidenceQuotes;
    if (!blueprintQuotes.includes(dimension.sourceEvidence) || !fingerprintEvidence.includes(dimension.sourceEvidence) || !payload.sourceText.includes(dimension.sourceEvidence)) {
      throw new TypeError(`viralQualityComparison.${field}.sourceEvidence must be grounded in the matching source blueprint dimension and source text`);
    }
    if (dimension.sourceEvidence === dimension.copyEvidence) throw new TypeError(`viralQualityComparison.${field} must use distinct source and copy evidence`);
    copyEvidenceValues.push(dimension.copyEvidence);
  }
  if (new Set(copyEvidenceValues).size < 4) throw new TypeError('viralQualityComparison cannot reuse one copy quote for unrelated dimensions');
  if (!nonEmptyString(comparison.overallReason)) throw new TypeError('viralQualityComparison.overallReason must be non-empty');
  return card;
}

function validatePart1CompactCreativeQuality(payload) {
  objectRecord(payload, 'payload');
  if (!Number.isInteger(payload.copyRevision) || payload.copyRevision < 1) throw new TypeError('copyRevision must be a positive integer');
  if (!nonEmptyString(payload.copy)) throw new TypeError('copy must be non-empty');
  if (!Array.isArray(payload.paragraphs) || payload.paragraphs.length === 0 || payload.paragraphs.some((item) => !nonEmptyString(item))) {
    throw new TypeError('paragraphs must be a non-empty string array');
  }
  if (payload.paragraphs.join('\n\n') !== payload.copy) throw new TypeError('paragraphs must reconstruct copy with blank lines');
  validateReferenceContext(payload);
  const checkedEarlyInteractions = validateEarlyInteraction(payload);

  if (TEACHER_VOICE_PATTERN.test(payload.copy)) throw new TypeError('teacher voice / 教师腔 / 解释腔 detected in final copy');
  if (PRICE_PATTERN.test(payload.copy)) throw new TypeError('price information is not allowed in final copy');

  const repeatedFormulaCounts = [
    (payload.copy.match(/不是[^。！？]{1,40}而是/g) || []).length,
    (payload.copy.match(/一部分[^。！？]{1,40}一部分/g) || []).length,
    (payload.copy.match(/有人[^。！？]{1,40}有人/g) || []).length,
  ];
  const hasFrontSideBackFormula = /前面[^。！？]{0,30}侧面[^。！？]{0,30}身后/.test(payload.copy);
  const oneOneFormulaCount = (payload.copy.match(/一个[^。！？]{1,30}一个/g) || []).length;
  if (repeatedFormulaCounts.some((count) => count >= 2) || hasFrontSideBackFormula || oneOneFormulaCount >= 2) {
    throw new TypeError('repeated formula / 机械整齐句式 / 对称表达 detected in final copy');
  }

  payload.paragraphs.forEach((paragraph, paragraphIndex) => {
    const sentences = paragraph.split(/(?<=[。！？])/).filter((item) => item.trim());
    sentences.forEach((sentence, sentenceIndex) => {
      const abstractTerms = sentence.match(ABSTRACT_REPORT_TERM_PATTERN) || [];
      if (abstractTerms.length >= 5 || (abstractTerms.length >= 3 && !CONCRETE_STORY_CHANGE_PATTERN.test(sentence))) {
        throw new TypeError(`abstract operational report / 抽象战史汇报 detected in paragraph ${paragraphIndex + 1}, sentence ${sentenceIndex + 1}`);
      }
    });
  });

  const formulaicOralRisks = collectFormulaicOralRisks(payload.copy, payload.paragraphs);
  if (formulaicOralRisks.length >= 3) {
    throw new TypeError(`formulaic oral voice / 组合式AI腔 detected: ${formulaicOralRisks.join('；')}`);
  }

  validateCreativeBrief(payload);
  const beatIds = validateProgression(payload);
  validateReviewCard(payload, beatIds);

  return {
    ok: true,
    revision: payload.copyRevision,
    checkedParagraphs: payload.paragraphs.length,
    checkedStoryProgressionBeats: payload.storyProgressionBeats.length,
    checkedEarlyInteractions,
    recordMode: 'compact',
  };
}

function runCli() {
  const input = fs.readFileSync(0, 'utf8');
  try {
    const payload = JSON.parse(input);
    process.stdout.write(`${JSON.stringify(validatePart1CompactCreativeQuality(payload))}\n`);
  } catch (error) {
    process.stderr.write(`${error.message}\n`);
    process.exitCode = 1;
  }
}

if (require.main === module) runCli();

module.exports = {
  TEACHER_VOICE_PATTERN,
  collectFormulaicOralRisks,
  validateEarlyInteraction,
  validatePart1CompactCreativeQuality,
};
