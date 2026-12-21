const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const { validateHookStoryVoice } = require('../scripts/validate-hook-story-voice');

const fixturePath = path.join(__dirname, 'fixtures', 'hook-story-voice-valid.json');
const temporaryHash = (id, name) => crypto.createHash('sha256').update(JSON.stringify({ id, name })).digest('hex');

function validPayload() {
  const payload = JSON.parse(fs.readFileSync(fixturePath, 'utf8'));
  payload.sourceHookText = '老李带着队伍走到山口，前面正有人拦着。他明明最会打仗，这一回却先叫大家把枪收起来。枪一收，队伍接下来怎么过这个山口？';
  payload.sourceHookMechanismBrief.sourceSubject = '老李';
  payload.hooks[2].hookText = '老周带着队伍走到河边，前面已经没有船了。他明明最会游水，这一回却先叫大家把绳子解下来。绳子一解，队伍接下来怎么过这条河？';
  const aspects = ['异常物件悬念', '极限时间压迫', '反常选择追问'];
  payload.records = payload.hooks.map((hook, index) => ({
    hookId: hook.id,
    structureSource: 'active',
    inspirationMode: index === 2 ? 'source_hook_structure_clone' : index < 2 ? 'source_hook_mechanism' : 'active_library',
    transferAspect: index < 3 ? aspects[index] : undefined,
    sourceMechanismEvidence: index < 3 ? payload.sourceHookMechanismBrief.mechanisms[index].evidence : undefined,
    storyMoment: hook.hookText,
    subjectEvidence: hook.hookText.includes('老周') ? '老周' : '队伍',
    actionOrStateEvidence: index === 2 ? '绳子解下来' : hook.hookText.slice(0, 4),
    subjectInHook: true,
    actionOrStateInHook: true,
    bodyActionPayoff: hook.bodyPayoff,
    plainSpeech: true,
    middleOlderClarity: true,
    properNounCount: 1,
    summaryToneRisk: false,
    macroCorrectionRisk: false,
    taskInstructionRisk: false,
    historicalIntroRisk: false,
    status: 'PASS',
    sourceStructureClone: index === 2 ? {
      template: '{{subject}}带着队伍走到{{place}}，前面{{conflict}}。他明明最会{{object}}，这一回却先叫大家把{{action}}。{{result}}，队伍接下来怎么过{{obstacle}}？',
      sourceBindings: { subject: '老李', place: '山口', conflict: '正有人拦着', object: '打仗', action: '枪收起来', result: '枪一收', obstacle: '这个山口' },
      targetBindings: { subject: '老周', place: '河边', conflict: '已经没有船了', object: '游水', action: '绳子解下来', result: '绳子一解', obstacle: '这条河' },
      slotTypes: { subject: 'subject', place: 'time_or_place', conflict: 'conflict', object: 'object', action: 'action_or_state', result: 'result', obstacle: 'object' },
      sourceStructureEvidence: '保留“人物能力—转折—反常命令”的句式、节奏和信息释放顺序。',
      replacementSummary: '人物、能力和具体命令均替换为新故事内容。'
    } : undefined
  }));
  const sourceSentences = payload.sourceHookText.match(/[^。！？!?]+[。！？!?]?/g).map((sentence) => sentence.trim());
  payload.sourceOpeningAnalysis = {
    sourceOpeningSpan: payload.sourceHookText,
    fixedBeatFormulaApplied: false,
    sourceOpeningBeatMap: [
      { type: 'normal_expectation', evidence: sourceSentences[0] },
      { type: 'abnormal_turn', evidence: sourceSentences[1] },
      { type: 'reaction_or_consequence', evidence: sourceSentences[1] },
      { type: 'open_loop', evidence: sourceSentences[2] }
    ],
    languageFingerprint: {
      narrativeDistance: '面对面讲述',
      sentenceRhythm: '长句交代处境，短句落下反常',
      addressStyle: '自然交流',
      plainSpeechFeatures: ['具体动作', '少专名']
    }
  };
  payload.episodeContext = { seriesMode: 'duology', episodePosition: 'upper', independentColdStart: true };
  payload.recommendedHookId = 'H03';
  payload.records.forEach((record, index) => {
    const hook = payload.hooks[index];
    const sentences = hook.hookText.match(/[^。！？!?]+[。！？!?]?/g) || [hook.hookText];
    record.zeroContextBrief = '第一次刷到也能听懂人物、眼前处境和当前冲突。';
    record.normalExpectation = sentences[0].trim();
    record.abnormalTurn = sentences[1].trim();
    record.viewerComprehension = { subject: record.subjectEvidence, situation: sentences[0].trim(), immediateConflict: sentences[1].trim() };
    record.curiosityGap = hook.trackingQuestion;
    record.comprehensionGap = [];
    record.plainLanguageDirect = true;
    record.jargonIntroducedThenExplained = false;
    record.properNounLoad = { firstTwoSentences: 1, total: record.properNounCount };
    record.concreteActionEvidence = [record.actionOrStateEvidence];
    record.completeOpeningUnit = true;
    record.midSceneFragmentRisk = false;
    record.dependsOnPreviousEpisode = false;
    record.unexplainedContinuationMarker = false;
    record.distinctiveEntryKey = `entry-${index + 1}`;
    record.entryEvidence = sentences[1].trim();
    record.bodyBridge = {
      hookFinalSentence: sentences.at(-1).trim(),
      nextBodySentence: `接下来先讲${record.actionOrStateEvidence}发生前的处境。`,
      trackingQuestion: hook.trackingQuestion,
      payoffTiming: '正文前段先回答一层，中段兑现完整行动链。',
      continuityAnchor: record.actionOrStateEvidence
    };
    record.sourceLevelComparison = {
      zeroContextComprehension: 'meet_or_exceed',
      abnormalTurnStrength: 'meet_or_exceed',
      concreteActionDensity: 'meet_or_exceed',
      voiceConsistency: 'meet_or_exceed',
      naturalOralness: 'meet_or_exceed',
      concreteVerbStrength: 'meet_or_exceed',
      listeningClarity: 'meet_or_exceed',
      emotionalForce: 'meet_or_exceed',
      bodyVoiceConsistency: 'meet_or_exceed',
      bodyBridge: 'meet_or_exceed',
      overall: 'meet_or_exceed',
      reason: '处境、反常动作和后续承接都已在开头建立。',
      sourceEvidence: sourceSentences[1],
      targetEvidence: sentences[1].trim()
    };
    record.hookOpeningPlan = {
      entryMode: ['concrete_action', 'result_or_reversal', 'key_object', 'relationship_tension', 'character_choice', 'scene_danger', 'cognitive_contrast', 'dialogue_or_psychology', 'consequence_first', 'other_material_driven'][index],
      fixedSentenceFormulaApplied: false,
      fixedBeatOrderApplied: false,
      requiredFunctions: ['zero_context', 'concrete_change', 'tracking_pull'],
      rationale: '当前开头按自身故事材料建立完整意思，不按统一句数和五步顺序拼接。'
    };
    record.languageExpressionRecord = {
      oralReadthroughStatus: 'PASS',
      singleListenClear: true,
      sameNarratorAsBody: true,
      referentsClear: true,
      artificialPunctuationForCount: false,
      aiSymmetryRisk: false,
      stockTransitionRisk: false,
      languageMove: `language-move-${index + 1}`,
      concreteVerbEvidence: [record.actionOrStateEvidence],
      oralUnits: sentences.map((text, unitIndex) => ({
        text: text.trim(),
        realizedFunctions: unitIndex === 0
          ? ['zero_context', ...(sentences.length === 1 ? ['concrete_change', 'tracking_pull'] : [])]
          : unitIndex === sentences.length - 1 ? ['tracking_pull'] : ['concrete_change'],
        newInformationClaim: `候选${index + 1}口播单元${unitIndex + 1}增加新的处境、动作或追踪信息。`
      }))
    };
  });
  return payload;
}

