const assert = require('node:assert/strict');
const test = require('node:test');

const { validateStoryVisualQuality } = require('../scripts/validate-story-visual-quality');

function validPayload() {
  const prompts = [
    {
      number: '01',
      imagePrompt: '雪夜山口，唯一的红色信号灯刚刚熄灭，三名战士猛然回头，远处黑影正在逼近。',
      hasPeople: true,
      isEmptyShot: false,
      storyEvent: '信号灯异常熄灭',
      actionOrChange: '战士回头确认异常',
      narrativeFunction: '制造尚未解答的危险悬念',
      newInformation: '远处黑影逼近',
      evidenceQuotes: ['信号灯刚刚熄灭', '三名战士猛然回头'],
      openingRole: 'suspense_or_anomaly',
      characterIds: ['C1', 'C2'],
      primaryCharacterId: null,
      visualProgressionIds: ['B1'],
    },
    {
      number: '02',
      imagePrompt: '领头战士压低身体冲进风雪，另外两人紧随其后，山路上留下急促脚印。',
      hasPeople: true,
      isEmptyShot: false,
      storyEvent: '三人进入风雪',
      actionOrChange: '领头战士带队前进',
      narrativeFunction: '让人物对异常作出行动',
      newInformation: '他们选择向山上推进',
      evidenceQuotes: ['冲进风雪', '紧随其后'],
      openingRole: 'character_action',
      characterIds: ['C1'],
      primaryCharacterId: 'C1',
      visualProgressionIds: ['B2'],
    },
    {
      number: '03',
      imagePrompt: '炮火突然落在三人身后的窄路，岩石崩裂封住退路，领头战士把名单塞进衣襟。',
      hasPeople: true,
      isEmptyShot: false,
      storyEvent: '退路被炮火截断',
      actionOrChange: '领头战士保护名单',
      narrativeFunction: '暴露冲突并升级危险',
      newInformation: '名单是必须送出的关键物件',
      evidenceQuotes: ['封住退路', '把名单塞进衣襟'],
      openingRole: 'key_object_or_clue',
      characterIds: ['C1'],
      primaryCharacterId: null,
      visualProgressionIds: ['B3'],
    },
    {
      number: '04',
      imagePrompt: '天色将亮，山下接应者接过湿透的名单，两名归来的战士沉默望向空着的位置。',
      hasPeople: true,
      isEmptyShot: false,
      storyEvent: '名单送达但一人未归',
      actionOrChange: '接应者接过名单',
      narrativeFunction: '兑现任务并留下人物命运悬念',
      newInformation: '只有两个人回来',
      evidenceQuotes: ['接过湿透的名单', '空着的位置'],
      openingRole: 'continuation',
      characterIds: ['C1'],
      primaryCharacterId: null,
      visualProgressionIds: [],
    },
  ];

  prompts.forEach((prompt, index) => {
    Object.assign(prompt, {
      segmentType: 'story',
      storyContinuityAnchor: '保持在当前故事现场并承接上一镜的动作或结果',
      narrativeUnitId: `U${String(index + 1).padStart(2, '0')}`,
      narrativeTask: index === 3 ? 'emotion' : index === 0 ? 'situation' : 'evidence',
      frozenMoment: prompt.storyEvent,
      visibleEvidence: [prompt.evidenceQuotes[0]],
      primaryVisibleChange: prompt.actionOrChange,
      visualType: index === 3 ? 'emotion_reaction' : 'character_action',
      inferredDetails: [],
    });
  });

  const coreCharacters = [
    { id: 'C1', status: 'established', establishmentKind: 'independent_action', establishmentShotNumber: '02' },
    { id: 'C2', status: 'joint_event_exempt' },
  ];

  return {
    storyHasSubjectOrGroup: true,
    prompts,
    coreCharacters,
    storyProgressionBeatIds: prompts.map((prompt) => `P${prompt.number}`),
    narrativeUnitDecisions: prompts.map((prompt) => ({
      id: prompt.narrativeUnitId,
      shotNumber: prompt.number,
      newInformation: prompt.newInformation,
      storyProgressionBeatId: `P${prompt.number}`,
      progressionBindingMode: 'direct',
    })),
    continuityCard: {
      characters: coreCharacters.map((character) => ({ id: character.id, stages: ['当前事件阶段'] })),
      overallLook: '黑白历史纪实，高反差胶片质感',
    },
    visualProgressionDecisions: [
      { id: 'B1', progressionType: 'action', carrierIds: ['C1', 'C2'], actorIds: ['C1', 'C2'], kind: 'joint', shotNumber: '01' },
      { id: 'B2', progressionType: 'action', carrierIds: ['C1'], actorIds: ['C1'], kind: 'independent', shotNumber: '02' },
      { id: 'B3', progressionType: 'action', carrierIds: ['C1'], actorIds: ['C1'], kind: 'independent', shotNumber: '03' },
    ],
    visualOpeningPlan: {
      status: 'PASS',
      fixedThreeShotFormulaApplied: false,
      trackingPromise: '信号灯熄灭后，名单能否送出去',
      openingShots: prompts.slice(0, 3).map((prompt, index) => ({
        shotNumber: prompt.number,
        role: prompt.openingRole,
        progressionType: ['situation', 'action', 'clue'][index],
        newInformation: prompt.newInformation,
        continuesSamePromise: true,
      })),
    },
    firstFrameSelection: {
      candidates: [
        { id: 'A', concept: '熄灭的信号灯', stopPower: 5, conflict: 4, suspense: 5, copyRelevance: 5, downstreamDifference: 4 },
        { id: 'B', concept: '雪地脚印', stopPower: 3, conflict: 2, suspense: 3, copyRelevance: 4, downstreamDifference: 3 },
        { id: 'C', concept: '湿透的名单', stopPower: 4, conflict: 3, suspense: 4, copyRelevance: 5, downstreamDifference: 4 },
      ],
      winnerId: 'A',
      unresolvedQuestion: '信号灯为什么会在敌人逼近时突然熄灭？',
    },
    densityDecisions: [
      {
        sourceUnit: '山口异常、人物行动、退路被截断',
        richness: 'high',
        visualBeats: ['信号灯熄灭', '冲入风雪', '炮火封路'],
        shotNumbers: ['01', '02', '03'],
        rationale: '包含异常、连续行动与危险升级，需要拆为三个独立故事节点。',
      },
      {
        sourceUnit: '名单送达与缺席结果',
        richness: 'low',
        visualBeats: ['名单送达但一人未归'],
        shotNumbers: ['04'],
        rationale: '单一结果用一个镜头集中兑现，避免机械拆镜。',
      },
    ],
    visualLanguageBible: {
      dominantComposition: '人物被狭窄山路和层叠山脊挤压，构图始终交代人和地形的力量关系',
      subjectEnvironmentScale: '开头环境压过人物，中段人物在阻碍中变大，结果镜重新让环境显出代价',
      spaceProgression: ['山口仍可通行', '窄路被炮火截断', '山下接应点只回来两人'],
      actionDirection: '前三镜由画面左下向右上推进，退路被封后改为回望和下撤',
      colorArc: [
        { stage: '异常出现', visualState: '黑灰与退色军绿为主，红色只留在信号灯', narrativeReason: '让异常先集中在唯一信号上' },
        { stage: '冲突升级', visualState: '土黄岩屑压入黑灰，暗红落在炮火截断处', narrativeReason: '让颜色跟着退路被截断而加重' },
      ],
      lightArc: [
        { stage: '雪夜', visualState: '低照度侧逆光', narrativeReason: '保留看不清远处黑影的悬念' },
        { stage: '天将亮', visualState: '冷灰晨光照出空位', narrativeReason: '让任务完成和人员缺席同时被看见' },
      ],
      textureNarrativeUse: '危险处增加粗重刀痕和套印错位，结果处减少纹理让空位更清楚',
      ensembleHierarchy: '领头者承担方向决定，另外两人用跟随、回望和缺席结果形成层级',
      keyObjectStates: ['信号灯由亮到灭', '名单由贴身保护到湿透后交出'],
      metaphorGrounding: '不画抽象口袋，用山口、窄路和封死的退路表现被困',
      clicheBans: ['满屏大红口号', '人物排队正面站立', '统一滤镜覆盖所有阶段'],
      visualHandoffs: [
        { fromShot: '01', toShot: '02', type: 'gaze', bridge: '三人回望黑影的视线接到领头者转身冲入风雪' },
        { fromShot: '02', toShot: '03', type: 'result', bridge: '上坡留下的脚印接到身后退路被炮火截断' },
        { fromShot: '03', toShot: '04', type: 'object', bridge: '塞进衣襟的名单接到山下被接应者接住' },
      ],
      memorySetPieces: [
        { shotNumbers: ['01', '03'], narrativeReason: '信号熄灭和退路被截是两次不可逆变化', uniqueVisualRelation: '唯一红点熄灭，对应身后窄路被封死' },
      ],
    },
    silentRetellCheck: {
      status: 'PASS',
      subject: '三名战士护送名单穿过雪夜山路',
      turningPoint: '炮火封死退路，只能继续向前',
      result: '名单送到，但画面里只回来两人',
    },
  };
}

