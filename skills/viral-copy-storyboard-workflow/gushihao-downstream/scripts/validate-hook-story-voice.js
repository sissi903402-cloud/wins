'use strict';
const crypto = require('node:crypto');

function fail(message) {
  throw new Error(`hook story voice validation failed: ${message}`);
}

function nonEmpty(value) {
  return typeof value === 'string' && value.trim().length > 0;
}

function detectHookVoiceRisks(text) {
  const risks = [];
  if (/^\s*(?:(?:18|19|20)\d{2}年|民国[一二三四五六七八九十百零〇两\d]+年)/.test(text) || /(今天(?:我们)?来(?:了解|回顾|讲讲)|咱们先说说|先说说|历史意义|为什么这么重要|回顾这段历史|纵观|进入关键阶段|拉开大幕)/.test(text)) risks.push('documentary introduction');
  if (/(这说明|这体现|告诉我们|伟大精神|意义在于)/.test(text)) risks.push('summary tone');
  return risks;
}

function validateSourceOpeningAnalysis(analysis) {
  if (!analysis || !nonEmpty(analysis.sourceOpeningSpan)) fail('complete source opening analysis is required');
  if (analysis.fixedBeatFormulaApplied !== false) fail('source opening analysis must not apply a fixed beat formula');
  if (!Array.isArray(analysis.sourceOpeningBeatMap) || analysis.sourceOpeningBeatMap.length === 0) fail('source opening beat map must contain the actual ordered beats');
  let priorPosition = -1;
  analysis.sourceOpeningBeatMap.forEach((beat) => {
    if (!beat || !nonEmpty(beat.type) || !nonEmpty(beat.evidence)) fail('source opening beat type or evidence is invalid');
    const position = analysis.sourceOpeningSpan.indexOf(beat.evidence);
    if (position < 0 || position < priorPosition) fail('source opening beat evidence is not grounded in source order');
    priorPosition = position;
  });
  const fingerprint = analysis.languageFingerprint;
  if (!fingerprint || !nonEmpty(fingerprint.narrativeDistance) || !nonEmpty(fingerprint.sentenceRhythm) || !nonEmpty(fingerprint.addressStyle) || !Array.isArray(fingerprint.plainSpeechFeatures) || fingerprint.plainSpeechFeatures.length === 0 || fingerprint.plainSpeechFeatures.some((item) => !nonEmpty(item))) {
    fail('source opening language fingerprint is incomplete');
  }
}

function splitSentences(text) {
  return (text.match(/[^。！？!?]+[。！？!?]?/gu) || []).map((sentence) => sentence.trim()).filter(nonEmpty);
}

