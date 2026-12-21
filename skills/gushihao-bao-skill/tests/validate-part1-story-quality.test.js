const assert = require('node:assert/strict');
const test = require('node:test');

const {
  REQUIRED_DIMENSIONS,
  validateSourceLengthContract,
  validateInteractionRecords,
  validateAbstractGrounding,
  validateHookContinuation,
  validateStoryDepth,
  validateStoryProgression,
  validateParagraphProgressions,
  validateSentenceContinuity,
  validateEmotionalProgression,
  validateRetentionProgression,
  validateListeningClarity,
  validateStoryDelivery,
  validatePart1StoryQuality,
} = require('../scripts/validate-part1-story-quality');

function validInteractionPayload() {
  const sentences = Array.from({ length: 10 }, (_, index) => `第${index + 1}句故事。`);
  sentences[2] = '王建堂攥着那面旗，第二天又去找负责人。';
  sentences[3] = '第二天，王建堂拿着请愿书继续去找负责人。';
  sentences[8] = '队伍走远后，那面旗仍压在他的行囊最上面。';
  return {
    copy: sentences.join(''),
    sentences,
    sentenceAnalysis: sentences.map((text, index) => ({
      sentenceIndex: index + 1,
      text,
      type: index === 3 ? 'action' : (index === 2 || index === 8 ? 'transition' : 'scene'),
    })),
    creativeStoryBlueprint: {
      status: 'PASS', fixedFormulaApplied: false, centralMemory: '王建堂一直带着那面旗继续寻找负责人。',
      trackingCarrier: { type: 'person', id: 'wang', label: '王建堂' },
      storytellerRelationship: { mode: 'direct', audience: '中老年故事听众', attitude: '陪观众留意那面旗', rationale: '在关键物件再次出现时提醒听众。' },
      sourceMechanismIds: ['factor-address'], memorableSetPieceIds: ['scene-flag'], retentionEventIds: ['event-flag'], endingImagePlan: '那面旗仍压在行囊最上面。',
    },
    socialCtaRecords: [],
    narrativeAddressPlan: { status: 'PASS', fixedCountApplied: false, mode: 'direct', rationale: '只在关键物件出现时提醒听众。', requiredFunctions: ['listener_confirmation'] },
    narrativeAddressRecords: [{ sentenceIndex: 3, evidenceQuote: '王建堂攥着那面旗', function: 'listener_confirmation', audienceBefore: '观众还不知道旗是否仍在', audienceAfter: '观众确认旗一直被王建堂带着', linkedStoryBeatIds: ['beat-flag'], advancesStory: true }],
  };
}

test('accepts functional storyteller address while keeping social CTA records empty', () => {
  assert.equal(validateInteractionRecords(validInteractionPayload()).checkedNarrativeAddresses, 1);
});

test('rejects social CTA records and social CTA wording anywhere in Part 1', () => {
  const recorded = validInteractionPayload();
  recorded.socialCtaRecords.push({ id: 'early_engagement', type: 'early_engagement' });
  assert.throws(() => validateInteractionRecords(recorded), /must be empty|not allowed/i);

  for (const cta of ['点个关注', '留个小红心', '在评论区说说']) {
    const payload = validInteractionPayload();
    payload.sentences[2] = `${payload.sentences[2]}${cta}。`;
    payload.copy = payload.sentences.join('');
    assert.throws(() => validateInteractionRecords(payload), /social interaction CTA|not allowed/i);
  }
});

test('accepts a relationship story whose mainline advances through clues and changed understanding without invented action obstacles', () => {
  const sentences = [
    '母亲一直以为儿子当年是不告而别。',
    '多年后，她在旧相册夹层里发现一张没有寄出的车票。',
    '车票背面的日期，正好是儿子被临时调走的那一天。',
    '她这才知道，那场分别不是儿子故意留下的沉默。',
    '再见面时，她把车票推到儿子面前，两个人终于把那句迟了多年的话说开。',
  ];
  const payload = {
    copy: sentences.join(''),
    sentences,
    sentenceAnalysis: sentences.map((text, index) => ({
      sentenceIndex: index + 1,
      text,
      type: ['scene', 'scene', 'exposition', 'transition', 'scene'][index],
      trackingCenterAdvanced: true,
    })),
    storyProgressionBeats: [
      { id: 'relation-1', carrierType: 'relationship', carrierId: 'mother-son', developmentType: 'relationship_baseline', sentenceIndexes: [1], evidenceQuotes: ['母亲一直以为儿子当年是不告而别'], advancesMainline: true, development: '母亲一直把分别理解成儿子主动离开', newStateOrUnderstanding: '多年误解被明确建立', mainlineContribution: '建立这段关系为什么多年没有说开' },
      { id: 'clue-1', carrierType: 'object', carrierId: 'ticket', developmentType: 'clue_discovery', sentenceIndexes: [2], evidenceQuotes: ['发现一张没有寄出的车票'], advancesMainline: true, development: '旧相册里出现未寄出的车票', newStateOrUnderstanding: '第一次出现能推翻旧理解的具体物件', mainlineContribution: '把误解推进到可以追查的线索' },
      { id: 'clue-2', carrierType: 'clue', carrierId: 'ticket-date', developmentType: 'understanding_change', sentenceIndexes: [3], evidenceQuotes: ['正好是儿子被临时调走的那一天'], advancesMainline: true, development: '车票日期与临时调动日期吻合', newStateOrUnderstanding: '旧解释开始站不住脚', mainlineContribution: '给误解松动提供具体依据' },
      { id: 'relation-2', carrierType: 'relationship', carrierId: 'mother-son', developmentType: 'understanding_change', sentenceIndexes: [4], evidenceQuotes: ['不是儿子故意留下的沉默'], advancesMainline: true, development: '母亲确认儿子并非故意离开', newStateOrUnderstanding: '母亲对当年分别的理解发生改变', mainlineContribution: '完成关系变化的关键转折' },
      { id: 'relation-3', carrierType: 'relationship', carrierId: 'mother-son', developmentType: 'relationship_payoff', sentenceIndexes: [5], evidenceQuotes: ['终于把那句迟了多年的话说开'], advancesMainline: true, development: '母子借车票把多年未说开的话说开', newStateOrUnderstanding: '沉默的关系得到回应', mainlineContribution: '兑现开头那场误解最后怎样结束' },
    ],
    mainlineRetell: { sentenceIndexes: [1, 2, 3, 4, 5], beatIds: ['relation-1', 'clue-1', 'clue-2', 'relation-2', 'relation-3'], status: 'PASS' },
  };
  const plan = { storyEngine: 'relationship_change', requiredProgressionBeatCount: 5 };
  const fingerprint = { minimumActionBeatCount: 3 };
  const storyability = { trackingCenterType: 'relationship', trackingCenterId: 'mother-son' };

  assert.equal(validateStoryProgression(payload, fingerprint, plan, storyability), 5);
});

