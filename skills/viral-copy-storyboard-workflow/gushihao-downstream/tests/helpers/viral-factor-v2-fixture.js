const DIMENSIONS = {
  overall_viral_characteristics: ['core_emotion', 'conflict_reversal_surprise', 'overall_pacing', 'retention_potential', 'sharing_interaction'],
  topic_and_content_value: ['target_audience', 'scarcity_viewpoint', 'need_satisfaction', 'sharing_value', 'product_bridge'],
  three_second_hook: ['first_second_information', 'anomaly_conflict_suspense', 'audience_question', 'answer_delay', 'stop_scroll_reason'],
  structure_and_pacing: ['arc', 'background_timing', 'conflict_escalation', 'new_information', 'section_hooks', 'climax_turn_ending', 'repetition_pause_function'],
  language_and_resonance: ['oral_clarity_relationship', 'breath_rhythm_actions', 'numbers_objects_analogy', 'proper_nouns_plain_language', 'information_release_connections', 'keyword_echo_memory', 'emotion_action_cinematic', 'interaction_conversion_language', 'formulaic_expression_function', 'middle_aged_listening_cost'],
};
const BOOK = ['transition_position', 'unmet_need', 'story_book_bridge', 'story_to_history_need', 'use_scenarios', 'retention_protection', 'content_evidence_loop', 'trust_transfer', 'return_to_story', 'comment_share_click', 'non_cost_objections', 'data_validation'];
const clone = (value) => JSON.parse(JSON.stringify(value));
const anchor = (id) => ({episodeId:'single', paragraphId:'P01', evidence:`P01具体呈现${id}对应的动作和信息顺序。`});
function record(id, factorId, placements) {
  return {subpointId:id,sourceAnchors:[anchor(id)],audienceResponse:`观众会对${id}产生明确问题或判断变化。`,dataContribution:`观察${id}对应的停留、互动或转化数据。`,invariantMechanism:`保留${id}承担的叙事功能。`,applicabilityConditions:`新材料有事实支撑${id}。`,implementationSteps:[`选择${id}所需事实`,'按信息顺序写入','在后文兑现'],forbiddenCopy:'不复制原句、人物或事实组合。',factorIds:factorId?[factorId]:[],downstreamPlacements:placements,acceptanceEvidence:`能定位${id}的实施句和兑现句。`};
}
function contentFactor(id, dimensionId, subpointIds, index) {
  const core = index === 0;
  return {factorId:id,dimensionId,model:`${dimensionId}具体机制`,sourceEvidence:`P01呈现${dimensionId}的具体动作。`,effectHypothesis:'该信息顺序可能推动观众继续观看。',audienceResponse:'观众形成明确追踪问题。',dataContribution:'观察开头停留、中段留存与完播。',invariantMechanism:'先给具体行动，再延迟解释并兑现。',applicabilityConditions:'新题材存在有依据的异常行动或结果。',implementationSteps:['第一句给行动','第二句补处境','后文兑现'],acceptanceEvidence:'正文能标出行动、问题和答案位置。',transferLevel:core?'core_required':'supporting_optional',targetTransfer:'第一句写有事实依据的具体行动，第二句补处境，并在后文用可定位句子兑现原因。',requiredPlacements:core?['strategy','topic','hook','part1']:['part1'],forbiddenCopy:'不得复制原句或完整情节。',subpointIds};
}
function validBrief({bookPresent=true}={}) {
  const dimensions = Object.entries(DIMENSIONS).map(([id, subpoints],index)=>({id,analysis:`${id}有具体源稿证据。`,modelAssessment:`${id}解释观众反应与数据作用。`,transferGuidance:`${id}按材料条件迁移到后续创作。`,coveredSubpoints:[...subpoints],subpointRecords:subpoints.map(s=>record(s,`factor-00${index+1}`,['strategy','topic','hook','part1']))}));
  const factors = Object.entries(DIMENSIONS).map(([id,subpoints],index)=>contentFactor(`factor-00${index+1}`,id,[...subpoints],index));
  const bookRecords = BOOK.map(s=>record(s,bookPresent?'book-001':null,[s==='data_validation'?'performance_review':'book_segment']));
  const bookConversionFactors = bookPresent?[{factorId:'book-001',subpointIds:[...BOOK],sourceAnchors:[anchor('book')],sourceEvidence:'故事阶段兑现后转入相关材料，再回到结局。',audienceResponse:'观众把故事兴趣转成继续了解的需求。',dataContribution:'观察商品段停留、点击、收藏、评论与成交。',invariantMechanism:'先交付故事，再用同源内容承接知识缺口。',applicabilityConditions:'商品内容与前文问题同源。',implementationSteps:['完成故事交付','提出具体知识缺口','用内容回应','回到故事'],requiredPlacements:['book_segment'],acceptanceEvidence:'能定位转入、承接和回故事句。',forbiddenCopy:'不复制原书名、背书或促单句。',transferLevel:'core_required'}]:[];
  return {sourceRevision:'source-001',briefRevision:'brief-001',analysisVersion:'local-v2',sourcePerformance:{status:'performance_unknown',evidence:'测试未提供成绩数据。'},dimensions,factors,bookConversionAnalysis:{applicability:bookPresent?'present':'absent',analysis:bookPresent?'故事交付后以内容缺口承接材料。':'源稿没有商品段。',sourceEvidence:bookPresent?'P06转入材料，P07回故事。':'全文未出现商品内容。',noPriceContent:true,migrationSteps:bookPresent?['故事交付','内容承接','回故事']:['不新增商品段'],acceptanceEvidence:bookPresent?'能定位完整承接链。':'成稿没有新增商品段。',coveredSubpoints:[...BOOK],subpointRecords:bookRecords},bookConversionFactors,creativeRealizationMatrix:[...factors.map(f=>({factorId:f.factorId,strategyRequirement:'策略写明功能。',topicCondition:'选题有承载材料。',hookRequirement:'开头建立问题。',part1Placement:'第一部分实施并标证据。',acceptanceEvidence:f.acceptanceEvidence})),...bookConversionFactors.map(f=>({factorId:f.factorId,bookSegmentPlacement:'商品段承担内容承接。',endingRequirement:'回到故事完成结尾。',performanceReview:'观察转化分层数据。',acceptanceEvidence:f.acceptanceEvidence}))]};
}
module.exports = {BOOK,DIMENSIONS,clone,validBrief};