test('rejects a Hook batch without full source-opening analysis', () => {
  const payload = validPayload();
  delete payload.sourceOpeningAnalysis;
  assert.throws(() => validateHookStoryVoice(payload), /source opening|完整开头|beat|fingerprint/i);
});

test('rejects curiosity built on a comprehension gap', () => {
  const payload = validPayload();
  payload.records[0].comprehensionGap = ['不知道谁被围住，也不知道为什么突然说出口'];
  assert.throws(() => validateHookStoryVoice(payload), /comprehension gap|理解缺口/i);
});

test('rejects jargon-first explanation instead of direct plain speech', () => {
  const payload = validPayload();
  payload.records[0].jargonIntroducedThenExplained = true;
  assert.throws(() => validateHookStoryVoice(payload), /jargon|术语|plain/i);
});

test('rejects a clipped mid-scene Hook and missing body bridge', () => {
  const clipped = validPayload();
  clipped.records[0].midSceneFragmentRisk = true;
  assert.throws(() => validateHookStoryVoice(clipped), /fragment|半截|完整开场/i);

  const bridge = validPayload();
  bridge.records[0].bodyBridge.nextBodySentence = '';
  assert.throws(() => validateHookStoryVoice(bridge), /body bridge|正文承接|nextBodySentence/i);
});