function validPayload() {
  const sentences = [
    '所有人都以为他会立刻撤退，可山口最后一盏信号灯突然灭了。',
    '灯一灭，他没有后退，反而带着两个人摸进风雪里。',
    '可他们刚到半山腰，身后的退路就被炮火截断。',
    '那一刻他可能已经明白，继续向前意味着什么。',
    '天亮前，他终于把那份名单送了出去，可等在山下的人只看见两个人回来；山下最后仍只站着那两个人。',
  ];
  const copy = sentences.join('');
  const referent = (sentenceIndex, surface, type, resolvedTo, resolutionLabel, basisQuote, occurrence = 0) => {
    let start = -1;
    for (let seen = 0, from = 0; seen <= occurrence; seen += 1) {
      start = sentences[sentenceIndex - 1].indexOf(surface, from);
      from = start + surface.length;
    }
    return { start, end: start + surface.length, surface, type, resolvedTo, resolutionLabel, basisQuote };
  };
  const evidenceById = {
    hook_fulfillment: [sentences[0]],
    storytelling_tone: [sentences[1]],
    retention_progression: [sentences[2]],
    emotional_progression: [sentences[4]],
    bounded_psychology: [sentences[3]],
    sentence_continuity: [sentences[1]],
    paragraph_progression: [sentences[4]],
    story_delivery: [sentences[2]],
  };

  const payload = {
    copyRevision: 7,
    level: 'B',
    copy,
    sourceCopy: copy,
    sourceExclusions: [],
    draftCopy: copy,
    sentences,
    paragraphs: [copy],
    factRegistry: {
      revision: 'facts-r7',
      facts: [
        { factId: 'fact-signal', statement: '山口最后一盏信号灯熄灭', sourceIds: ['source-signal'] },
        { factId: 'fact-choice-forward', statement: '送名单的人没有后退并继续进山', sourceIds: ['source-choice'] },
        { factId: 'fact-road-cut', statement: '三人到半山腰后退路被截断', sourceIds: ['source-road'] },
        { factId: 'fact-list-delivered', statement: '名单送到但只有两个人回来', sourceIds: ['source-result'] },
      ],
    },
    selectedStoryHandoff: {
      status: 'PASS', selectedCandidateId: 'A01', candidateRevision: 'candidate-r7', factRegistryRevision: 'facts-r7',
      episodeId: 'single', mainlinePromise: '信号灯熄灭后名单能不能送到，最后几个人回来',
      nodeIds: ['node-choice', 'node-road', 'node-result'], protectedNarrativeSpaceIds: ['space-psychology'],
      bookConversionRequired: false,
    },
    part1MaterialRealizationMap: {
      status: 'PASS', selectedCandidateId: 'A01', candidateRevision: 'candidate-r7', copyRevision: 7,
      fixedStageFormulaApplied: false,
      nodes: [
        { nodeId: 'node-choice', factId: 'fact-choice-forward', realizationMode: 'direct', storyProgressionBeatIds: ['beat-1'], sentenceIndexes: [2], evidenceQuotes: ['他没有后退', '摸进风雪里'], contribution: '让人物在灯灭后真正继续任务' },
        { nodeId: 'node-road', factId: 'fact-road-cut', realizationMode: 'direct', storyProgressionBeatIds: ['beat-2'], sentenceIndexes: [3], evidenceQuotes: ['退路就被炮火截断'], contribution: '把任务代价推进到无法原路返回' },
        { nodeId: 'node-result', factId: 'fact-list-delivered', realizationMode: 'direct', storyProgressionBeatIds: ['beat-3'], sentenceIndexes: [5], evidenceQuotes: ['名单送了出去', '只看见两个人回来'], contribution: '兑现任务结果和人员代价' },
      ],
      omittedNodeIds: [],
    },
    storyVoicePlan: {
      status: 'PASS', fixedVoiceFormulaApplied: false, voiceKey: 'close-plain-storyteller', audience: '中老年历史故事观众',
      narrativeDistance: '贴近送名单的人，但不冒充人物原话', rhythmRationale: '用灯灭、进山、断路和送达形成长短变化，不统一切短句。',
      concreteLanguageRationale: '用摸进风雪、退路截断、名单送到和回来人数讲处境。', referenceMechanismIds: ['factor-spoken-action'],
    },
    storyVoiceRealizationRecords: [{
      paragraphIndex: 1, paragraphText: copy, voiceKey: 'close-plain-storyteller', concreteVerbEvidenceQuote: '摸进风雪里',
      oralEvidenceQuote: '他没有后退', voiceContinuityExplanation: '同一个讲述者从灯灭讲到送达，始终用人物动作和看得见的结果推进。',
      segmentType: 'story', status: 'PASS',
    }],
    bookConversionRealizationRecord: {
      status: 'PASS', applicability: 'absent', segmentSentenceIndexes: [], reason: '当前测试故事没有图书商品任务。',
    },
    dimensions: REQUIRED_DIMENSIONS.map((id) => ({
      id,
      status: 'PASS',
      evidenceQuotes: evidenceById[id],
    })),
    sentenceContinuityPlan: {
      fixedContinuityFormulaApplied: false,
      rationale: '根据每对相邻句实际存在的人物、任务、处境和结果承接逐对判断，不规定统一连接类型或顺序。',
    },
    sentenceContinuityRecords: [
      { fromIndex: 1, toIndex: 2, mode: 'result_to_consequence', fromCarry: { description: '信号灯熄灭后任务是否继续仍未解决', evidenceQuote: '信号灯突然灭了' }, toDevelopment: { description: '人物没有撤退并继续进山', evidenceQuote: '他没有后退' }, continuityAnchor: { type: 'person', id: 'lead', label: '送名单的人', fromEvidenceQuote: '他', toEvidenceQuote: '他' }, bridgeExplanation: '前句把送名单的人留在灯灭后的选择上，后句直接给出他的选择。', status: 'PASS' },
      { fromIndex: 2, toIndex: 3, mode: 'same_carrier_progression', fromCarry: { description: '三个人已经进入风雪中的山路', evidenceQuote: '带着两个人摸进风雪里' }, toDevelopment: { description: '同一组三人抵达半山腰后退路被截', evidenceQuote: '他们刚到半山腰' }, continuityAnchor: { type: 'core_group', id: 'lead-group', label: '送名单的三个人', fromEvidenceQuote: '带着两个人', toEvidenceQuote: '他们' }, bridgeExplanation: '后句的“他们”继续指前句正在进山的三个人。', status: 'PASS' },
      { fromIndex: 3, toIndex: 4, mode: 'other_material_driven', fromCarry: { description: '退路被截使继续前进的代价变得具体', evidenceQuote: '退路就被炮火截断' }, toDevelopment: { description: '叙述收紧到领头者对继续前进的认识', evidenceQuote: '继续向前意味着什么' }, continuityAnchor: { type: 'story_promise', id: 'deliver-list', label: '名单能否送到', fromEvidenceQuote: '退路', toEvidenceQuote: '继续向前' }, bridgeExplanation: '前句改变送名单任务的处境，后句紧接这个处境落到领头者身上。', materialDrivenReason: '当前内容需要从三人的共同危险收紧到领头者下一步选择，没有套固定人物交接方式。', status: 'PASS' },
      { fromIndex: 4, toIndex: 5, mode: 'result_to_consequence', fromCarry: { description: '继续前进的代价尚未得到结果', evidenceQuote: '继续向前意味着什么' }, toDevelopment: { description: '名单送到并显出回来人数减少的代价', evidenceQuote: '只看见两个人回来' }, continuityAnchor: { type: 'person', id: 'lead', label: '送名单的人', fromEvidenceQuote: '他', toEvidenceQuote: '他' }, bridgeExplanation: '前句把问题停在他继续前进的代价，后句直接交代他的任务结果和人员代价。', status: 'PASS' },
    ],
    paragraphProgressionRecords: [{
      paragraphIndex: 1,
      paragraphText: copy,
      paragraphRole: 'action_progression',
      entryConnection: {
        type: 'hook_promise',
        previousEvidenceQuote: null,
        currentEvidenceQuote: sentences[0],
        continuesHookPromise: true,
      },
      newDevelopment: { value: '信号灯熄灭后人物仍继续进山，并在退路被截断后送出名单', evidenceQuote: sentences[1] },
      newStateOrUnderstanding: { value: '名单送到，但返回的人少了一个', evidenceQuote: '只看见两个人回来' },
      mainlineContribution: { value: '完成从灯灭、继续进山到名单送出并付出代价的主线', evidenceQuote: sentences[4] },
      exitPull: null,
      status: 'PASS',
    }],
    materialLengthRecord: {
      status: 'PASS',
      sourceLengthTreatment: 'soft_benchmark_only',
      paragraphSupportRecords: [{
        paragraphIndex: 1,
        paragraphText: copy,
        supportType: 'new_action',
        developmentId: 'development-signal-to-delivery',
        primaryMaterialId: 'fact-choice-forward',
        linkedFactOrBeatIds: ['fact-choice-forward', 'fact-road-cut', 'fact-list-delivered'],
        newInformationClaim: '信号熄灭后人物继续前进，退路被截断，最终送出名单并显出代价',
        evidenceQuote: '他没有后退，反而带着两个人摸进风雪里',
        explanationOnly: false,
        duplicateDevelopment: false,
        structureCommentary: false,
      }],
      repetitionAudit: {
        status: 'PASS',
        duplicateDevelopmentPairs: [],
        explanationOnlyParagraphIndexes: [],
        structureCommentaryParagraphIndexes: [],
      },
    },
    abstractionGroundingRecord: {
      status: 'PASS',
      sentenceRecords: [],
    },
    hookContinuationRecord: {
      status: 'PASS',
      selectedHookText: sentences[0],
      hookSentenceCount: 1,
      trackingPromise: '信号灯熄灭后，他能否继续把名单送出去',
      continuationMode: 'current_action',
      sourceAdaptiveRationale: '当前故事最有材料支撑的是灯灭后人物仍继续前进，所以用行动自然接住异常，不套固定背景结构。',
      fixedOpeningFormulaApplied: false,
      firstMeaningfulUnit: {
        sentenceIndexes: [2],
        text: sentences[1],
        evidenceQuotes: ['他没有后退', '带着两个人摸进风雪里'],
        newInformationClaim: '信号灯熄灭后，他没有撤退，而是继续进山',
        promiseAdvance: '把灯灭的异常推进成人物继续送名单的选择',
        linkedFactOrBeatIds: ['fact-choice-forward', 'beat-1'],
        addsNewInformation: true,
        continuesSamePromise: true,
        repeatsHookOnly: false,
        restartsGenericOverview: false,
      },
      backgroundUse: { used: false },
    },
    emotionalProgressionRecord: {
      status: 'PASS',
      episodePosition: 'single',
      progressionMode: 'pressure_then_costly_result',
      fixedThreeStageFormulaApplied: false,
      rationale: '当前故事的情绪来自人物继续进山、退路被截断和名单送到后的人员代价，不用固定三段数字模拟起伏。',
      nodes: [
        { id: 'emotion-1', sentenceIndex: 2, storyProgressionBeatId: 'beat-1', triggerEvidenceQuote: '摸进风雪里', audienceBefore: '担心信号熄灭后任务会中止', audienceAfter: '开始担心继续进山会遇到什么', changeReason: '人物没有撤退，反而继续进入风雪', function: 'build' },
        { id: 'emotion-2', sentenceIndex: 3, storyProgressionBeatId: 'beat-2', triggerEvidenceQuote: '退路就被炮火截断', audienceBefore: '担心前路受阻', audienceAfter: '意识到人物已经连退路都没有了', changeReason: '危险从前路不明变成无法原路返回', function: 'intensify' },
        { id: 'emotion-3', sentenceIndex: 5, storyProgressionBeatId: 'beat-3', triggerEvidenceQuote: '只看见两个人回来', audienceBefore: '等待名单能否送到', audienceAfter: '知道任务完成却付出了人员代价', changeReason: '结果同时给出完成和损失', function: 'payoff' },
      ],
      endingFunction: { type: 'costly_payoff', evidenceQuote: '只看见两个人回来', stagePromisePayoff: '名单已经送到，同时让观众看见回来人数减少的代价', opensNextEpisode: false },
    },
    retentionProgressionRecord: {
      status: 'PASS',
      episodePosition: 'single',
      retentionMode: 'action_pressure',
      fixedTensionFormulaApplied: false,
      coreTrackingQuestion: '信号灯熄灭后，他能不能把名单送出去，最后几个人回来？',
      rationale: '观众追看的不是抽象战况，而是人物继续进山、退路被截和名单最终送到的连续结果。',
      nodes: [
        { id: 'retention-1', sentenceIndex: 2, storyProgressionBeatId: 'beat-1', evidenceQuote: '摸进风雪里', knownBefore: '信号灯突然熄灭', openQuestionBefore: '任务会不会就此中止', newInformation: '人物没有撤退，而是带着两个人继续进山', questionMovement: '任务已经继续，但进山后的危险还没有答案', openQuestionAfter: '他们能否穿过山路把名单送到' },
        { id: 'retention-2', sentenceIndex: 3, storyProgressionBeatId: 'beat-2', evidenceQuote: '退路就被炮火截断', knownBefore: '三个人已经进入山路', openQuestionBefore: '他们能否继续前进并安全返回', newInformation: '半山腰的退路被炮火截断', questionMovement: '返回已经变得不可能，送名单的代价被具体抬高', openQuestionAfter: '名单能否送到，以及最后几个人回来' },
        { id: 'retention-3', sentenceIndex: 5, storyProgressionBeatId: 'beat-3', evidenceQuote: '只看见两个人回来', knownBefore: '人物在退路被截后仍继续前进', openQuestionBefore: '名单能否送到以及几个人回来', newInformation: '名单已经送到，但山下只回来两个人', questionMovement: '任务结果与人员代价同时获得回答', openQuestionAfter: '已完全兑现' },
      ],
      endingResolution: { status: 'complete', evidenceQuote: '只看见两个人回来', answeredNow: '名单已经送到，并交代了最终回来的人数', remainingForNext: null },
    },
    sourceNarrativeFingerprint: {
      sourceLength: copy.length,
      sourceLengthTreatment: 'soft_benchmark_only',
      sourceBenchmarkRange: { min: Math.ceil(copy.length * 0.8), max: Math.floor(copy.length * 1.2) },
      openingSceneSentenceLimit: 1,
      minimumActionBeatCount: 3,
      maxNewProperNounsPerSentence: 1,
      maxConsecutiveExpositionSentences: 1,
      maxWrittenRegisterMarkers: 0,
      referenceTraits: ['动作开场', '短句推进'],
    },
    psychologyBudget: {
      sourcePsychologyCount: 1,
      targetRange: { min: 1, max: 2 },
      turningPointSentenceIndexes: [3, 4],
      subjectSensitivity: 'medium',
      evidenceStrength: 'mixed',
      rationale: '源稿有一处心理，正文在退路被截断处允许克制推断',
    },
    storyability: {
      trackingCenterType: 'person', trackingCenterId: 'lead', trackingCenterLabel: '送名单的人',
      evidenceQuotes: [sentences[0]], progressionEvidence: [sentences[1], sentences[2]],
      payoffEvidence: [sentences[4]], status: 'PASS',
    },
    storyDepthPlan: {
      status: 'PASS',
      storyEngine: 'task_under_pressure',
      fixedGlobalFormulaApplied: false,
      derivationBasis: {
        targetFormat: 'single',
        currentStoryMaterialIds: ['fact-signal', 'fact-choice-forward', 'fact-list-delivered'],
        referenceMechanisms: ['动作开场', '连续受阻', '结果带代价'],
      },
      requiresImmediateTask: true,
      requiresSourcedChoice: true,
      requiredObstacleCount: 3,
      requiredStateChangeCount: 2,
      requiredCarrierCount: 2,
      requiredProgressionBeatCount: 3,
      requiredDevelopmentTypes: ['action_progression'],
      rationale: '当前材料本身就是限时送出名单的连续行动，因此用三次真实阻力和结果变化追踪任务，而不是把这组数量套给其他故事。',
    },
    storyDepthRecord: {
      lead: { evidenceQuotes: [sentences[0]] },
      immediateTask: { evidenceQuotes: ['把那份名单送了出去'] },
      escalatingObstacles: [
        { stage: 1, sentenceIndex: 1, evidenceQuotes: ['信号灯突然灭了'] },
        { stage: 2, sentenceIndex: 3, evidenceQuotes: ['退路就被炮火截断'] },
        { stage: 3, sentenceIndex: 5, evidenceQuotes: ['天亮前'] },
      ],
      choiceOrDisposition: { factId: 'fact-choice-forward', sourced: true, evidenceQuotes: ['他没有后退，反而带着两个人摸进风雪里'] },
      stateChanges: [
        { before: '信号灯还亮', after: '信号灯熄灭', evidenceQuotes: ['信号灯突然灭了'] },
        { before: '名单尚未送出', after: '名单已经送出', evidenceQuotes: ['终于把那份名单送了出去'] },
      ],
      concreteCarriers: [
        { type: 'scene', evidenceQuotes: ['风雪里'] },
        { type: 'object', evidenceQuotes: ['那份名单'] },
      ],
      adaptiveDevelopments: [{ id: 'development-action', type: 'action_progression', evidenceQuotes: ['他没有后退，反而带着两个人摸进风雪里'] }],
      endingPayoff: { trackingQuestion: '名单能不能送到，最后几个人回来？', resolution: '名单送到，但只有两个人回来。', evidenceQuotes: ['只看见两个人回来'] },
    },
    entityLedger: [{ id: 'pass', canonical: '山口', aliases: [], type: 'place' }],
    sentenceAnalysis: [
      { sentenceIndex: 1, text: sentences[0], type: 'scene', trackingCenterAdvanced: true, properNouns: ['山口'], writtenRegisterMarkers: [] },
      { sentenceIndex: 2, text: sentences[1], type: 'action', trackingCenterAdvanced: true, properNouns: [], writtenRegisterMarkers: [] },
      { sentenceIndex: 3, text: sentences[2], type: 'action', trackingCenterAdvanced: true, properNouns: [], writtenRegisterMarkers: [] },
      { sentenceIndex: 4, text: sentences[3], type: 'transition', trackingCenterAdvanced: true, properNouns: [], writtenRegisterMarkers: [] },
      { sentenceIndex: 5, text: sentences[4], type: 'action', trackingCenterAdvanced: true, properNouns: [], writtenRegisterMarkers: [] },
    ],
    factToSceneRecords: [{
      factId: 'fact-signal', factualBasis: '信号灯熄灭是已核实事实',
      evidenceMode: 'explicit_fact', basisFactIds: ['fact-signal'],
      sceneEvidenceQuotes: [sentences[0]], allowedReconstruction: '只呈现灯灭和人物反应',
      forbiddenInferencePresent: false,
    }],
    storyProgressionBeats: [
      { id: 'beat-1', carrierType: 'person', carrierId: 'lead', developmentType: 'action_progression', sentenceIndexes: [2], evidenceQuotes: ['摸进风雪里'], advancesMainline: true, development: '信号灯熄灭后仍进山', newStateOrUnderstanding: '送名单的人已经进入山路', mainlineContribution: '把异常推进为继续送名单的行动', action: '摸进风雪', obstacle: '信号灯熄灭', visibleResult: '进入山路' },
      { id: 'beat-2', carrierType: 'situation', carrierId: 'cut-road', developmentType: 'action_progression', sentenceIndexes: [3], evidenceQuotes: ['退路就被炮火截断'], advancesMainline: true, development: '退路在半山腰被截断', newStateOrUnderstanding: '人物已无法原路返回', mainlineContribution: '提高送出名单的实际代价', action: '抵达半山腰', obstacle: '退路被截断', visibleResult: '只能继续向前' },
      { id: 'beat-3', carrierType: 'result', carrierId: 'list-delivered', developmentType: 'action_progression', sentenceIndexes: [5], evidenceQuotes: ['终于把那份名单送了出去'], advancesMainline: true, development: '名单送到但少一人回来', newStateOrUnderstanding: '任务完成并显出人员代价', mainlineContribution: '兑现名单能否送到以及几人回来', action: '送出名单', obstacle: '天亮前的时限', visibleResult: '名单送到但少一人回来' },
    ],
    mainlineRetell: { sentenceIndexes: [1, 2, 3, 4, 5], beatIds: ['beat-1', 'beat-2', 'beat-3'], status: 'PASS' },
    psychologyInferences: [{
      sentenceIndex: 4,
      text: sentences[3],
      kind: 'bounded_inference',
      hedge: '可能',
      factualBasis: '信号灯熄灭、退路被炮火截断后仍继续前进',
      situationalBasis: '退路已断且必须继续送名单',
      narrativeFunction: '呈现代价临近',
      removableWithoutFactChange: true,
      changesCausality: false,
      directQuote: false,
      politicalMotive: false,
    }],
    characterPortrayalBudget: {
      targetRange: { min: 1, max: 2 },
      rationale: '关键转折允许一处由处境支撑的克制心理，既保留人物温度也不改变事实因果',
    },
    characterPortrayals: [{
      sentenceIndex: 4,
      text: sentences[3],
      kind: 'bounded_psychology',
      evidenceLevel: 'situational_inference',
      factualBasis: '信号灯熄灭、退路被炮火截断后仍继续前进',
      situationalBasis: '退路已断且必须继续送名单',
      narrativeFunction: '呈现代价临近并帮助观众理解下一步选择',
      introducesNewFact: false,
      changesCausality: false,
      quotedAsExactWords: false,
    }],
    socialCtaRecords: [],
    styleFlags: {
      epicTrailerStyle: false,
      adjectivePiling: false,
    },
    oralReadthroughRevision: 7,
    recordRevisionManifest: {
      dimensions: 7, sentenceContinuityPlan: 7, sentenceContinuityRecords: 7, paragraphProgressionRecords: 7, emotionalProgressionRecord: 7, retentionProgressionRecord: 7,
      storyability: 7, storyDepthPlan: 7, sentenceAnalysis: 7, factToSceneRecords: 7,
      storyProgressionBeats: 7, mainlineRetell: 7, psychologyInferences: 7,
      characterPortrayals: 7, materialLengthRecord: 7, abstractionGroundingRecord: 7, hookContinuationRecord: 7,
      listeningClarityRecords: 7, storyDeliveryRecords: 7, part1MaterialRealizationMap: 7,
      storyVoicePlan: 7, storyVoiceRealizationRecords: 7, bookConversionRealizationRecord: 7, endingClosureRecord: 7,
      draftingSequenceRecord: 7, creativeStoryBlueprint: 7, narrativeAddressPlan: 7, narrativeAddressRecords: 7,
      storySetPieceRecords: 7, retentionEventChain: 7, experienceExplanationAudit: 7, sourceStrengthComparison: 7,
    },
    oralReadthroughRecords: sentences.map((sentence, index) => ({
      sentenceIndex: index + 1,
      draftText: sentence,
      riskFlags: [],
      finalText: sentence,
      rewriteApplied: false,
    })),
    listeningClarityRecords: [
      { sentenceIndex: 1, text: sentences[0], oralUnits: [{ text: sentences[0], listenerAnchor: 'lead', anchorEvidenceQuote: '他会立刻撤退', primaryInformation: '众人预期撤退时信号灯突然熄灭', newInformationEvidenceQuote: '信号灯突然灭了' }], referentRecords: [referent(1, '他', 'person', 'lead', '送名单的人', '他会立刻撤退')], listenerLoadRecord: { newEntityIds: ['pass'], timeMarkers: [], relationshipChanges: [], subjectSwitch: false, bridgeEvidenceQuotes: [] } },
      { sentenceIndex: 2, text: sentences[1], oralUnits: [{ text: sentences[1], listenerAnchor: 'lead', anchorEvidenceQuote: '他没有后退', primaryInformation: '信号灯熄灭后人物仍带人进山', newInformationEvidenceQuote: '摸进风雪里' }], referentRecords: [referent(2, '他', 'person', 'lead', '送名单的人', '他没有后退')], listenerLoadRecord: { newEntityIds: [], timeMarkers: [], relationshipChanges: [], subjectSwitch: false, bridgeEvidenceQuotes: [] } },
      { sentenceIndex: 3, text: sentences[2], oralUnits: [{ text: sentences[2], listenerAnchor: 'lead-group', anchorEvidenceQuote: '他们刚到半山腰', primaryInformation: '三人抵达半山腰时退路被截断', newInformationEvidenceQuote: '退路就被炮火截断' }], referentRecords: [referent(3, '他们', 'group', 'lead-group', '送名单的三个人', '带着两个人摸进风雪里')], listenerLoadRecord: { newEntityIds: [], timeMarkers: [], relationshipChanges: [], subjectSwitch: false, bridgeEvidenceQuotes: [] } },
      { sentenceIndex: 4, text: sentences[3], oralUnits: [{ text: sentences[3], listenerAnchor: 'lead', anchorEvidenceQuote: '他可能已经明白', primaryInformation: '退路被截后人物意识到继续前进的代价', newInformationEvidenceQuote: '继续向前意味着什么' }], referentRecords: [referent(4, '那一刻', 'time', 'after-road-cut', '退路被截断后的时刻', '那一刻他可能已经明白'), referent(4, '他', 'person', 'lead', '送名单的人', '他可能已经明白')], listenerLoadRecord: { newEntityIds: [], timeMarkers: ['那一刻'], relationshipChanges: [], subjectSwitch: false, bridgeEvidenceQuotes: [] } },
      { sentenceIndex: 5, text: sentences[4], oralUnits: [{ text: sentences[4], listenerAnchor: 'lead', anchorEvidenceQuote: '他终于把那份名单送了出去', primaryInformation: '名单送到但山下只回来两个人', newInformationEvidenceQuote: '只看见两个人回来' }], referentRecords: [referent(5, '他', 'person', 'lead', '送名单的人', '他终于把那份名单送了出去')], listenerLoadRecord: { newEntityIds: [], timeMarkers: ['天亮前'], relationshipChanges: [], subjectSwitch: false, bridgeEvidenceQuotes: [] } },
    ],
    storyDeliveryRecords: [
      { sentenceIndex: 1, text: sentences[0], role: 'in_moment_progression', evidenceSentenceIndexes: [1], storyProgressionBeatIds: ['beat-1'], trackingAnchor: { label: '送名单的人', evidenceQuote: '他' }, trigger: { description: '众人预期他会撤退时信号灯熄灭', evidenceQuote: '信号灯突然灭了' }, experiencedChange: { before: '众人以为他会撤退', beforeEvidenceQuote: '会立刻撤退', after: '原有预期被灯灭打断', afterEvidenceQuote: '信号灯突然灭了' }, landedState: { description: '送名单的人面对失去信号的新处境', evidenceQuote: '最后一盏信号灯突然灭了' } },
      { sentenceIndex: 2, text: sentences[1], role: 'in_moment_progression', evidenceSentenceIndexes: [1, 2], storyProgressionBeatIds: ['beat-1'], trackingAnchor: { label: '送名单的人', evidenceQuote: '他没有后退' }, trigger: { description: '上一刻信号灯已经熄灭', evidenceQuote: '信号灯突然灭了' }, experiencedChange: { before: '任务可能因灯灭中止', beforeEvidenceQuote: '灯一灭', after: '人物选择继续进山', afterEvidenceQuote: '没有后退' }, landedState: { description: '三个人已经进入风雪中的山路', evidenceQuote: '带着两个人摸进风雪里' } },
      { sentenceIndex: 3, text: sentences[2], role: 'in_moment_progression', evidenceSentenceIndexes: [2, 3], storyProgressionBeatIds: ['beat-2'], trackingAnchor: { label: '送名单的三个人', evidenceQuote: '他们刚到半山腰' }, trigger: { description: '三人抵达半山腰', evidenceQuote: '刚到半山腰' }, experiencedChange: { before: '三人仍能沿原路行动', beforeEvidenceQuote: '摸进风雪里', after: '返回路线被炮火切断', afterEvidenceQuote: '退路就被炮火截断' }, landedState: { description: '三人不能原路返回', evidenceQuote: '身后的退路就被炮火截断' } },
      { sentenceIndex: 4, text: sentences[3], role: 'transition', evidenceSentenceIndexes: [3, 4], fromBeatId: 'beat-2', toBeatId: 'beat-3', connection: { description: '从退路被截转入人物继续前进前的认识', evidenceQuotes: ['退路就被炮火截断', '继续向前意味着什么'] } },
      { sentenceIndex: 5, text: sentences[4], role: 'in_moment_progression', evidenceSentenceIndexes: [4, 5], storyProgressionBeatIds: ['beat-3'], trackingAnchor: { label: '送名单的人', evidenceQuote: '他终于把那份名单送了出去' }, trigger: { description: '人物在天亮前继续完成任务', evidenceQuote: '天亮前' }, experiencedChange: { before: '名单仍未送到', beforeEvidenceQuote: '继续向前意味着什么', after: '名单已经送到', afterEvidenceQuote: '把那份名单送了出去' }, landedState: { description: '任务完成但只回来两个人', evidenceQuote: '只看见两个人回来' } },
    ],
    endingClosureRecord: {
      status: 'PASS', episodePosition: 'single', closureStatus: 'complete',
      hookTrackingPromise: '信号灯熄灭后，他能否继续把名单送出去', finalStoryProgressionBeatId: 'beat-3',
      answer: { description: '名单已经在天亮前送到', sentenceIndex: 5, evidenceQuote: '把那份名单送了出去', promiseTerms: ['名单'] },
      consequence: { type: 'visible_result', description: '任务完成但只回来两个人', sentenceIndex: 5, evidenceQuote: '只看见两个人回来' },
      bookReturnEvidenceQuote: null,
      finalImage: { type: 'scene', evidenceQuote: '山下最后仍只站着那两个人' },
      remainingQuestion: null,
    },
    oralEnding: {
      sentenceIndex: 5,
      type: 'visible_result',
      evidenceQuote: '只看见两个人回来',
    },
  };
  attachCreativeDirectionRecords(payload);
  return payload;
}