function validateCompleteOpeningRecord(record, hook, episodeContext, sourceOpeningSpan) {
  const hookId = hook.id;
  for (const field of ['zeroContextBrief', 'curiosityGap', 'distinctiveEntryKey']) {
    if (!nonEmpty(record[field])) fail(`${hookId} complete opening is missing ${field}`);
  }
  for (const optionalField of ['normalExpectation', 'abnormalTurn']) {
    if (record[optionalField] !== undefined && (!nonEmpty(record[optionalField]) || !hook.hookText.includes(record[optionalField]))) fail(`${hookId} optional ${optionalField} is not locatable in the Hook text`);
  }

  const openingPlan = record.hookOpeningPlan;
  if (!openingPlan || !nonEmpty(openingPlan.entryMode) || !nonEmpty(openingPlan.rationale)) fail(`${hookId} hookOpeningPlan is incomplete`);
  if (openingPlan.fixedSentenceFormulaApplied !== false) fail(`${hookId} hookOpeningPlan.fixedSentenceFormulaApplied must be false`);
  if (openingPlan.fixedBeatOrderApplied !== false) fail(`${hookId} hookOpeningPlan.fixedBeatOrderApplied must be false`);
  if (!Array.isArray(openingPlan.requiredFunctions) || openingPlan.requiredFunctions.length === 0 || openingPlan.requiredFunctions.some((item) => !nonEmpty(item))) fail(`${hookId} hookOpeningPlan requiredFunctions are missing`);

  const language = record.languageExpressionRecord;
  if (!language || language.oralReadthroughStatus !== 'PASS') fail(`${hookId} languageExpressionRecord must pass oral readthrough`);
  for (const field of ['singleListenClear', 'sameNarratorAsBody', 'referentsClear']) if (language[field] !== true) fail(`${hookId} language expression is not clear in one listen or does not match the body voice`);
  for (const field of ['artificialPunctuationForCount', 'aiSymmetryRisk', 'stockTransitionRisk']) if (language[field] !== false) fail(`${hookId} language expression has artificial punctuation, AI symmetry or stock-transition risk`);
  if (!nonEmpty(language.languageMove)) fail(`${hookId} languageExpressionRecord.languageMove is required`);
  if (!Array.isArray(language.concreteVerbEvidence) || language.concreteVerbEvidence.length === 0 || language.concreteVerbEvidence.some((quote) => !nonEmpty(quote) || !hook.hookText.includes(quote))) fail(`${hookId} language expression lacks concrete verb evidence`);
  if (!Array.isArray(language.oralUnits) || language.oralUnits.length === 0) fail(`${hookId} language expression needs oral units`);
  const realizedFunctions = new Set();
  const informationClaims = new Set();
  const reconstructedHook = language.oralUnits.map((unit, index) => {
    if (!unit || !nonEmpty(unit.text) || !nonEmpty(unit.newInformationClaim)) fail(`${hookId} oral unit ${index + 1} is incomplete`);
    if (!Array.isArray(unit.realizedFunctions) || unit.realizedFunctions.length === 0 || unit.realizedFunctions.some((item) => !nonEmpty(item))) fail(`${hookId} oral unit ${index + 1} lacks realized functions`);
    if (informationClaims.has(unit.newInformationClaim)) fail(`${hookId} oral units repeat the same information claim`);
    informationClaims.add(unit.newInformationClaim);
    unit.realizedFunctions.forEach((item) => realizedFunctions.add(item));
    return unit.text;
  }).join('');
  if (reconstructedHook !== hook.hookText) fail(`${hookId} oral units must reconstruct Hook text exactly; punctuation cannot be added to satisfy a sentence count`);
  openingPlan.requiredFunctions.forEach((item) => {
    if (!realizedFunctions.has(item)) fail(`${hookId} oral units do not realize opening function ${item}`);
  });

  const comprehension = record.viewerComprehension;
  if (!comprehension || !nonEmpty(comprehension.subject) || !nonEmpty(comprehension.situation) || !nonEmpty(comprehension.immediateConflict)) {
    fail(`${hookId} viewer comprehension must establish subject, situation and immediate conflict`);
  }
  if (![comprehension.subject, comprehension.situation, comprehension.immediateConflict].every((evidence) => hook.hookText.includes(evidence))) {
    fail(`${hookId} viewer comprehension evidence is not grounded in the Hook text`);
  }
  if (!Array.isArray(record.comprehensionGap) || record.comprehensionGap.length !== 0) fail(`${hookId} has an unresolved comprehension gap`);
  if (record.plainLanguageDirect !== true || record.jargonIntroducedThenExplained !== false) fail(`${hookId} uses jargon-first explanation instead of direct plain speech`);

  const nounLoad = record.properNounLoad;
  if (!nounLoad || !Number.isInteger(nounLoad.firstTwoSentences) || nounLoad.firstTwoSentences < 0 || nounLoad.firstTwoSentences > 2 || !Number.isInteger(nounLoad.total) || nounLoad.total < nounLoad.firstTwoSentences || nounLoad.total > 3) {
    fail(`${hookId} proper-noun load is too high or missing`);
  }
  if (!Array.isArray(record.concreteActionEvidence) || record.concreteActionEvidence.length === 0 || record.concreteActionEvidence.some((evidence) => !nonEmpty(evidence) || !hook.hookText.includes(evidence))) {
    fail(`${hookId} lacks locatable concrete action evidence`);
  }
  if (record.completeOpeningUnit !== true || record.midSceneFragmentRisk !== false) fail(`${hookId} is a clipped mid-scene fragment, not a complete opening unit`);
  if (record.dependsOnPreviousEpisode !== false || record.unexplainedContinuationMarker !== false) fail(`${hookId} depends on previous episode context instead of an independent cold start`);
  if (/上集说到|接着上回|书接上回/.test(hook.hookText)) fail(`${hookId} uses explicit previous-episode shorthand`);
  if (/^\s*(?:已经|又|重新|这一次|这回|此时|随后)/u.test(hook.hookText)) fail(`${hookId} starts with an unexplained continuation marker instead of a cold start`);

  const bridge = record.bodyBridge;
  if (!bridge || !nonEmpty(bridge.hookFinalSentence) || !hook.hookText.trim().endsWith(bridge.hookFinalSentence) || !nonEmpty(bridge.nextBodySentence) || !nonEmpty(bridge.trackingQuestion) || !nonEmpty(bridge.payoffTiming) || !nonEmpty(bridge.continuityAnchor)) {
    fail(`${hookId} body bridge must contain the Hook final sentence, nextBodySentence, tracking question and payoff timing`);
  }
  if (bridge.trackingQuestion !== hook.trackingQuestion) fail(`${hookId} body bridge tracking question mismatch`);
  if (!hook.hookText.includes(bridge.continuityAnchor) || !bridge.nextBodySentence.includes(bridge.continuityAnchor)) fail(`${hookId} body bridge continuity anchor must appear in both Hook and nextBodySentence`);

  if (!nonEmpty(record.entryEvidence) || !hook.hookText.includes(record.entryEvidence)) fail(`${hookId} distinct entry evidence is not grounded in the Hook text`);

  const comparison = record.sourceLevelComparison;
  const dimensions = ['zeroContextComprehension', 'abnormalTurnStrength', 'concreteActionDensity', 'voiceConsistency', 'naturalOralness', 'concreteVerbStrength', 'listeningClarity', 'emotionalForce', 'bodyVoiceConsistency', 'bodyBridge'];
  if (!comparison || dimensions.some((field) => !['meet_or_exceed', 'different_strength', 'weaker'].includes(comparison[field])) || !['meet_or_exceed', 'different_strength', 'weaker'].includes(comparison.overall) || !nonEmpty(comparison.reason) || !nonEmpty(comparison.sourceEvidence) || !nonEmpty(comparison.targetEvidence)) {
    fail(`${hookId} source opening comparison is incomplete`);
  }
  if (!sourceOpeningSpan.includes(comparison.sourceEvidence) || !hook.hookText.includes(comparison.targetEvidence)) fail(`${hookId} source opening comparison evidence is not grounded`);
  if (record.status === 'PASS' && comparison.overall === 'weaker') fail(`${hookId} cannot remain PASS when it is weaker than the source opening`);

  if (episodeContext.episodePosition !== 'single' && record.dependsOnPreviousEpisode !== false) fail(`${hookId} series episode is not independently understandable`);
}

