const assert = require('node:assert/strict');
const test = require('node:test');

const {
  validateSelectedStoryRealization,
  validateStoryVoice,
  validateBookConversion,
  validateEndingClosure,
  validateFactRegistryBinding,
} = require('../scripts/validate-part1-story-quality');

function materialPayload() {
  return {
    copyRevision: 7,
    sentences: ['他摸进风雪里。', '退路被截断。', '天亮前，名单终于送到。'],
    storyProgressionBeats: [
      { id: 'beat-1', sentenceIndexes: [1] },
      { id: 'beat-2', sentenceIndexes: [2] },
      { id: 'beat-3', sentenceIndexes: [3] },
    ],
    factRegistry: {
      revision: 'facts-r1',
      facts: [
        { factId: 'fact-1', statement: '送信人进入风雪', sourceIds: ['source-1'] },
        { factId: 'fact-2', statement: '退路被截断', sourceIds: ['source-2'] },
        { factId: 'fact-3', statement: '名单在天亮前送到', sourceIds: ['source-3'] },
      ],
    },
    selectedStoryHandoff: {
      status: 'PASS',
      selectedCandidateId: 'A01',
      candidateRevision: 'candidate-r3',
      factRegistryRevision: 'facts-r1',
      episodeId: 'single',
      mainlinePromise: '名单能不能在天亮前送到',
      nodeIds: ['node-1', 'node-2', 'node-3'],
      protectedNarrativeSpaceIds: ['space-reaction'],
      bookConversionRequired: false,
    },
    part1MaterialRealizationMap: {
      status: 'PASS',
      selectedCandidateId: 'A01',
      candidateRevision: 'candidate-r3',
      copyRevision: 7,
      fixedStageFormulaApplied: false,
      nodes: [
        { nodeId: 'node-1', factId: 'fact-1', realizationMode: 'direct', storyProgressionBeatIds: ['beat-1'], sentenceIndexes: [1], evidenceQuotes: ['摸进风雪里'], contribution: '人物真正进入山路' },
        { nodeId: 'node-2', factId: 'fact-2', realizationMode: 'direct', storyProgressionBeatIds: ['beat-2'], sentenceIndexes: [2], evidenceQuotes: ['退路被截断'], contribution: '任务失去退路' },
        { nodeId: 'node-3', factId: 'fact-3', realizationMode: 'direct', storyProgressionBeatIds: ['beat-3'], sentenceIndexes: [3], evidenceQuotes: ['名单终于送到'], contribution: '兑现名单去向' },
      ],
      omittedNodeIds: [],
    },
  };
}

test('keeps every selected story node and fact bound to the final copy without imposing a five-stage order', () => {
  assert.deepEqual(validateSelectedStoryRealization(materialPayload()), {
    checkedSelectedStoryNodes: 3,
    selectedCandidateId: 'A01',
  });
});

test('rejects a final draft that silently drops a selected story node or invents a new fact id', () => {
  const dropped = materialPayload();
  dropped.part1MaterialRealizationMap.nodes.pop();
  assert.throws(() => validateSelectedStoryRealization(dropped), /every selected story node|node-3|silently/i);

  const invented = materialPayload();
  invented.part1MaterialRealizationMap.nodes[1].factId = 'fact-invented';
  assert.throws(() => validateSelectedStoryRealization(invented), /verified fact registry|unknown fact/i);
});

function voicePayload() {
  const paragraph = '灯灭以后，他没有站在原地解释，转身就摸进风雪里。';
  return {
    copy: paragraph,
    paragraphs: [paragraph],
    storyVoicePlan: {
      status: 'PASS', fixedVoiceFormulaApplied: false, voiceKey: 'close-plain-storyteller',
      audience: '中老年历史故事观众', narrativeDistance: '贴近人物但不冒充内心原话',
      rhythmRationale: '当前行动短促，使用长短交替而不是统一短句。',
      concreteLanguageRationale: '用灯灭、转身、摸进风雪等可听懂动作讲处境。',
      referenceMechanismIds: ['factor-tone-1'],
    },
    storyVoiceRealizationRecords: [{
      paragraphIndex: 1, paragraphText: paragraph, voiceKey: 'close-plain-storyteller',
      concreteVerbEvidenceQuote: '转身就摸进风雪里', oralEvidenceQuote: '他没有站在原地解释',
      voiceContinuityExplanation: '同一讲述者用直接动作接住灯灭，没有转成纪录片说明。',
      segmentType: 'story', status: 'PASS',
    }],
  };
}

test('accepts material-driven spoken voice and rejects repeated AI transition machinery', () => {
  assert.equal(validateStoryVoice(voicePayload()), 1);
  const mechanical = voicePayload();
  mechanical.copy = '真正可怕的是退路断了。真正可怕的是天也亮了。';
  mechanical.paragraphs = [mechanical.copy];
  mechanical.storyVoiceRealizationRecords[0].paragraphText = mechanical.copy;
  mechanical.storyVoiceRealizationRecords[0].concreteVerbEvidenceQuote = '退路断了';
  mechanical.storyVoiceRealizationRecords[0].oralEvidenceQuote = '天也亮了';
  assert.throws(() => validateStoryVoice(mechanical), /repeated.*frame|AI.*transition|mechanical/i);
});

