const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const fixture = (name) => JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', name), 'utf8'));
const clone = (value) => JSON.parse(JSON.stringify(value));
const { validateViralFactorBrief } = require('../scripts/validate-viral-factor-brief');

const BOOK_SUBPOINTS = [
  'transition_position', 'unmet_need', 'story_book_bridge', 'story_to_history_need',
  'use_scenarios', 'retention_protection', 'content_evidence_loop', 'trust_transfer',
  'return_to_story', 'comment_share_click', 'non_cost_objections', 'data_validation',
];

function sourceAnchor(subpointId) {
  return {episodeId: 'single', paragraphId: 'p1', evidence: `原稿在p1以具体内容支持${subpointId}。`};
}

function subpointRecord(subpointId, factorId) {
  return {
    subpointId,
    sourceAnchors: [sourceAnchor(subpointId)],
    audienceResponse: `观众会因${subpointId}产生明确问题或情绪。`,
    dataContribution: `主要观察${subpointId}对应的停留、互动或转化信号。`,
    invariantMechanism: `换题材后保留${subpointId}承担的叙事功能。`,
    applicabilityConditions: `新材料必须具备能承载${subpointId}的可靠行动或内容。`,
    implementationSteps: [`先选择${subpointId}所需材料`, '再按信息顺序写入正文', '最后在对应位置兑现'],
    forbiddenCopy: '不得复制原句、原人物或独有事实组合。',
    factorIds: [factorId],
    downstreamPlacements: ['strategy', 'topic', 'hook', 'part1'],
    acceptanceEvidence: `成稿可以定位${subpointId}的实施句段和兑现位置。`,
  };
}

function buildV2Payload() {
  const payload = fixture('confirmed-hit.json');
  payload.analysisVersion = 'local-six-dimension-v2';
  payload.dimensions = payload.dimensions.map((dimension, index) => {
    const factorId = `D${index + 1}`;
    delete dimension.optimization;
    dimension.transferGuidance = `把${dimension.id}转成有来源锚点和验收证据的创作要求。`;
    dimension.subpointRecords = dimension.coveredSubpoints.map((id) => subpointRecord(id, factorId));
    return dimension;
  });
  payload.factors = payload.dimensions.map((dimension, index) => ({
    ...clone(fixture('confirmed-hit.json').factors[0]),
    factorId: `D${index + 1}`,
    dimensionId: dimension.id,
    transferLevel: index < 2 ? 'core_required' : (index === 2 ? 'conditional' : 'supporting_optional'),
    targetTransfer: `针对${dimension.id}选择可靠材料，按明确句序实施并在正文中标出对应证据。`,
    requiredPlacements: index < 2 ? ['strategy', 'topic', 'hook', 'part1'] : ['part1'],
    subpointIds: [...dimension.coveredSubpoints],
  }));
  payload.bookConversionAnalysis = {
    applicability: 'present',
    analysis: '故事阶段交付后，以具体知识缺口转入图书，再返回故事收口。',
    sourceEvidence: '原稿在故事结果之后转入材料介绍，随后回到人物结局。',
    noPriceContent: true,
    migrationSteps: ['完成故事阶段交付', '提出具体知识缺口', '说明材料怎样补足', '返回故事结局'],
    acceptanceEvidence: '能够定位转入、内容承接、使用场景和回故事句。',
    coveredSubpoints: [...BOOK_SUBPOINTS],
    subpointRecords: BOOK_SUBPOINTS.map((id, index) => ({
      ...subpointRecord(id, `B${Math.floor(index / 2) + 1}`),
      downstreamPlacements: index < 8 ? ['book_segment'] : (index < 11 ? ['ending_cta'] : ['performance_review']),
    })),
  };
  payload.bookConversionFactors = Array.from({length: 6}, (_, index) => ({
    factorId: `B${index + 1}`,
    subpointIds: BOOK_SUBPOINTS.slice(index * 2, index * 2 + 2),
    sourceAnchors: [sourceAnchor(`book-${index + 1}`)],
    sourceEvidence: `原稿图书段第${index + 1}组内容提供具体承接证据。`,
    audienceResponse: '观众把单个故事兴趣转成继续了解完整材料的需求。',
    dataContribution: '主要观察商品段停留、点击、收藏、评论或成交。',
    invariantMechanism: '先由故事证明内容价值，再让图书回答具体未满足需求。',
    applicabilityConditions: '商品内容必须与前文问题同源并能具体补足。',
    implementationSteps: ['完成故事阶段交付', '点明具体内容缺口', '用材料范围回应', '回到故事'],
    requiredPlacements: index < 4 ? ['book_segment'] : (index === 4 ? ['ending_cta'] : ['performance_review']),
    acceptanceEvidence: '能定位知识缺口、内容证据、使用场景、回故事或复测指标。',
    forbiddenCopy: '不得复制原书名、原卖点顺序或促单句。',
    transferLevel: index < 5 ? 'core_required' : 'supporting_optional',
  }));
  payload.creativeRealizationMatrix = [
    ...payload.factors.map((factor) => ({
      factorId: factor.factorId,
      strategyRequirement: '策略说明该机制如何承担故事功能。',
      topicCondition: '选题具有真实可承载素材。',
      hookRequirement: 'Hook建立明确追踪问题。',
      part1Placement: '第一部分标出具体实施位置。',
      acceptanceEvidence: '成稿给出与因子绑定的句段证据。',
    })),
    ...payload.bookConversionFactors.map((factor) => ({
      factorId: factor.factorId,
      bookSegmentPlacement: '图书段标出该机制的具体句段。',
      endingRequirement: '需要时与故事收口或结尾动作一致。',
      performanceReview: '发布后观察对应停留、互动和转化信号。',
      acceptanceEvidence: '可定位该转化机制的实现证据。',
    })),
  ];
  return payload;
}

