const assert = require('node:assert/strict');
const test = require('node:test');

const {
  validateNarrativeAddress,
  validateSourceStrengthComparison,
} = require('../scripts/validate-creative-story-direction');

test('regression: a direct storyteller plan cannot silently become detached battle explanation', () => {
  const sentences = ['搜索部队发现异常。', '随后部队展开迂回。', '最终对方后方联络被切断。'];
  const payload = {
    copy: sentences.join(''), sentences, socialCtaRecords: [],
    creativeStoryBlueprint: {
      status: 'PASS', fixedFormulaApplied: false, centralMemory: '一支部队怎样被切断后路',
      trackingCarrier: { type: 'core_group', id: 'search-unit', label: '搜索部队' },
      storytellerRelationship: { mode: 'direct', audience: '中老年历史故事听众', attitude: '陪听众看清部队怎样被发现', rationale: '复杂战局需要说书式理解搭桥。' },
      sourceMechanismIds: ['factor-storyteller'], memorableSetPieceIds: ['scene-discovery'], retentionEventIds: ['event-discovery'], endingImagePlan: '山口被堵住。',
    },
    narrativeAddressPlan: { status: 'PASS', fixedCountApplied: false, mode: 'direct', rationale: '复杂战局需要理解搭桥。', requiredFunctions: ['comprehension_bridge'] },
    narrativeAddressRecords: [],
  };
  assert.throws(() => validateNarrativeAddress(payload), /direct.*storyteller|narrative address|听众/i);
});

test('regression: low textual similarity cannot excuse a draft that is creatively weaker than its source mechanisms', () => {
  const copy = '搜索部队发现异常。随后部队展开迂回。最终对方后方联络被切断。';
  const payload = {
    copy,
    sourceStrengthComparison: {
      status: 'PASS', overall: 'weaker', sourceCopy: '飞机越过山头，舱门打开，特殊人员从空中落向山谷。',
      dimensions: [],
    },
  };
  assert.throws(() => validateSourceStrengthComparison(payload), /weaker|明显更弱/i);
});