function attachCreativeDirectionRecords(payload) {
  const { copy, sentences } = payload;
  payload.draftingSequenceRecord = {
    status: 'PASS', naturalDraftCreatedBeforeAuditRecords: true, naturalDraftRevision: 'natural-r6', creativeRevision: 'creative-r7',
    naturalDraftCopy: copy, revisionReason: '先完整讲完灯灭后送名单的故事，再进行口头重写和后置审核。',
  };
  payload.creativeStoryBlueprint = {
    status: 'PASS', fixedFormulaApplied: false,
    centralMemory: '三个人在信号灯熄灭、退路被截后仍送出名单，最后只回来两个人。',
    trackingCarrier: { type: 'core_group', id: 'lead-group', label: '送名单的三个人' },
    storytellerRelationship: { mode: 'implicit', audience: '中老年历史故事听众', attitude: '贴近三个人的处境克制讲述', rationale: '当前短篇靠连续动作推进，不用直接称呼打断送名单的紧迫感。' },
    sourceMechanismIds: ['factor-spoken-action'], memorableSetPieceIds: ['scene-signal', 'scene-road', 'scene-result'],
    retentionEventIds: ['event-enter', 'event-road', 'event-result'], endingImagePlan: '山下最后只站着两个回来的人。',
  };
  payload.narrativeAddressPlan = { status: 'PASS', fixedCountApplied: false, mode: 'implicit', rationale: '当前短篇保持贴近人物的隐性陪伴，不强塞固定称呼。', requiredFunctions: [] };
  payload.narrativeAddressRecords = [];
  payload.storySetPieceRecords = [
    { id: 'scene-signal', storyProgressionBeatIds: ['beat-1'], sentenceIndexes: [1, 2], carrier: { type: 'core_group', id: 'lead-group', evidenceQuote: '带着两个人' }, situationEvidenceQuote: '信号灯突然灭了', triggerEvidenceQuote: '灯一灭', beforeState: '众人以为人物会撤退', afterState: '三个人继续进入风雪', changeEvidenceQuotes: ['会立刻撤退', '摸进风雪里'], memorableEvidenceQuote: '山口最后一盏信号灯突然灭了', nextDevelopment: '三个人进入半山腰后退路被截断。' },
    { id: 'scene-road', storyProgressionBeatIds: ['beat-2'], sentenceIndexes: [3, 4], carrier: { type: 'core_group', id: 'lead-group', evidenceQuote: '他们' }, situationEvidenceQuote: '刚到半山腰', triggerEvidenceQuote: '退路就被炮火截断', beforeState: '三个人仍可能原路返回', afterState: '人物意识到只能继续向前', changeEvidenceQuotes: ['退路就被炮火截断', '继续向前意味着什么'], memorableEvidenceQuote: '退路就被炮火截断', nextDevelopment: '没有退路后，名单是否送到成为最后问题。' },
    { id: 'scene-result', storyProgressionBeatIds: ['beat-3'], sentenceIndexes: [5], carrier: { type: 'result', id: 'delivery-result', evidenceQuote: '名单送了出去' }, situationEvidenceQuote: '天亮前', triggerEvidenceQuote: '把那份名单送了出去', beforeState: '名单和人员结果都未确定', afterState: '名单送到但只回来两个人', changeEvidenceQuotes: ['名单送了出去', '只看见两个人回来'], memorableEvidenceQuote: '山下最后仍只站着那两个人', nextDevelopment: '单篇在任务结果和人员代价中收住。' },
  ];
  payload.retentionEventChain = {
    status: 'PASS', fixedCountApplied: false, rationale: '按灯灭后进山、退路被截和名单送到三个真实变化推进。',
    events: [
      { id: 'event-enter', sentenceIndex: 2, storyProgressionBeatIds: ['beat-1'], evidenceQuote: '摸进风雪里', newEvent: '三个人没有撤退而是进山', audienceQuestionBefore: '灯灭后任务会不会中止', audienceQuestionAfter: '三个人能不能穿过风雪' },
      { id: 'event-road', sentenceIndex: 3, storyProgressionBeatIds: ['beat-2'], evidenceQuote: '退路就被炮火截断', newEvent: '炮火截断返回路线', audienceQuestionBefore: '三个人能否安全通过', audienceQuestionAfter: '没有退路后名单还能不能送到' },
      { id: 'event-result', sentenceIndex: 5, storyProgressionBeatIds: ['beat-3'], evidenceQuote: '只看见两个人回来', newEvent: '名单送到但回来人数减少', audienceQuestionBefore: '名单和人员结果如何', audienceQuestionAfter: '任务结果和人员代价都得到回答' },
    ],
  };
  payload.experienceExplanationAudit = {
    status: 'PASS', fixedRatioApplied: false, maxConsecutiveExplanationSentences: 1,
    sourceAdaptiveRationale: '当前短篇全部靠异常、动作、阻碍、克制心理和可见结果推进，没有连续解释。',
    sentenceRecords: sentences.map((text, index) => ({ sentenceIndex: index + 1, text, type: ['scene', 'action', 'scene', 'reaction', 'result'][index], concreteSupportSentenceIndexes: [], supportEvidenceQuotes: [] })),
  };
  payload.sourceStrengthComparison = {
    status: 'PASS', overall: 'meet_or_exceed', sourceCopy: copy,
    dimensions: [
      { id: 'zero_context_entry', status: 'meet_or_exceed', sourceEvidenceQuote: '信号灯突然灭了', draftEvidenceQuote: '信号灯突然灭了', rationale: '开头直接出现零背景可懂的异常结果。' },
      { id: 'visible_abnormality', status: 'meet_or_exceed', sourceEvidenceQuote: '最后一盏信号灯突然灭了', draftEvidenceQuote: '最后一盏信号灯突然灭了', rationale: '异常由具体灯光变化承载。' },
      { id: 'tracking_continuity', status: 'meet_or_exceed', sourceEvidenceQuote: '带着两个人', draftEvidenceQuote: '带着两个人', rationale: '持续追踪送名单的三个人。' },
      { id: 'memorable_set_pieces', status: 'meet_or_exceed', sourceEvidenceQuote: '退路就被炮火截断', draftEvidenceQuote: '退路就被炮火截断', rationale: '灯灭、断路、送达形成可复述场面。' },
      { id: 'retention_progression', status: 'meet_or_exceed', sourceEvidenceQuote: '只看见两个人回来', draftEvidenceQuote: '只看见两个人回来', rationale: '每次变化都移动任务和人员结果。' },
      { id: 'storyteller_listener_relation', status: 'meet_or_exceed', sourceEvidenceQuote: '那一刻他可能已经明白', draftEvidenceQuote: '那一刻他可能已经明白', rationale: '采用贴近人物的隐性听众陪伴，不使用社交引导。' },
      { id: 'ending_image', status: 'meet_or_exceed', sourceEvidenceQuote: '山下最后仍只站着那两个人', draftEvidenceQuote: '山下最后仍只站着那两个人', rationale: '结尾落到山下人数变化的可见画面。' },
    ],
  };
}

