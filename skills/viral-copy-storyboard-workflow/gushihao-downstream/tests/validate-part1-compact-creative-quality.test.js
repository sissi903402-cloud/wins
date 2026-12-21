const assert = require('node:assert/strict');
const test = require('node:test');

const {
  collectFormulaicOralRisks,
  validatePart1CompactCreativeQuality,
} = require('../scripts/validate-part1-compact-creative-quality');
const { compareTexts } = require('../scripts/compare-copy');
const { validatePart1FinalPackage } = require('../scripts/validate-part1-final-package');

const SOURCE_EVIDENCE = {
  openingRetention: '源稿直接给出反常事件',
  trackingPull: '源稿持续追踪被围部队',
  eventProgression: '源稿持续使用人物动作',
  informationRelease: '源稿逐步揭开异常原因',
  emotionalEscalation: '源稿讲述者会替观众表达惊讶',
  spokenRhythm: '源稿自然接住观众反应',
  climaxPayoff: '源稿在高潮兑现前文承诺',
  endingAftertaste: '源稿落在可见战场场面',
};
const SOURCE_TEXT = Object.values(SOURCE_EVIDENCE).join('。');

const HE_ZIZHEN_FORMULAIC_SAMPLE = `敌机俯冲下来时，能跑的人都在往隐蔽处躲，贺子珍却反过来，冲向了一副担架。担架上的伤员动不了，下一轮轰炸已经压了下来。她这一冲，最后付出了什么代价？

当时，干部休养连刚到贵州一带落脚，敌机的轰鸣声就传了过来。贺子珍已经躲到了土坎后面，可她一回头，看见那副担架还没来得及转移。她转身就冲了回去，先给伤员包扎伤口，又扶着担架往隐蔽处拖。

眼看就要靠近隐蔽处了，敌机又一次俯冲下来。炸弹就在附近炸开。贺子珍一下扑在伤员身上，用自己的身体挡住了弹片。等轰炸过去，担架上的伤员没有再受伤，她却多处负伤，倒在地上，昏迷不醒。

战友赶紧把她背上担架，又去把医生请来。医生只能先取出浅处的弹片，可扎得太深的，一时根本取不出来。前一刻，她还在救担架上的人；这会儿，躺在担架上等人抢救的，已经变成了她。

几天后，贺子珍终于醒了。她醒来先问的，不是自己的伤，而是那名伤员怎么样了。那名伤员被救下来了，可她自己的难关还没过去：队伍还得继续走，她的伤却远远没好。

队伍给她安排了担架，还留下人照顾她。可贺子珍怕拖慢大家，甚至提出把自己留在沿途百姓家里，让大部队先走。战友们不肯。大家轮流抬着她赶路，碰上太陡的山坡，担架抬不上去，就换人背着她爬。

伤势刚有一点好转，贺子珍就怎么也不肯再让大家抬了。她从担架上下来，带着还没好透的伤，一步一步跟上队伍。那场轰炸后，取不出的弹片留在了她身体里。可她自己，却没一直躺在担架上。`;