function tenShotPayload() {
  const payload = validPayload();
  for (let index = 5; index <= 10; index += 1) {
    const number = String(index).padStart(2, '0');
    payload.prompts.push({
      number,
      imagePrompt: `第${index}个故事节点，主人公带领战友继续行动，新的线索${index}已经显现。`,
      hasPeople: true,
      isEmptyShot: false,
      storyEvent: `第${index}个故事节点`,
      actionOrChange: '主人公带领战友继续行动',
      narrativeFunction: '继续推进人物故事',
      newInformation: `新的线索${index}已经显现`,
      evidenceQuotes: [`第${index}个故事节点`, `新的线索${index}已经显现`],
      openingRole: 'continuation',
      characterIds: [],
      primaryCharacterId: null,
      visualProgressionIds: [],
      narrativeUnitId: `U${number}`,
      narrativeTask: 'evidence',
      frozenMoment: `第${index}个故事节点`,
      visibleEvidence: [`第${index}个故事节点`],
      primaryVisibleChange: '主人公带领战友继续行动',
      visualType: 'character_action',
      inferredDetails: [],
    });
    payload.narrativeUnitDecisions.push({
      id: `U${number}`,
      shotNumber: number,
      newInformation: `新的线索${index}已经显现`,
      storyProgressionBeatId: `P${number}`,
      progressionBindingMode: 'direct',
    });
    payload.storyProgressionBeatIds.push(`P${number}`);
    payload.densityDecisions.push({
      sourceUnit: `第${index}个故事节点`,
      richness: 'low',
      visualBeats: [`第${index}个故事节点`],
      shotNumbers: [number],
      rationale: '单一人物行动节点使用一个镜头。',
    });
    payload.visualLanguageBible.visualHandoffs.push({
      fromShot: String(index - 1).padStart(2, '0'),
      toShot: number,
      type: 'result',
      bridge: `上一节点的结果接到第${index}个故事节点的新变化`,
    });
  }
  return payload;
}

