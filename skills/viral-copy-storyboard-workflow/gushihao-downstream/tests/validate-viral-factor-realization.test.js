const test = require('node:test');
const assert = require('node:assert/strict');
const {validateViralFactorRealization} = require('../scripts/validate-viral-factor-realization');
const {validBrief} = require('./helpers/viral-factor-v2-fixture');

function validPayload(){
  const transferBrief=validBrief({bookPresent:false});
  const factor=transferBrief.factors.find(f=>f.transferLevel==='core_required');
  const coreId=factor.factorId;
  return {sourceRevision:'source-001',briefRevision:'brief-001',draftRevision:'draft-001',transferBrief,storyProgressionBeatIds:['story-beat-1'],beatMap:{sourceRevision:'source-001',briefRevision:'brief-001',draftRevision:'draft-001',beats:[{factorId:coreId,beatId:'opening-discovery',plannedExpression:'人物推门后发现关键物件消失。',plannedFunction:'用具体异常打开追踪问题',linkedStoryBeatIds:['story-beat-1']}]},narration:'他推开木门，发现桌上的旧信不见了。',realization:{sourceRevision:'source-001',briefRevision:'brief-001',draftRevision:'draft-001',factors:[{factorId:coreId,beatId:'opening-discovery',sourceMechanism:factor.invariantMechanism,currentStoryMaterial:'木门后消失的旧信',placement:factor.requiredPlacements[0],linkedStoryBeatIds:['story-beat-1'],audienceBefore:'观众还不知道门后发生了什么',audienceAfter:'观众发现旧信消失并开始追问去向',functionalChange:'把普通推门变成寻找旧信的具体问题',evidenceQuote:'发现桌上的旧信不见了',start:6,end:16,status:'PASS'}]},forbiddenMatches:[],copiedSequences:[],unverifiedFactDependencies:[]};
}
test('accepts revision-locked evidence for every core factor',()=>{
  assert.deepEqual(validateViralFactorRealization(validPayload()),{ok:true,checkedCoreFactors:1,checkedForbiddenFactors:0});
});
test('rejects a revision mismatch',()=>{const p=validPayload();p.beatMap.draftRevision='stale';assert.throws(()=>validateViralFactorRealization(p),/draftRevision mismatch/);});
test('rejects a core factor without planned beat or evidence',()=>{
  const beat=validPayload();beat.beatMap.beats=[];assert.throws(()=>validateViralFactorRealization(beat),/missing beat/);
  const evidence=validPayload();evidence.realization.factors=[];assert.throws(()=>validateViralFactorRealization(evidence),/missing realization/);
});
test('rejects generic or incorrectly located evidence',()=>{
  const generic=validPayload();generic.realization.factors[0].evidenceQuote='已体现';generic.realization.factors[0].start=0;generic.realization.factors[0].end=3;assert.throws(()=>validateViralFactorRealization(generic),/generic realization evidence/);
  const offsets=validPayload();offsets.realization.factors[0].start=5;offsets.realization.factors[0].end=15;assert.throws(()=>validateViralFactorRealization(offsets),/does not match/);
});
test('rejects a core factor that has not passed',()=>{const p=validPayload();p.realization.factors[0].status='FAIL';assert.throws(()=>validateViralFactorRealization(p),/status must be PASS/);});
test('rejects a quote that exists but does not prove the factor mechanism changed the audience state',()=>{
  const p=validPayload();p.realization.factors[0].audienceAfter=p.realization.factors[0].audienceBefore;
  assert.throws(()=>validateViralFactorRealization(p),/audience.*change|before.*after/i);
  const wrong=validPayload();wrong.realization.factors[0].sourceMechanism='另一个无关机制';
  assert.throws(()=>validateViralFactorRealization(wrong),/source mechanism|invariant mechanism/i);
});
test('rejects copied boundaries and unverified dependencies',()=>{
  const forbidden=validPayload();forbidden.forbiddenMatches=[{factorId:'factor-001',quote:'复制句'}];assert.throws(()=>validateViralFactorRealization(forbidden),/forbiddenMatches must be empty/);
  const copied=validPayload();copied.copiedSequences=[{source:'原稿',draft:'原稿'}];assert.throws(()=>validateViralFactorRealization(copied),/copiedSequences must be empty/);
  const unverified=validPayload();unverified.unverifiedFactDependencies=[{factorId:'factor-001',claim:'未经核实'}];assert.throws(()=>validateViralFactorRealization(unverified),/unverifiedFactDependencies must be empty/);
});