function validPayload() {
  const paragraphs = [
    '日军第106师团钻进万家岭，本想从中国军队背后穿过去。可队伍刚进山，前面的搜索部队就发现了它。',
    '消息送出去以后，前面的人咬住它不放，后续部队顺着山路往它侧后绕。第106师团再想回头，后路已经有人在抢。',
    '您想想，一支准备抄别人后路的部队，最后却先把自己的退路走丢了。山口被堵住时，真正的合围才刚刚开始。',
  ];
  const payload = {
    copyRevision: 2,
    sourceRevision: 1,
    sourceText: SOURCE_TEXT,
    copy: paragraphs.join('\n\n'),
    paragraphs,
    subjectRoute: {
      mode: 'specified_subject_replication',
      lockedSubject: '万家岭战役中的第106师团',
      automaticAttemptCount: 0,
    },
    sourceNarrativeBlueprint: {
      sourceRevision: 1,
      dimensions: Object.fromEntries(Object.entries(SOURCE_EVIDENCE).map(([key, quote]) => [key, { evidenceQuotes: [quote] }])),
    },
    rewriteCount: 1,
    unresolvedMismatches: [],
    selectedHookText: paragraphs[0],
    socialCtaRecords: [],
    part1CreativeBrief: {
      revision: 2,
      mainlinePromise: '第106师团怎样从主动穿插走进包围圈。',
      trackingCarrier: '第106师团及堵截它的中国军队',
      factBoundary: {
        directFactIds: ['fact-1', 'fact-2'],
        boundedReconstructionIds: ['recon-1'],
        forbiddenInferences: ['无依据人物原话', '决定性秘密动机'],
      },
      sourceVoiceFingerprint: {
        narratorStance: '带着惊讶和判断陪观众看局势反转。',
        verbTexture: ['钻进', '咬住', '绕到', '堵住'],
        sentenceRhythm: '叙述动作后用短句停顿，不按固定句型排列。',
        listenerRelationship: '在观众产生真实疑问时搭一句话，随后立刻回到事件。',
        emotionalCarriers: ['主动穿插反被截断后路', '队伍发现退路正在消失'],
        metaphorHandling: '比喻随场景出现，用完即走，不重复一种说法。',
        doNotCopy: ['源稿标志性比喻', '源稿人物原话', '源稿未经核实的戏剧细节'],
        evidenceQuotes: Object.values(SOURCE_EVIDENCE),
      },
      voicePlan: {
        narrativeDistance: '贴近正在行动的部队',
        narratorAttitude: '惊讶于局势反转，但不替史实下无依据结论',
        oralLanguageMethod: '用人物、动作和结果代替军事概念解释',
        audienceAddressMode: 'direct',
      },
      humanMomentEvidence: [
        { type: 'group_reaction', quote: '一支准备抄别人后路的部队，最后却先把自己的退路走丢了', basisId: 'fact-2', function: '让局势反转落到部队处境上' },
      ],
      audienceAddressEvidence: [
        { quote: '您想想', function: 'emotional_companionship', effect: '让观众停一下，感受主动穿插反被截断退路的反差' },
      ],
      hookPromise: '主动穿插为什么会变成退路被截断。',
      endingImage: '山口被堵住，合围刚刚开始。',
    },
    storyProgressionBeats: [
      { id: 'beat-1', paragraphIndex: 1, development: '部队进山后被搜索部队发现', evidenceQuote: '前面的搜索部队就发现了它' },
      { id: 'beat-2', paragraphIndex: 2, development: '前方阻击与侧后迂回同时展开', evidenceQuote: '后续部队顺着山路往它侧后绕' },
      { id: 'beat-3', paragraphIndex: 3, development: '退路被抢，合围开始形成', evidenceQuote: '山口被堵住时' },
    ],
    part1ReviewCard: {
      revision: 2,
      status: 'PASS',
      spokenStoryGate: {
        status: 'PASS',
        readAloudMode: 'one_listener',
        plainSpeechEvidenceQuotes: ['钻进万家岭', '山口被堵住时'],
        functionalSpokenLanguageEvidenceQuotes: ['本想从中国军队背后穿过去', '您想想'],
        formulaicOralRisks: [],
        sequenceCheck: {
          status: 'PASS',
          orderSummary: '进入山地后被发现，阻击与侧后迂回展开，最后退路被堵。',
          unresolvedPronouns: [],
          unresolvedTimeOrPlaceJumps: [],
          unsupportedCausalLinks: [],
          connectorOnlyRepairs: [],
        },
      },
      paragraphChecks: paragraphs.map((paragraphText, index) => ({
        paragraphIndex: index + 1,
        beatIds: [`beat-${index + 1}`],
        newDevelopment: ['被发现', '侧后迂回', '退路被堵'][index],
        concreteStoryEvidenceQuote: ['钻进万家岭', '顺着山路往它侧后绕', '山口被堵住'][index],
        listenerEffect: ['建立异常', '推进包围过程', '形成反转并留下后续问题'][index],
      })),
      teacherVoiceMatches: [],
      abstractOnlyParagraphs: [],
      repeatedFormulaMatches: [],
      socialCtaMatches: [],
      priceMatches: [],
      viralQualityComparison: {
        openingRetention: { status: 'meet_or_exceed', sourceEvidence: '源稿直接给出反常事件', copyEvidence: '日军第106师团钻进万家岭', weaknessExplanation: '未见明显弱项', appliedImprovement: '开头直接进入异常处境' },
        trackingPull: { status: 'meet_or_exceed', sourceEvidence: '源稿持续追踪被围部队', copyEvidence: '第106师团再想回头', weaknessExplanation: '未见明显弱项', appliedImprovement: '持续追踪同一部队' },
        eventProgression: { status: 'meet_or_exceed', sourceEvidence: '源稿持续使用人物动作', copyEvidence: '后续部队顺着山路往它侧后绕', weaknessExplanation: '未见明显弱项', appliedImprovement: '以行动推进局势' },
        informationRelease: { status: 'meet_or_exceed', sourceEvidence: '源稿逐步揭开异常原因', copyEvidence: '后路已经有人在抢', weaknessExplanation: '未见明显弱项', appliedImprovement: '延迟交代退路变化' },
        emotionalEscalation: { status: 'meet_or_exceed', sourceEvidence: '源稿讲述者会替观众表达惊讶', copyEvidence: '自己的退路走丢了', weaknessExplanation: '未见明显弱项', appliedImprovement: '让反转承担情绪' },
        spokenRhythm: { status: 'meet_or_exceed', sourceEvidence: '源稿自然接住观众反应', copyEvidence: '您想想', weaknessExplanation: '未见明显弱项', appliedImprovement: '用短口语接住反差' },
        climaxPayoff: { status: 'meet_or_exceed', sourceEvidence: '源稿在高潮兑现前文承诺', copyEvidence: '山口被堵住时', weaknessExplanation: '未见明显弱项', appliedImprovement: '以退路被堵兑现包围' },
        endingAftertaste: { status: 'meet_or_exceed', sourceEvidence: '源稿落在可见战场场面', copyEvidence: '真正的合围才刚刚开始', weaknessExplanation: '未见明显弱项', appliedImprovement: '用可见结果留下后续牵引' },
        overallReason: '新稿保持零背景进入、动作推进和说书关系，同时使用不同事实与表达。',
      },
    },
  };
  payload.differenceReport = {
    sourceRevision: payload.sourceRevision,
    copyRevision: payload.copyRevision,
    result: compareTexts(payload.sourceText, payload.copy),
  };
  return payload;
}