test('accepts a grounded B-level story record with material-backed emotional progression', () => {
  const payload = validPayload();
  const result = validatePart1StoryQuality(payload);
  assert.deepEqual(result, {
    ok: true,
    level: 'B',
    checkedDimensions: 8,
    checkedSentenceContinuities: 4,
    checkedParagraphProgressions: 1,
    checkedEmotionalProgressionNodes: 3,
    checkedRetentionProgressionNodes: 3,
    checkedSentences: 5,
    checkedEntities: 1,
    checkedStoryProgressionBeats: 3,
    checkedFactToSceneRecords: 1,
    checkedOralReadthroughSentences: 5,
    checkedListeningClaritySentences: 5,
    checkedStoryDeliverySentences: 5,
    storytellerMode: 'implicit',
    checkedNarrativeAddresses: 0,
    checkedSetPieces: 3,
    checkedCreativeRetentionEvents: 3,
    sourceStrengthOverall: 'meet_or_exceed',
    checkedCharacterPortrayals: 1,
    checkedSelectedStoryNodes: 3,
    checkedStoryVoiceParagraphs: 1,
    bookConversionApplicability: 'absent',
    checkedBookUseScenarios: 0,
    endingClosureStatus: 'complete',
    checkedAbstractSentences: 0,
    hookContinuationMode: 'current_action',
    storyDepthEngine: 'task_under_pressure',
    effectiveSourceLength: payload.copy.length,
    sourceBenchmarkMinimum: Math.ceil(payload.copy.length * 0.8),
    sourceBenchmarkMaximum: Math.floor(payload.copy.length * 1.2),
    copyLength: payload.copy.length,
    copyToSourceRatio: 1,
    withinSourceBenchmark: true,
    materialBackedParagraphCount: 1,
  });
});

test('accepts a clue paragraph that changes understanding without forcing an exit question', () => {
  const paragraphs = [
    '母亲一直以为儿子是不告而别。',
    '多年后，她在相册夹层里发现一张没寄出的车票，背面的日期正是儿子临时调走那天。',
  ];
  const payload = {
    paragraphs,
    paragraphProgressionRecords: [
      {
        paragraphIndex: 1, paragraphText: paragraphs[0], paragraphRole: 'opening_promise',
        entryConnection: { type: 'hook_promise', previousEvidenceQuote: null, currentEvidenceQuote: '不告而别', continuesHookPromise: true },
        newDevelopment: { value: '母亲把分别理解成儿子主动离开', evidenceQuote: '一直以为儿子是不告而别' },
        newStateOrUnderstanding: { value: '多年误解被明确建立', evidenceQuote: '不告而别' },
        mainlineContribution: { value: '建立母子关系为什么多年没有说开', evidenceQuote: '母亲一直以为' },
        exitPull: null, status: 'PASS',
      },
      {
        paragraphIndex: 2, paragraphText: paragraphs[1], paragraphRole: 'clue_reveal',
        entryConnection: { type: 'clue', previousEvidenceQuote: '不告而别', currentEvidenceQuote: '没寄出的车票', continuesHookPromise: false },
        newDevelopment: { value: '相册里出现一张没寄出的车票', evidenceQuote: '发现一张没寄出的车票' },
        newStateOrUnderstanding: { value: '车票日期让原来的判断开始站不住脚', evidenceQuote: '正是儿子临时调走那天' },
        mainlineContribution: { value: '用具体物件推动母亲重新理解当年的分别', evidenceQuote: '背面的日期' },
        exitPull: null, status: 'PASS',
      },
    ],
  };
  assert.equal(validateParagraphProgressions(payload), 2);
});

test('accepts continuous action across paragraphs even when the visible result arrives later', () => {
  const paragraphs = ['灯一灭，他带着两个人摸进山里。', '走到半山腰，退路被炮火截断，他们只能继续向前。', '天亮前，名单终于送到了。'];
  const payload = {
    paragraphs,
    paragraphProgressionRecords: [
      { paragraphIndex: 1, paragraphText: paragraphs[0], paragraphRole: 'action_progression', entryConnection: { type: 'hook_promise', previousEvidenceQuote: null, currentEvidenceQuote: '灯一灭', continuesHookPromise: true }, newDevelopment: { value: '信号中断后人物仍进山', evidenceQuote: '摸进山里' }, newStateOrUnderstanding: { value: '送名单的人已经进入山路', evidenceQuote: '带着两个人' }, mainlineContribution: { value: '把开头异常推进成继续前进的行动', evidenceQuote: '灯一灭' }, exitPull: null, status: 'PASS' },
      { paragraphIndex: 2, paragraphText: paragraphs[1], paragraphRole: 'pressure_escalation', entryConnection: { type: 'action', previousEvidenceQuote: '摸进山里', currentEvidenceQuote: '走到半山腰', continuesHookPromise: false }, newDevelopment: { value: '半山腰的退路被截断', evidenceQuote: '退路被炮火截断' }, newStateOrUnderstanding: { value: '人物已经无法原路返回', evidenceQuote: '只能继续向前' }, mainlineContribution: { value: '提高送出名单的实际代价', evidenceQuote: '炮火截断' }, exitPull: null, status: 'PASS' },
      { paragraphIndex: 3, paragraphText: paragraphs[2], paragraphRole: 'result_reveal', entryConnection: { type: 'result', previousEvidenceQuote: '继续向前', currentEvidenceQuote: '名单终于送到了', continuesHookPromise: false }, newDevelopment: { value: '名单在天亮前送到', evidenceQuote: '名单终于送到了' }, newStateOrUnderstanding: { value: '任务由未完成变成完成', evidenceQuote: '天亮前' }, mainlineContribution: { value: '兑现名单能不能送到的核心悬念', evidenceQuote: '终于送到了' }, exitPull: null, status: 'PASS' },
    ],
  };
  assert.equal(validateParagraphProgressions(payload), 3);
});

test('rejects explanation-only or disconnected paragraph progression records', () => {
  const payload = validPayload();
  payload.paragraphProgressionRecords[0].newDevelopment.value = '继续解释前文';
  assert.throws(() => validateParagraphProgressions(payload), /newDevelopment.*specific|explanation/i);

  const disconnected = {
    paragraphs: ['他带着名单进山。', '天亮前，名单送到了。'],
    paragraphProgressionRecords: [
      { paragraphIndex: 1, paragraphText: '他带着名单进山。', paragraphRole: 'opening_promise', entryConnection: { type: 'hook_promise', previousEvidenceQuote: null, currentEvidenceQuote: '名单进山', continuesHookPromise: true }, newDevelopment: { value: '人物带着名单进入山路', evidenceQuote: '名单进山' }, newStateOrUnderstanding: { value: '任务正式开始', evidenceQuote: '带着名单' }, mainlineContribution: { value: '建立送名单的任务', evidenceQuote: '进山' }, exitPull: null, status: 'PASS' },
      { paragraphIndex: 2, paragraphText: '天亮前，名单送到了。', paragraphRole: 'result_reveal', entryConnection: { type: 'result', previousEvidenceQuote: '根本不存在的前文', currentEvidenceQuote: '名单送到了', continuesHookPromise: false }, newDevelopment: { value: '名单在天亮前送到', evidenceQuote: '名单送到了' }, newStateOrUnderstanding: { value: '任务已经完成', evidenceQuote: '天亮前' }, mainlineContribution: { value: '兑现名单去向', evidenceQuote: '送到了' }, exitPull: null, status: 'PASS' },
    ],
  };
  assert.throws(() => validateParagraphProgressions(disconnected), /previous.*evidence/i);
});

test('treats source length as a soft benchmark when a shorter story is supported by its own material', () => {
  assert.deepEqual(validateSourceLengthContract({
    sourceCopy: '源'.repeat(1765),
    sourceExclusions: [],
    copy: '稿'.repeat(743),
  }), {
    effectiveSourceLength: 1765,
    sourceBenchmarkMinimum: 1412,
    sourceBenchmarkMaximum: 2118,
    excludedLength: 0,
    copyLength: 743,
    copyToSourceRatio: 743 / 1765,
    withinSourceBenchmark: false,
    sourceLengthTreatment: 'soft_benchmark_only',
  });
});

test('rejects a Part 1 draft without paragraph-by-paragraph material support even when its length looks acceptable', () => {
  const payload = validPayload();
  delete payload.materialLengthRecord;
  assert.throws(() => validatePart1StoryQuality(payload), /materialLengthRecord|paragraph support|material-backed|材料支撑/i);
});

test('accepts a fully material-backed Part 1 draft below the source comparison band', () => {
  const payload = validPayload();
  payload.sourceCopy = payload.copy + '源'.repeat(payload.copy.length);
  payload.sourceNarrativeFingerprint.sourceLength = payload.sourceCopy.length;
  payload.sourceNarrativeFingerprint.sourceBenchmarkRange = {
    min: Math.ceil(payload.sourceCopy.length * 0.8),
    max: Math.floor(payload.sourceCopy.length * 1.2),
  };
  const result = validatePart1StoryQuality(payload);
  assert.equal(result.withinSourceBenchmark, false);
  assert.equal(result.materialBackedParagraphCount, 1);
});