function longestCommonSubstringLength(left, right) {
  const previous = new Uint32Array(right.length + 1);
  let longest = 0;
  for (let i = 1; i <= left.length; i += 1) {
    const current = new Uint32Array(right.length + 1);
    for (let j = 1; j <= right.length; j += 1) {
      if (left[i - 1] === right[j - 1]) {
        current[j] = previous[j - 1] + 1;
        if (current[j] > longest) longest = current[j];
      }
    }
    previous.set(current);
  }
  return longest;
}

function replaceAllLiteral(text, value, replacement) {
  return nonEmpty(value) ? text.split(value).join(replacement) : text;
}

const CLONE_SLOT_TYPES = new Set(['subject', 'event', 'action_or_state', 'object', 'conflict', 'result', 'time_or_place']);

function sameOrderedKeys(actual, expected) {
  return actual.length === expected.length && actual.every((key, index) => key === expected[index]);
}

function renderCloneTemplate(template, bindings, hookId, side) {
  return template.replace(/\{\{([A-Za-z][A-Za-z0-9_]*)\}\}/g, (_match, key) => {
    if (!Object.hasOwn(bindings, key) || !nonEmpty(bindings[key])) fail(`${hookId} ${side} binding ${key} is missing`);
    return bindings[key];
  });
}

function normalizeCloneContent(value) {
  return value.normalize('NFKC').replace(/[\p{White_Space}\p{P}\p{S}\u200B-\u200D\uFEFF]/gu, '');
}