function replaceParagraph(payload, index, text, evidence) {
  payload.paragraphs[index] = text;
  payload.copy = payload.paragraphs.join('\n\n');
  payload.selectedHookText = payload.paragraphs[0];
  payload.part1ReviewCard.paragraphChecks[index].concreteStoryEvidenceQuote = evidence;
  payload.storyProgressionBeats[index].evidenceQuote = evidence;
}

function refreshDifferenceReport(payload) {
  payload.differenceReport = {
    sourceRevision: payload.sourceRevision,
    copyRevision: payload.copyRevision,
    result: compareTexts(payload.sourceText, payload.copy),
  };
}

function addEarlyEmbeddedInteraction(payload) {
  const interaction = '您要是也想看看这支部队怎样走进包围圈，就顺手点亮小红心，在评论区留下一句“记住万家岭”，咱们继续往山里走。';
  const anchor = '答案先藏在他们只带了六天给养这件事里。';
  const nextAction = '第106师团带着驮马继续钻进山里。';
  payload.paragraphs[0] = `${payload.paragraphs[0]}${anchor}${interaction}${nextAction}`;
  payload.copy = payload.paragraphs.join('\n\n');
  payload.selectedHookText = '日军第106师团钻进万家岭，本想从中国军队背后穿过去。可队伍刚进山，前面的搜索部队就发现了它。';
  payload.socialCtaRecords = [{
    mode: 'early_embedded',
    paragraphIndex: 1,
    quote: interaction,
    previousStoryAnchorQuote: anchor,
    nextStoryActionQuote: nextAction,
    actions: ['like', 'comment'],
    commentPrompt: '记住万家岭',
  }];
  payload.storyProgressionBeats[0].evidenceQuote = nextAction;
  payload.part1ReviewCard.paragraphChecks[0].concreteStoryEvidenceQuote = nextAction;
  refreshDifferenceReport(payload);
  return { interaction, anchor, nextAction };
}

