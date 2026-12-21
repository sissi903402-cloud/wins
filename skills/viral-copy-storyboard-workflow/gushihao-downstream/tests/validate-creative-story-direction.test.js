const assert = require('node:assert/strict');
const test = require('node:test');

const {
  validateCreativeStoryDirection,
  validateNarrativeAddress,
} = require('../scripts/validate-creative-story-direction');

function validPayload() {
  const sentences = [
    '您别看山口只灭了一盏灯，对送信的三个人来说，回头的路已经没了。',
    '领头的人攥紧名单，带着另外两个人摸进风雪。',
    '走到半山腰，炮火把退路截断，三个人只能继续往前。',
    '您可能会问，名单送到了吗？天亮前，山下的人终于接住了它。',
    '可等风雪停下，山口最后只站着两个回来的人。',
  ];
  const copy = sentences.join('');
  return {
    copy,
    sentences,
    storyProgressionBeats: [{ id: 'beat-1' }, { id: 'beat-2' }, { id: 'beat-3' }],
    draftingSequenceRecord: {
      status: 'PASS',
      naturalDraftCreatedBeforeAuditRecords: true,
      naturalDraftRevision: 'natural-r1',
      creativeRevision: 'creative-r2',
      naturalDraftCopy: copy,
      revisionReason: '完整讲完送名单的故事后，再按口头朗读调整解释句和说书交流。',
    },
    creativeStoryBlueprint: {
      status: 'PASS',
      fixedFormulaApplied: false,
      centralMemory: '三个人在退路被截后仍把名单送到，最后只回来两个人。',
      trackingCarrier: { type: 'core_group', id: 'messenger-three', label: '送名单的三个人' },
      storytellerRelationship: {
        mode: 'direct', audience: '中老年历史故事听众', attitude: '替三个人捏着一把汗',
        rationale: '在军事处境容易听不懂的地方直接替听众发问和解释。',
      },
      sourceMechanismIds: ['factor-visible-danger', 'factor-storyteller-address'],
      memorableSetPieceIds: ['scene-enter', 'scene-cut', 'scene-return'],
      retentionEventIds: ['event-enter', 'event-cut', 'event-result'],
      endingImagePlan: '风雪停后，山口只站着两个回来的人。',
    },
    socialCtaRecords: [],
    narrativeAddressPlan: {
      status: 'PASS', fixedCountApplied: false, mode: 'direct',
      rationale: '只在解释灯灭的后果和替观众追问名单结果时直接交流，不塞固定口头禅。',
      requiredFunctions: ['comprehension_bridge', 'question_proxy'],
    },
    narrativeAddressRecords: [
      {
        sentenceIndex: 1, evidenceQuote: '您别看山口只灭了一盏灯', function: 'comprehension_bridge',
        audienceBefore: '观众可能把灯灭理解成普通环境变化', audienceAfter: '观众知道这意味着三个人失去退路',
        linkedStoryBeatIds: ['beat-1'], advancesStory: true,
      },
      {
        sentenceIndex: 4, evidenceQuote: '您可能会问，名单送到了吗', function: 'question_proxy',
        audienceBefore: '观众只知道三个人被迫继续前进', audienceAfter: '观众明确追问名单能否送到并马上得到答案',
        linkedStoryBeatIds: ['beat-3'], advancesStory: true,
      },
    ],
    storySetPieceRecords: [
      {
        id: 'scene-enter', storyProgressionBeatIds: ['beat-1'], sentenceIndexes: [1, 2],
        carrier: { type: 'core_group', id: 'messenger-three', evidenceQuote: '送信的三个人' },
        situationEvidenceQuote: '回头的路已经没了', triggerEvidenceQuote: '山口只灭了一盏灯',
        beforeState: '三个人仍有返回的可能', afterState: '三个人只能带着名单进入风雪',
        changeEvidenceQuotes: ['回头的路已经没了', '摸进风雪'], memorableEvidenceQuote: '攥紧名单',
        nextDevelopment: '三个人进入山路后，退路被炮火彻底截断。',
      },
      {
        id: 'scene-cut', storyProgressionBeatIds: ['beat-2'], sentenceIndexes: [3],
        carrier: { type: 'core_group', id: 'messenger-three', evidenceQuote: '三个人' },
        situationEvidenceQuote: '走到半山腰', triggerEvidenceQuote: '炮火把退路截断',
        beforeState: '三个人还可能沿原路返回', afterState: '三个人只能继续往前',
        changeEvidenceQuotes: ['退路截断', '只能继续往前'], memorableEvidenceQuote: '炮火把退路截断',
        nextDevelopment: '退路消失后，名单能否送到成为唯一问题。',
      },
      {
        id: 'scene-return', storyProgressionBeatIds: ['beat-3'], sentenceIndexes: [4, 5],
        carrier: { type: 'result', id: 'delivery-result', evidenceQuote: '终于接住了它' },
        situationEvidenceQuote: '天亮前', triggerEvidenceQuote: '山下的人终于接住了它',
        beforeState: '名单和三个人的结果都没有答案', afterState: '名单送到，但只回来两个人',
        changeEvidenceQuotes: ['终于接住了它', '只站着两个回来的人'], memorableEvidenceQuote: '山口最后只站着两个回来的人',
        nextDevelopment: '单篇故事在任务完成与人员代价中收住。',
      },
    ],
    retentionEventChain: {
      status: 'PASS', fixedCountApplied: false,
      rationale: '根据灯灭、退路被截和名单送达三个真实变化推进，不套固定刺激数量。',
      events: [
        { id: 'event-enter', sentenceIndex: 2, storyProgressionBeatIds: ['beat-1'], evidenceQuote: '摸进风雪', newEvent: '三个人没有停下而是继续进山', audienceQuestionBefore: '灯灭后任务会不会中止', audienceQuestionAfter: '他们能不能穿过风雪' },
        { id: 'event-cut', sentenceIndex: 3, storyProgressionBeatIds: ['beat-2'], evidenceQuote: '退路截断', newEvent: '炮火切断返回路线', audienceQuestionBefore: '三个人能否安全通过', audienceQuestionAfter: '没有退路后名单还能不能送到' },
        { id: 'event-result', sentenceIndex: 5, storyProgressionBeatIds: ['beat-3'], evidenceQuote: '只站着两个回来的人', newEvent: '任务完成但回来人数减少', audienceQuestionBefore: '名单和人员结果如何', audienceQuestionAfter: '问题得到回答并留下人员代价' },
      ],
    },
    experienceExplanationAudit: {
      status: 'PASS', fixedRatioApplied: false, maxConsecutiveExplanationSentences: 1,
      sourceAdaptiveRationale: '当前行动故事主要靠动作和结果推进，只保留一句帮助听懂灯灭后果的解释。',
      sentenceRecords: [
        { sentenceIndex: 1, text: sentences[0], type: 'explanation', concreteSupportSentenceIndexes: [1, 2], supportEvidenceQuotes: ['回头的路已经没了', '摸进风雪'] },
        { sentenceIndex: 2, text: sentences[1], type: 'action', concreteSupportSentenceIndexes: [], supportEvidenceQuotes: [] },
        { sentenceIndex: 3, text: sentences[2], type: 'scene', concreteSupportSentenceIndexes: [], supportEvidenceQuotes: [] },
        { sentenceIndex: 4, text: sentences[3], type: 'result', concreteSupportSentenceIndexes: [], supportEvidenceQuotes: [] },
        { sentenceIndex: 5, text: sentences[4], type: 'scene', concreteSupportSentenceIndexes: [], supportEvidenceQuotes: [] },
      ],
    },
    sourceStrengthComparison: {
      status: 'PASS', overall: 'meet_or_exceed', sourceCopy: '源稿用一盏熄灭的灯打开危险，再跟着三个人送名单。',
      dimensions: [
        { id: 'zero_context_entry', status: 'meet_or_exceed', sourceEvidenceQuote: '一盏熄灭的灯', draftEvidenceQuote: '山口只灭了一盏灯', rationale: '两边都从零背景可懂的异常物件进入。' },
        { id: 'visible_abnormality', status: 'meet_or_exceed', sourceEvidenceQuote: '熄灭的灯', draftEvidenceQuote: '回头的路已经没了', rationale: '新稿把异常立即落到可理解后果。' },
        { id: 'tracking_continuity', status: 'meet_or_exceed', sourceEvidenceQuote: '三个人送名单', draftEvidenceQuote: '送信的三个人', rationale: '全篇持续追踪同一组三人和名单结果。' },
        { id: 'memorable_set_pieces', status: 'meet_or_exceed', sourceEvidenceQuote: '送名单', draftEvidenceQuote: '山口最后只站着两个回来的人', rationale: '进入、断路、送达和回来人数形成可复述场面。' },
        { id: 'retention_progression', status: 'meet_or_exceed', sourceEvidenceQuote: '再跟着三个人', draftEvidenceQuote: '炮火把退路截断', rationale: '中段出现新的真实阻碍而非重复解释。' },
        { id: 'storyteller_listener_relation', status: 'meet_or_exceed', sourceEvidenceQuote: '源稿用', draftEvidenceQuote: '您可能会问', rationale: '说书交流帮助听众追问结果。' },
        { id: 'ending_image', status: 'meet_or_exceed', sourceEvidenceQuote: '送名单', draftEvidenceQuote: '只站着两个回来的人', rationale: '结尾落到可见人物数量和代价。' },
      ],
    },
  };
}

