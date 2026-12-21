const REQUIRED_TEXT_FIELDS = ['strategyId', 'strategySignature', 'leadPlan', 'sceneEntryMechanism', 'trackingQuestion', 'narrativeEngine', 'informationReleasePattern', 'changeProgressionRule', 'backgroundReleaseRule', 'properNounStaging', 'psychologyBudgetRule', 'antiRecapRule', 'endingImage', 'storyabilityConditions', 'invalidWhen'];
const REQUIRED_TRUE_FIELDS = ['narrativeDriven', 'hookPromisePayoff', 'candidateSpecificFactsDeferred', 'backgroundIsSubordinate', 'compatible'];
const CORE_DECISION_FIELDS = ['leadPlan', 'sceneEntryMechanism', 'trackingQuestion', 'narrativeEngine', 'informationReleasePattern', 'changeProgressionRule', 'endingImage'];
const LEGACY_ACTION_FIELDS = ['actionNodes', 'obstacleProgression', 'actionDriven', 'hookActionPayoff'];
const REQUIRED_FACTOR_PLACEMENTS = ['strategy', 'topic', 'hook', 'part1'];
const ABSORPTION_TEXT_FIELDS = ['sourceEvidence', 'normalizedMechanism', 'factCondition', 'transferableFunction', 'forbiddenImitation', 'fitConclusion'];
const GENERIC_ABSORPTION = /^(?:已覆盖|已吸收|已体现|符合要求|符合策略|已完成)$/;
function nonEmpty(value) { return typeof value === 'string' && value.trim().length > 0; }

function validateFactorAbsorption(payload, coreFactorIds) {
  const record = payload.factorAbsorptionRecord;
  if (!record || typeof record !== 'object' || Array.isArray(record)) throw new TypeError('factorAbsorptionRecord is required in factor-fed mode');
  for (const field of ['sourceRevision', 'briefRevision', 'knowledgeRevision']) {
    if (record[field] !== payload[field]) throw new TypeError(`factorAbsorptionRecord ${field} revision mismatch`);
  }
  if (!nonEmpty(record.revision)) throw new TypeError('factorAbsorptionRecord revision must be non-empty');
  if (!Array.isArray(record.factors)) throw new TypeError('factorAbsorptionRecord factors must be an array');
  const counts = new Map();
  for (const factor of record.factors) {
    if (!factor || typeof factor !== 'object' || Array.isArray(factor) || !nonEmpty(factor.factorId)) throw new TypeError('each absorbed factor needs a factorId');
    if (!coreFactorIds.has(factor.factorId)) throw new TypeError(`factorAbsorptionRecord contains unknown factor ${factor.factorId}`);
    counts.set(factor.factorId, (counts.get(factor.factorId) || 0) + 1);
    for (const field of ABSORPTION_TEXT_FIELDS) {
      if (!nonEmpty(factor[field])) throw new TypeError(`absorbed factor ${factor.factorId} ${field} must be non-empty`);
      if (GENERIC_ABSORPTION.test(factor[field].trim())) throw new TypeError(`absorbed factor ${factor.factorId} ${field} cannot be generic`);
    }
    if (!Array.isArray(factor.placements)) throw new TypeError(`absorbed factor ${factor.factorId} placements must be an array`);
    for (const placement of REQUIRED_FACTOR_PLACEMENTS) if (!factor.placements.includes(placement)) throw new TypeError(`absorbed factor ${factor.factorId} placements must include ${placement}`);
  }
  for (const factorId of coreFactorIds) if (counts.get(factorId) !== 1) throw new TypeError(`absorbed factor ${factorId} must appear exactly once`);
  return record;
}