test('oral risk scan flags the observed 贺子珍 draft as formulaic AI-style narration', () => {
  const paragraphs = HE_ZIZHEN_FORMULAIC_SAMPLE.split(/\n\n+/);
  const risks = collectFormulaicOralRisks(HE_ZIZHEN_FORMULAIC_SAMPLE, paragraphs);
  assert.ok(risks.length >= 3, risks.join('\n'));
  assert.ok(risks.some((risk) => /镜像|对称/.test(risk)));
  assert.ok(risks.some((risk) => /悬念|收尾/.test(risk)));
  assert.ok(risks.some((risk) => /转折词/.test(risk)));
});

test('oral risk scan allows natural speech with an occasional contrast or suspense beat', () => {
  const copy = [
    '敌机一压下来，大家都往土坎后面躲。贺子珍已经到了坎边，回头一看，那副担架还在空地上。',
    '她又跑了回去。两个人抬不动，她就先托住担架的一头，催旁边的战友搭把手。炸弹落下来的时候，人还没完全撤进去。',
    '等硝烟散开，伤员保住了，她身上却中了弹片。战友把她抬走时，她还惦记着刚才那个人。',
  ].join('\n\n');
  assert.deepEqual(collectFormulaicOralRisks(copy, copy.split(/\n\n+/)), []);
});

test('compact creative quality accepts a story-fit like-only interaction without forcing comments', () => {
  const payload = validPayload();
  const { interaction } = addEarlyEmbeddedInteraction(payload);
  const likeOnly = '您要是也想看看这支部队怎样走进包围圈，就顺手点亮小红心，咱们继续往山里走。';
  payload.paragraphs[0] = payload.paragraphs[0].replace(interaction, likeOnly);
  payload.copy = payload.paragraphs.join('\n\n');
  payload.socialCtaRecords[0].quote = likeOnly;
  payload.socialCtaRecords[0].actions = ['like'];
  delete payload.socialCtaRecords[0].commentPrompt;
  refreshDifferenceReport(payload);
  assert.equal(validatePart1CompactCreativeQuality(payload).checkedEarlyInteractions, 1);
});

test('compact creative quality accepts a concrete storyteller draft without per-sentence audit tables', () => {
  const result = validatePart1CompactCreativeQuality(validPayload());
  assert.equal(result.ok, true);
  assert.equal(result.checkedParagraphs, 3);
});

test('compact creative quality rejects teacher-style explanation in the final copy', () => {
  const payload = validPayload();
  payload.paragraphs[1] = '说到这里，您就能明白这次调兵有多重要了。';
  payload.copy = payload.paragraphs.join('\n\n');
  assert.throws(() => validatePart1CompactCreativeQuality(payload), /teacher|教师腔|解释腔/i);
});

test('compact creative quality rejects a draft that is weaker than the viral source expression', () => {
  const payload = validPayload();
  payload.part1ReviewCard.viralQualityComparison.emotionalEscalation.status = 'weaker';
  assert.throws(() => validatePart1CompactCreativeQuality(payload), /weaker|更弱/i);
});

test('compact creative quality allows story-serving audience address but rejects unregistered social CTA', () => {
  const payload = validPayload();
  assert.equal(validatePart1CompactCreativeQuality(payload).ok, true);
  payload.paragraphs[2] += ' 喜欢的话记得点赞关注。';
  payload.copy = payload.paragraphs.join('\n\n');
  assert.throws(() => validatePart1CompactCreativeQuality(payload), /social CTA|社交/i);
});

test('compact creative quality allows one source-adaptive early interaction embedded between a story clue and the next action', () => {
  const payload = validPayload();
  addEarlyEmbeddedInteraction(payload);
  const result = validatePart1CompactCreativeQuality(payload);
  assert.equal(result.ok, true);
  assert.equal(result.checkedEarlyInteractions, 1);
});