test('rejects a lower episode that depends on prior viewing', () => {
  const payload = validPayload();
  payload.episodeContext.episodePosition = 'lower';
  payload.records[0].dependsOnPreviousEpisode = true;
  assert.throws(() => validateHookStoryVoice(payload), /previous episode|独立冷启动|前情/i);
});

test('rejects a recommendation that is weaker than the source opening', () => {
  const payload = validPayload();
  payload.records[2].sourceLevelComparison.overall = 'weaker';
  assert.throws(() => validateHookStoryVoice(payload), /weaker|source opening|整批重做/i);
});

test('rejects repeated entry moments disguised as ten candidates', () => {
  const payload = validPayload();
  payload.records[1].distinctiveEntryKey = payload.records[0].distinctiveEntryKey;
  assert.throws(() => validateHookStoryVoice(payload), /distinct|entry|切入/i);
});

test('rejects a one-line setup that has no realized tracking pull', () => {
  const payload = validPayload();
  payload.hooks[0].hookText = '队伍走到江边，眼前一条船也没有。';
  Object.assign(payload.records[0], {
    storyMoment: payload.hooks[0].hookText,
    subjectEvidence: '队伍',
    actionOrStateEvidence: '一条船也没有',
    normalExpectation: payload.hooks[0].hookText,
    abnormalTurn: payload.hooks[0].hookText,
    viewerComprehension: { subject: '队伍', situation: payload.hooks[0].hookText, immediateConflict: '一条船也没有' },
    concreteActionEvidence: ['一条船也没有'],
    entryEvidence: payload.hooks[0].hookText,
    bodyBridge: {
      hookFinalSentence: payload.hooks[0].hookText,
      nextBodySentence: '接下来先讲一条船也没有时，队伍怎样找办法。',
      trackingQuestion: payload.hooks[0].trackingQuestion,
      payoffTiming: '正文前段兑现。',
      continuityAnchor: '一条船也没有'
    },
    sourceLevelComparison: { ...payload.records[0].sourceLevelComparison, targetEvidence: payload.hooks[0].hookText }
  });
  payload.records[0].languageExpressionRecord.concreteVerbEvidence = ['一条船也没有'];
  payload.records[0].languageExpressionRecord.oralUnits = [{
    text: payload.hooks[0].hookText,
    realizedFunctions: ['zero_context', 'concrete_change'],
    newInformationClaim: '交代队伍到达江边并发现没有船。'
  }];
  assert.throws(() => validateHookStoryVoice(payload), /tracking_pull|function|完整开场|追踪/i);
});

test('requires a source-adaptive opening plan and concrete language-expression audit', () => {
  const noPlan = validPayload();
  delete noPlan.records[0].hookOpeningPlan;
  assert.throws(() => validateHookStoryVoice(noPlan), /hookOpeningPlan|opening plan|开场计划/i);

  const noLanguageAudit = validPayload();
  delete noLanguageAudit.records[0].languageExpressionRecord;
  assert.throws(() => validateHookStoryVoice(noLanguageAudit), /languageExpressionRecord|language expression|语言表达/i);
});

