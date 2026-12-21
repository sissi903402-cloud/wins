const assert = require('node:assert/strict');
const test = require('node:test');

const { validateNarrativeUnits } = require('../scripts/validate-narrative-units');

function validPayload() {
  const shots = [
    { number: 1, title: '收到密信', narration: '他拿起桌上的密信，拆开封口。' },
    { number: 2, title: '发现背叛', narration: '众所周知，他很有名。可读到最后一行时，他的动作突然停住。' },
  ];
  return {
    source: shots.map((shot) => shot.narration).join(''),
    shots,
    storyProgressionBeatIds: ['P1', 'P2'],
    narrativeUnitDecisions: [
      {
        shotNumber: '01', sourceQuote: shots[0].narration, primarySubject: '他',
        primaryBeat: '拿起并拆开同一封密信', newInformation: '他开始查看等待中的密信',
        storyProgressionBeatId: 'P1', progressionBindingMode: 'direct',
        splitReasons: ['opening'], independentValue: ['new_action'], attachedNonIndependentText: [],
      },
      {
        shotNumber: '02', sourceQuote: shots[1].narration, primarySubject: '他',
        primaryBeat: '读到最后一行后动作停住', newInformation: '信中内容使他的反应发生变化',
        storyProgressionBeatId: 'P2', progressionBindingMode: 'direct',
        splitReasons: ['action_change', 'new_information'], independentValue: ['understanding_change'],
        attachedNonIndependentText: [{ text: '众所周知，他很有名。', mergeReason: '空泛评价没有独立信息，并入后续反应。' }],
      },
    ],
  };
}

test('accepts conserved narrative units and a same-purpose micro action chain', () => {
  assert.deepEqual(validateNarrativeUnits(validPayload()), { ok: true, checkedUnits: 2, attachedTextCount: 1 });
});

test('rejects source coverage or shot mapping changes', () => {
  const changed = validPayload();
  changed.narrativeUnitDecisions[1].sourceQuote = '可读到最后一行时，他的动作突然停住。';
  assert.throws(() => validateNarrativeUnits(changed), /sourceQuote must equal narration/);

  const number = validPayload();
  number.narrativeUnitDecisions[1].shotNumber = '03';
  assert.throws(() => validateNarrativeUnits(number), /must match shot number 02/);
});

test('rejects leaked internal split markers', () => {
  const payload = validPayload();
  payload.shots[1].narration = '【转】' + payload.shots[1].narration;
  payload.narrativeUnitDecisions[1].sourceQuote = payload.shots[1].narration;
  payload.source = payload.shots.map((shot) => shot.narration).join('');
  assert.throws(() => validateNarrativeUnits(payload), /internal split marker/);
});

test('rejects adjacent units that claim the same new information', () => {
  const payload = validPayload();
  payload.narrativeUnitDecisions[1].newInformation = payload.narrativeUnitDecisions[0].newInformation;
  assert.throws(() => validateNarrativeUnits(payload), /must not repeat adjacent newInformation/);
});

test('rejects a non-independent statement as its own unit', () => {
  const payload = validPayload();
  payload.narrativeUnitDecisions[0].independentValue = [];
  assert.throws(() => validateNarrativeUnits(payload), /independentValue must be a non-empty/);
});

test('requires attached non-independent text to remain verbatim in the assigned narration', () => {
  const payload = validPayload();
  payload.narrativeUnitDecisions[1].attachedNonIndependentText[0].text = '原文里不存在的空话';
  assert.throws(() => validateNarrativeUnits(payload), /attached text must appear in sourceQuote/);
});

test('rejects a split plan that loses a first-part story progression beat', () => {
  const payload = validPayload();
  payload.narrativeUnitDecisions[1].storyProgressionBeatId = 'P1';
  assert.throws(() => validateNarrativeUnits(payload), /story progression beat P2 must be directly covered/);
});