test('compact creative quality rejects a recorded interaction that appears too late', () => {
  const payload = validPayload();
  const { interaction, anchor, nextAction } = addEarlyEmbeddedInteraction(payload);
  payload.paragraphs[0] = payload.paragraphs[0].replace(`${anchor}${interaction}${nextAction}`, nextAction);
  payload.paragraphs[2] += `${anchor}${interaction}${nextAction}`;
  payload.copy = payload.paragraphs.join('\n\n');
  payload.socialCtaRecords[0].paragraphIndex = 3;
  assert.throws(() => validatePart1CompactCreativeQuality(payload), /position|too late|靠前|位置/i);
});

test('compact creative quality rejects an interaction without an immediate story action after it', () => {
  const payload = validPayload();
  const { nextAction } = addEarlyEmbeddedInteraction(payload);
  payload.paragraphs[0] = payload.paragraphs[0].replace(nextAction, '谢谢各位一直以来的支持。');
  payload.copy = payload.paragraphs.join('\n\n');
  assert.throws(() => validatePart1CompactCreativeQuality(payload), /next story action|下一件事|继续讲故事|打断/i);
});

test('compact creative quality rejects multiple interaction blocks and follow-share stacking', () => {
  const multiple = validPayload();
  addEarlyEmbeddedInteraction(multiple);
  multiple.socialCtaRecords.push({ ...multiple.socialCtaRecords[0] });
  assert.throws(() => validatePart1CompactCreativeQuality(multiple), /one|一次|一处|multiple/i);

  const stacked = validPayload();
  const { interaction } = addEarlyEmbeddedInteraction(stacked);
  const forbidden = `${interaction}再关注一下，把故事转发给朋友。`;
  stacked.paragraphs[0] = stacked.paragraphs[0].replace(interaction, forbidden);
  stacked.copy = stacked.paragraphs.join('\n\n');
  stacked.socialCtaRecords[0].quote = forbidden;
  stacked.socialCtaRecords[0].actions = ['like', 'comment', 'follow', 'share'];
  assert.throws(() => validatePart1CompactCreativeQuality(stacked), /follow|share|关注|转发|two actions|两个动作/i);
});

test('compact creative quality rejects repeated symmetrical sentence machinery', () => {
  const payload = validPayload();
  replaceParagraph(payload, 0, '不是第106师团发现了中国军队，而是搜索部队先发现了它。', '搜索部队先发现了它');
  replaceParagraph(payload, 1, '不是它堵住了别人的路，而是后续部队先绕到了它的侧后。', '后续部队先绕到了它的侧后');
  replaceParagraph(payload, 2, '不是它完成了穿插，而是自己的退路先被堵住了。', '自己的退路先被堵住了');
  assert.throws(() => validatePart1CompactCreativeQuality(payload), /formula|句式|整齐|对称/i);
});

test('compact creative quality rejects a paragraph made only of abstract operational summary', () => {
  const payload = validPayload();
  replaceParagraph(payload, 1, '相关部队完成部署，整体局势发生变化，战略压力进一步形成。', '整体局势发生变化');
  assert.throws(() => validatePart1CompactCreativeQuality(payload), /abstract|抽象|战史|汇报/i);
});

test('compact creative quality rejects near-synonym teaching imperatives', () => {
  const payload = validPayload();
  replaceParagraph(payload, 0, '您先记下六天给养。第106师团随后钻进了万家岭。', '钻进了万家岭');
  assert.throws(() => validatePart1CompactCreativeQuality(payload), /teacher|教师腔|解释腔/i);
});

test('compact creative quality requires a fact-bounded human moment', () => {
  const payload = validPayload();
  payload.part1CreativeBrief.humanMomentEvidence = [];
  assert.throws(() => validatePart1CompactCreativeQuality(payload), /human moment|人物时刻|人物反应/i);
});

test('compact creative quality requires source and copy evidence for every strength comparison', () => {
  const payload = validPayload();
  payload.part1ReviewCard.viralQualityComparison.emotionalEscalation.copyEvidence = '';
  assert.throws(() => validatePart1CompactCreativeQuality(payload), /viralQualityComparison|evidence|证据/i);
});

