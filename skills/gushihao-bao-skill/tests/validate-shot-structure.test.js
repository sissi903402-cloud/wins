const assert = require('node:assert/strict');
const test = require('node:test');

const { validateShotStructure } = require('../scripts/validate-shot-structure');

function validPayload() {
  const shots = [
    { number: 1, title: '林远拆信', narration: '林远拆开密信，发现新的联络暗号。' },
    { number: 2, title: '共同研究地图', narration: '周岚与林远共同研究地图，确认撤离路线。' },
    { number: 3, title: '周岚关门', narration: '周岚独自关上房门，挡住门外的脚步声。' },
    { number: 4, title: '林远拿起电报', narration: '林远抬手拿起桌上的电报，准备核对暗号。' },
  ];
  return {
    source: shots.map((shot) => shot.narration).join(''),
    shots,
    coreCharacters: [
      {
        id: 'C1',
        name: '林远',
        role: 'lead',
        importanceEvidence: ['林远拆开密信', '林远抬手拿起桌上的电报'],
        firstMentionQuote: '林远拆开密信',
        status: 'established',
        establishmentKind: 'independent_action',
        establishmentShotNumber: '01',
        establishmentEvidenceQuote: '林远拆开密信',
      },
      {
        id: 'C2',
        name: '周岚',
        role: 'major_supporting',
        importanceEvidence: ['周岚与林远共同研究地图', '周岚独自关上房门'],
        firstMentionQuote: '周岚与林远共同研究地图',
        status: 'established',
        establishmentKind: 'independent_action',
        establishmentShotNumber: '03',
        establishmentEvidenceQuote: '周岚独自关上房门',
      },
    ],
    visualProgressionDecisions: [
      {
        id: 'B1',
        progressionType: 'action',
        sourceQuote: '林远拆开密信',
        carrierIds: ['C1'],
        actorIds: ['C1'],
        action: '拆开密信',
        target: '密信',
        obstacle: '密信内容尚未确认',
        visibleResult: '密信被展开',
        stateChange: '发现新的联络暗号',
        visualChange: '封住的密信被拆开并露出暗号',
        beforeState: '密信内容未知',
        afterState: '新的联络暗号出现',
        mainlineContribution: '让人物获得下一步需要核对的信息',
        kind: 'independent',
        shotNumber: '01',
      },
      {
        id: 'B2',
        progressionType: 'action',
        sourceQuote: '周岚与林远共同研究地图',
        carrierIds: ['C2', 'C1'],
        actorIds: ['C2', 'C1'],
        action: '共同研究地图',
        target: '地图',
        obstacle: '撤离路线尚未确定',
        visibleResult: '撤离路线被确认',
        stateChange: '两人形成共同决定',
        visualChange: '两人从查看地图变成指向同一条撤离线',
        beforeState: '撤离路线没有结论',
        afterState: '两人确认同一条撤离路线',
        mainlineContribution: '把暗号信息推进成具体撤离决定',
        kind: 'joint',
        shotNumber: '02',
      },
      {
        id: 'B3',
        progressionType: 'action',
        sourceQuote: '周岚独自关上房门',
        carrierIds: ['C2'],
        actorIds: ['C2'],
        action: '关上房门',
        target: '房门',
        obstacle: '门外脚步声正在靠近',
        visibleResult: '房门关闭',
        stateChange: '门外脚步声被阻隔',
        visualChange: '敞开的房门被周岚关上',
        beforeState: '门外脚步可以直接逼近屋内',
        afterState: '房门关闭形成短暂阻隔',
        mainlineContribution: '让撤离准备进入受威胁状态',
        kind: 'independent',
        shotNumber: '03',
      },
      {
        id: 'B4',
        progressionType: 'action',
        sourceQuote: '林远抬手拿起桌上的电报',
        carrierIds: ['C1'],
        actorIds: ['C1'],
        action: '抬手并拿起电报',
        target: '电报',
        obstacle: '暗号仍需与电报核对',
        visibleResult: '电报被拿到手中',
        stateChange: '开始准备核对暗号',
        visualChange: '桌上的电报被拿到林远手里',
        beforeState: '暗号与电报尚未核对',
        afterState: '林远开始核对暗号',
        mainlineContribution: '继续推进撤离信息的确认',
        kind: 'micro_chain',
        shotNumber: '04',
      },
    ],
  };
}

