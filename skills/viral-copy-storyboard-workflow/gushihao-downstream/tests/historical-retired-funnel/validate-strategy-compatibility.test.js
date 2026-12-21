const assert = require('node:assert/strict');
const test = require('node:test');
const { validateStrategyCompatibility } = require('../scripts/validate-strategy-compatibility');

function strategy(id) {
  const variants = {
    A: {
      signature: '人物处境与行动变化', lead: '跟随一个持续作出选择的人物', entry: '从人物眼前正在发生的具体变化切入',
      question: '这个选择会把人物带向什么结果', engine: 'decision_consequence', release: '先给选择，再分步交代限制和后果',
      change: '变化来自选择造成的新处境和后果', ending: '回到人物选择造成的可见结果',
    },
    B: {
      signature: '关键物件与认识变化', lead: '跟随一个不断改变含义的关键物件', entry: '从物件上一个反常细节切入',
      question: '这个物件为什么会改变人物原先的理解', engine: 'object_clue_revelation', release: '先给物件异常，再逐步补出线索与新认识',
      change: '变化来自线索增加和物件含义被重新理解', ending: '回到物件已经改变的意义',
    },
    C: {
      signature: '人物关系与误解松动', lead: '跟随一段关系从误解走向重新认识', entry: '从两个人之间不合常理的反应切入',
      question: '他们之间真正发生过什么', engine: 'relationship_reinterpretation', release: '先呈现关系异常，再用事实逐步改写原先判断',
      change: '变化来自关系认识、情绪距离和人物判断改变', ending: '落在两人关系发生的新变化上',
    },
    D: {
      signature: '异常结果与原因回溯', lead: '跟随一个已经发生但原因未明的结果', entry: '从结果最反常的一面切入',
      question: '这个结果究竟是怎样一步步造成的', engine: 'outcome_cause_reconstruction', release: '先给结果，再按因果逐层释放形成过程',
      change: '变化来自观众对结果原因的认识不断被补全', ending: '回到结果并完成原因解释',
    },
  };
  const v = variants[id] || variants.A;
  return {
    strategyId: id,
    strategySignature: `${id}-${v.signature}`,
    leadPlan: v.lead,
    sceneEntryMechanism: v.entry,
    trackingQuestion: v.question,
    narrativeEngine: v.engine,
    informationReleasePattern: v.release,
    developmentMechanismPlan: [
      { mechanismType: v.engine, narrativeFunction: v.change, materialCondition: '具体选题必须有不同材料支撑连续变化' },
    ],
    changeProgressionRule: v.change,
    candidateSpecificFactsDeferred: true,
    fixedActionObstacleFormulaApplied: false,
    backgroundReleaseRule: '背景只在解释当前人物、关系、线索或结果变化时后置释放',
    properNounStaging: '只在理解当前进展需要时引入一个必要专名',
    psychologyBudgetRule: '依据源稿指纹、目标篇幅、关键转折、题材敏感度和证据强弱动态决定',
    antiRecapRule: '不得用年份、组织任务和意义串联主线',
    endingImage: v.ending,
    storyabilityConditions: '必须有明确追踪中心、连续新变化和最终兑现',
    invalidWhen: '事实不足以支撑当前变化机制和追踪承诺时失效',
    narrativeDriven: true,
    hookPromisePayoff: true,
    backgroundIsSubordinate: true,
    compatible: true,
    factorCoverage: [
      {
        factorId: 'factor-001',
        transferMethod: '用异常动作建立追踪问题',
        placements: ['strategy', 'topic', 'hook', 'part1'],
      },
      {
        factorId: 'factor-002',
        transferMethod: '用递进阻力维持叙事张力',
        placements: ['strategy', 'topic', 'hook', 'part1'],
      },
    ],
  };
}

function payload() {
  return {
    coreFactorIds: ['factor-001', 'factor-002'],
    strategies: ['A', 'B', 'C'].map(strategy),
  };
}

