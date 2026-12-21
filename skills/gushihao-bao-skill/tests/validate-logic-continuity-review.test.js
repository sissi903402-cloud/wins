const assert = require('node:assert/strict');
const test = require('node:test');

const {
  validateLogicContinuityReview,
} = require('../scripts/validate-logic-continuity-review');

function validPayload() {
  const copy = '敌机压下来，大家都往土坎后面躲。贺子珍回头一看，那副担架还在空地上。她又跑了回去。';
  const check = (evidenceQuote, reason) => ({ status: 'PASS', evidenceQuote, reason });
  return {
    copyRevision: 6,
    copy,
    logicContinuityReview: {
      revision: 6,
      status: 'PASS',
      reviewer: 'dontbesilent',
      checks: {
        plainSpeech: check('敌机压下来', '使用一听就懂的现场动作'),
        spokenTone: check('回头一看', '口头节奏自然，不靠书面总结'),
        sentenceCarry: check('那副担架还在空地上', '上一句看见担架，下一句立即回去救人'),
        timeSpaceOrder: check('大家都往土坎后面躲', '轰炸、躲避、回头和返回按现场顺序展开'),
        characterReference: check('贺子珍回头一看', '人物称谓和后续她的指代清楚'),
        causeAndEffect: check('她又跑了回去', '看见担架未转移后采取行动'),
        formulaicVoice: check('她又跑了回去', '没有用标准悬念句或总结金句代替推进'),
      },
      unresolvedIssues: [],
      unsupportedRepairs: [],
    },
  };
}

test('accepts a revision-bound dontbesilent review with seven evidence-backed PASS checks', () => {
  const result = validateLogicContinuityReview(validPayload());
  assert.equal(result.ok, true);
  assert.equal(result.checkedDimensions, 7);
});

test('rejects stale, incomplete or self-reported logic reviews', () => {
  const stale = validPayload();
  stale.logicContinuityReview.revision = 5;
  assert.throws(() => validateLogicContinuityReview(stale), /revision/i);

  const incomplete = validPayload();
  delete incomplete.logicContinuityReview.checks.plainSpeech;
  assert.throws(() => validateLogicContinuityReview(incomplete), /plainSpeech/i);

  const fakeEvidence = validPayload();
  fakeEvidence.logicContinuityReview.checks.spokenTone.evidenceQuote = '正文里没有这句话';
  assert.throws(() => validateLogicContinuityReview(fakeEvidence), /evidence|copy/i);
});

test('rejects any unresolved jump, unsupported repair or non-PASS dimension', () => {
  const unresolved = validPayload();
  unresolved.logicContinuityReview.unresolvedIssues.push('第二句的她指代不清');
  assert.throws(() => validateLogicContinuityReview(unresolved), /unresolved/i);

  const unsupported = validPayload();
  unsupported.logicContinuityReview.unsupportedRepairs.push('用于是补出了原文没有的因果');
  assert.throws(() => validateLogicContinuityReview(unsupported), /unsupported/i);

  const revise = validPayload();
  revise.logicContinuityReview.checks.sentenceCarry.status = 'REVISE';
  assert.throws(() => validateLogicContinuityReview(revise), /sentenceCarry|PASS/i);
});