test('accepts a one-sentence Hook when it is a complete zero-context opening with a real tracking pull', () => {
  const payload = validPayload();
  const hook = payload.hooks[3];
  const record = payload.records[3];
  hook.hookText = '母亲守着一间空屋二十年，直到儿子翻开那张旧照片，才知道她等的根本不是一个人。';
  hook.trackingQuestion = '照片背后还藏着什么，母亲为什么一直不肯离开？';
  hook.bodyPayoff = '正文沿旧照片揭开母亲留下的真正原因。';
  record.storyMoment = hook.hookText;
  record.subjectEvidence = '母亲';
  record.actionOrStateEvidence = '儿子翻开那张旧照片';
  record.bodyActionPayoff = hook.bodyPayoff;
  record.normalExpectation = undefined;
  record.abnormalTurn = undefined;
  record.viewerComprehension = { subject: '母亲', situation: '守着一间空屋二十年', immediateConflict: '儿子翻开那张旧照片' };
  record.curiosityGap = hook.trackingQuestion;
  record.concreteActionEvidence = ['儿子翻开那张旧照片'];
  record.entryEvidence = '旧照片';
  record.bodyBridge = {
    hookFinalSentence: hook.hookText,
    nextBodySentence: '这张旧照片，是儿子整理母亲房间时翻出来的。',
    trackingQuestion: hook.trackingQuestion,
    payoffTiming: '正文沿照片上的信息逐步兑现。',
    continuityAnchor: '旧照片'
  };
  record.sourceLevelComparison.targetEvidence = '儿子翻开那张旧照片';
  record.languageExpressionRecord.concreteVerbEvidence = ['儿子翻开那张旧照片'];
  record.languageExpressionRecord.oralUnits = [{ text: hook.hookText, realizedFunctions: ['zero_context', 'concrete_change', 'tracking_pull'], newInformationClaim: '一句话同时交代母亲、空屋、照片揭示和继续追踪的原因。' }];
  assert.doesNotThrow(() => validateHookStoryVoice(payload));
});

test('rejects fixed opening formulas and self-reported language that is mechanically punctuated or AI-symmetric', () => {
  const fixed = validPayload();
  fixed.records[0].hookOpeningPlan.fixedSentenceFormulaApplied = true;
  assert.throws(() => validateHookStoryVoice(fixed), /fixedSentenceFormulaApplied|fixed sentence|固定.*句/i);

  const artificial = validPayload();
  artificial.records[0].languageExpressionRecord.artificialPunctuationForCount = true;
  assert.throws(() => validateHookStoryVoice(artificial), /artificial punctuation|punctuation|凑.*句号|标点/i);

  const symmetric = validPayload();
  symmetric.records[0].languageExpressionRecord.aiSymmetryRisk = true;
  assert.throws(() => validateHookStoryVoice(symmetric), /AI|symmetry|整齐|对仗/i);

  const repeatedStockPhrase = validPayload();
  for (const index of [3, 4]) {
    repeatedStockPhrase.hooks[index].hookText = `谁能想到，${repeatedStockPhrase.hooks[index].hookText}`;
    repeatedStockPhrase.records[index].languageExpressionRecord.oralUnits[0].text = `谁能想到，${repeatedStockPhrase.records[index].languageExpressionRecord.oralUnits[0].text}`;
  }
  assert.throws(() => validateHookStoryVoice(repeatedStockPhrase), /stock|套话|重复.*强调|谁能想到/i);
});

test('rejects comprehension and expectation claims not grounded in Hook text', () => {
  const payload = validPayload();
  payload.records[0].normalExpectation = '原文里根本没有出现的常理判断';
  payload.records[0].viewerComprehension.situation = '原文里根本没有出现的处境';
  assert.throws(() => validateHookStoryVoice(payload), /locatable|ground|原文|定位/i);
});

test('rejects unexplained continuation markers in an episode cold open', () => {
  const payload = validPayload();
  payload.hooks[0].hookText = `已经${payload.hooks[0].hookText}`;
  payload.records[0].storyMoment = payload.hooks[0].hookText;
  payload.records[0].abnormalTurn = payload.hooks[0].hookText;
  payload.records[0].languageExpressionRecord.oralUnits[0].text = `已经${payload.records[0].languageExpressionRecord.oralUnits[0].text}`;
  assert.throws(() => validateHookStoryVoice(payload), /continuation|已经|前情|冷启动/i);
});