test('compact creative quality rejects self-reported source evidence and missing route-bound records', () => {
  const missingBlueprint = validPayload();
  delete missingBlueprint.sourceNarrativeBlueprint;
  assert.throws(() => validatePart1CompactCreativeQuality(missingBlueprint), /sourceNarrativeBlueprint|blueprint/i);

  const fabricatedSource = validPayload();
  fabricatedSource.sourceText = '这里没有登记的原稿证据。';
  assert.throws(() => validatePart1CompactCreativeQuality(fabricatedSource), /sourceEvidence|source text|原稿/i);

  const missingRoute = validPayload();
  delete missingRoute.subjectRoute;
  assert.throws(() => validatePart1CompactCreativeQuality(missingRoute), /subjectRoute|route/i);
});

test('compact creative quality requires bounded rewrites and no unresolved weaker gaps', () => {
  const tooManyRewrites = validPayload();
  tooManyRewrites.rewriteCount = 3;
  assert.throws(() => validatePart1CompactCreativeQuality(tooManyRewrites), /rewriteCount|two|两轮/i);

  const unresolved = validPayload();
  unresolved.unresolvedMismatches = ['endingAftertaste remains weaker'];
  assert.throws(() => validatePart1CompactCreativeQuality(unresolved), /unresolvedMismatches|weaker|差距/i);

});

test('final package gate requires a fresh revision-bound difference report', () => {
  const valid = validPayload();
  assert.equal(validatePart1FinalPackage(valid).ok, true);

  const staleRevision = validPayload();
  staleRevision.differenceReport.copyRevision = 1;
  assert.throws(() => validatePart1FinalPackage(staleRevision), /differenceReport|revision|差异/i);

  const fabricatedMetrics = validPayload();
  fabricatedMetrics.differenceReport.result.difference = 100;
  assert.throws(() => validatePart1FinalPackage(fabricatedMetrics), /freshly generated|current|当前/i);
});

test('compact creative quality requires a passing spoken-story and sequence gate', () => {
  const missing = validPayload();
  delete missing.part1ReviewCard.spokenStoryGate;
  assert.throws(() => validatePart1CompactCreativeQuality(missing), /spokenStoryGate|口语|顺序/i);

  const unresolved = validPayload();
  unresolved.part1ReviewCard.spokenStoryGate.sequenceCheck.unresolvedPronouns = ['它可能指第106师团，也可能指搜索部队'];
  assert.throws(() => validatePart1CompactCreativeQuality(unresolved), /unresolvedPronouns|指代|顺序/i);
});

test('spoken-story gate requires final-copy evidence instead of a self-reported PASS', () => {
  const payload = validPayload();
  payload.part1ReviewCard.spokenStoryGate.plainSpeechEvidenceQuotes = ['正文里不存在的口语证据'];
  assert.throws(() => validatePart1CompactCreativeQuality(payload), /evidence|证据|copy/i);
});

test('compact creative quality rejects a token human action that launders an abstract formulaic report', () => {
  const payload = validPayload();
  replaceParagraph(payload, 1, '您看，前面负责牵制，侧面负责推进，身后负责联络。一个盯住圈里，一个挡住圈外。各部根据部署完成战略推进，区域联络、整体局势和战术态势随之形成，老兵抬头看见山口。', '老兵抬头看见山口');
  payload.part1CreativeBrief.voicePlan.audienceAddressMode = 'implicit';
  payload.part1CreativeBrief.audienceAddressEvidence = [];
  payload.part1CreativeBrief.humanMomentEvidence = [{ type: 'group_reaction', quote: '老兵抬头看见山口', basisId: 'fact-2', function: '冒充人物反应' }];
  payload.part1ReviewCard.viralQualityComparison.eventProgression.copyEvidence = '老兵抬头看见山口';
  payload.part1ReviewCard.viralQualityComparison.trackingPull.copyEvidence = '前面负责牵制';
  assert.throws(() => validatePart1CompactCreativeQuality(payload), /formula|抽象|audience|听众|人物时刻/i);
});