test('accepts a story-driven visual plan with a selected suspense opening and richness-based density', () => {
  const result = validateStoryVisualQuality(validPayload());
  assert.deepEqual(result, {
    ok: true,
    checkedPrompts: 4,
    emptyShots: 0,
    openingWinnerId: 'A',
    openingRoles: ['suspense_or_anomaly', 'character_action', 'key_object_or_clue'],
    densityUnits: 2,
    checkedNarrativeUnits: 4,
    continuityCharacters: 2,
    checkedCoreCharacters: 2,
    checkedVisualProgressions: 3,
  });
});

test('rejects unknown character and visual-progression ids in prompts', () => {
  const unknownCharacter = validPayload();
  unknownCharacter.prompts[0].characterIds = ['C9'];
  assert.throws(() => validateStoryVisualQuality(unknownCharacter), /unknown core character C9/);

  const unknownBeat = validPayload();
  unknownBeat.prompts[0].visualProgressionIds = ['B9'];
  assert.throws(() => validateStoryVisualQuality(unknownBeat), /unknown visual progression B9/);
});

test('requires every visual progression to be fulfilled by its assigned prompt', () => {
  const wrongShot = validPayload();
  wrongShot.prompts[0].visualProgressionIds = [];
  wrongShot.prompts[2].visualProgressionIds.push('B1');
  assert.throws(() => validateStoryVisualQuality(wrongShot), /visual progression B1 must be fulfilled by shot 01/);

  const missingActor = validPayload();
  missingActor.prompts[0].characterIds = ['C1'];
  assert.throws(() => validateStoryVisualQuality(missingActor), /visual progression B1 character C2 must appear in shot 01/);
});