test('requires a complete story-to-book-to-story chain when conversion is present and rejects price language everywhere', () => {
  const sentences = [
    '名单送到以后，还有一个问题没有讲完：山口外的人后来去了哪里？',
    '这套史料书把他们后来的去向接着讲了下去，自己读或讲给孩子听都能顺着人物看明白。',
    '合上书再回到山口，等在那里的仍然只有两个人。',
  ];
  const payload = {
    copy: sentences.join(''), sentences,
    selectedStoryHandoff: { bookConversionRequired: true },
    storyProgressionBeats: [{ id: 'beat-before' }, { id: 'beat-return' }],
    bookConversionRealizationRecord: {
      status: 'PASS', applicability: 'present', fixedPlacementFormulaApplied: false, noPriceContent: true,
      segmentSentenceIndexes: [2],
      storyEntry: { sentenceIndex: 1, storyProgressionBeatId: 'beat-before', evidenceQuote: '还有一个问题没有讲完', deliveredStoryValue: '名单已经送到' },
      unmetNeed: { type: 'knowledge', description: '观众仍不知道人物后来的去向', evidenceQuote: '后来去了哪里' },
      productBridge: { description: '书继续提供同一批人物后续去向', evidenceQuote: '把他们后来的去向接着讲了下去' },
      desireShift: { from: '想听名单是否送到', to: '想继续了解人物后来去了哪里', evidenceQuote: '后来的去向' },
      useScenarios: [{ scenario: '自己读或讲给孩子听', evidenceQuote: '自己读或讲给孩子听' }],
      retentionProtection: { explanation: '只用一句承接同一问题，没有另起广告话题。', beforeStoryBeatId: 'beat-before', returnStoryBeatId: 'beat-return' },
      returnToStory: { sentenceIndex: 3, storyProgressionBeatId: 'beat-return', evidenceQuote: '再回到山口' },
      emotionalClosureEvidenceQuote: '仍然只有两个人',
    },
  };
  assert.equal(validateBookConversion(payload).applicability, 'present');

  const priced = structuredClone(payload);
  priced.copy = `${priced.copy}现在低价包邮。`;
  assert.throws(() => validateBookConversion(priced), /price|价格|低价|包邮/i);

  const cutOff = structuredClone(payload);
  delete cutOff.bookConversionRealizationRecord.returnToStory;
  assert.throws(() => validateBookConversion(cutOff), /return.*story|回到故事/i);
});

test('rejects a pretty final scene that does not answer the Hook promise', () => {
  const payload = {
    sentences: ['名单能不能送到？', '他站在山口望着远处。'],
    hookContinuationRecord: { trackingPromise: '名单能不能送到' },
    storyProgressionBeats: [{ id: 'beat-1' }],
    retentionProgressionRecord: { endingResolution: { evidenceQuote: '望着远处' } },
    emotionalProgressionRecord: { endingFunction: { evidenceQuote: '望着远处' } },
    bookConversionRealizationRecord: { applicability: 'absent' },
    endingClosureRecord: {
      status: 'PASS', episodePosition: 'single', closureStatus: 'complete',
      hookTrackingPromise: '名单能不能送到', finalStoryProgressionBeatId: 'beat-1',
      answer: { description: '内部声称名单已经送到', sentenceIndex: 2, evidenceQuote: '望着远处' },
      consequence: { type: 'scene', description: '他望向远处', sentenceIndex: 2, evidenceQuote: '望着远处' },
      bookReturnEvidenceQuote: null,
      finalImage: { type: 'scene', evidenceQuote: '望着远处' },
      remainingQuestion: null,
    },
  };
  assert.throws(() => validateEndingClosure(payload), /answer.*promise|evidence.*answer|actual answer/i);
});

test('binds final scenes to the locked fact registry while preserving bounded situational reconstruction', () => {
  const payload = materialPayload();
  payload.copy = payload.sentences.join('');
  payload.sentenceAnalysis = payload.sentences.map((text, index) => ({ sentenceIndex: index + 1, text, type: index === 1 ? 'scene' : 'action' }));
  payload.factToSceneRecords = [{
    factId: 'fact-2', evidenceMode: 'situational_reconstruction', basisFactIds: ['fact-1', 'fact-2'],
    factualBasis: '进入风雪后退路被截断', allowedReconstruction: '只增强人物转身查看退路的现场反应',
    sceneEvidenceQuotes: ['退路被截断'], forbiddenInferencePresent: false,
    introducesNewKeyFact: false, changesActionReason: false, changesCausality: false, changesOutcome: false,
  }];
  assert.equal(validateFactRegistryBinding(payload), 1);

  payload.factToSceneRecords[0].factId = 'invented-fact';
  assert.throws(() => validateFactRegistryBinding(payload), /fact registry|unknown fact/i);
});