test('accepts clue and relationship visual progress without inventing action targets or obstacles', () => {
  const shots = [
    { number: 1, title: '发现车票', narration: '母亲在旧相册夹层里发现一张没有寄出的车票。' },
    { number: 2, title: '误解松动', narration: '儿子看清背面的日期，母亲终于知道他当年不是故意离开。' },
  ];
  const payload = {
    source: shots.map((shot) => shot.narration).join(''),
    shots,
    coreCharacters: [
      { id: 'C1', name: '母亲', role: 'lead', importanceEvidence: ['母亲在旧相册夹层里发现'], firstMentionQuote: '母亲在旧相册夹层里发现', status: 'established', establishmentKind: 'identity', establishmentShotNumber: '01', establishmentEvidenceQuote: '母亲在旧相册夹层里发现' },
      { id: 'C2', name: '儿子', role: 'major_supporting', importanceEvidence: ['儿子看清背面的日期'], firstMentionQuote: '儿子看清背面的日期', status: 'established', establishmentKind: 'identity', establishmentShotNumber: '02', establishmentEvidenceQuote: '儿子看清背面的日期' },
    ],
    visualProgressionDecisions: [
      { id: 'V1', progressionType: 'clue', sourceQuote: '发现一张没有寄出的车票', carrierIds: ['C1'], shotNumber: '01', visualChange: '旧相册夹层里露出未寄出的车票', beforeState: '误解没有具体证据可以追查', afterState: '出现能够追查当年离开的物件', mainlineContribution: '把多年误解推进到第一件具体线索' },
      { id: 'V2', progressionType: 'relationship', sourceQuote: '母亲终于知道他当年不是故意离开', carrierIds: ['C1', 'C2'], shotNumber: '02', visualChange: '母亲看完日期后放下原来的责怪', beforeState: '母亲仍认为儿子故意离开', afterState: '母亲确认当年的离开另有原因', mainlineContribution: '让母子关系因证据发生实质变化' },
    ],
  };

  assert.deepEqual(validateShotStructure(payload), {
    ok: true,
    checkedCoreCharacters: 2,
    checkedVisualProgressions: 2,
    establishedCharacters: 2,
    exemptCharacters: 0,
  });
});

test('requires a concrete visual tracking carrier for an ensemble story without named core characters', () => {
  const shots = [
    { number: 1, title: '队伍进山', narration: '一支队伍沿着狭窄山路向前推进。' },
    { number: 2, title: '退路被截', narration: '山口被封，队伍转身寻找另一条路。' },
  ];
  const payload = {
    source: shots.map((shot) => shot.narration).join(''),
    shots,
    storyHasSubjectOrGroup: true,
    coreCharacters: [],
    visualTrackingCarriers: [
      {
        id: 'T1', carrierType: 'group', label: '沿山路推进的队伍',
        sourceQuotes: ['一支队伍', '队伍转身'], relatedCharacterIds: [], firstShotNumber: '01',
        continuityFunction: '用队伍位置和行进方向串起受阻与改道',
        initialState: '队伍沿狭窄山路向前', turningState: '山口被封后停住', resultState: '队伍转身寻找另一条路',
      },
    ],
    visualProgressionDecisions: [
      {
        id: 'V1', progressionType: 'situation', sourceQuote: '山口被封', carrierIds: [],
        trackingCarrierIds: ['T1'], shotNumber: '02', visualChange: '前方山口从可通行变成被封堵',
        beforeState: '队伍沿山路向前', afterState: '队伍停下并转身改道',
        mainlineContribution: '把行进主线推进到受阻后的选择',
      },
    ],
  };

  assert.equal(validateShotStructure(payload).checkedVisualTrackingCarriers, 1);
  payload.visualTrackingCarriers = [];
  assert.throws(
    () => validateShotStructure(payload),
    /story with a subject or ensemble must have at least one visual tracking carrier/,
  );
});

test('accepts later character establishment, one joint action, and one micro-action chain', () => {
  assert.deepEqual(validateShotStructure(validPayload()), {
    ok: true,
    checkedCoreCharacters: 2,
    checkedVisualProgressions: 4,
    establishedCharacters: 2,
    exemptCharacters: 0,
  });
});

test('keeps obstacle mandatory for action progressions only', () => {
  const payload = validPayload();
  delete payload.visualProgressionDecisions[0].obstacle;
  assert.throws(
    () => validateShotStructure(payload),
    /action progression B1 obstacle must be non-empty/,
  );
});