test('requires an establishment shot to have exactly the intended primary character', () => {
  const missingPrimary = validPayload();
  missingPrimary.prompts[1].primaryCharacterId = null;
  assert.throws(() => validateStoryVisualQuality(missingPrimary), /character C1 must be the primary character in establishment shot 02/);

  const wrongPrimary = validPayload();
  wrongPrimary.prompts[1].characterIds.push('C2');
  wrongPrimary.prompts[1].primaryCharacterId = 'C2';
  assert.throws(() => validateStoryVisualQuality(wrongPrimary), /character C1 must be the primary character in establishment shot 02/);
});

test('keeps grounded joint actions and joint-event exemptions valid in Part 3', () => {
  const result = validateStoryVisualQuality(validPayload());
  assert.equal(result.ok, true);
  assert.equal(result.checkedCoreCharacters, 2);
  assert.equal(result.checkedVisualProgressions, 3);
});

test('rejects any invalid empty shot instead of treating a pretty atmosphere image as story progress', () => {
  const payload = validPayload();
  payload.prompts[3].isEmptyShot = true;
  assert.throws(() => validateStoryVisualQuality(payload), /shot 04 must not be an empty shot/);
});

test('rejects an opening shot that does not match the current visual opening plan', () => {
  const payload = validPayload();
  payload.prompts[1].openingRole = 'continuation';
  assert.throws(() => validateStoryVisualQuality(payload), /shot 02 openingRole must match visualOpeningPlan/);
});

test('accepts a material-driven visual opening plan instead of forcing suspense action danger order', () => {
  const payload = validPayload();
  payload.visualOpeningPlan = {
    status: 'PASS',
    fixedThreeShotFormulaApplied: false,
    trackingPromise: '那份名单为什么只换回两个人',
    openingShots: [
      { shotNumber: '01', role: 'consequence_or_reversal', progressionType: 'result', newInformation: payload.prompts[0].newInformation, continuesSamePromise: true },
      { shotNumber: '02', role: 'character_reaction', progressionType: 'character_reaction', newInformation: payload.prompts[1].newInformation, continuesSamePromise: true },
      { shotNumber: '03', role: 'key_object_or_clue', progressionType: 'clue', newInformation: payload.prompts[2].newInformation, continuesSamePromise: true },
    ],
  };
  payload.prompts[0].openingRole = 'consequence_or_reversal';
  payload.prompts[1].openingRole = 'character_reaction';
  payload.prompts[2].openingRole = 'key_object_or_clue';

  assert.equal(validateStoryVisualQuality(payload).ok, true);
});