function validateStrategyCompatibility(payload) {
  if (!payload || !Array.isArray(payload.strategies)) throw new TypeError('strategies must be an array');
  const factorFed = payload.mode === 'factor_fed_replication';
  if (!factorFed && payload.mode && payload.mode !== 'standalone') throw new TypeError('invalid strategy validation mode');
  const expectedCount = factorFed ? 4 : 3;
  if (payload.strategies.length !== expectedCount) throw new TypeError(`strategies must contain exactly ${expectedCount} complete strategies`);
  if (!Array.isArray(payload.coreFactorIds) || payload.coreFactorIds.length === 0 || payload.coreFactorIds.some((id) => !nonEmpty(id))) throw new TypeError('coreFactorIds must contain at least one non-empty factor ID');
  const coreFactorIds = new Set(payload.coreFactorIds);
  if (coreFactorIds.size !== payload.coreFactorIds.length) throw new TypeError('coreFactorIds must be unique');
  const absorption = factorFed ? validateFactorAbsorption(payload, coreFactorIds) : null;
  const ids = new Set(); const signatures = new Set();
  payload.strategies.forEach((strategy, index) => {
    if (!strategy || typeof strategy !== 'object' || Array.isArray(strategy)) throw new TypeError(`strategy ${index + 1} must be an object`);
    for (const field of REQUIRED_TEXT_FIELDS) if (!nonEmpty(strategy[field])) throw new TypeError(`strategy ${index + 1} ${field} must be non-empty`);
    if (ids.has(strategy.strategyId)) throw new TypeError('strategyId must be unique'); ids.add(strategy.strategyId);
    if (signatures.has(strategy.strategySignature)) throw new TypeError('strategySignature must be unique'); signatures.add(strategy.strategySignature);
    if (factorFed) {
      if (!['knowledge_guided', 'direct_factor_translation'].includes(strategy.strategyRole)) throw new TypeError(`strategy ${index + 1} role is invalid`);
      if (strategy.absorptionRevision !== absorption.revision) throw new TypeError(`strategy ${index + 1} absorptionRevision mismatch`);
    }
    for (const field of LEGACY_ACTION_FIELDS) {
      if (Object.prototype.hasOwnProperty.call(strategy, field)) throw new TypeError(`strategy ${index + 1} cannot use legacy action-obstacle field ${field}`);
    }
    if (strategy.fixedActionObstacleFormulaApplied !== false) throw new TypeError(`strategy ${index + 1} fixedActionObstacleFormulaApplied must be false`);
    if (!Array.isArray(strategy.developmentMechanismPlan) || strategy.developmentMechanismPlan.length === 0) throw new TypeError(`strategy ${index + 1} developmentMechanismPlan must contain at least one material-conditioned narrative mechanism`);
    const mechanismTypes = new Set();
    strategy.developmentMechanismPlan.forEach((mechanism, mechanismIndex) => {
      if (!mechanism || typeof mechanism !== 'object' || Array.isArray(mechanism)) throw new TypeError(`strategy ${index + 1} developmentMechanismPlan item ${mechanismIndex + 1} must be an object`);
      for (const field of ['mechanismType', 'narrativeFunction', 'materialCondition']) {
        if (!nonEmpty(mechanism[field])) throw new TypeError(`strategy ${index + 1} developmentMechanismPlan item ${mechanismIndex + 1} ${field} must be non-empty`);
      }
      if (mechanismTypes.has(mechanism.mechanismType)) throw new TypeError(`strategy ${index + 1} developmentMechanismPlan mechanismType must be unique`);
      mechanismTypes.add(mechanism.mechanismType);
    });
    for (const field of REQUIRED_TRUE_FIELDS) if (strategy[field] !== true) throw new TypeError(`strategy ${index + 1} ${field} must be true`);
    for (const term of ['源稿', '篇幅', '转折', '敏感度', '证据']) if (!strategy.psychologyBudgetRule.includes(term)) throw new TypeError(`strategy ${index + 1} psychologyBudgetRule must be dynamic and include ${term}`);
    if (/固定\s*(写|用|出现)?\s*\d+\s*(次|处)|全文固定/.test(strategy.psychologyBudgetRule)) throw new TypeError(`strategy ${index + 1} psychologyBudgetRule cannot use a fixed global count`);
    if (/先.{0,8}(完整|集中).{0,8}(讲|介绍).{0,8}(历史)?背景|一半篇幅.*背景/.test(strategy.backgroundReleaseRule)) throw new TypeError(`strategy ${index + 1} background must remain subordinate and deferred`);
    if (!Array.isArray(strategy.factorCoverage)) throw new TypeError(`strategy ${index + 1} factorCoverage must be an array`);
    const factorCounts = new Map();
    for (const coverage of strategy.factorCoverage) {
      if (!coverage || typeof coverage !== 'object' || Array.isArray(coverage) || !nonEmpty(coverage.factorId)) throw new TypeError(`strategy ${index + 1} factorCoverage factorId must be non-empty`);
      if (!coreFactorIds.has(coverage.factorId)) throw new TypeError(`strategy ${index + 1} contains unknown factor ${coverage.factorId}`);
      factorCounts.set(coverage.factorId, (factorCounts.get(coverage.factorId) || 0) + 1);
      if (!nonEmpty(coverage.transferMethod)) throw new TypeError(`strategy ${index + 1} factor ${coverage.factorId} transferMethod must be non-empty`);
      if (!Array.isArray(coverage.placements)) throw new TypeError(`strategy ${index + 1} factor ${coverage.factorId} placements must be an array`);
      for (const placement of REQUIRED_FACTOR_PLACEMENTS) if (!coverage.placements.includes(placement)) throw new TypeError(`strategy ${index + 1} factor ${coverage.factorId} placements must include ${placement}`);
    }
    for (const factorId of coreFactorIds) if (factorCounts.get(factorId) !== 1) throw new TypeError(`strategy ${index + 1} factor ${factorId} must appear exactly once in factorCoverage`);
  });
  for (let left = 0; left < payload.strategies.length; left += 1) {
    for (let right = left + 1; right < payload.strategies.length; right += 1) {
      const differingCoreDecisions = CORE_DECISION_FIELDS.filter((field) => payload.strategies[left][field] !== payload.strategies[right][field]);
      if (differingCoreDecisions.length < 2) throw new TypeError(`strategies ${left + 1} and ${right + 1} need at least two substantive core decision differences; renaming is not enough`);
    }
  }
  if (factorFed) {
    const directCount = payload.strategies.filter((strategy) => strategy.strategyRole === 'direct_factor_translation').length;
    const guidedCount = payload.strategies.filter((strategy) => strategy.strategyRole === 'knowledge_guided').length;
    if (directCount !== 1 || guidedCount !== 3) throw new TypeError('factor-fed mode requires exactly three knowledge_guided roles and one direct_factor_translation role');
    return { ok: true, mode: 'factor_fed_replication', count: 4, coreFactors: coreFactorIds.size, absorbedFactors: absorption.factors.length };
  }
  return { ok: true, count: 3, coreFactors: coreFactorIds.size };
}
module.exports = { validateStrategyCompatibility };