test('rejects explanation-only, duplicate or creator-facing paragraphs as fake length support', () => {
  const explanation = validPayload();
  explanation.materialLengthRecord.paragraphSupportRecords[0].explanationOnly = true;
  assert.throws(() => validatePart1StoryQuality(explanation), /explanation-only|duplicate development|structure commentary/i);

  const repetition = validPayload();
  repetition.materialLengthRecord.repetitionAudit.duplicateDevelopmentPairs.push('1->1');
  assert.throws(() => validatePart1StoryQuality(repetition), /duplicateDevelopmentPairs|must be empty/i);
});

test('requires an abstraction-grounding audit even when the current draft has no abstract strategy sentence', () => {
  const payload = validPayload();
  delete payload.abstractionGroundingRecord;
  assert.throws(() => validatePart1StoryQuality(payload), /abstractionGroundingRecord|抽象.*落地|grounding audit/i);
});

test('rejects an abstract strategy sentence unless its same or next sentence names a concrete actor place action and visible change', () => {
  const payload = {
    sentences: [
      '后面的部署就得跟着变，能够利用的方向也会增加。',
      '随后，山坡上只是安静下来，没有人看见新的动作。',
    ],
    abstractionGroundingRecord: {
      status: 'PASS',
      sentenceRecords: [{
        abstractSentenceIndex: 1,
        abstractSentenceText: '后面的部署就得跟着变，能够利用的方向也会增加。',
        abstractTerms: ['部署', '方向'],
        groundingMode: 'action_tactical',
        groundingSentenceIndexes: [2],
        linkedFactOrBeatIds: ['beat-search'],
        concreteActor: { value: '部队', evidenceQuote: '山坡上' },
        concreteLocationOrObject: { value: '山坡', evidenceQuote: '山坡上' },
        observableAction: { value: '安静下来', evidenceQuote: '安静下来' },
        visibleChange: { value: '没有新动作', evidenceQuote: '没有人看见新的动作' },
      }],
    },
  };
  assert.throws(() => validateAbstractGrounding(payload), /concrete actor|具体主体|actor evidence/i);
});

test('accepts an abstract judgment when the next sentence visibly grounds who did what where and what changed', () => {
  const payload = {
    sentences: [
      '后面的部署必须跟着改变。',
      '搜索队沿山口东侧的小路绕到敌后，堵住那条运送补给的路，前面的日军当天再没等到粮弹。',
    ],
    abstractionGroundingRecord: {
      status: 'PASS',
      sentenceRecords: [{
        abstractSentenceIndex: 1,
        abstractSentenceText: '后面的部署必须跟着改变。',
        abstractTerms: ['部署'],
        groundingMode: 'action_tactical',
        groundingSentenceIndexes: [2],
        linkedFactOrBeatIds: ['beat-search'],
        concreteActor: { value: '搜索队', evidenceQuote: '搜索队' },
        concreteLocationOrObject: { value: '山口东侧的小路和补给路', evidenceQuote: '山口东侧的小路' },
        observableAction: { value: '绕后并堵路', evidenceQuote: '绕到敌后，堵住那条运送补给的路' },
        visibleChange: { value: '粮弹没有送到', evidenceQuote: '当天再没等到粮弹' },
      }],
    },
  };
  assert.equal(validateAbstractGrounding(payload), 1);
});

test('accepts a relationship judgment grounded by parties trigger and before-after understanding without invented action or place', () => {
  const payload = {
    sentences: [
      '母亲和儿子的关系终于变了。',
      '母亲看见车票背面的日期，知道儿子当年不是故意离开。',
    ],
    abstractionGroundingRecord: {
      status: 'PASS',
      sentenceRecords: [{
        abstractSentenceIndex: 1,
        abstractSentenceText: '母亲和儿子的关系终于变了。',
        abstractTerms: ['关系'],
        groundingMode: 'relationship_change',
        groundingSentenceIndexes: [1, 2],
        linkedFactOrBeatIds: ['fact-ticket-date', 'relation-2'],
        relationshipParties: { value: '母亲和儿子', evidenceQuote: '母亲和儿子' },
        triggerEvidence: { value: '车票背面的日期', evidenceQuote: '车票背面的日期' },
        beforeState: { value: '认为儿子故意离开', evidenceQuote: '儿子当年不是故意离开' },
        afterState: { value: '知道当年离开另有原因', evidenceQuote: '知道儿子当年不是故意离开' },
      }],
    },
  };

  assert.equal(validateAbstractGrounding(payload), 1);
});

test('accepts clue and understanding grounding through a visible detail and changed judgment', () => {
  const payload = {
    sentences: [
      '这张车票的影响直到今天才被看清。',
      '背面的日期比儿子离家的日子晚了三天，母亲这才知道他原本准备回来。',
    ],
    abstractionGroundingRecord: {
      status: 'PASS',
      sentenceRecords: [{
        abstractSentenceIndex: 1,
        abstractSentenceText: '这张车票的影响直到今天才被看清。',
        abstractTerms: ['影响'],
        groundingMode: 'clue_understanding',
        groundingSentenceIndexes: [1, 2],
        linkedFactOrBeatIds: ['fact-ticket-date', 'clue-2'],
        clueCarrier: { value: '车票', evidenceQuote: '这张车票' },
        visibleDetail: { value: '背面日期晚了三天', evidenceQuote: '背面的日期比儿子离家的日子晚了三天' },
        priorJudgment: { value: '儿子没有准备回来', evidenceQuote: '儿子离家的日子' },
        newJudgment: { value: '儿子原本准备回来', evidenceQuote: '知道他原本准备回来' },
      }],
    },
  };

  assert.equal(validateAbstractGrounding(payload), 1);
});

test('keeps a real action mandatory for action-tactical grounding', () => {
  const payload = {
    sentences: ['后方的部署必须改变。', '搜索队守在山口，补给线当天就断了。'],
    abstractionGroundingRecord: {
      status: 'PASS',
      sentenceRecords: [{
        abstractSentenceIndex: 1,
        abstractSentenceText: '后方的部署必须改变。',
        abstractTerms: ['部署'],
        groundingMode: 'action_tactical',
        groundingSentenceIndexes: [1, 2],
        linkedFactOrBeatIds: ['beat-search'],
        concreteActor: { value: '搜索队', evidenceQuote: '搜索队' },
        concreteLocationOrObject: { value: '山口', evidenceQuote: '山口' },
        observableAction: { value: '行动', evidenceQuote: '守在' },
        visibleChange: { value: '补给线中断', evidenceQuote: '补给线当天就断了' },
      }],
    },
  };

  assert.throws(() => validateAbstractGrounding(payload), /observableAction.*generic grounding/i);
});

test('rejects abstract meaning or value without a concrete story consequence', () => {
  const payload = {
    sentences: [
      '这段经历有重要意义和价值。',
      '它发挥了很大作用。',
    ],
    abstractionGroundingRecord: {
      status: 'PASS',
      sentenceRecords: [
        {
          abstractSentenceIndex: 1,
          abstractSentenceText: '这段经历有重要意义和价值。',
          abstractTerms: ['意义', '价值'],
          groundingMode: 'situation_result',
          groundingSentenceIndexes: [1, 2],
          linkedFactOrBeatIds: ['result-1'],
          affectedSubject: { value: '这段经历', evidenceQuote: '这段经历' },
          concreteConditionOrConsequence: { value: '发挥作用', evidenceQuote: '发挥了很大作用' },
          beforeState: { value: '结果', evidenceQuote: '意义' },
          afterState: { value: '作用', evidenceQuote: '作用' },
        },
        {
          abstractSentenceIndex: 2,
          abstractSentenceText: '它发挥了很大作用。',
          abstractTerms: ['作用'],
          groundingMode: 'situation_result',
          groundingSentenceIndexes: [2],
          linkedFactOrBeatIds: ['result-1'],
          affectedSubject: { value: '它', evidenceQuote: '它' },
          concreteConditionOrConsequence: { value: '作用', evidenceQuote: '作用' },
          beforeState: { value: '结果', evidenceQuote: '作用' },
          afterState: { value: '作用', evidenceQuote: '作用' },
        },
      ],
    },
  };

  assert.throws(() => validateAbstractGrounding(payload), /concrete consequence|具体后果|generic grounding/i);
});

test('requires a source-adaptive Hook continuation record without imposing one continuation formula', () => {
  const payload = validPayload();
  delete payload.hookContinuationRecord;
  assert.throws(() => validatePart1StoryQuality(payload), /hookContinuationRecord|Hook.*承接|continuation record/i);
});

test('accepts a direct-action continuation that advances the selected Hook with new material', () => {
  const sentences = [
    '山口的信号灯为什么突然灭了？',
    '灯一灭，搜索队立刻沿东侧小路摸上山，把那份名单送往山下。',
  ];
  const payload = {
    copy: sentences.join(''),
    sentences,
    hookContinuationRecord: {
      status: 'PASS',
      selectedHookText: sentences[0],
      hookSentenceCount: 1,
      trackingPromise: '信号灯熄灭后，搜索队能不能把名单送下山',
      continuationMode: 'current_action',
      sourceAdaptiveRationale: '当前材料最强的是灯灭后立即送名单的连续动作，所以直接跟行动，不套背景开场。',
      fixedOpeningFormulaApplied: false,
      firstMeaningfulUnit: {
        sentenceIndexes: [2],
        text: sentences[1],
        evidenceQuotes: ['搜索队立刻沿东侧小路摸上山', '把那份名单送往山下'],
        newInformationClaim: '灯灭后搜索队没有停下，而是马上开始送名单',
        promiseAdvance: '把问题从灯为什么灭推进到名单能否送达',
        linkedFactOrBeatIds: ['beat-send-list'],
        addsNewInformation: true,
        continuesSamePromise: true,
        repeatsHookOnly: false,
        restartsGenericOverview: false,
      },
      backgroundUse: { used: false },
    },
  };
  assert.equal(validateHookContinuation(payload), 'current_action');
});

test('accepts necessary background when it directly intensifies the Hook instead of restarting a generic history lesson', () => {
  const sentences = [
    '这封信为什么必须在天亮前送出去？',
    '那天山口已经被封，送信人只有一条结冰的小路可走；天一亮，路口就会落进对方视线。',
    '他把信塞进怀里，趁夜摸向山口。',
  ];
  const payload = {
    copy: sentences.join(''),
    sentences,
    hookContinuationRecord: {
      status: 'PASS',
      selectedHookText: sentences[0],
      hookSentenceCount: 1,
      trackingPromise: '送信人为什么必须赶在天亮前通过山口',
      continuationMode: 'context_intensification',
      sourceAdaptiveRationale: '这段背景直接解释天亮后会暴露的危险，是理解当前时限所必需的，不是按年份重讲历史。',
      fixedOpeningFormulaApplied: false,
      firstMeaningfulUnit: {
        sentenceIndexes: [2, 3],
        text: `${sentences[1]}${sentences[2]}`,
        evidenceQuotes: ['天一亮，路口就会落进对方视线', '趁夜摸向山口'],
        newInformationClaim: '天亮会暴露道路，送信人只能连夜通过',
        promiseAdvance: '解释时限后立即回到送信行动',
        linkedFactOrBeatIds: ['fact-road-exposure', 'beat-carry-letter'],
        addsNewInformation: true,
        continuesSamePromise: true,
        repeatsHookOnly: false,
        restartsGenericOverview: false,
      },
      backgroundUse: {
        used: true,
        directlyIntensifiesHook: true,
        contextEvidenceQuote: '天一亮，路口就会落进对方视线',
        returnToPromiseEvidenceQuote: '他把信塞进怀里，趁夜摸向山口',
      },
    },
  };
  assert.equal(validateHookContinuation(payload), 'context_intensification');
});

test('rejects a body that merely repeats the Hook or restarts with an unrelated generic overview', () => {
  const sentences = [
    '这个包围圈到底是怎么合上的？',
    '事情发生在1938年，下面先介绍当时的整体历史背景。',
  ];
  const payload = {
    copy: sentences.join(''),
    sentences,
    hookContinuationRecord: {
      status: 'PASS',
      selectedHookText: sentences[0],
      hookSentenceCount: 1,
      trackingPromise: '包围圈怎样合上',
      continuationMode: 'current_action',
      sourceAdaptiveRationale: '自称继续行动。',
      fixedOpeningFormulaApplied: false,
      firstMeaningfulUnit: {
        sentenceIndexes: [2],
        text: sentences[1],
        evidenceQuotes: ['事情发生在1938年'],
        newInformationClaim: '交代年份',
        promiseAdvance: '没有实际推进',
        linkedFactOrBeatIds: ['fact-year'],
        addsNewInformation: true,
        continuesSamePromise: true,
        repeatsHookOnly: false,
        restartsGenericOverview: false,
      },
      backgroundUse: { used: false },
    },
  };
  assert.throws(() => validateHookContinuation(payload), /generic overview|context_intensification|重新介绍|背景/i);
});