test('rejects the legacy action-only decision field', () => {
  const payload = validPayload();
  payload.actionBeatDecisions = payload.visualProgressionDecisions;
  delete payload.visualProgressionDecisions;
  assert.throws(
    () => validateShotStructure(payload),
    /legacy actionBeatDecisions are not allowed/,
  );
});

test('rejects two distinct visual progressions assigned to the same shot', () => {
  const payload = validPayload();
  payload.visualProgressionDecisions[2].shotNumber = '02';
  payload.visualProgressionDecisions[2].sourceQuote = '确认撤离路线';
  payload.visualProgressionDecisions[2].action = '确认路线';
  payload.visualProgressionDecisions[2].target = '撤离路线';
  payload.visualProgressionDecisions[2].visibleResult = '路线得到确认';
  payload.visualProgressionDecisions[2].stateChange = '共同研究之后形成明确结论';
  assert.throws(
    () => validateShotStructure(payload),
    /shot 02 must not carry more than one visual progression decision/,
  );
});

test('rejects unknown actors and unknown shots', () => {
  const unknownActor = validPayload();
  unknownActor.visualProgressionDecisions[0].actorIds = ['C9'];
  assert.throws(() => validateShotStructure(unknownActor), /unknown core character C9/);

  const unknownShot = validPayload();
  unknownShot.visualProgressionDecisions[0].shotNumber = '99';
  assert.throws(() => validateShotStructure(unknownShot), /unknown shot 99/);
});

test('rejects establishing a supporting character on the earlier joint-action shot', () => {
  const payload = validPayload();
  payload.coreCharacters[1].establishmentShotNumber = '02';
  payload.coreCharacters[1].establishmentEvidenceQuote = '周岚与林远共同研究地图';
  assert.throws(
    () => validateShotStructure(payload),
    /character C2 independent-action establishment must use an independent action progression/,
  );
});

test('rejects evidence that is absent from the source or assigned narration', () => {
  const absentFromSource = validPayload();
  absentFromSource.coreCharacters[0].importanceEvidence = ['原文没有这句话'];
  assert.throws(() => validateShotStructure(absentFromSource), /must appear in source/);

  const absentFromShot = validPayload();
  absentFromShot.visualProgressionDecisions[0].sourceQuote = '周岚独自关上房门';
  assert.throws(() => validateShotStructure(absentFromShot), /must appear in narration for shot 01/);
});

test('accepts a grounded joint-event exemption when no independent opportunity exists', () => {
  const payload = validPayload();
  payload.coreCharacters[1] = {
    id: 'C2',
    name: '周岚',
    role: 'major_supporting',
    importanceEvidence: ['周岚与林远共同研究地图'],
    firstMentionQuote: '周岚与林远共同研究地图',
    status: 'joint_event_exempt',
    exemptionEvidenceQuote: '周岚与林远共同研究地图',
    exemptionRationale: '全文只提供两人共同研究地图这一不可分割行动，没有周岚的独立身份或行动单元。',
  };
  payload.visualProgressionDecisions.splice(2, 1);

  const result = validateShotStructure(payload);
  assert.equal(result.establishedCharacters, 1);
  assert.equal(result.exemptCharacters, 1);
});

test('rejects an exemption that hides an available independent action', () => {
  const payload = validPayload();
  payload.coreCharacters[1] = {
    id: 'C2',
    name: '周岚',
    role: 'major_supporting',
    importanceEvidence: ['周岚与林远共同研究地图', '周岚独自关上房门'],
    firstMentionQuote: '周岚与林远共同研究地图',
    status: 'joint_event_exempt',
    exemptionEvidenceQuote: '周岚与林远共同研究地图',
    exemptionRationale: '尝试忽略后文的独立行动。',
  };
  assert.throws(
    () => validateShotStructure(payload),
    /character C2 cannot be exempt because an independent beat exists/,
  );
});

test('rejects incomplete joint-event exemption records', () => {
  const payload = validPayload();
  payload.coreCharacters[1] = {
    id: 'C2',
    name: '周岚',
    role: 'major_supporting',
    importanceEvidence: ['周岚与林远共同研究地图'],
    firstMentionQuote: '周岚与林远共同研究地图',
    status: 'joint_event_exempt',
    exemptionEvidenceQuote: '周岚与林远共同研究地图',
    exemptionRationale: '',
  };
  payload.visualProgressionDecisions.splice(2, 1);
  assert.throws(() => validateShotStructure(payload), /exemptionRationale must be non-empty/);
});