test('accepts a creative-first story with functional storyteller address and concrete set pieces', () => {
  const result = validateCreativeStoryDirection(validPayload());
  assert.equal(result.checkedNarrativeAddresses, 2);
  assert.equal(result.checkedSetPieces, 3);
  assert.equal(result.sourceStrengthOverall, 'meet_or_exceed');
});

test('keeps social CTAs prohibited while allowing functional storyteller address', () => {
  assert.equal(validateNarrativeAddress(validPayload()).checkedNarrativeAddresses, 2);
  const payload = validPayload();
  payload.sentences[1] += '请点个关注。';
  payload.copy = payload.sentences.join('');
  assert.throws(() => validateNarrativeAddress(payload), /social.*CTA|社交/i);
});

test('rejects empty direct-address decoration that does not change understanding or advance a beat', () => {
  const payload = validPayload();
  payload.narrativeAddressRecords[0].audienceAfter = payload.narrativeAddressRecords[0].audienceBefore;
  assert.throws(() => validateNarrativeAddress(payload), /before.*after|理解.*变化/i);

  const filler = validPayload();
  filler.narrativeAddressRecords[0].advancesStory = false;
  assert.throws(() => validateNarrativeAddress(filler), /advance|推进/i);
});

test('allows implicit listener presence only when the blueprint and address plan both justify it', () => {
  const payload = validPayload();
  payload.creativeStoryBlueprint.storytellerRelationship.mode = 'implicit';
  payload.creativeStoryBlueprint.storytellerRelationship.rationale = '人物临终场面需要克制直叙，避免讲述者打断情绪。';
  payload.narrativeAddressPlan.mode = 'implicit';
  payload.narrativeAddressPlan.requiredFunctions = [];
  payload.narrativeAddressRecords = [];
  payload.sentences = payload.sentences.map((sentence) => sentence.replace('您别看', '').replace('您可能会问，', ''));
  payload.copy = payload.sentences.join('');
  payload.experienceExplanationAudit.sentenceRecords.forEach((record, index) => { record.text = payload.sentences[index]; });
  payload.storySetPieceRecords[0].triggerEvidenceQuote = '山口只灭了一盏灯';
  payload.sourceStrengthComparison.dimensions.find((item) => item.id === 'storyteller_listener_relation').draftEvidenceQuote = '名单送到了吗';
  assert.equal(validateNarrativeAddress(payload).checkedNarrativeAddresses, 0);
});

test('rejects a summary that has progression labels but no memorable story scene', () => {
  const payload = validPayload();
  payload.storySetPieceRecords = [];
  assert.throws(() => validateCreativeStoryDirection(payload), /set piece|场面/i);
});

test('rejects explanation runs without adjacent concrete experience', () => {
  const payload = validPayload();
  payload.experienceExplanationAudit.sentenceRecords[1].type = 'evaluation';
  payload.experienceExplanationAudit.sentenceRecords[1].concreteSupportSentenceIndexes = [];
  payload.experienceExplanationAudit.sentenceRecords[1].supportEvidenceQuotes = [];
  assert.throws(() => validateCreativeStoryDirection(payload), /explanation|evaluation|解释|具体/i);
});

test('rejects records created as a drafting template and a source comparison that is weaker', () => {
  const templated = validPayload();
  templated.draftingSequenceRecord.naturalDraftCreatedBeforeAuditRecords = false;
  assert.throws(() => validateCreativeStoryDirection(templated), /natural draft|初稿|before.*record/i);

  const weaker = validPayload();
  weaker.sourceStrengthComparison.overall = 'weaker';
  assert.throws(() => validateCreativeStoryDirection(weaker), /weaker|明显更弱/i);
});