test('derives a soft 80%-120% comparison band from effective source length and audits exclusions', () => {
  const sourceCopy = '正文'.repeat(50) + '关注账号';
  const result = validateSourceLengthContract({
    sourceCopy,
    sourceExclusions: [{
      start: 100,
      end: 104,
      text: '关注账号',
      reason: 'platform_cta',
    }],
    copy: '新'.repeat(96),
  });
  assert.deepEqual(result, {
    effectiveSourceLength: 100,
    sourceBenchmarkMinimum: 80,
    sourceBenchmarkMaximum: 120,
    excludedLength: 4,
    copyLength: 96,
    copyToSourceRatio: 0.96,
    withinSourceBenchmark: true,
    sourceLengthTreatment: 'soft_benchmark_only',
  });

  for (const mutate of [
    (p) => { p.sourceExclusions[0].reason = '随便删掉'; },
    (p) => { p.sourceExclusions[0].text = '错误文字'; },
    (p) => { p.sourceExclusions.push({ start: 102, end: 104, text: '账号', reason: 'platform_cta' }); },
    (p) => { p.sourceExclusions = [{ start: 0, end: 30, text: p.sourceCopy.slice(0, 30), reason: 'non_narrative_metadata' }]; },
  ]) {
    const payload = { sourceCopy, sourceExclusions: [{ start: 100, end: 104, text: '关注账号', reason: 'platform_cta' }], copy: '新'.repeat(96) };
    mutate(payload);
    assert.throws(() => validateSourceLengthContract(payload), /reason|text|overlap|25%|exclusion/i);
  }
});

test('rejects a long chronology when it lacks an immediate task or sourced choice', () => {
  const noTask = validPayload();
  noTask.storyDepthRecord.immediateTask.evidenceQuotes = [];
  assert.throws(() => validatePart1StoryQuality(noTask), /immediateTask|task|任务/i);

  const noChoice = validPayload();
  noChoice.storyDepthRecord.choiceOrDisposition.sourced = false;
  assert.throws(() => validatePart1StoryQuality(noChoice), /choiceOrDisposition|choice|选择/i);
});

test('requires a source-adaptive story-depth plan instead of applying one global beat count', () => {
  const payload = validPayload();
  delete payload.storyDepthPlan;
  assert.throws(() => validatePart1StoryQuality(payload), /storyDepthPlan|story-depth plan|固定.*结构/i);
});

test('accepts a relationship-change story without forcing three obstacles or a task-and-choice plot', () => {
  const copy = '母亲把旧照片推到儿子面前。儿子认出照片背面那行字，终于明白她多年不肯搬家的原因。';
  const payload = {
    copy,
    storyDepthPlan: {
      status: 'PASS',
      storyEngine: 'relationship_change',
      fixedGlobalFormulaApplied: false,
      derivationBasis: {
        targetFormat: 'single',
        currentStoryMaterialIds: ['fact-old-photo', 'fact-house-reason'],
        referenceMechanisms: ['物件揭示关系变化'],
      },
      requiresImmediateTask: false,
      requiresSourcedChoice: false,
      requiredObstacleCount: 0,
      requiredStateChangeCount: 1,
      requiredCarrierCount: 1,
      requiredProgressionBeatCount: 2,
      requiredDevelopmentTypes: ['relationship_shift'],
      rationale: '这段故事靠旧照片揭开母子之间长期误解，不需要硬造三次阻拦或临场选择。',
    },
    storyDepthRecord: {
      lead: { evidenceQuotes: ['母亲把旧照片推到儿子面前'] },
      escalatingObstacles: [],
      stateChanges: [{ before: '儿子不理解母亲不肯搬家', after: '儿子明白母亲留下的原因', evidenceQuotes: ['终于明白她多年不肯搬家的原因'] }],
      concreteCarriers: [{ type: 'object', evidenceQuotes: ['旧照片'] }],
      adaptiveDevelopments: [{ id: 'development-relationship-reveal', type: 'relationship_shift', evidenceQuotes: ['儿子认出照片背面那行字'] }],
      endingPayoff: { trackingQuestion: '母亲为什么一直不肯搬家？', resolution: '照片背后的字让儿子明白原因。', evidenceQuotes: ['终于明白她多年不肯搬家的原因'] },
    },
  };
  assert.equal(validateStoryDepth(payload).storyEngine, 'relationship_change');
});

test('rejects a story-depth plan that admits it is applying a fixed global formula', () => {
  const payload = validPayload();
  payload.storyDepthPlan = {
    status: 'PASS',
    storyEngine: 'task_under_pressure',
    fixedGlobalFormulaApplied: true,
    derivationBasis: {
      targetFormat: 'single',
      currentStoryMaterialIds: ['fact-choice-forward'],
      referenceMechanisms: ['连续行动'],
    },
    requiresImmediateTask: true,
    requiresSourcedChoice: true,
    requiredObstacleCount: 3,
    requiredStateChangeCount: 2,
    requiredCarrierCount: 2,
    requiredProgressionBeatCount: 3,
    requiredDevelopmentTypes: ['action_progression'],
    rationale: '所有故事一律套用三个阻力。',
  };
  assert.throws(() => validateStoryDepth(payload), /fixed global formula|固定.*公式|fixedGlobalFormulaApplied/i);
});

test('requires three escalating obstacles, two state changes, two carriers and an ending payoff', () => {
  for (const mutate of [
    (p) => { p.storyDepthRecord.escalatingObstacles.pop(); },
    (p) => { p.storyDepthRecord.stateChanges.pop(); },
    (p) => { p.storyDepthRecord.concreteCarriers.pop(); },
    (p) => { p.storyDepthRecord.endingPayoff.evidenceQuotes = ['不存在的结尾']; },
    (p) => { p.storyDepthRecord.concreteCarriers[0].type = 'action'; },
    (p) => { p.storyDepthRecord.endingPayoff.trackingQuestion = ''; },
  ]) {
    const payload = validPayload();
    mutate(payload);
    assert.throws(() => validatePart1StoryQuality(payload), /obstacle|stateChanges|concreteCarriers|endingPayoff|evidence/i);
  }
});

test('rejects missing oral records and a finalText batch that cannot reconstruct copy', () => {
  const missing = validPayload();
  missing.oralReadthroughRecords.pop();
  assert.throws(() => validatePart1StoryQuality(missing), /oralReadthroughRecords.*every|cover/i);

  const mismatch = validPayload();
  mismatch.oralReadthroughRecords[0].finalText = '另一句话。';
  assert.throws(() => validatePart1StoryQuality(mismatch), /finalText.*copy|reconstruct/i);
});

test('rejects a flagged sentence when the actual rewrite was not applied', () => {
  for (const mutate of [
    (record) => { record.riskFlags = ['summary_tone']; record.rewriteApplied = false; },
    (record) => { record.riskFlags = ['parallelism']; record.rewriteApplied = true; }
  ]) {
    const payload = validPayload();
    mutate(payload.oralReadthroughRecords[0]);
    assert.throws(() => validatePart1StoryQuality(payload), /risk.*rewrite|draftText.*finalText/i);
  }
});

test('rejects an unrevised neat list, summary tone and pure evaluation ending', () => {
  const parallel = validPayload();
  parallel.oralReadthroughRecords[0].finalText = '出发、转战、会合、失利、再出发。';
  parallel.copy = parallel.oralReadthroughRecords.map((x) => x.finalText).join('');
  assert.throws(() => validatePart1StoryQuality(parallel), /parallelism|整齐|排比/i);

  const summary = validPayload();
  summary.oralReadthroughRecords[4].finalText = '这件事体现了他们团结一致的伟大精神。';
  summary.copy = summary.oralReadthroughRecords.map((x) => x.finalText).join('');
  assert.throws(() => validatePart1StoryQuality(summary), /summary|总结|ending/i);
});

test('rejects four-character parallel clauses and an abstract spirit-wealth ending despite safe self-reporting', () => {
  const clauses = validPayload();
  clauses.oralReadthroughRecords[0].finalText = '山高路远，风急雪大，前有追兵，后无退路。';
  clauses.copy = clauses.oralReadthroughRecords.map((x) => x.finalText).join('');
  assert.throws(() => validatePart1StoryQuality(clauses), /four_character|parallel|四字|对仗/i);

  const ending = validPayload();
  ending.oralReadthroughRecords[4].finalText = '这就是他留给我们最宝贵的精神财富。';
  ending.copy = ending.oralReadthroughRecords.map((x) => x.finalText).join('');
  ending.oralEnding.type = 'person';
  ending.oralEnding.evidenceQuote = '他';
  assert.throws(() => validatePart1StoryQuality(ending), /ending|abstract|summary|精神|评价/i);
});

test('rejects four-item slogan piles and pure worth-remembering evaluation endings', () => {
  const slogans = validPayload();
  slogans.oralReadthroughRecords[0].finalText = '不怕牺牲、英勇奋斗、团结一致、勇往直前。';
  slogans.copy = slogans.oralReadthroughRecords.map((x) => x.finalText).join('');
  assert.throws(() => validatePart1StoryQuality(slogans), /parallel|four_character|四字|堆叠/i);

  const ending = validPayload();
  ending.oralReadthroughRecords[4].finalText = '他的选择，至今仍值得所有人铭记。';
  ending.copy = ending.oralReadthroughRecords.map((x) => x.finalText).join('');
  ending.oralEnding.type = 'person';
  ending.oralEnding.evidenceQuote = '他';
  assert.throws(() => validatePart1StoryQuality(ending), /ending|evaluation|评价|铭记/i);
});

test('rejects stale oral revisions, unresolved audible references and stale pre-rewrite evidence', () => {
  const revision = validPayload();
  revision.oralReadthroughRevision = 6;
  assert.throws(() => validatePart1StoryQuality(revision), /revision/i);

  const unclear = validPayload();
  unclear.listeningClarityRecords[2].referentRecords = [];
  assert.throws(() => validatePart1StoryQuality(unclear), /referentRecords.*every audible referent/i);

  const stale = validPayload();
  stale.draftCopy = stale.draftCopy.replace('灯一灭', '信号一断');
  stale.oralReadthroughRecords[1].draftText = stale.oralReadthroughRecords[1].draftText.replace('灯一灭', '信号一断');
  stale.oralReadthroughRecords[1].riskFlags = ['documentary_voice'];
  stale.oralReadthroughRecords[1].rewriteApplied = true;
  stale.dimensions[1].evidenceQuotes = ['信号一断'];
  assert.throws(() => validatePart1StoryQuality(stale), /evidence quote.*copy/i);
});

test('rejects a stale revision manifest for any rebuilt quality-record family', () => {
  const payload = validPayload();
  payload.recordRevisionManifest.storyProgressionBeats = 6;
  assert.throws(() => validatePart1StoryQuality(payload), /recordRevisionManifest.*storyProgressionBeats|storyProgressionBeats.*revision/i);
});

test('rejects a pronoun whose listener-facing resolution is missing or generic', () => {
  const missing = validPayload();
  missing.listeningClarityRecords[2].referentRecords = [];
  assert.throws(() => validateListeningClarity(missing), /referentRecords.*every audible referent/i);

  const generic = validPayload();
  generic.listeningClarityRecords[2].referentRecords[0].resolutionLabel = '他们';
  assert.throws(() => validateListeningClarity(generic), /concrete listener-facing label/i);
});

test('rejects too many new people places and time changes without an audible bridge', () => {
  const sentence = '1938年，王甲带着第十师从南昌赶到武汉，第二天又转去长沙，因此整个局势彻底改变。';
  const payload = {
    copy: sentence,
    sentences: [sentence],
    entityLedger: [
      { id: 'wang', canonical: '王甲', aliases: [] },
      { id: 'division', canonical: '第十师', aliases: [] },
      { id: 'nanchang', canonical: '南昌', aliases: [] },
      { id: 'wuhan', canonical: '武汉', aliases: [] },
      { id: 'changsha', canonical: '长沙', aliases: [] },
    ],
    listeningClarityRecords: [{
      sentenceIndex: 1,
      text: sentence,
      oralUnits: [{ text: sentence, listenerAnchor: '王甲', anchorEvidenceQuote: '王甲带着第十师', primaryInformation: '多人多地连续转场并直接下结论', newInformationEvidenceQuote: '第二天又转去长沙' }],
      referentRecords: [],
      listenerLoadRecord: { newEntityIds: ['wang', 'division', 'nanchang', 'wuhan', 'changsha'], timeMarkers: ['1938年', '第二天'], relationshipChanges: [], subjectSwitch: false, bridgeEvidenceQuotes: [] },
    }],
  };
  assert.throws(() => validateListeningClarity(payload), /listener load.*audible bridge/i);
});

test('accepts a longer sentence when its listener anchor and information remain clear', () => {
  const sentence = '天亮前，他沿着已经结冰的山路一步一步往前挪，手里的名单始终压在棉衣最里面，因为那是山下的人一直等着的消息。';
  const payload = {
    copy: sentence,
    sentences: [sentence],
    entityLedger: [],
    listeningClarityRecords: [{
      sentenceIndex: 1,
      text: sentence,
      oralUnits: [{ text: sentence, listenerAnchor: '送名单的人', anchorEvidenceQuote: '他沿着已经结冰的山路', primaryInformation: '人物护着名单继续走向山下', newInformationEvidenceQuote: '名单始终压在棉衣最里面' }],
      referentRecords: [{ start: 4, end: 5, surface: '他', type: 'person', resolvedTo: 'lead', resolutionLabel: '送名单的人', basisQuote: '他沿着已经结冰的山路' }],
      listenerLoadRecord: { newEntityIds: [], timeMarkers: ['天亮前'], relationshipChanges: [], subjectSwitch: false, bridgeEvidenceQuotes: [] },
    }],
  };
  assert.equal(validateListeningClarity(payload), 1);
});