function factorFedPayload() {
  const sourceRevision = 'source-001';
  const briefRevision = 'brief-001';
  const knowledgeRevision = 44;
  const factorAbsorptionRecord = {
    sourceRevision,
    briefRevision,
    knowledgeRevision,
    revision: 'absorption-001',
    factors: [
      {
        factorId: 'factor-001',
        sourceEvidence: '原稿从人物反常动作切入。',
        normalizedMechanism: '用可核实的异常行动建立追踪问题。',
        factCondition: '新人物必须有可核实的异常行动。',
        transferableFunction: '快速建立继续观看理由。',
        forbiddenImitation: '不得复制原句、人物关系或完整情节。',
        placements: ['strategy', 'topic', 'hook', 'part1'],
        fitConclusion: '适合人物行动型红色历史内容。',
      },
      {
        factorId: 'factor-002',
        sourceEvidence: '原稿用递进阻力推动人物。',
        normalizedMechanism: '让阻力从时间压力升级为空间封锁。',
        factCondition: '新人物必须至少有三个可核实行动节点。',
        transferableFunction: '维持中段张力并推动状态变化。',
        forbiddenImitation: '不得照搬原稿阻力顺序或高潮。',
        placements: ['strategy', 'topic', 'hook', 'part1'],
        fitConclusion: '适合有连续行动链的真实人物。',
      },
    ],
  };
  const strategies = ['A', 'B', 'C', 'D'].map(strategy).map((item, index) => ({
    ...item,
    strategyRole: index === 3 ? 'direct_factor_translation' : 'knowledge_guided',
    absorptionRevision: factorAbsorptionRecord.revision,
  }));
  return {
    mode: 'factor_fed_replication',
    sourceRevision,
    briefRevision,
    knowledgeRevision,
    coreFactorIds: ['factor-001', 'factor-002'],
    factorAbsorptionRecord,
    strategies,
  };
}

test('accepts exactly three complete immersive strategies', () => {
  assert.deepEqual(validateStrategyCompatibility(payload()), { ok: true, count: 3, coreFactors: 2 });
});

test('accepts a relationship-change strategy without speculative action nodes or obstacle escalation', () => {
  const p = payload();
  const item = p.strategies[0];
  delete item.actionNodes;
  delete item.obstacleProgression;
  delete item.actionDriven;
  delete item.hookActionPayoff;
  Object.assign(item, {
    narrativeEngine: 'relationship_reinterpretation',
    informationReleasePattern: '先让观众接受旧理解，再用物件和线索逐步改写关系认识',
    changeProgressionRule: '变化来自关系理解逐步改变，不虚构任务阻力',
    developmentMechanismPlan: [
      { mechanismType: 'relationship_shift', narrativeFunction: '让旧理解发生松动', materialCondition: '必须有关系与物件材料支撑' },
      { mechanismType: 'meaning_reveal', narrativeFunction: '兑现人物关系的新认识', materialCondition: '必须能形成可核实的认识变化' },
    ],
    candidateSpecificFactsDeferred: true,
    fixedActionObstacleFormulaApplied: false,
    narrativeDriven: true,
    hookPromisePayoff: true,
  });
  assert.doesNotThrow(() => validateStrategyCompatibility(p));
});

test('rejects the legacy action-obstacle formula even when its three nodes look complete', () => {
  const p = payload();
  p.strategies[0].fixedActionObstacleFormulaApplied = true;
  assert.throws(() => validateStrategyCompatibility(p), /fixedActionObstacle|action-obstacle|固定行动阻力/i);
});

test('rejects strategies that only rename the same narrative decisions', () => {
  const p = payload();
  p.strategies[1] = { ...structuredClone(p.strategies[0]), strategyId: 'B', strategySignature: 'B-换名版本' };
  assert.throws(() => validateStrategyCompatibility(p), /substantive|core decision|实质|换名/i);
});

test('requires every strategy to realize every core viral factor exactly once', () => {
  const missing = payload(); missing.strategies[0].factorCoverage.pop();
  assert.throws(() => validateStrategyCompatibility(missing), /factor-002.*exactly once/i);
  const duplicate = payload(); duplicate.strategies[1].factorCoverage.push({ ...duplicate.strategies[1].factorCoverage[0] });
  assert.throws(() => validateStrategyCompatibility(duplicate), /factor-001.*exactly once/i);
  const unknown = payload(); unknown.strategies[2].factorCoverage.push({ factorId: 'factor-999', transferMethod: '额外迁移', placements: ['strategy', 'topic', 'hook', 'part1'] });
  assert.throws(() => validateStrategyCompatibility(unknown), /unknown.*factor-999/i);
});

