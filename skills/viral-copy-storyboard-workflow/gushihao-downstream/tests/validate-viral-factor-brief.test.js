const test = require('node:test');
const assert = require('node:assert/strict');
const {validateViralFactorBrief} = require('../scripts/validate-viral-factor-brief');
const {clone, validBrief} = require('./helpers/viral-factor-v2-fixture');

test('accepts a complete v2 transfer brief through the parent workflow wrapper', () => {
  assert.deepEqual(validateViralFactorBrief(validBrief()), {ok:true,dimensions:5,subpoints:32,factors:5,coreFactors:1,bookFactors:1});
});
test('accepts product-absent analysis without invented conversion factors', () => {
  assert.equal(validateViralFactorBrief(validBrief({bookPresent:false})).ok,true);
});
test('rejects abstract or unverifiable migration', () => {
  const steps=validBrief(); steps.factors[0].implementationSteps=[];
  assert.throws(()=>validateViralFactorBrief(steps),/implementationSteps/);
  const evidence=validBrief(); evidence.factors[0].acceptanceEvidence='';
  assert.throws(()=>validateViralFactorBrief(evidence),/acceptanceEvidence/);
});
test('rejects declared coverage without a complete child record', () => {
  const content=validBrief(); content.dimensions[4].subpointRecords.pop();
  assert.throws(()=>validateViralFactorBrief(content),/missing subpoint record: middle_aged_listening_cost/);
  const book=validBrief(); book.bookConversionAnalysis.subpointRecords.pop();
  assert.throws(()=>validateViralFactorBrief(book),/missing book subpoint record: data_validation/);
});
test('rejects missing conversion analysis and prohibited conversion language', () => {
  const missing=validBrief(); delete missing.bookConversionAnalysis;
  assert.throws(()=>validateViralFactorBrief(missing),/bookConversionAnalysis/);
  const prohibited=validBrief(); prohibited.bookConversionAnalysis.analysis='用低价和包邮推动点击。';
  assert.throws(()=>validateViralFactorBrief(prohibited),/price-related/);
});
test('rejects missing dimensions and duplicate factors', () => {
  const dimension=validBrief(); dimension.dimensions.pop();
  assert.throws(()=>validateViralFactorBrief(dimension),/missing required dimension/);
  const duplicate=validBrief(); duplicate.factors.push(clone(duplicate.factors[0]));
  assert.throws(()=>validateViralFactorBrief(duplicate),/duplicate factorId/);
});
test('rejects unsupported tiers and missing source or effect fields', () => {
  const tier=validBrief(); tier.factors[0].transferLevel='recommended';
  assert.throws(()=>validateViralFactorBrief(tier),/invalid transferLevel/);
  const source=validBrief(); source.factors[0].sourceEvidence=' ';
  assert.throws(()=>validateViralFactorBrief(source),/sourceEvidence/);
  const effect=validBrief(); effect.factors[0].effectHypothesis='';
  assert.throws(()=>validateViralFactorBrief(effect),/effectHypothesis/);
});
test('requires concrete target transfer and all placements only for core factors', () => {
  const target=validBrief(); target.factors[0].targetTransfer='';
  assert.throws(()=>validateViralFactorBrief(target),/targetTransfer/);
  const placement=validBrief(); placement.factors[0].requiredPlacements=['strategy','topic','part1'];
  assert.throws(()=>validateViralFactorBrief(placement),/missing required placement: hook/);
  const conditional=validBrief(); conditional.factors[1].transferLevel='conditional'; conditional.factors[1].requiredPlacements=['part1'];
  assert.equal(validateViralFactorBrief(conditional).ok,true);
});
test('rejects one-way factor mapping and missing realization rows', () => {
  const mapping=validBrief(); mapping.factors[0].subpointIds.pop();
  assert.throws(()=>validateViralFactorBrief(mapping),/bidirectional|reverse mapping/);
  const matrix=validBrief(); matrix.creativeRealizationMatrix.shift();
  assert.throws(()=>validateViralFactorBrief(matrix),/missing realization matrix row/);
});