test('rejects mechanical oral-unit splitting that repeats the same information', () => {
  const payload = validPayload();
  const sentence = payload.sentences[1];
  payload.listeningClarityRecords[1].oralUnits = [
    { text: '灯一灭，', listenerAnchor: 'lead', anchorEvidenceQuote: '灯一灭', primaryInformation: '人物继续前进', newInformationEvidenceQuote: '灯一灭' },
    { text: sentence.slice(4), listenerAnchor: 'lead', anchorEvidenceQuote: '他没有后退', primaryInformation: '人物继续前进', newInformationEvidenceQuote: '摸进风雪里' },
  ];
  assert.throws(() => validateListeningClarity(payload), /mechanically split.*repeated units/i);
});

test('rejects the legacy payload because immersive records are mandatory', () => {
  const legacy = require('./fixtures/part1-history-recap.json');
  assert.throws(() => validatePart1StoryQuality(legacy), /copyRevision|oralReadthrough|sourceNarrativeFingerprint/);
});

test('rejects sentence analysis that does not reconstruct the copy exactly', () => {
  const payload = validPayload();
  payload.sentenceAnalysis[1].text = '伪造的逐句分析';
  assert.throws(() => validatePart1StoryQuality(payload), /sentenceAnalysis.*reconstruct|match/i);
});

test('rejects a tracking center that stops advancing in the middle of the narration', () => {
  const payload = validPayload();
  payload.sentenceAnalysis[2].trackingCenterAdvanced = false;
  payload.sentenceAnalysis[3].trackingCenterAdvanced = false;
  assert.throws(() => validatePart1StoryQuality(payload), /tracking center.*middle|middle.*tracking center/i);
});

test('keeps action obstacle and visible-result evidence strict when the current story uses action progression', () => {
  const payload = validPayload();
  payload.storyProgressionBeats[1].visibleResult = '';
  assert.throws(() => validatePart1StoryQuality(payload), /visibleResult/);
});

test('rejects the old action-only body contract so it cannot silently override dynamic story progression', () => {
  const payload = validPayload();
  payload.actionBeats = payload.storyProgressionBeats;
  payload.actionOnlyRetell = payload.mainlineRetell;
  delete payload.storyProgressionBeats;
  delete payload.mainlineRetell;
  assert.throws(() => validatePart1StoryQuality(payload), /legacy actionBeats\/actionOnlyRetell|storyProgressionBeats/i);
});

test('rejects scene evidence with forbidden unsupported inference', () => {
  const payload = validPayload();
  payload.factToSceneRecords[0].forbiddenInferencePresent = true;
  assert.throws(() => validatePart1StoryQuality(payload), /forbiddenInferencePresent/);
});

test('rejects staged proper nouns and written register above source-adaptive limits', () => {
  const nouns = validPayload();
  nouns.entityLedger.push({ id: 'lamp', canonical: '信号灯', aliases: [], type: 'object' });
  nouns.sentenceAnalysis[0].properNouns.push('信号灯');
  nouns.listeningClarityRecords[0].listenerLoadRecord.newEntityIds.push('lamp');
  assert.throws(() => validatePart1StoryQuality(nouns), /proper nouns.*limit/i);

  const written = validPayload();
  written.sentences[1] = written.sentences[1].replace('带着', '开展了带着');
  written.copy = written.sentences.join(''); written.paragraphs = [written.copy];
  written.materialLengthRecord.paragraphSupportRecords[0].paragraphText = written.copy;
  written.materialLengthRecord.paragraphSupportRecords[0].evidenceQuote = written.sentences[1];
  written.sentenceAnalysis[1].text = written.sentences[1];
  written.sentenceAnalysis[1].writtenRegisterMarkers = ['开展了'];
  written.dimensions.find((x) => x.id === 'storytelling_tone').evidenceQuotes = [written.sentences[1]];
  written.dimensions.find((x) => x.id === 'sentence_continuity').evidenceQuotes = [written.sentences[1]];
  written.storyability.progressionEvidence = [written.sentences[1], written.sentences[2]];
  written.storyDepthRecord.choiceOrDisposition.evidenceQuotes = [written.sentences[1]];
  written.storyDepthRecord.adaptiveDevelopments[0].evidenceQuotes = [written.sentences[1]];
  written.hookContinuationRecord.firstMeaningfulUnit.text = written.sentences[1];
  written.oralReadthroughRecords[1].draftText = written.sentences[1];
  written.oralReadthroughRecords[1].finalText = written.sentences[1];
  written.listeningClarityRecords[1].text = written.sentences[1];
  written.listeningClarityRecords[1].oralUnits[0].text = written.sentences[1];
  written.draftCopy = written.sentences.join('');
  written.paragraphProgressionRecords[0].paragraphText = written.copy;
  written.paragraphProgressionRecords[0].newDevelopment.evidenceQuote = written.sentences[1];
  written.sourceCopy = written.copy;
  written.sourceNarrativeFingerprint.sourceLength = written.sourceCopy.length;
  written.sourceNarrativeFingerprint.sourceBenchmarkRange = {
    min: Math.ceil(written.sourceCopy.length * 0.8),
    max: Math.floor(written.sourceCopy.length * 1.2),
  };
  assert.throws(() => validatePart1StoryQuality(written), /written-register.*limit/i);
});

test('rejects an entity occurrence omitted from sentence analysis', () => {
  const payload = validPayload();
  payload.sentenceAnalysis[0].properNouns = [];
  assert.throws(() => validatePart1StoryQuality(payload), /entity.*omitted|properNouns/i);
});

test('rejects forged source benchmark metadata, consecutive exposition, and false action labels', () => {
  const length = validPayload();
  length.sourceNarrativeFingerprint.sourceBenchmarkRange.max = length.copy.length - 1;
  assert.throws(() => validatePart1StoryQuality(length), /sourceBenchmarkRange|comparison range|length/i);

  const exposition = validPayload();
  exposition.sentenceAnalysis[2].type = 'exposition';
  exposition.sentenceAnalysis[3].type = 'evaluation';
  assert.throws(() => validatePart1StoryQuality(exposition), /consecutive exposition/i);

  const action = validPayload();
  action.storyProgressionBeats[1].developmentType = 'situation_change';
  delete action.storyProgressionBeats[1].action;
  delete action.storyProgressionBeats[1].obstacle;
  delete action.storyProgressionBeats[1].visibleResult;
  assert.throws(() => validatePart1StoryQuality(action), /action.*coverage|action progression/i);
});

test('accepts different psychology budgets derived from different source fingerprints', () => {
  const payload = validPayload();
  payload.psychologyBudget.sourcePsychologyCount = 4;
  payload.psychologyBudget.targetRange = { min: 1, max: 3 };
  assert.equal(validatePart1StoryQuality(payload).ok, true);
});

test('accepts a small fact-grounded mix of psychology and dialogue portrayals', () => {
  const payload = validPayload();
  payload.characterPortrayalBudget = {
    targetRange: { min: 1, max: 3 },
    rationale: '关键转折需要一点人物温度，现有材料能支撑一处克制心理和一处有来源的短对话',
  };
  payload.characterPortrayals = [
    {
      sentenceIndex: 4,
      text: payload.sentences[3],
      kind: 'bounded_psychology',
      evidenceLevel: 'situational_inference',
      factualBasis: '信号灯熄灭、退路被截断后仍继续前进',
      situationalBasis: '退路已断且必须继续送名单',
      narrativeFunction: '让观众理解继续前进所包含的代价',
      introducesNewFact: false,
      changesCausality: false,
      quotedAsExactWords: false,
    },
    {
      sentenceIndex: 2,
      text: '他没有后退',
      kind: 'sourced_indirect_dialogue',
      evidenceLevel: 'explicit_source',
      factualBasis: '行动记录明确记载其拒绝后退并带队继续前进',
      sourceLocator: '行动记录第2段',
      situationalBasis: '任务尚未完成',
      narrativeFunction: '用简短转述带出下一步行动',
      introducesNewFact: false,
      changesCausality: false,
      quotedAsExactWords: false,
    },
  ];
  payload.recordRevisionManifest.characterPortrayals = payload.copyRevision;

  assert.equal(validatePart1StoryQuality(payload).checkedCharacterPortrayals, 2);
});

test('rejects unsourced exact dialogue while allowing portrayal itself', () => {
  const payload = validPayload();
  payload.characterPortrayalBudget = {
    targetRange: { min: 1, max: 2 },
    rationale: '材料只允许克制转述，不能写成确定原话',
  };
  payload.characterPortrayals = [{
    sentenceIndex: 2,
    text: '他没有后退',
    kind: 'sourced_direct_dialogue',
    evidenceLevel: 'situational_inference',
    factualBasis: '只有行动记录，没有逐字引语来源',
    situationalBasis: '任务尚未完成',
    narrativeFunction: '推动下一步行动',
    introducesNewFact: false,
    changesCausality: false,
    quotedAsExactWords: true,
  }];
  payload.recordRevisionManifest.characterPortrayals = payload.copyRevision;

  assert.throws(() => validatePart1StoryQuality(payload), /direct dialogue.*explicit source|逐字引语.*来源/i);
});

test('rejects unsafe artistic psychology and accepts a grounded core-group record', () => {
  const unsafe = validPayload();
  unsafe.psychologyInferences[0].kind = 'artistic_reconstruction';
  unsafe.psychologyInferences[0].directQuote = true;
  assert.throws(() => validatePart1StoryQuality(unsafe), /directQuote/);

  const causal = validPayload();
  causal.psychologyInferences[0].kind = 'artistic_reconstruction';
  causal.psychologyInferences[0].changesCausality = true;
  causal.psychologyInferences[0].removableWithoutFactChange = false;
  assert.throws(() => validatePart1StoryQuality(causal), /changesCausality|removableWithoutFactChange/);

  const group = validPayload();
  group.storyability.trackingCenterType = 'core_group';
  group.storyability.trackingCenterLabel = '他们';
  assert.equal(validatePart1StoryQuality(group).ok, true);
});

test('rejects an unlinked adjacent sentence so topic similarity cannot masquerade as continuity', () => {
  const payload = validPayload();
  payload.sentenceContinuityRecords[1].continuityAnchor.toEvidenceQuote = '另一个完全无关的人';
  assert.throws(
    () => validatePart1StoryQuality(payload),
    /continuity anchor.*target sentence|target.*continuity anchor/i,
  );
});

test('rejects two unrelated sentences that merely self-label their connection as cause', () => {
  const sentences = ['退路已经被炮火截断。', '多年后，另一个人在南京开了一家书店。'];
  const payload = {
    sentences,
    sentenceContinuityPlan: { fixedContinuityFormulaApplied: false, rationale: '按当前两句真实内容判断。' },
    sentenceContinuityRecords: [{
      fromIndex: 1, toIndex: 2, mode: 'result_to_consequence',
      fromCarry: { description: '退路已经中断', evidenceQuote: '退路已经被炮火截断' },
      toDevelopment: { description: '多年后出现一家书店', evidenceQuote: '开了一家书店' },
      continuityAnchor: { type: 'situation', id: 'cut-road', label: '被截断的退路', fromEvidenceQuote: '退路', toEvidenceQuote: '南京' },
      bridgeExplanation: '自称前一句导致后一句。', status: 'PASS',
    }],
  };
  assert.throws(() => validateSentenceContinuity(payload), /continuity anchor.*same story carrier|anchor.*not shared|false connection/i);
});

test('accepts a concrete causal handoff between different groups', () => {
  const sentences = ['前队堵住山口，给后队争出了半个小时。', '后队趁这半个小时绕到侧面，切断了退路。'];
  const payload = {
    sentences,
    sentenceContinuityPlan: { fixedContinuityFormulaApplied: false, rationale: '当前两句由前队争取时间、后队使用时间形成自然任务交接。' },
    sentenceContinuityRecords: [{
      fromIndex: 1, toIndex: 2, mode: 'causal_handoff',
      fromCarry: { description: '前队已经给后队争出半小时', evidenceQuote: '争出了半个小时' },
      toDevelopment: { description: '后队利用这段时间绕到侧面', evidenceQuote: '趁这半个小时绕到侧面' },
      continuityAnchor: { type: 'story_promise', id: 'block-retreat', label: '切断退路的共同任务', fromEvidenceQuote: '后队', toEvidenceQuote: '后队' },
      bridgeExplanation: '前队争出的时间直接成为后队行动的条件。',
      handoff: { fromCarrierId: 'front-team', toCarrierId: 'rear-team', sharedPromise: '两队共同完成切断退路的任务', fromResultEvidenceQuote: '争出了半个小时', toEntryEvidenceQuote: '趁这半个小时', causalExplanation: '前队控制山口换来的时间让后队能够绕到侧面。' },
      status: 'PASS',
    }],
  };
  assert.equal(validateSentenceContinuity(payload), 1);
});

test('accepts clue-to-understanding continuity without forcing an action handoff', () => {
  const sentences = ['她翻到车票背面，日期正好是儿子被临时调走那天。', '这个日期让她第一次明白，那场分别不是儿子的选择。'];
  const payload = {
    sentences,
    sentenceContinuityPlan: { fixedContinuityFormulaApplied: false, rationale: '当前两句由同一日期线索推动认识变化。' },
    sentenceContinuityRecords: [{
      fromIndex: 1, toIndex: 2, mode: 'clue_to_understanding',
      fromCarry: { description: '车票背面出现与调动相符的日期', evidenceQuote: '日期正好是儿子被临时调走那天' },
      toDevelopment: { description: '母亲因这个日期改变对分别的理解', evidenceQuote: '第一次明白' },
      continuityAnchor: { type: 'clue', id: 'ticket-date', label: '车票日期', fromEvidenceQuote: '日期', toEvidenceQuote: '这个日期' },
      bridgeExplanation: '后句直接用“这个日期”接住前句的车票日期，并给出认识变化。', status: 'PASS',
    }],
  };
  assert.equal(validateSentenceContinuity(payload), 1);
});