function validateSourceStructureClone(record, sourceHookText, targetHookText, sourceHookMechanismBrief) {
  const hookId = record.hookId || 'source Hook structure clone';
  const clone = record.sourceStructureClone;
  if (!clone || !nonEmpty(clone.template)) fail(`${hookId} sourceStructureClone template is required`);
  if (!clone.sourceBindings || typeof clone.sourceBindings !== 'object' || Array.isArray(clone.sourceBindings)) fail(`${hookId} source bindings are required`);
  if (!clone.targetBindings || typeof clone.targetBindings !== 'object' || Array.isArray(clone.targetBindings)) fail(`${hookId} target bindings are required`);
  if (!clone.slotTypes || typeof clone.slotTypes !== 'object' || Array.isArray(clone.slotTypes)) fail(`${hookId} slot types are required`);
  if (!nonEmpty(clone.sourceStructureEvidence) || !nonEmpty(clone.replacementSummary)) fail(`${hookId} structure evidence and replacement summary are required`);

  const placeholders = [...clone.template.matchAll(/\{\{([A-Za-z][A-Za-z0-9_]*)\}\}/g)].map((match) => match[1]);
  const slotKeys = [...new Set(placeholders)];
  if (slotKeys.length < 3) fail(`${hookId} structure clone requires at least three content slots`);
  if (placeholders.length !== slotKeys.length) fail(`${hookId} structure clone slot names must be unique`);
  if (!sameOrderedKeys(Object.keys(clone.sourceBindings), slotKeys) || !sameOrderedKeys(Object.keys(clone.targetBindings), slotKeys) || !sameOrderedKeys(Object.keys(clone.slotTypes), slotKeys)) {
    fail(`${hookId} source, target and slot-type keys must match template slot order`);
  }

  const semanticTypes = Object.values(clone.slotTypes);
  if (semanticTypes.some((type) => !CLONE_SLOT_TYPES.has(type))) fail(`${hookId} has an invalid structure-clone slot type`);
  if (!semanticTypes.includes('subject') || !semanticTypes.includes('action_or_state') || !semanticTypes.some((type) => ['event', 'object', 'conflict', 'result'].includes(type))) {
    fail(`${hookId} structure clone requires subject, action_or_state, and event/object/conflict/result slot types`);
  }

  const subjectKeys = slotKeys.filter((key) => clone.slotTypes[key] === 'subject');
  const actionKeys = slotKeys.filter((key) => clone.slotTypes[key] === 'action_or_state');
  if (subjectKeys.length !== 1) fail(`${hookId} structure clone requires exactly one complete subject slot`);
  const subjectKey = subjectKeys[0];
  if (clone.sourceBindings[subjectKey] !== sourceHookMechanismBrief.sourceSubject || clone.targetBindings[subjectKey] !== record.subjectEvidence) {
    fail(`${hookId} subject slot must match the complete source subject and target subject evidence`);
  }
  if (!actionKeys.some((key) => clone.targetBindings[key] === record.actionOrStateEvidence)) {
    fail(`${hookId} an action_or_state slot must match the complete target action evidence`);
  }

  const lexicalClauses = clone.template.match(/[^。！？!?；;\n]+[。！？!?；;\n]?/gu) || [];
  if (lexicalClauses.some((clause) => /[\p{L}\p{N}]/u.test(clause) && !/\{\{[A-Za-z][A-Za-z0-9_]*\}\}/.test(clause))) {
    fail(`${hookId} every lexical fixed-text clause must contain a content slot`);
  }

  for (const key of slotKeys) {
    const sourceValue = clone.sourceBindings[key];
    const targetValue = clone.targetBindings[key];
    if (!nonEmpty(sourceValue) || !nonEmpty(targetValue)) fail(`${hookId} structure clone bindings must be non-empty`);
    const normalizedSource = normalizeCloneContent(sourceValue);
    const normalizedTarget = normalizeCloneContent(targetValue);
    if (!nonEmpty(normalizedSource) || !nonEmpty(normalizedTarget) || normalizedSource.includes(normalizedTarget) || normalizedTarget.includes(normalizedSource)) {
      fail(`${hookId} target binding ${key} must substantively replace the source content`);
    }
    if (key !== subjectKey && (sourceHookMechanismBrief.sourceSubject.includes(sourceValue) || record.subjectEvidence.includes(targetValue))) {
      fail(`${hookId} non-subject slots cannot split the person name or target subject evidence`);
    }
    if (normalizeCloneContent(targetHookText).includes(normalizedSource)) fail(`${hookId} source content ${key} remains in the target Hook`);
    if (!targetHookText.includes(targetValue)) fail(`${hookId} target binding ${key} is not locatable in the new Hook`);
  }

  if (renderCloneTemplate(clone.template, clone.sourceBindings, hookId, 'source') !== sourceHookText) fail(`${hookId} template cannot reconstruct the source Hook`);
  if (renderCloneTemplate(clone.template, clone.targetBindings, hookId, 'target') !== targetHookText) fail(`${hookId} template cannot reconstruct the target Hook`);
}