test('rejects a body bridge without a shared textual anchor', () => {
  const payload = validPayload();
  payload.records[0].bodyBridge.continuityAnchor = '完全不存在的承接对象';
  assert.throws(() => validateHookStoryVoice(payload), /anchor|承接|正文下一句/i);
});

test('rejects unordered or ungrounded source-opening beats', () => {
  const unordered = validPayload();
  unordered.sourceOpeningAnalysis.sourceOpeningBeatMap.reverse();
  assert.throws(() => validateHookStoryVoice(unordered), /order|顺序|beat/i);

  const ungrounded = validPayload();
  ungrounded.sourceOpeningAnalysis.sourceOpeningBeatMap[0].evidence = '源开头不存在的证据';
  assert.throws(() => validateHookStoryVoice(ungrounded), /evidence|source opening|源开头/i);
});

test('rejects any PASS candidate whose overall source comparison is weaker', () => {
  const payload = validPayload();
  payload.records[6].sourceLevelComparison.overall = 'weaker';
  assert.throws(() => validateHookStoryVoice(payload), /weaker|PASS|source opening|整批/i);
});

test('rejects decorative diversity keys without distinct Hook evidence', () => {
  const payload = validPayload();
  payload.records[1].entryEvidence = payload.records[0].entryEvidence;
  assert.throws(() => validateHookStoryVoice(payload), /entry evidence|distinct|切入证据/i);
});

test('accepts ten active story-hook structures in plain storytelling voice', () => {
  assert.deepEqual(validateHookStoryVoice(validPayload()), {
    ok: true,
    count: 10,
    sourceStructureCloneHooks: 1,
    sourceMechanismHooks: 2,
    libraryHooks: 7,
    structureSource: 'active'
  });
});

test('requires exactly one structure clone, two source mechanisms and seven active-library hooks', () => {
  const noClone = validPayload();
  noClone.records[2].inspirationMode = 'source_hook_mechanism';
  assert.throws(() => validateHookStoryVoice(noClone), /1|one|clone|mix|复刻/i);

  const twoClones = validPayload();
  twoClones.records[1].inspirationMode = 'source_hook_structure_clone';
  twoClones.records[1].sourceStructureClone = structuredClone(twoClones.records[2].sourceStructureClone);
  assert.throws(() => validateHookStoryVoice(twoClones), /1|one|clone|mix|复刻/i);
});

test('requires three distinct evidenced transfer aspects', () => {
  const repeated = validPayload();
  repeated.records[1].transferAspect = repeated.records[0].transferAspect;
  assert.throws(() => validateHookStoryVoice(repeated), /distinct|transfer.*aspect|迁移/i);

  const missingEvidence = validPayload();
  missingEvidence.records[0].sourceMechanismEvidence = '';
  assert.throws(() => validateHookStoryVoice(missingEvidence), /evidence|机制.*依据/i);
});

test('rejects person-name-only replacement and source overlap of ten UTF-16 units', () => {
  const namesOnly = validPayload();
  namesOnly.hooks[0].hookText = namesOnly.sourceHookText.replace('老李', '老周');
  namesOnly.records[0].storyMoment = namesOnly.hooks[0].hookText;
  namesOnly.records[0].subjectEvidence = '老周';
  namesOnly.records[0].actionOrStateEvidence = '把枪收起来';
  assert.throws(() => validateHookStoryVoice(namesOnly), /name|overlap|original|照搬/i);

  const overlap = validPayload();
  overlap.sourceHookText = `旧稿前缀${overlap.hooks[0].hookText.slice(0, 10)}旧稿后缀`;
  overlap.sourceHookMechanismBrief.sourceSubject = '另一个人';
  assert.throws(() => validateHookStoryVoice(overlap), /overlap|10|original|照搬/i);
});

test('allows the unique structure clone to retain a long fixed phrase when all content slots change', () => {
  const payload = validPayload();
  assert.ok(payload.hooks[2].hookText.includes('，这一回却先叫大家把'));
  assert.equal(validateHookStoryVoice(payload).sourceStructureCloneHooks, 1);
});