test('rejects a fixed three-shot opening formula even when the three prompts are otherwise valid', () => {
  const payload = validPayload();
  payload.visualOpeningPlan.fixedThreeShotFormulaApplied = true;
  assert.throws(
    () => validateStoryVisualQuality(payload),
    /visualOpeningPlan\.fixedThreeShotFormulaApplied must be false/,
  );
});

test('rejects the legacy action-only decision field in Part 3', () => {
  const payload = validPayload();
  payload.actionBeatDecisions = payload.visualProgressionDecisions;
  delete payload.visualProgressionDecisions;
  assert.throws(
    () => validateStoryVisualQuality(payload),
    /legacy actionBeatDecisions are not allowed/,
  );
});

test('requires the first frame to show a person or group whenever the story has a subject or ensemble', () => {
  const payload = validPayload();
  payload.prompts[0].hasPeople = false;
  assert.throws(
    () => validateStoryVisualQuality(payload),
    /shot 01 must show a person or group because the story has a subject or ensemble/,
  );
});

test('allows a people-free first frame only when the story has no subject or ensemble', () => {
  const payload = validPayload();
  payload.storyHasSubjectOrGroup = false;
  payload.prompts[0].hasPeople = false;
  const result = validateStoryVisualQuality(payload);
  assert.equal(result.ok, true);
});

test('limits people-free shots to at most twenty percent in a story with a subject or ensemble', () => {
  const payload = tenShotPayload();
  for (const index of [3, 5, 7]) payload.prompts[index].hasPeople = false;
  assert.throws(
    () => validateStoryVisualQuality(payload),
    /people-free shots must not exceed 20% when the story has a subject or ensemble/,
  );
});

test('rejects consecutive people-free shots in a story with a subject or ensemble', () => {
  const payload = tenShotPayload();
  payload.prompts[3].hasPeople = false;
  payload.prompts[4].hasPeople = false;
  assert.throws(
    () => validateStoryVisualQuality(payload),
    /people-free shots must not be consecutive when the story has a subject or ensemble/,
  );
});

test('accepts two separated people-free shots among ten when both remain narrative shots', () => {
  const payload = tenShotPayload();
  payload.prompts[3].hasPeople = false;
  payload.prompts[7].hasPeople = false;
  const result = validateStoryVisualQuality(payload);
  assert.equal(result.ok, true);
});

test('rejects prompt evidence and density coverage that are not grounded in the actual plan', () => {
  const ungrounded = validPayload();
  ungrounded.prompts[0].evidenceQuotes = ['画面中不存在的动作'];
  assert.throws(() => validateStoryVisualQuality(ungrounded), /shot 01 evidence quote must appear in imagePrompt/);

  const duplicateCoverage = validPayload();
  duplicateCoverage.densityDecisions[1].richness = 'medium';
  duplicateCoverage.densityDecisions[1].visualBeats = ['炮火封路', '名单送达但一人未归'];
  duplicateCoverage.densityDecisions[1].shotNumbers = ['03', '04'];
  assert.throws(() => validateStoryVisualQuality(duplicateCoverage), /shot 03 must be covered by exactly one density decision/);
});

test('rejects fake richness labels that do not match the number of distinct visual beats', () => {
  const payload = validPayload();
  payload.densityDecisions[0].visualBeats = ['同一个动作'];
  assert.throws(() => validateStoryVisualQuality(payload), /high-richness density unit 1 must contain at least 2 distinct visual beats/);
});

test('requires every prompt to consume one narrative unit exactly once', () => {
  const missing = validPayload();
  delete missing.prompts[1].narrativeUnitId;
  assert.throws(() => validateStoryVisualQuality(missing), /narrativeUnitId must be non-empty/);

  const duplicate = validPayload();
  duplicate.prompts[1].narrativeUnitId = duplicate.prompts[0].narrativeUnitId;
  assert.throws(() => validateStoryVisualQuality(duplicate), /narrative unit U01 must be used by shot 01/);
});