test('accepts a v2 brief with per-subpoint evidence and a realization matrix', () => {
  const result = validateViralFactorBrief(buildV2Payload());
  assert.deepEqual(result, {ok: true, dimensions: 5, subpoints: 32, factors: 5, coreFactors: 2, bookFactors: 6});
});

test('rejects self-declared coverage without complete subpoint records', () => {
  const payload = buildV2Payload();
  payload.dimensions[0].subpointRecords.pop();
  assert.throws(() => validateViralFactorBrief(payload), /missing subpoint record: sharing_interaction/);
  const noAnchor = buildV2Payload();
  noAnchor.dimensions[0].subpointRecords[0].sourceAnchors = [];
  assert.throws(() => validateViralFactorBrief(noAnchor), /sourceAnchors/);
});

test('rejects one-way subpoint-factor mappings and missing realization rows', () => {
  const payload = buildV2Payload();
  payload.factors[0].subpointIds.pop();
  assert.throws(() => validateViralFactorBrief(payload), /bidirectional|reverse mapping/);
  const noRow = buildV2Payload();
  noRow.creativeRealizationMatrix = noRow.creativeRealizationMatrix.filter((row) => row.factorId !== 'D1');
  assert.throws(() => validateViralFactorBrief(noRow), /missing realization matrix row: D1/);
});

test('requires split book-conversion factors to cover every applicable subpoint', () => {
  const payload = buildV2Payload();
  payload.bookConversionFactors.pop();
  payload.creativeRealizationMatrix = payload.creativeRealizationMatrix.filter((row) => row.factorId !== 'B6');
  assert.throws(() => validateViralFactorBrief(payload), /book factor|data_validation/);
});

test('allows conditional factors without forcing all four core placements', () => {
  const payload = buildV2Payload();
  const conditional = payload.factors.find((factor) => factor.transferLevel === 'conditional');
  conditional.requiredPlacements = ['part1'];
  assert.equal(validateViralFactorBrief(payload).ok, true);
});

test('requires transferGuidance for v2 dimensions', () => {
  const payload = buildV2Payload();
  delete payload.dimensions[0].transferGuidance;
  payload.dimensions[0].optimization = '旧字段不应通过新版产物校验。';
  assert.throws(() => validateViralFactorBrief(payload), /transferGuidance/);
});

test('accepts a complete confirmed-hit six-dimension brief', () => {
  assert.equal(validateViralFactorBrief(buildV2Payload()).ok, true);
});

test('accepts performance-unknown and product-absent without invented conversion', () => {
  const payload = buildV2Payload();
  payload.sourcePerformance = fixture('performance-unknown.json').sourcePerformance;
  payload.bookConversionAnalysis.applicability = 'absent';
  payload.bookConversionAnalysis.subpointRecords.forEach((record) => { record.factorIds = []; });
  payload.bookConversionFactors = [];
  payload.creativeRealizationMatrix = payload.creativeRealizationMatrix.filter((row) => !row.factorId.startsWith('B'));
  assert.equal(validateViralFactorBrief(payload).ok, true);
});

test('accepts a series brief only with complete episode functions', () => {
  const payload = buildV2Payload();
  payload.seriesMechanism = fixture('series.json').seriesMechanism;
  assert.equal(validateViralFactorBrief(payload).ok, true);
  payload.seriesMechanism.episodeFunctions = [];
  assert.throws(() => validateViralFactorBrief(payload), /episodeFunctions/);
});

test('rejects missing revisions, dimensions and required subpoints', () => {
  const noRevision = buildV2Payload(); delete noRevision.briefRevision;
  assert.throws(() => validateViralFactorBrief(noRevision), /briefRevision/);
  const noDimension = buildV2Payload(); noDimension.dimensions.pop();
  assert.throws(() => validateViralFactorBrief(noDimension), /missing required dimension/);
  const noSubpoint = buildV2Payload(); noSubpoint.dimensions[0].coveredSubpoints.pop();
  assert.throws(() => validateViralFactorBrief(noSubpoint), /missing required subpoint/);
});

test('rejects abstract core migration and incomplete downstream placement', () => {
  const generic = buildV2Payload(); generic.factors[0].targetTransfer = '制造悬念';
  assert.throws(() => validateViralFactorBrief(generic), /abstract|具体|targetTransfer/);
  const incomplete = buildV2Payload(); incomplete.factors[0].requiredPlacements.pop();
  assert.throws(() => validateViralFactorBrief(incomplete), /missing required placement/);
  const noAcceptance = buildV2Payload(); delete noAcceptance.factors[0].acceptanceEvidence;
  assert.throws(() => validateViralFactorBrief(noAcceptance), /acceptanceEvidence/);
});

test('rejects price-related conversion text, duplicate factors and unsupported dimensions', () => {
  const price = buildV2Payload(); price.bookConversionAnalysis.analysis = '用折扣推动购买';
  assert.throws(() => validateViralFactorBrief(price), /price-related|价格/);
  const duplicate = buildV2Payload(); duplicate.factors.push(clone(duplicate.factors[0]));
  assert.throws(() => validateViralFactorBrief(duplicate), /duplicate factorId/);
  const badDimension = buildV2Payload(); badDimension.factors[0].dimensionId = 'unknown';
  assert.throws(() => validateViralFactorBrief(badDimension), /dimensionId/);
});