test('rejects structure-clone templates that do not reconstruct both source and target text', () => {
  const badSource = validPayload();
  badSource.records[2].sourceStructureClone.sourceBindings.object = '带兵';
  assert.throws(() => validateHookStoryVoice(badSource), /reconstruct|render|source|重建/i);

  const badTarget = validPayload();
  badTarget.records[2].sourceStructureClone.targetBindings.action = '绳子扔下来';
  assert.throws(() => validateHookStoryVoice(badTarget), /reconstruct|render|target|重建/i);
});

test('rejects structure clones with fewer than three meaningful required slot types', () => {
  const onlyName = validPayload();
  onlyName.records[2].sourceStructureClone = {
    template: '{{subject}}明明最会打仗，这一回却先叫大家把枪收起来。',
    sourceBindings: { subject: '老李' },
    targetBindings: { subject: '老周' },
    slotTypes: { subject: 'subject' },
    sourceStructureEvidence: '保留原句式。',
    replacementSummary: '替换人物。'
  };
  onlyName.hooks[2].hookText = '老周明明最会打仗，这一回却先叫大家把枪收起来。';
  assert.throws(() => validateHookStoryVoice(onlyName), /three|3|slot|required|槽位/i);

  const missingAction = validPayload();
  missingAction.records[2].sourceStructureClone.slotTypes.action = 'result';
  assert.throws(() => validateHookStoryVoice(missingAction), /action_or_state|required|槽位/i);
});

test('rejects a structure clone when any concrete target value is unchanged or absent from the new Hook', () => {
  const unchanged = validPayload();
  unchanged.records[2].sourceStructureClone.targetBindings.object = '打仗';
  assert.throws(() => validateHookStoryVoice(unchanged), /different|replace|相同|替换/i);

  const absent = validPayload();
  absent.records[2].sourceStructureClone.targetBindings.object = '游泳';
  assert.throws(() => validateHookStoryVoice(absent), /reconstruct|locatable|target|重建/i);
});

test('rejects splitting a person name into fake subject action and object slots', () => {
  const payload = validPayload();
  payload.sourceHookText = '杨靖宇明明最会打仗，这一回却先叫大家把枪收起来。';
  payload.sourceHookMechanismBrief.sourceSubject = '杨靖宇';
  payload.hooks[2].hookText = '赵一曼明明最会打仗，这一回却先叫大家把枪收起来。';
  payload.records[2].storyMoment = payload.hooks[2].hookText;
  payload.records[2].subjectEvidence = '赵一曼';
  payload.records[2].actionOrStateEvidence = '打仗';
  payload.records[2].sourceStructureClone = {
    template: '{{first}}{{second}}{{third}}明明最会打仗，这一回却先叫大家把枪收起来。',
    sourceBindings: { first: '杨', second: '靖', third: '宇' },
    targetBindings: { first: '赵', second: '一', third: '曼' },
    slotTypes: { first: 'subject', second: 'action_or_state', third: 'object' },
    sourceStructureEvidence: '保留整句，只拆开姓名。',
    replacementSummary: '仅替换姓名。'
  };
  assert.throws(() => validateHookStoryVoice(payload), /subject|action|name|姓名|主体|动作/i);
});

test('rejects whitespace-only and suffix-only changes to clone content bindings', () => {
  const cases = [
    {
      targetBindings: { subject: '老李 ', place: '山口 ', conflict: '正有人拦着 ', object: '打仗 ', action: '枪收起来 ', result: '枪一收 ', obstacle: '这个山口 ' },
      hookText: '老李 带着队伍走到山口 ，前面正有人拦着 。他明明最会打仗 ，这一回却先叫大家把枪收起来 。枪一收 ，队伍接下来怎么过这个山口 ？',
      subjectEvidence: '老李 ',
      actionEvidence: '枪收起来 '
    },
    {
      targetBindings: { subject: '老李本人', place: '山口处', conflict: '正有人拦着了', object: '打仗了', action: '枪收起来了', result: '枪一收了', obstacle: '这个山口处' },
      hookText: '老李本人带着队伍走到山口处，前面正有人拦着了。他明明最会打仗了，这一回却先叫大家把枪收起来了。枪一收了，队伍接下来怎么过这个山口处？',
      subjectEvidence: '老李本人',
      actionEvidence: '枪收起来了'
    }
  ];
  for (const item of cases) {
    const payload = validPayload();
    payload.records[2].sourceStructureClone.targetBindings = item.targetBindings;
    payload.hooks[2].hookText = item.hookText;
    payload.records[2].storyMoment = item.hookText;
    payload.records[2].subjectEvidence = item.subjectEvidence;
    payload.records[2].actionOrStateEvidence = item.actionEvidence;
    assert.throws(() => validateHookStoryVoice(payload), /substantive|source content|different|replace|实质|源内容|替换/i);
  }
});