test('requires visible evidence to appear in the static image prompt', () => {
  const payload = validPayload();
  payload.prompts[1].visibleEvidence = ['画面里没有落实的证据'];
  assert.throws(() => validateStoryVisualQuality(payload), /visible evidence must appear in imagePrompt/);
});

test('rejects repeated frozen moments and video camera-motion instructions', () => {
  const repeated = validPayload();
  repeated.prompts[1].frozenMoment = repeated.prompts[0].frozenMoment;
  assert.throws(() => validateStoryVisualQuality(repeated), /must not repeat the previous frozenMoment/);

  const moving = validPayload();
  moving.prompts[1].imagePrompt += '，镜头缓慢推进并环绕人物。';
  assert.throws(() => validateStoryVisualQuality(moving), /static imagePrompt must not contain video camera movement/);
});

test('requires a continuity entry for every visible core character', () => {
  const payload = validPayload();
  payload.continuityCard.characters = payload.continuityCard.characters.filter((item) => item.id !== 'C2');
  assert.throws(() => validateStoryVisualQuality(payload), /continuityCard is missing core character C2/);
});

test('accepts a grounded prop detail with one state change and a low-risk inferred detail', () => {
  const payload = validPayload();
  const prompt = payload.prompts[3];
  prompt.visualType = 'prop_detail';
  prompt.primaryVisibleChange = '湿透的名单被接应者接住';
  prompt.inferredDetails = [{ detail: '纸张边缘被雨水浸软', basis: '名单已经湿透', affectsKeyFact: false }];
  assert.equal(validateStoryVisualQuality(payload).ok, true);
});

test('rejects an interaction shot that leaves the story and turns into platform UI', () => {
  const payload = validPayload();
  payload.prompts[1].segmentType = 'interaction';
  payload.prompts[1].storyContinuityAnchor = '仍在雪夜山路上，由战士回望的动作承接观众参与';
  payload.prompts[1].imagePrompt += '，画面浮出点赞按钮、评论框和手机界面。';
  assert.throws(
    () => validateStoryVisualQuality(payload),
    /interaction shot 02 must remain inside the story world/,
  );
});

test('requires a project-level visual language bible and a silent retell result', () => {
  const missingBible = validPayload();
  delete missingBible.visualLanguageBible;
  assert.throws(() => validateStoryVisualQuality(missingBible), /visualLanguageBible must be an object/);

  const failedSilentRetell = validPayload();
  failedSilentRetell.silentRetellCheck.status = 'FAIL';
  assert.throws(() => validateStoryVisualQuality(failedSilentRetell), /silentRetellCheck must be PASS/);
});

test('rejects a fabricated book cover and requires the book segment to return to the story', () => {
  const fakeCover = validPayload();
  fakeCover.prompts[0].segmentType = 'book_gap';
  fakeCover.prompts[1].segmentType = 'book_reading';
  fakeCover.prompts[1].bookVisualMode = 'generic_reading';
  fakeCover.prompts[2].segmentType = 'book_product';
  fakeCover.prompts[2].bookVisualMode = 'generic_reading';
  fakeCover.prompts[2].imagePrompt += '，桌上摆着模型虚构的完整书封和商品包装。';
  fakeCover.prompts[3].segmentType = 'story_return';
  assert.throws(
    () => validateStoryVisualQuality(fakeCover),
    /book shot 03 must not fabricate a cover title or package/,
  );

  const noReturn = validPayload();
  noReturn.prompts[0].segmentType = 'book_gap';
  noReturn.prompts[1].segmentType = 'book_reading';
  noReturn.prompts[1].bookVisualMode = 'generic_reading';
  assert.throws(
    () => validateStoryVisualQuality(noReturn),
    /book visual arc must return to the story after the reading scene/,
  );
});