test('rejects a connector word used as the only claimed development', () => {
  const payload = validPayload();
  payload.sentenceContinuityRecords[2].toDevelopment = { description: '用连接词继续', evidenceQuote: '那一刻' };
  assert.throws(() => validateSentenceContinuity(payload), /connector word.*not continuity evidence|bare connector/i);
});

test('rejects emotional labels without a concrete audience-state change while allowing grounded psychology without a mechanical hedge', () => {
  const flat = validPayload();
  flat.emotionalProgressionRecord.nodes[1].audienceAfter = flat.emotionalProgressionRecord.nodes[1].audienceBefore;
  assert.throws(() => validatePart1StoryQuality(flat), /audienceBefore.*audienceAfter|audience state.*change/i);

  const unhedged = validPayload();
  unhedged.psychologyInferences[0].hedge = '';
  unhedged.psychologyInferences[0].requiresHedge = false;
  assert.equal(validatePart1StoryQuality(unhedged).ok, true);

  const definiteClaim = validPayload();
  definiteClaim.psychologyInferences[0].hedge = '';
  definiteClaim.psychologyInferences[0].requiresHedge = true;
  assert.throws(() => validatePart1StoryQuality(definiteClaim), /psychology inference 1 must use an approved hedge/);
});

test('accepts a clue story that keeps approaching the answer without a fake emotional fall', () => {
  const payload = {
    sentences: ['母亲一直以为儿子是不告而别。', '她在相册里发现一张没寄出的车票。', '车票日期正是儿子临时调走那天。', '她终于知道，那场分别不是儿子的选择。'],
    storyProgressionBeats: [
      { id: 'clue-1', sentenceIndexes: [2] },
      { id: 'clue-2', sentenceIndexes: [3] },
      { id: 'clue-3', sentenceIndexes: [4] },
    ],
    emotionalProgressionRecord: {
      status: 'PASS', episodePosition: 'single', progressionMode: 'uncertainty_to_understanding', fixedThreeStageFormulaApplied: false,
      rationale: '情绪由旧误解、物件出现和日期对上逐步逼近答案，不人为安排高潮后的下降。',
      nodes: [
        { id: 'e1', sentenceIndex: 2, storyProgressionBeatId: 'clue-1', triggerEvidenceQuote: '没寄出的车票', audienceBefore: '只知道母亲多年误解儿子', audienceAfter: '开始怀疑当年的离开另有原因', changeReason: '一张没有寄出的车票出现', function: 'build' },
        { id: 'e2', sentenceIndex: 3, storyProgressionBeatId: 'clue-2', triggerEvidenceQuote: '正是儿子临时调走那天', audienceBefore: '怀疑车票可能与分别有关', audienceAfter: '意识到日期能推翻原来的判断', changeReason: '车票日期与临时调动日期对上', function: 'intensify' },
        { id: 'e3', sentenceIndex: 4, storyProgressionBeatId: 'clue-3', triggerEvidenceQuote: '不是儿子的选择', audienceBefore: '等待母亲是否会看懂车票', audienceAfter: '理解母亲多年的误解终于松动', changeReason: '母亲确认儿子并非主动离开', function: 'payoff' },
      ],
      endingFunction: { type: 'understanding_payoff', evidenceQuote: '不是儿子的选择', stagePromisePayoff: '开头的不告而别被重新解释', opensNextEpisode: false },
    },
  };
  assert.equal(validateEmotionalProgression(payload), 3);
});

test('accepts an upper episode ending at a real crisis high point', () => {
  const payload = {
    sentences: ['他们带着名单摸进山里。', '走到半山腰，退路突然被炮火截断。'],
    storyProgressionBeats: [{ id: 'beat-1', sentenceIndexes: [1] }, { id: 'beat-2', sentenceIndexes: [2] }],
    emotionalProgressionRecord: {
      status: 'PASS', episodePosition: 'upper', progressionMode: 'unresolved_tension', fixedThreeStageFormulaApplied: false,
      rationale: '上篇只完成进山与退路被截的阶段承诺，真实危机留给下篇继续，不添加虚假的平静收尾。',
      nodes: [
        { id: 'e1', sentenceIndex: 1, storyProgressionBeatId: 'beat-1', triggerEvidenceQuote: '摸进山里', audienceBefore: '不知道任务是否已经开始', audienceAfter: '担心进山后会遇到什么', changeReason: '人物带着名单进入山路', function: 'build' },
        { id: 'e2', sentenceIndex: 2, storyProgressionBeatId: 'beat-2', triggerEvidenceQuote: '退路突然被炮火截断', audienceBefore: '担心前路是否安全', audienceAfter: '意识到人物已经无法原路返回', changeReason: '退路在半山腰被截断', function: 'hold_high' },
      ],
      endingFunction: { type: 'staged_crisis', evidenceQuote: '退路突然被炮火截断', stagePromisePayoff: '本篇已兑现人物进山后遭遇的第一场真实危机', opensNextEpisode: true },
    },
  };
  assert.equal(validateEmotionalProgression(payload), 2);
});

test('accepts clue-driven retention without danger escalation', () => {
  const payload = {
    sentences: ['母亲一直以为儿子是不告而别。', '她在相册里发现一张没寄出的车票。', '车票背面的日期，正是儿子临时调走那天。', '她终于知道，那场分别不是儿子的选择。'],
    storyProgressionBeats: [
      { id: 'clue-1', sentenceIndexes: [2] },
      { id: 'clue-2', sentenceIndexes: [3] },
      { id: 'clue-3', sentenceIndexes: [4] },
    ],
    retentionProgressionRecord: {
      status: 'PASS', episodePosition: 'single', retentionMode: 'clue_discovery', fixedTensionFormulaApplied: false,
      coreTrackingQuestion: '儿子当年为什么没有告别，母亲的旧理解会不会被推翻？',
      rationale: '观众靠车票出现、日期对上和母亲理解改变继续追听，不需要补造危险与冲突。',
      nodes: [
        { id: 'r1', sentenceIndex: 2, storyProgressionBeatId: 'clue-1', evidenceQuote: '没寄出的车票', knownBefore: '母亲一直认为儿子主动离开', openQuestionBefore: '当年的离开是否另有原因', newInformation: '相册里出现一张没有寄出的车票', questionMovement: '第一次出现能动摇旧理解的具体物件', openQuestionAfter: '这张车票与当年的分别有什么关系' },
        { id: 'r2', sentenceIndex: 3, storyProgressionBeatId: 'clue-2', evidenceQuote: '正是儿子临时调走那天', knownBefore: '车票可能与分别有关', openQuestionBefore: '车票能否证明儿子并非主动离开', newInformation: '车票日期与儿子临时调走的日期对上', questionMovement: '旧理解开始被具体日期推翻', openQuestionAfter: '母亲看到日期后会怎样理解当年的分别' },
        { id: 'r3', sentenceIndex: 4, storyProgressionBeatId: 'clue-3', evidenceQuote: '不是儿子的选择', knownBefore: '日期已经证明当年另有原因', openQuestionBefore: '母亲是否会改变对儿子的判断', newInformation: '母亲确认那场分别并非儿子的选择', questionMovement: '开头的误解获得完整回答', openQuestionAfter: '已完全兑现' },
      ],
      endingResolution: { status: 'complete', evidenceQuote: '不是儿子的选择', answeredNow: '儿子当年的离开并非主动选择，母亲的旧理解已经改变', remainingForNext: null },
    },
  };
  assert.equal(validateRetentionProgression(payload), 3);
});

test('rejects stimulus wording that delivers no concrete new information', () => {
  const payload = validPayload();
  payload.retentionProgressionRecord.nodes[1].newInformation = '更危险的是，情况越来越糟';
  payload.retentionProgressionRecord.nodes[1].questionMovement = '真正关键的还在后面';
  assert.throws(() => validateRetentionProgression(payload), /concrete new information|stimulus wording/i);
});

test('rejects a date-event-result recap even when every line is self-labelled as in-moment story delivery', () => {
  const sentences = ['1938年，第一军抵达德安。', '随后，该部转向万家岭。', '最终，战斗取得胜利。'];
  const payload = {
    sentences,
    storyProgressionBeats: [{ id: 'beat-1' }, { id: 'beat-2' }, { id: 'beat-3' }],
    storyDeliveryRecords: sentences.map((text, index) => ({
      sentenceIndex: index + 1,
      text,
      role: 'in_moment_progression',
      evidenceSentenceIndexes: [index + 1],
      storyProgressionBeatIds: [`beat-${index + 1}`],
      trackingAnchor: { label: '第一军', evidenceQuote: index === 0 ? '第一军' : (index === 1 ? '该部' : '战斗') },
      trigger: { description: '按时间继续发生', evidenceQuote: text.replace(/[。]/g, '') },
      experiencedChange: { before: '前一阶段', beforeEvidenceQuote: text.replace(/[。]/g, ''), after: '后一阶段', afterEvidenceQuote: text.replace(/[。]/g, '') },
      landedState: { description: '事件已经推进', evidenceQuote: text.replace(/[。]/g, '') },
    })),
  };
  assert.throws(() => validateStoryDelivery(payload), /distinct.*story evidence|chronicle recap/i);
});

test('accepts relationship and clue delivery without inventing action danger or conflict', () => {
  const sentences = [
    '母亲一直以为儿子是不告而别。',
    '多年后，她在旧相册夹层里发现一张没寄出的车票。',
    '车票背面的日期正好对上儿子临时调走那天，她这才知道，那场分别不是儿子的选择。',
  ];
  const payload = {
    sentences,
    storyProgressionBeats: [{ id: 'clue-1' }, { id: 'clue-2' }],
    storyDeliveryRecords: [
      { sentenceIndex: 1, text: sentences[0], role: 'necessary_context', evidenceSentenceIndexes: [1], servesBeatIds: ['clue-1'], clarifies: '母亲原来怎样理解儿子的离开', evidenceQuote: '以为儿子是不告而别', returnSentenceIndex: 2 },
      { sentenceIndex: 2, text: sentences[1], role: 'in_moment_progression', evidenceSentenceIndexes: [1, 2], storyProgressionBeatIds: ['clue-1'], trackingAnchor: { label: '母亲', evidenceQuote: '她' }, trigger: { description: '旧相册里出现异常物件', evidenceQuote: '旧相册夹层' }, experiencedChange: { before: '母亲认定儿子主动离开', beforeEvidenceQuote: '以为儿子是不告而别', after: '母亲第一次看见能推翻旧理解的线索', afterEvidenceQuote: '发现一张没寄出的车票' }, landedState: { description: '未寄出的车票成为新的追踪线索', evidenceQuote: '一张没寄出的车票' } },
      { sentenceIndex: 3, text: sentences[2], role: 'in_moment_progression', evidenceSentenceIndexes: [2, 3], storyProgressionBeatIds: ['clue-2'], trackingAnchor: { label: '母亲', evidenceQuote: '她这才知道' }, trigger: { description: '车票日期与临时调动日期吻合', evidenceQuote: '日期正好对上' }, experiencedChange: { before: '母亲仍在判断车票意味着什么', beforeEvidenceQuote: '没寄出的车票', after: '母亲改变了对分别原因的理解', afterEvidenceQuote: '她这才知道' }, landedState: { description: '分别被确认不是儿子的主动选择', evidenceQuote: '不是儿子的选择' } },
    ],
  };
  assert.equal(validateStoryDelivery(payload), 3);
});

test('rejects necessary background that never returns to the beat it claims to serve', () => {
  const payload = validPayload();
  payload.storyDeliveryRecords[0] = { sentenceIndex: 1, text: payload.sentences[0], role: 'necessary_context', evidenceSentenceIndexes: [1], servesBeatIds: ['beat-1'], clarifies: '交代信号灯所在位置', evidenceQuote: '山口最后一盏信号灯', returnSentenceIndex: 4 };
  assert.throws(() => validateStoryDelivery(payload), /background.*return|return.*same story beat/i);
});

test('rejects self-reported PASS evidence that is not present in the actual copy', () => {
  const payload = validPayload();
  payload.dimensions[0].evidenceQuotes = ['正文里根本没有这句话'];
  assert.throws(() => validatePart1StoryQuality(payload), /hook_fulfillment evidence quote must appear in copy/);
});

test('rejects a non-B level, legacy chronicle self-report and prohibited trailer style', () => {
  const wrongLevel = validPayload();
  wrongLevel.level = 'A';
  assert.throws(() => validatePart1StoryQuality(wrongLevel), /level must be B/);

  const chronicle = validPayload();
  chronicle.styleFlags.chronicleStyle = false;
  assert.throws(() => validatePart1StoryQuality(chronicle), /legacy.*chronicleStyle|chronicleStyle.*not allowed/i);

  const trailer = validPayload();
  trailer.styleFlags.epicTrailerStyle = true;
  assert.throws(() => validatePart1StoryQuality(trailer), /epicTrailerStyle must be false/);
});

module.exports = { validPayload };