test('rejects a complete source-fact clause hidden in the fixed template text', () => {
  const payload = validPayload();
  const copiedFact = '他随后打赢了湘江战役。';
  payload.sourceHookText += copiedFact;
  payload.hooks[2].hookText += copiedFact;
  payload.records[2].storyMoment = payload.hooks[2].hookText;
  payload.records[2].sourceStructureClone.template += copiedFact;
  assert.throws(() => validateHookStoryVoice(payload), /fixed|clause|content slot|固定|分句|槽位/i);
});

test('rejects count, revision, status, id and name mismatches', () => {
  const cases = [
    (p) => p.hooks.pop(),
    (p) => { p.storyHookRevision = 29; },
    (p) => { p.storyHookState.entries[0].status = 'draft'; },
    (p) => { p.hooks[0].structureId = 'SH-999'; },
    (p) => { p.hooks[0].structureName = '别的结构'; }
  ];
  for (const mutate of cases) {
    const payload = validPayload();
    mutate(payload);
    assert.throws(() => validateHookStoryVoice(payload));
  }
});

test('rejects hooks without a story moment, subject, action payoff or easy oral voice', () => {
  const fields = ['storyMoment', 'subjectInHook', 'actionOrStateInHook', 'bodyActionPayoff', 'plainSpeech', 'middleOlderClarity'];
  for (const field of fields) {
    const payload = validPayload();
    payload.records[0][field] = typeof payload.records[0][field] === 'boolean' ? false : '';
    assert.throws(() => validateHookStoryVoice(payload));
  }
  const payload = validPayload();
  payload.records[0].properNounCount = 4;
  assert.throws(() => validateHookStoryVoice(payload));
});

test('rejects documentary introductions, macro correction, task language and summaries', () => {
  for (const field of ['summaryToneRisk', 'macroCorrectionRisk', 'taskInstructionRisk', 'historicalIntroRisk']) {
    const payload = validPayload();
    payload.records[0][field] = true;
    payload.records[0].status = 'FAIL';
    assert.throws(() => validateHookStoryVoice(payload));
  }
});

test('rejects a real macro history-program introduction even when risk booleans self-report false', () => {
  const payload = validPayload();
  payload.hooks[0].hookText = '1934年，红军长征进入关键阶段。今天我们来了解湘江战役的历史意义。';
  payload.records[0].storyMoment = payload.hooks[0].hookText;
  payload.records[0].subjectEvidence = '红军长征';
  payload.records[0].actionOrStateEvidence = '进入';
  assert.throws(() => validateHookStoryVoice(payload), /documentary|history|导语|macro|summary/i);
});

test('accepts a temporary story-hook structure only with same-run explicit approval and no enrollment', () => {
  const payload = validPayload();
  payload.storyHookState.entries = [];
  payload.hooks.forEach((hook) => {
    hook.structureId = 'TEMP-01';
    hook.structureName = '临时动作缺口';
  });
  payload.records.forEach((record) => { record.structureSource = 'temporary_story_hook'; });
  const hash = temporaryHash('TEMP-SH-01', '临时动作缺口');
  payload.temporaryStructureApproval = {
    storyHookReportedNoMatch: true,
    approvedForCurrentUse: true,
    approvalRevision: 30,
    enrollmentAuthorized: false,
    storyHookResponseId: 'SH-R-001',
    userConfirmationId: 'USER-C-001',
    proposalHash: hash,
    confirmedProposalHash: hash,
    issuer: 'story-hook',
    storyHookCallReceipt: { id: 'SH-R-001', issuer: 'story-hook', revision: 30, result: 'NO_ACTIVE_MATCH', proposalHash: hash },
    userConfirmationReceipt: { id: 'USER-C-001', responseId: 'SH-R-001', proposalHash: hash, decision: 'ALLOW_CURRENT_USE' },
    definitions: [{ id: 'TEMP-SH-01', name: '临时动作缺口', proposalHash: hash }]
  };
  payload.hooks.forEach((hook) => { hook.structureId = 'TEMP-SH-01'; });
  assert.equal(validateHookStoryVoice(payload).structureSource, 'temporary_story_hook');
});