function validateHookStoryVoice(payload) {
  if (!payload || typeof payload !== 'object') fail('payload must be an object');
  const { storyHookRevision, storyHookState, hooks, records, temporaryStructureApproval, sourceHookText, sourceHookMechanismBrief, sourceOpeningAnalysis, episodeContext, recommendedHookId } = payload;
  if (!Number.isInteger(storyHookRevision)) fail('storyHookRevision must be an integer');
  if (!storyHookState || storyHookState.revision !== storyHookRevision || !Array.isArray(storyHookState.entries)) {
    fail('story-hook state revision must match the locked revision');
  }
  if (!Array.isArray(hooks) || hooks.length !== 10) fail('exactly 10 hooks are required');
  if (!Array.isArray(records) || records.length !== 10) fail('exactly 10 hook voice records are required');
  if (!nonEmpty(sourceHookText)) fail('sourceHookText is required');
  if (!sourceHookMechanismBrief || !nonEmpty(sourceHookMechanismBrief.revision) || !Array.isArray(sourceHookMechanismBrief.mechanisms)) {
    fail('source Hook mechanism brief is required');
  }
  validateSourceOpeningAnalysis(sourceOpeningAnalysis);
  if (!episodeContext || !['single', 'duology', 'trilogy'].includes(episodeContext.seriesMode) || !['single', 'upper', 'middle', 'lower'].includes(episodeContext.episodePosition) || episodeContext.independentColdStart !== true) {
    fail('episode context must require an independent cold start');
  }
  if (!nonEmpty(recommendedHookId)) fail('recommendedHookId is required for source-level comparison');

  const sourceCloneRecords = records.filter((record) => record && record.inspirationMode === 'source_hook_structure_clone');
  const sourceMechanismRecords = records.filter((record) => record && record.inspirationMode === 'source_hook_mechanism');
  const libraryRecords = records.filter((record) => record && record.inspirationMode === 'active_library');
  if (sourceCloneRecords.length !== 1 || sourceMechanismRecords.length !== 2 || libraryRecords.length !== 7) fail('Hook inspiration mix must contain exactly 1 source structure clone, 2 source mechanisms and 7 active-library candidates');
  if (records.some((record) => !record || !['source_hook_structure_clone', 'source_hook_mechanism', 'active_library'].includes(record.inspirationMode))) fail('invalid Hook inspiration mode');

  const sourceRelatedRecords = [...sourceCloneRecords, ...sourceMechanismRecords];
  const transferAspects = sourceRelatedRecords.map((record) => record.transferAspect);
  if (transferAspects.some((aspect) => !nonEmpty(aspect)) || new Set(transferAspects).size !== 3) fail('source Hook transfer aspects must be three distinct values');
  const mechanismByAspect = new Map(sourceHookMechanismBrief.mechanisms.map((mechanism) => [mechanism && mechanism.transferAspect, mechanism]));
  sourceRelatedRecords.forEach((record) => {
    const mechanism = mechanismByAspect.get(record.transferAspect);
    if (!mechanism || !nonEmpty(mechanism.evidence) || !nonEmpty(record.sourceMechanismEvidence) || record.sourceMechanismEvidence !== mechanism.evidence) {
      fail(`${record.hookId || 'source Hook'} lacks matching source mechanism evidence`);
    }
  });

  const hookIds = new Set();
  const entryKeys = new Set();
  const entryEvidenceSet = new Set();
  const activeEntries = new Map(storyHookState.entries.map((entry) => [entry.id, entry]));
  const sources = new Set(records.map((record) => record && record.structureSource));
  if (sources.size !== 1) fail('one structure source must apply to the full batch');
  const structureSource = [...sources][0];
  if (!['active', 'temporary_story_hook'].includes(structureSource)) fail('invalid structure source');

  let temporaryDefinitions = new Map();
  if (structureSource === 'temporary_story_hook') {
    const approval = temporaryStructureApproval;
    if (!approval || approval.storyHookReportedNoMatch !== true) fail('story-hook must report no active match first');
    if (approval.approvedForCurrentUse !== true) fail('temporary structure needs explicit current-use approval');
    if (approval.approvalRevision !== storyHookRevision) fail('temporary approval revision mismatch');
    if (approval.enrollmentAuthorized !== false) fail('current-use approval cannot authorize enrollment');
    if (approval.issuer !== 'story-hook' || !nonEmpty(approval.storyHookResponseId)) fail('temporary structure needs story-hook provenance');
    if (!nonEmpty(approval.userConfirmationId)) fail('temporary structure needs user confirmation provenance');
    if (!nonEmpty(approval.proposalHash) || approval.confirmedProposalHash !== approval.proposalHash) fail('temporary proposal and confirmation hashes must match');
    const callReceipt = approval.storyHookCallReceipt;
    const userReceipt = approval.userConfirmationReceipt;
    if (!callReceipt || callReceipt.id !== approval.storyHookResponseId || callReceipt.issuer !== 'story-hook' || callReceipt.revision !== storyHookRevision || callReceipt.result !== 'NO_ACTIVE_MATCH' || callReceipt.proposalHash !== approval.proposalHash) fail('story-hook call receipt is invalid');
    if (!userReceipt || userReceipt.id !== approval.userConfirmationId || userReceipt.responseId !== callReceipt.id || userReceipt.proposalHash !== approval.proposalHash || userReceipt.decision !== 'ALLOW_CURRENT_USE') fail('user confirmation receipt is invalid');
    if (!Array.isArray(approval.definitions) || approval.definitions.length === 0) fail('temporary definitions are required');
    if (approval.definitions.some((definition) => !definition.id.startsWith('TEMP-SH-') || definition.proposalHash !== approval.proposalHash)) fail('temporary definitions lack story-hook proposal provenance');
    for (const definition of approval.definitions) {
      const computed = crypto.createHash('sha256').update(JSON.stringify({ id: definition.id, name: definition.name })).digest('hex');
      if (computed !== approval.proposalHash) fail('temporary proposal hash does not match its definition');
    }
    temporaryDefinitions = new Map(approval.definitions.map((definition) => [definition.id, definition]));
  } else if (temporaryStructureApproval) {
    fail('active structures cannot carry a temporary approval');
  }

  const requiredHookFields = ['hookText', 'structureId', 'structureName', 'fitReason', 'trackingQuestion', 'delayedInformation', 'bodyPayoff', 'riskNote'];
  hooks.forEach((hook, index) => {
    if (!hook || !nonEmpty(hook.id) || hookIds.has(hook.id)) fail(`hook ${index + 1} has a missing or duplicate id`);
    hookIds.add(hook.id);
    for (const field of requiredHookFields) if (!nonEmpty(hook[field])) fail(`${hook.id} missing ${field}`);

    const definition = structureSource === 'active' ? activeEntries.get(hook.structureId) : temporaryDefinitions.get(hook.structureId);
    if (!definition) fail(`${hook.id} structure id is not owned by the declared source`);
    if (structureSource === 'active' && definition.status !== 'active') fail(`${hook.id} structure is not active`);
    if (definition.name !== hook.structureName) fail(`${hook.id} structure name mismatch`);

    const record = records[index];
    if (!record || record.hookId !== hook.id) fail(`${hook.id} record order or id mismatch`);
    if (record.structureSource !== structureSource) fail(`${hook.id} structure source mismatch`);
    if (!nonEmpty(record.storyMoment) || !hook.hookText.includes(record.storyMoment)) fail(`${hook.id} lacks a locatable story moment`);
    if (!nonEmpty(record.subjectEvidence) || !hook.hookText.includes(record.subjectEvidence)) fail(`${hook.id} lacks locatable subject evidence`);
    if (!nonEmpty(record.actionOrStateEvidence) || !hook.hookText.includes(record.actionOrStateEvidence)) fail(`${hook.id} lacks locatable action or state evidence`);
    if (record.subjectEvidence.trim().length < 2 || record.actionOrStateEvidence.trim().length < 2) fail(`${hook.id} subject or action evidence is too short`);
    if (record.subjectInHook !== true) fail(`${hook.id} lacks a person or core group`);
    if (record.actionOrStateInHook !== true) fail(`${hook.id} lacks a concrete action or visible state`);
    if (!nonEmpty(record.bodyActionPayoff)) fail(`${hook.id} lacks an action payoff`);
    if (record.plainSpeech !== true || record.middleOlderClarity !== true) fail(`${hook.id} is not plain and easy to hear`);
    if (!Number.isInteger(record.properNounCount) || record.properNounCount > 2 || record.properNounCount < 0) fail(`${hook.id} carries too many proper nouns`);
    for (const risk of ['summaryToneRisk', 'macroCorrectionRisk', 'taskInstructionRisk', 'historicalIntroRisk']) {
      if (record[risk] !== false) fail(`${hook.id} has ${risk}`);
    }
    const detectedRisks = detectHookVoiceRisks(hook.hookText);
    if (detectedRisks.length) fail(`${hook.id} has detected ${detectedRisks.join(', ')}`);
    if (record.status !== 'PASS') fail(`${hook.id} record did not pass`);
    if (record.inspirationMode === 'source_hook_structure_clone') {
      validateSourceStructureClone(record, sourceHookText, hook.hookText, sourceHookMechanismBrief);
    } else if (record.inspirationMode === 'source_hook_mechanism') {
      const overlap = longestCommonSubstringLength(sourceHookText, hook.hookText);
      if (overlap >= 10) fail(`${hook.id} source overlap is ${overlap} UTF-16 code units; 10 or more is not original transfer`);
      const normalizedSource = replaceAllLiteral(sourceHookText, sourceHookMechanismBrief.sourceSubject, '<SUBJECT>');
      const normalizedCandidate = replaceAllLiteral(hook.hookText, record.subjectEvidence, '<SUBJECT>');
      if (nonEmpty(sourceHookMechanismBrief.sourceSubject) && normalizedSource === normalizedCandidate) fail(`${hook.id} is only a person-name replacement`);
    }
    validateCompleteOpeningRecord(record, hook, episodeContext, sourceOpeningAnalysis.sourceOpeningSpan);
    if (entryKeys.has(record.distinctiveEntryKey)) fail(`${hook.id} does not have a distinct entry moment or mechanism`);
    entryKeys.add(record.distinctiveEntryKey);
    const normalizedEntryEvidence = normalizeCloneContent(record.entryEvidence);
    if (entryEvidenceSet.has(normalizedEntryEvidence)) fail(`${hook.id} does not have distinct entry evidence`);
    entryEvidenceSet.add(normalizedEntryEvidence);
  });

  const languageMoveCounts = new Map();
  records.forEach((record) => {
    const move = record.languageExpressionRecord.languageMove;
    languageMoveCounts.set(move, (languageMoveCounts.get(move) || 0) + 1);
  });
  if ([...languageMoveCounts.values()].some((count) => count > 2)) fail('Hook batch repeats one language move too often instead of varying how it speaks');
  for (const phrase of ['谁能想到', '您绝对想不到', '您没听错', '更反常的是', '最要命的是', '更可怕的是', '真正厉害的是', '最关键的是']) {
    if (hooks.filter((hook) => hook.hookText.includes(phrase)).length > 1) fail(`Hook batch repeats stock transition phrase ${phrase}`);
  }

  if (!hookIds.has(recommendedHookId)) fail('recommendedHookId must identify one candidate in the batch');
  const recommendedIndex = hooks.findIndex((hook) => hook.id === recommendedHookId);
  if (records[recommendedIndex].sourceLevelComparison.overall !== 'meet_or_exceed') {
    fail('recommended Hook is weaker than the source opening; regenerate the full batch');
  }

  return { ok: true, count: 10, sourceStructureCloneHooks: 1, sourceMechanismHooks: 2, libraryHooks: 7, structureSource };
}

function readStdin() {
  return new Promise((resolve, reject) => {
    let data = '';
    process.stdin.setEncoding('utf8');
    process.stdin.on('data', (chunk) => { data += chunk; });
    process.stdin.on('end', () => resolve(data));
    process.stdin.on('error', reject);
  });
}

if (require.main === module) {
  readStdin()
    .then((input) => validateHookStoryVoice(JSON.parse(input)))
    .then((result) => process.stdout.write(`${JSON.stringify(result)}\n`))
    .catch((error) => {
      process.stderr.write(`${error.message}\n`);
      process.exitCode = 1;
    });
}

module.exports = { validateHookStoryVoice };