test('requires an explicit transfer method and all downstream placements', () => {
  const method = payload(); method.strategies[0].factorCoverage[0].transferMethod = '';
  assert.throws(() => validateStrategyCompatibility(method), /transferMethod/);
  const placement = payload(); placement.strategies[1].factorCoverage[1].placements = ['strategy', 'topic', 'hook'];
  assert.throws(() => validateStrategyCompatibility(placement), /part1/);
});

test('rejects any partial group, missing field, duplicate signature or empty development plan', () => {
  const short = payload(); short.strategies.pop();
  assert.throws(() => validateStrategyCompatibility(short), /exactly 3/);
  const missing = payload(); delete missing.strategies[0].leadPlan;
  assert.throws(() => validateStrategyCompatibility(missing), /leadPlan/);
  const duplicate = payload(); duplicate.strategies[1].strategySignature = duplicate.strategies[0].strategySignature;
  assert.throws(() => validateStrategyCompatibility(duplicate), /strategySignature.*unique/i);
  const weak = payload(); weak.strategies[2].developmentMechanismPlan = [];
  assert.throws(() => validateStrategyCompatibility(weak), /developmentMechanismPlan/);
});

test('rejects if even one strategy is recap-driven, incompatible or uses a fixed psychology count', () => {
  for (const field of ['narrativeDriven', 'hookPromisePayoff', 'candidateSpecificFactsDeferred', 'backgroundIsSubordinate', 'compatible']) {
    const p = payload(); p.strategies[1][field] = false;
    assert.throws(() => validateStrategyCompatibility(p), new RegExp(field));
  }
  const fixed = payload(); fixed.strategies[2].psychologyBudgetRule = '全文固定写3次心理活动';
  assert.throws(() => validateStrategyCompatibility(fixed), /dynamic|动态|固定/i);
  const recap = payload(); recap.strategies[0].backgroundReleaseRule = '先用一半篇幅完整讲历史背景';
  assert.throws(() => validateStrategyCompatibility(recap), /background|背景/i);
});

test('accepts four factor-fed strategies only after a revision-locked absorption record', () => {
  assert.deepEqual(validateStrategyCompatibility(factorFedPayload()), {
    ok: true,
    mode: 'factor_fed_replication',
    count: 4,
    coreFactors: 2,
    absorbedFactors: 2,
  });
});

test('keeps standalone three-strategy mode but rejects the same count in factor-fed mode', () => {
  assert.equal(validateStrategyCompatibility(payload()).count, 3);
  const fed = factorFedPayload();
  fed.strategies.pop();
  assert.throws(() => validateStrategyCompatibility(fed), /exactly 4|four/i);
});

test('rejects missing stale generic or incomplete factor absorption', () => {
  const missing = factorFedPayload(); delete missing.factorAbsorptionRecord;
  assert.throws(() => validateStrategyCompatibility(missing), /factorAbsorptionRecord|absorption/i);

  const stale = factorFedPayload(); stale.factorAbsorptionRecord.briefRevision = 'brief-stale';
  assert.throws(() => validateStrategyCompatibility(stale), /briefRevision|revision/i);

  const generic = factorFedPayload(); generic.factorAbsorptionRecord.factors[0].normalizedMechanism = '已覆盖';
  assert.throws(() => validateStrategyCompatibility(generic), /generic|已覆盖|normalizedMechanism/i);

  const incomplete = factorFedPayload(); incomplete.factorAbsorptionRecord.factors.pop();
  assert.throws(() => validateStrategyCompatibility(incomplete), /factor-002|exactly once|missing/i);
});

test('requires three knowledge-guided roles and one absorption-linked direct translation', () => {
  const noDirect = factorFedPayload(); noDirect.strategies[3].strategyRole = 'knowledge_guided';
  assert.throws(() => validateStrategyCompatibility(noDirect), /direct_factor_translation|role/i);

  const twoDirect = factorFedPayload(); twoDirect.strategies[2].strategyRole = 'direct_factor_translation';
  assert.throws(() => validateStrategyCompatibility(twoDirect), /direct_factor_translation|role/i);

  const staleLink = factorFedPayload(); staleLink.strategies[3].absorptionRevision = 'absorption-stale';
  assert.throws(() => validateStrategyCompatibility(staleLink), /absorptionRevision|absorption/i);
});
