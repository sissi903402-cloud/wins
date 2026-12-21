const test = require('node:test');
const assert = require('node:assert/strict');

const { validateStrategyRealization } = require('../scripts/validate-strategy-realization');

const REQUIRED_IDS = [
  'topic',
  'hook',
  'information_structure',
  'pacing',
  'emotion',
  'tone',
  'interaction',
  'ending',
  'must_keep',
  'forbidden',
];

function validPayload() {
  const copy = '他推开木门，发现旧信不见了。退路被截后，他仍把名单送到。山下最后只回来两个人。';
  const span = (quote) => ({ quote, start: copy.indexOf(quote), end: copy.indexOf(quote) + quote.length });
  return {
    copy,
    copyRevision: 7,
    strategyRevision: 'strategy-r2',
    selectedStrategyId: 'A',
    storyProgressionBeatIds: ['beat-open', 'beat-pressure', 'beat-ending'],
    dimensions: REQUIRED_IDS.map((id) => ['interaction', 'forbidden'].includes(id) ? ({
      id, requirement: `${id} requirement`, verificationMode: 'absence', prohibitedMatches: [],
      actualFunction: `${id}通过全文扫描证明没有迁入禁止内容`, linkedStoryBeatIds: [], status: 'PASS',
    }) : ({
      id, requirement: `${id} requirement`, verificationMode: 'presence',
      mechanism: `${id}在当前故事中承担明确功能`,
      actualFunction: `${id}让观众获得新的故事推进`,
      audienceBefore: `${id}出现前观众仍在等待`, audienceAfter: `${id}出现后观众得到新的理解`,
      linkedStoryBeatIds: id === 'ending' ? ['beat-ending'] : ['beat-open'],
      evidenceSpans: ['information_structure', 'pacing', 'emotion', 'tone'].includes(id)
        ? [span('发现旧信不见了'), span('仍把名单送到')]
        : [span(id === 'ending' ? '只回来两个人' : '发现旧信不见了')],
      status: 'PASS',
    })),
  };
}

test('accepts a complete strategy realization record', () => {
  assert.deepEqual(validateStrategyRealization(validPayload()), {
    ok: true,
    checked: REQUIRED_IDS.length,
  });
});

test('rejects a missing required strategy dimension', () => {
  const payload = validPayload();
  payload.dimensions = payload.dimensions.filter(({ id }) => id !== 'ending');
  assert.throws(() => validateStrategyRealization(payload), /missing required dimension: ending/);
});

test('rejects empty realization evidence', () => {
  const payload = validPayload();
  payload.dimensions[0].evidenceSpans = [];
  assert.throws(() => validateStrategyRealization(payload), /topic.*evidence/i);
});

test('rejects a dimension that has not passed', () => {
  const payload = validPayload();
  payload.dimensions[1].status = 'FAIL';
  assert.throws(() => validateStrategyRealization(payload), /hook status must be PASS/);
});

test('rejects legacy PASS self-report, stale evidence and unchanged audience state', () => {
  const legacy = { dimensions: REQUIRED_IDS.map((id) => ({ id, requirement: '有要求', evidence: '已经体现', status: 'PASS' })) };
  assert.throws(() => validateStrategyRealization(legacy), /copy.*non-empty|copyRevision|strategyRevision|legacy|evidenceSpans/i);

  const stale = validPayload();
  stale.dimensions[0].evidenceSpans[0] = { quote: '别篇正文', start: 0, end: 4 };
  assert.throws(() => validateStrategyRealization(stale), /offset|current copy|evidence/i);

  const unchanged = validPayload();
  unchanged.dimensions[0].audienceAfter = unchanged.dimensions[0].audienceBefore;
  assert.throws(() => validateStrategyRealization(unchanged), /audience.*change|before.*after/i);
});