test('rejects a self-invented, unapproved, disguised or enrollment-authorizing temporary structure', () => {
  const mutations = [
    (p) => { p.temporaryStructureApproval.storyHookReportedNoMatch = false; },
    (p) => { p.temporaryStructureApproval.approvedForCurrentUse = false; },
    (p) => { p.temporaryStructureApproval.approvalRevision = 29; },
    (p) => { p.temporaryStructureApproval.enrollmentAuthorized = true; },
    (p) => { p.records[0].structureSource = 'active'; }
  ];
  for (const mutate of mutations) {
    const payload = validPayload();
    payload.storyHookState.entries = [];
    payload.hooks.forEach((hook) => { hook.structureId = 'TEMP-01'; hook.structureName = '临时动作缺口'; });
    payload.records.forEach((record) => { record.structureSource = 'temporary_story_hook'; });
    const hash = temporaryHash('TEMP-SH-01', '临时动作缺口');
    payload.temporaryStructureApproval = { storyHookReportedNoMatch: true, approvedForCurrentUse: true, approvalRevision: 30, enrollmentAuthorized: false, storyHookResponseId: 'SH-R-001', userConfirmationId: 'USER-C-001', proposalHash: hash, confirmedProposalHash: hash, issuer: 'story-hook', storyHookCallReceipt: { id: 'SH-R-001', issuer: 'story-hook', revision: 30, result: 'NO_ACTIVE_MATCH', proposalHash: hash }, userConfirmationReceipt: { id: 'USER-C-001', responseId: 'SH-R-001', proposalHash: hash, decision: 'ALLOW_CURRENT_USE' }, definitions: [{ id: 'TEMP-SH-01', name: '临时动作缺口', proposalHash: hash }] };
    payload.hooks.forEach((hook) => { hook.structureId = 'TEMP-SH-01'; });
    mutate(payload);
    assert.throws(() => validateHookStoryVoice(payload));
  }
});

test('rejects a temporary structure without story-hook and user-confirmation provenance', () => {
  const payload = validPayload();
  payload.storyHookState.entries = [];
  payload.hooks.forEach((hook) => { hook.structureId = 'OWN-MADE'; hook.structureName = '主Skill临时自建'; });
  payload.records.forEach((record) => { record.structureSource = 'temporary_story_hook'; });
  payload.temporaryStructureApproval = { storyHookReportedNoMatch: true, approvedForCurrentUse: true, approvalRevision: 30, enrollmentAuthorized: false, definitions: [{ id: 'OWN-MADE', name: '主Skill临时自建' }] };
  assert.throws(() => validateHookStoryVoice(payload), /provenance|story-hook|confirmation|proposal/i);
});

test('rejects alternate macro-history phrasing and one-character evidence', () => {
  const macro = validPayload();
  macro.hooks[0].hookText = '民国二十三年，红军的长征拉开大幕。咱们先说说湘江一战为什么这么重要。';
  macro.records[0].storyMoment = macro.hooks[0].hookText;
  macro.records[0].subjectEvidence = '红军';
  macro.records[0].actionOrStateEvidence = '拉开';
  assert.throws(() => validateHookStoryVoice(macro), /documentary|macro|history|导语|summary/i);

  const weak = validPayload();
  weak.records[0].subjectEvidence = '老';
  weak.records[0].actionOrStateEvidence = '递';
  assert.throws(() => validateHookStoryVoice(weak), /evidence.*short|subject evidence|action.*evidence/i);
});
