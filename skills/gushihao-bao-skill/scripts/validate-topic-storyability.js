const ALLOWED_ANCHOR_TYPES = new Set(['person', 'event', 'core_group', 'person_event']);
const ALLOWED_ENGINES = new Set(['危机行动', '关键选择', '人物关系', '物件线索', '结果余波', '异常处境']);
const BROAD_COLLECTIVE_PATTERNS = [
  /^(?:中国|我方|日军|敌军|红军|国民革命军)?军队$/,
  /^(?:各路|多路|全部|所有|参战|守军|援军|主力)?(?:部队|官兵|群众|战士|队伍)\d*$/,
  /等部$/,
];
const ALLOWED_NARRATIVE_EXPRESSION_TYPES = new Set(['scene_or_environment', 'action_process', 'emotion_response', 'situational_dialogue', 'object_or_spatial_relation']);
const ALLOWED_NARRATIVE_EVIDENCE_CLASSES = new Set(['verified_detail', 'situation_supported_reconstruction']);

function record(value, label) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new TypeError(`${label} must be an object`);
  return value;
}

function text(value, label) {
  if (typeof value !== 'string' || !value.trim()) throw new TypeError(`${label} must be non-empty`);
  return value.trim();
}

function strings(value, label, allowEmpty = false) {
  if (!Array.isArray(value) || (!allowEmpty && value.length === 0) || value.some((item) => typeof item !== 'string' || !item.trim())) {
    throw new TypeError(`${label} must be ${allowEmpty ? 'an' : 'a non-empty'} string array`);
  }
  return value.map((item) => item.trim());
}

function requiredAnchorLabels(anchor) {
  const people = strings(anchor.personLabels, 'sourceStoryAnchor.personLabels', true);
  const event = typeof anchor.eventLabel === 'string' ? anchor.eventLabel.trim() : '';
  const group = typeof anchor.groupLabel === 'string' ? anchor.groupLabel.trim() : '';
  if (anchor.anchorType === 'person' && people.length === 0) throw new TypeError('person anchor needs personLabels');
  if (anchor.anchorType === 'event' && !event) throw new TypeError('event anchor needs eventLabel');
  if (anchor.anchorType === 'core_group' && !group) throw new TypeError('core_group anchor needs groupLabel');
  if (anchor.anchorType === 'person_event' && (people.length === 0 || !event)) throw new TypeError('person_event anchor needs personLabels and eventLabel');
  if (anchor.anchorType === 'person') return people;
  if (anchor.anchorType === 'event') return [event];
  if (anchor.anchorType === 'core_group') return [group];
  return [...people, event];
}

function groupKey(group) {
  if (group.startsWith('A组')) return 'A';
  if (group.startsWith('B组')) return 'B';
  if (group.startsWith('C组')) return 'C';
  throw new TypeError(`candidate group is invalid: ${group}`);
}

function validateSourceNarrativeFollowingMap(payload, sourceCopy) {
  const map = record(payload.sourceNarrativeFollowingMap, 'sourceNarrativeFollowingMap');
  if (map.status !== 'PASS') throw new TypeError('sourceNarrativeFollowingMap must be PASS');
  if (map.sampleTreatment !== 'reference_only') throw new TypeError('sourceNarrativeFollowingMap.sampleTreatment must be reference_only because each viral copy is a reference sample, not a universal template');
  text(map.trackingFocus, 'sourceNarrativeFollowingMap.trackingFocus');
  text(map.trackingPromise, 'sourceNarrativeFollowingMap.trackingPromise');
  strings(map.observedFollowingMechanisms, 'sourceNarrativeFollowingMap.observedFollowingMechanisms');
  const quotes = strings(map.sourceEvidenceQuotes, 'sourceNarrativeFollowingMap.sourceEvidenceQuotes');
  for (const quote of quotes) if (!sourceCopy.includes(quote)) throw new TypeError(`source narrative following evidence must appear in sourceCopy: ${quote}`);
  return map;
}

function validateFollowingPlan(story, candidate, seriesMode, storyNodes) {
  const candidateId = candidate.id;
  const plan = record(story.candidateFollowingPlan, `record ${candidateId}.candidateFollowingPlan`);
  if (plan.status !== 'PASS') throw new TypeError(`record ${candidateId}.candidateFollowingPlan must be PASS`);
  for (const field of ['trackingFocus', 'trackingPromise', 'storySpecificReason', 'sourceMechanismTransfer']) {
    text(plan[field], `record ${candidateId}.candidateFollowingPlan.${field}`);
  }
  const storyNodeIds = storyNodes.map((node) => node.id);
  const planStoryNodeIds = strings(plan.storyNodeIds, `record ${candidateId}.candidateFollowingPlan.storyNodeIds`);
  if (planStoryNodeIds.length !== storyNodeIds.length || new Set(planStoryNodeIds).size !== planStoryNodeIds.length || planStoryNodeIds.some((id) => !storyNodeIds.includes(id))) {
    throw new TypeError(`record ${candidateId}.candidateFollowingPlan must cover every main story node exactly once`);
  }

  const expectedTransitions = storyNodes.slice(1).map((node, index) => `${storyNodes[index].id}->${node.id}`);
  if (!Array.isArray(plan.transitions)) throw new TypeError(`record ${candidateId}.candidateFollowingPlan.transitions must be an array`);
  const actualTransitions = plan.transitions.map((rawTransition, index) => {
    const transition = record(rawTransition, `record ${candidateId}.candidateFollowingPlan.transitions[${index}]`);
    const fromId = text(transition.fromStoryNodeId, `record ${candidateId} transition fromStoryNodeId`);
    const toId = text(transition.toStoryNodeId, `record ${candidateId} transition toStoryNodeId`);
    text(transition.causeOrConnection, `record ${candidateId} transition causeOrConnection`);
    text(transition.effectOnMainline, `record ${candidateId} transition effectOnMainline`);
    return `${fromId}->${toId}`;
  });
  if (actualTransitions.length !== expectedTransitions.length || new Set(actualTransitions).size !== actualTransitions.length || expectedTransitions.some((item) => !actualTransitions.includes(item))) {
    throw new TypeError(`record ${candidateId}.candidateFollowingPlan needs one connected mainline transition between every adjacent story node`);
  }

  if (seriesMode !== 'single') {
    const bindings = record(plan.episodeBindings, `record ${candidateId}.candidateFollowingPlan.episodeBindings`);
    const requiredKeys = seriesMode === 'duology' ? ['upper', 'lower'] : ['upper', 'middle', 'lower'];
    if (Object.keys(bindings).sort().join(',') !== [...requiredKeys].sort().join(',')) throw new TypeError(`record ${candidateId}.candidateFollowingPlan.episodeBindings must contain exactly ${requiredKeys.join(', ')}`);
    for (const key of requiredKeys) {
      const binding = record(bindings[key], `record ${candidateId}.candidateFollowingPlan.episodeBindings.${key}`);
      const summaryBinding = text(binding.summaryBinding, `record ${candidateId}.candidateFollowingPlan.episodeBindings.${key}.summaryBinding`);
      text(binding.progression, `record ${candidateId}.candidateFollowingPlan.episodeBindings.${key}.progression`);
      if (!candidate.episodeSummaries[key].includes(summaryBinding)) throw new TypeError(`candidate ${candidateId}.episodeSummaries.${key} must contain its tracking summaryBinding`);
    }
  }
  return plan;
}

function validateEpisodeSummaries(candidate, seriesMode) {
  if (seriesMode === 'single') return;
  const summaries = record(candidate.episodeSummaries, `candidate ${candidate.id}.episodeSummaries`);
  const requiredKeys = seriesMode === 'duology' ? ['upper', 'lower'] : ['upper', 'middle', 'lower'];
  const actualKeys = Object.keys(summaries).sort();
  if (actualKeys.join(',') !== [...requiredKeys].sort().join(',')) throw new TypeError(`candidate ${candidate.id}.episodeSummaries must contain exactly ${requiredKeys.join(', ')}`);
  const normalized = requiredKeys.map((key) => {
    const summary = text(summaries[key], `candidate ${candidate.id}.episodeSummaries.${key}`);
    if (summary.length < 20 || summary.length > 120) throw new TypeError(`candidate ${candidate.id}.episodeSummaries.${key} must be one concise complete episode story of 20-120 characters`);
    if ((summary.match(/[。！？!?]/g) || []).length > 1) throw new TypeError(`candidate ${candidate.id}.episodeSummaries.${key} must stay within one sentence`);
    return summary;
  });
  if (new Set(normalized).size !== normalized.length) throw new TypeError(`candidate ${candidate.id}.episodeSummaries must describe distinct episode progress`);
}

function capacityEpisodes(seriesMode) {
  if (seriesMode === 'single') return ['overall'];
  if (seriesMode === 'duology') return ['upper', 'lower'];
  return ['upper', 'middle', 'lower'];
}

function validateStoryCapacityRecord(story, candidate, seriesMode, factsById) {
  const candidateId = candidate.id;
  const capacity = record(story.storyCapacityRecord, `record ${candidateId}.storyCapacityRecord`);
  if (capacity.status !== 'PASS') throw new TypeError(`record ${candidateId}.storyCapacityRecord must be PASS`);
  if (capacity.targetFormat !== seriesMode) throw new TypeError(`record ${candidateId}.storyCapacityRecord targetFormat must match ${seriesMode}`);
  if (capacity.fixedFiveStageFormulaApplied !== false) throw new TypeError(`record ${candidateId}.storyCapacityRecord fixedFiveStageFormulaApplied must be false; fixed five-stage capacity is not universal`);
  if (capacity.materialDecision !== 'ready_for_current_format') throw new TypeError(`record ${candidateId}.storyCapacityRecord must be ready_for_current_format before display`);
  if (capacity.thinMaterialAction !== 'replace_or_research_before_display') throw new TypeError(`record ${candidateId}.storyCapacityRecord must replace or research thin material before display`);

  const theme = record(capacity.mainThemeBinding, `record ${candidateId}.storyCapacityRecord.mainThemeBinding`);
  if (theme.status !== 'PASS') throw new TypeError(`record ${candidateId} main theme binding must be PASS`);
  if (text(theme.themeLabel, `record ${candidateId} mainThemeBinding.themeLabel`) !== candidate.subject.trim()) {
    throw new TypeError(`record ${candidateId} main theme must match the candidate subject and group scope`);
  }
  text(theme.candidateRelevance, `record ${candidateId} mainThemeBinding.candidateRelevance`);
  const mainline = record(capacity.mainlineCapacityPlan, `record ${candidateId}.storyCapacityRecord.mainlineCapacityPlan`);
  if (mainline.status !== 'PASS') throw new TypeError(`record ${candidateId} mainline capacity plan must be PASS`);
  const following = record(story.candidateFollowingPlan, `record ${candidateId}.candidateFollowingPlan`);
  if (text(mainline.trackingFocus, `record ${candidateId} mainline trackingFocus`) !== text(following.trackingFocus, `record ${candidateId} following trackingFocus`)
    || text(mainline.trackingPromise, `record ${candidateId} mainline trackingPromise`) !== text(following.trackingPromise, `record ${candidateId} following trackingPromise`)) {
    throw new TypeError(`record ${candidateId} story capacity must use the same mainline tracking focus and promise as candidateFollowingPlan`);
  }
  const requiredDevelopmentTypes = strings(mainline.requiredDevelopmentTypes, `record ${candidateId} mainline requiredDevelopmentTypes`);
  if (new Set(requiredDevelopmentTypes).size !== requiredDevelopmentTypes.length) throw new TypeError(`record ${candidateId} requiredDevelopmentTypes must be distinct`);
  text(mainline.richnessReason, `record ${candidateId} mainline richnessReason`);

  const episodes = capacityEpisodes(seriesMode);
  if (!Array.isArray(capacity.plotBeats)) throw new TypeError(`record ${candidateId}.storyCapacityRecord.plotBeats must be an array`);
  const minimumBeatCount = episodes.length * 5;
  if (capacity.plotBeats.length < minimumBeatCount) throw new TypeError(`record ${candidateId} story capacity needs at least five independent plot beats per episode, not a three-step event summary`);
  const beatIds = new Set();
  const factIds = new Set();
  const developments = new Set();
  const stateChanges = new Set();
  const developmentTypes = new Set();
  const beatIdsByEpisode = new Map(episodes.map((episode) => [episode, []]));
  capacity.plotBeats.forEach((rawBeat, index) => {
    const beat = record(rawBeat, `record ${candidateId}.storyCapacityRecord.plotBeats[${index}]`);
    const id = text(beat.id, `record ${candidateId} capacity beat id`);
    const episode = text(beat.episode, `record ${candidateId} capacity beat episode`);
    const developmentType = text(beat.developmentType, `record ${candidateId} capacity development type`);
    const development = text(beat.development, `record ${candidateId} capacity beat development`);
    const stateChange = text(beat.stateChange, `record ${candidateId} capacity beat stateChange`);
    const primaryFactId = text(beat.primaryFactId, `record ${candidateId} capacity beat primaryFactId`);
    text(beat.mainlineContribution, `record ${candidateId} capacity beat mainlineContribution`);
    if (!episodes.includes(episode)) throw new TypeError(`record ${candidateId} capacity beat episode must match current format`);
    if (beatIds.has(id)) throw new TypeError(`record ${candidateId} capacity beat ids must be unique`);
    if (factIds.has(primaryFactId)) throw new TypeError(`record ${candidateId} capacity plot beats need independent fact material instead of rephrasing one fact`);
    if (developments.has(development) || stateChanges.has(stateChange)) throw new TypeError(`record ${candidateId} capacity plot beats must create distinct developments and state changes`);
    if (!factsById.has(primaryFactId)) throw new TypeError(`record ${candidateId} capacity plot beat must bind to the verified fact registry`);
    beatIds.add(id);
    factIds.add(primaryFactId);
    developments.add(development);
    stateChanges.add(stateChange);
    developmentTypes.add(developmentType);
    beatIdsByEpisode.get(episode).push(id);
    if (index > 0) {
      if (text(beat.previousBeatId, `record ${candidateId} capacity previousBeatId`) !== capacity.plotBeats[index - 1].id) {
        throw new TypeError(`record ${candidateId} story capacity nodes must form one connected mainline in order`);
      }
      text(beat.causalConnection, `record ${candidateId} capacity causalConnection`);
    }
  });
  for (const episode of episodes) {
    if (beatIdsByEpisode.get(episode).length < 5) throw new TypeError(`record ${candidateId} ${episode} needs at least five independent plot beats`);
  }
  for (const requiredType of requiredDevelopmentTypes) {
    if (!developmentTypes.has(requiredType)) throw new TypeError(`record ${candidateId} story capacity is missing planned development type ${requiredType}`);
  }

  const narrative = record(capacity.protectedNarrativeSpace, `record ${candidateId}.storyCapacityRecord.protectedNarrativeSpace`);
  if (narrative.auditTreatment !== 'protect_reasonable_storytelling') throw new TypeError(`record ${candidateId} narrative space must protect reasonable storytelling during audit`);
  if (narrative.reasonableReconstructionAllowed !== true || narrative.verbatimSourceNotRequired !== true) {
    throw new TypeError(`record ${candidateId} narrative space must preserve situation-supported scenes, actions, emotions and situational dialogue without requiring verbatim source wording`);
  }
  if (!Array.isArray(narrative.opportunities) || narrative.opportunities.length < episodes.length * 4) {
    throw new TypeError(`record ${candidateId} narrative space needs at least four concrete storytelling opportunities per episode`);
  }
  const opportunityIds = new Set();
  const expressionTypesByEpisode = new Map(episodes.map((episode) => [episode, new Set()]));
  narrative.opportunities.forEach((rawOpportunity, index) => {
    const opportunity = record(rawOpportunity, `record ${candidateId}.protectedNarrativeSpace.opportunities[${index}]`);
    const id = text(opportunity.id, `record ${candidateId} narrative opportunity id`);
    const episode = text(opportunity.episode, `record ${candidateId} narrative opportunity episode`);
    const expressionType = text(opportunity.expressionType, `record ${candidateId} narrative opportunity expressionType`);
    const evidenceClass = text(opportunity.evidenceClass, `record ${candidateId} narrative opportunity evidenceClass`);
    text(opportunity.description, `record ${candidateId} narrative opportunity description`);
    text(opportunity.boundary, `record ${candidateId} narrative opportunity boundary`);
    if (opportunityIds.has(id)) throw new TypeError(`record ${candidateId} narrative opportunity ids must be unique`);
    if (!episodes.includes(episode)) throw new TypeError(`record ${candidateId} narrative opportunity episode must match current format`);
    if (!ALLOWED_NARRATIVE_EXPRESSION_TYPES.has(expressionType)) throw new TypeError(`record ${candidateId} narrative opportunity expressionType is invalid`);
    if (!ALLOWED_NARRATIVE_EVIDENCE_CLASSES.has(evidenceClass)) throw new TypeError(`record ${candidateId} narrative opportunity evidenceClass is invalid`);
    const linkedBeatIds = strings(opportunity.linkedPlotBeatIds, `record ${candidateId} narrative opportunity linkedPlotBeatIds`);
    if (linkedBeatIds.some((beatId) => !beatIds.has(beatId) || !beatIdsByEpisode.get(episode).includes(beatId))) {
      throw new TypeError(`record ${candidateId} narrative opportunity must link to plot beats in the same episode`);
    }
    opportunityIds.add(id);
    expressionTypesByEpisode.get(episode).add(expressionType);
  });
  for (const episode of episodes) {
    const types = expressionTypesByEpisode.get(episode);
    if (!types.has('scene_or_environment') || !types.has('action_process') || (!types.has('emotion_response') && !types.has('situational_dialogue'))) {
      throw new TypeError(`record ${candidateId} ${episode} narrative space must include scene, action and human response or situational dialogue`);
    }
  }
  return capacity;
}

function validateTopicStoryability(payload) {
  record(payload, 'payload');
  const seriesMode = text(payload.seriesMode, 'seriesMode');
  if (!['single', 'duology', 'trilogy'].includes(seriesMode)) throw new TypeError('seriesMode must be single, duology, or trilogy');
  const sourceCopy = text(payload.sourceCopy, 'sourceCopy');
  validateSourceNarrativeFollowingMap(payload, sourceCopy);
  const anchor = record(payload.sourceStoryAnchor, 'sourceStoryAnchor');
  if (!ALLOWED_ANCHOR_TYPES.has(anchor.anchorType)) throw new TypeError('sourceStoryAnchor.anchorType is invalid');
  text(anchor.primaryActionLine, 'sourceStoryAnchor.primaryActionLine');
  text(anchor.boundary, 'sourceStoryAnchor.boundary');
  const labels = requiredAnchorLabels(anchor);
  const anchorQuotes = strings(anchor.anchorEvidenceQuotes, 'sourceStoryAnchor.anchorEvidenceQuotes');
  for (const quote of anchorQuotes) if (!sourceCopy.includes(quote)) throw new TypeError(`anchor evidence must appear in sourceCopy: ${quote}`);
  for (const label of labels) {
    if (!anchorQuotes.some((quote) => quote.includes(label))) throw new TypeError(`anchor label needs direct source evidence: ${label}`);
  }

  const boundaries = record(payload.groupBoundaries, 'groupBoundaries');
  const boundaryB = record(boundaries.B, 'groupBoundaries.B');
  const boundaryC = record(boundaries.C, 'groupBoundaries.C');
  for (const [name, boundary] of [['B', boundaryB], ['C', boundaryC]]) {
    text(boundary.id, `groupBoundaries.${name}.id`);
    text(boundary.definition, `groupBoundaries.${name}.definition`);
    text(boundary.evidenceBasis, `groupBoundaries.${name}.evidenceBasis`);
    const expectedIds = name === 'B' ? ['06', '07', '08', '09', '10'] : ['11', '12', '13', '14', '15'];
    if (!Array.isArray(boundary.candidateIds) || boundary.candidateIds.join(',') !== expectedIds.join(',')) throw new TypeError(`group ${name} boundary candidateIds are invalid`);
  }
  if (!Number.isInteger(boundaryC.startYear) || !Number.isInteger(boundaryC.endYear) || boundaryC.startYear > boundaryC.endYear) throw new TypeError('group C year boundary is invalid');
  const factRegistry = record(payload.factRegistry, 'factRegistry');
  const requiredViralFactorIds = strings(payload.requiredViralFactorIds, 'requiredViralFactorIds');
  if (new Set(requiredViralFactorIds).size !== requiredViralFactorIds.length) throw new TypeError('requiredViralFactorIds must be unique');
  text(factRegistry.revision, 'factRegistry.revision');
  if (!Array.isArray(factRegistry.facts) || factRegistry.facts.length === 0) throw new TypeError('factRegistry.facts must be non-empty');
  const factsById = new Map();
  for (const rawFact of factRegistry.facts) {
    const fact = record(rawFact, 'factRegistry fact');
    const factId = text(fact.factId, 'factRegistry factId');
    if (factsById.has(factId)) throw new TypeError(`duplicate fact registry id ${factId}`);
    text(fact.statement, `fact ${factId}.statement`);
    strings(fact.sourceIds, `fact ${factId}.sourceIds`);
    strings(fact.scopeLabels, `fact ${factId}.scopeLabels`);
    factsById.set(factId, fact);
  }

  if (!Array.isArray(payload.candidates) || payload.candidates.length !== 15) throw new TypeError('candidates must contain exactly 15 items');
  if (!Array.isArray(payload.records) || payload.records.length !== 15) throw new TypeError('records must contain exactly 15 items');
  const recordsById = new Map(payload.records.map((item) => [item.candidateId, item]));
  if (recordsById.size !== 15) throw new TypeError('record candidateId values must be unique');
  const groups = { A: [], B: [], C: [] };
  const entryPointTypes = { A: [], B: [], C: [] };
  const aGroupModes = [];
  const aExtensionStoryIdentities = [];

  payload.candidates.forEach((raw, index) => {
    const candidate = record(raw, `candidate ${index + 1}`);
    const expectedId = String(index + 1).padStart(2, '0');
    if (candidate.id !== expectedId) throw new TypeError(`candidate ${index + 1} id must be ${expectedId}`);
    for (const field of ['title', 'subject', 'corePoint', 'storySummary', 'group']) text(candidate[field], `candidate ${expectedId}.${field}`);
    const storySummary = candidate.storySummary.trim();
    if (storySummary.length < 30 || storySummary.length > 120) throw new TypeError(`candidate ${expectedId}.storySummary must be one concise complete story of 30-120 characters`);
    if ((storySummary.match(/[。！？!?]/g) || []).length > 1) throw new TypeError(`candidate ${expectedId}.storySummary must stay within one sentence`);
    validateEpisodeSummaries(candidate, seriesMode);
    const group = groupKey(candidate.group);
    groups[group].push(candidate.id);
    const story = record(recordsById.get(candidate.id), `record ${candidate.id}`);
    if (story.status !== 'PASS') throw new TypeError(`record ${candidate.id} status must be PASS`);
    text(story.leadType, `record ${candidate.id}.leadType`);
    text(story.leadLabel, `record ${candidate.id}.leadLabel`);
    for (const field of ['obstacleOrConstraint', 'stateChangeOrResult', 'openingMoment', 'endingLanding', 'notChronicleReason']) text(story[field], `record ${candidate.id}.${field}`);
    if (!ALLOWED_ENGINES.has(story.storyEngine)) throw new TypeError(`record ${candidate.id}.storyEngine is invalid`);
    const entryPointType = text(story.entryPointType, `record ${candidate.id}.entryPointType`);
    entryPointTypes[group].push(entryPointType);
    const storyArc = record(story.storyArc, `record ${candidate.id}.storyArc`);
    for (const field of ['mainlineFocus', 'openingState', 'centralProgression', 'payoff']) text(storyArc[field], `record ${candidate.id}.storyArc.${field}`);
    const summaryBindings = record(storyArc.summaryBindings, `record ${candidate.id}.storyArc.summaryBindings`);
    for (const field of ['leadOrFocus', 'centralChange', 'payoff']) {
      const binding = text(summaryBindings[field], `record ${candidate.id}.storyArc.summaryBindings.${field}`);
      if (!storySummary.includes(binding)) throw new TypeError(`record ${candidate.id} story arc ${field} is missing from storySummary`);
    }
    const leadSpecificity = record(story.leadSpecificity, `record ${candidate.id}.leadSpecificity`);
    if (leadSpecificity.status !== 'PASS') throw new TypeError(`record ${candidate.id}.leadSpecificity must be PASS`);
    text(leadSpecificity.evidence, `record ${candidate.id}.leadSpecificity.evidence`);
    if (!Array.isArray(story.factorTransfers)) throw new TypeError(`record ${candidate.id}.factorTransfers must be an array`);
    const transferredIds = story.factorTransfers.map((item, factorIndex) => {
      const transfer = record(item, `record ${candidate.id}.factorTransfers[${factorIndex}]`);
      const factorId = text(transfer.factorId, `record ${candidate.id}.factorTransfers factorId`);
      text(transfer.sourceMechanism, `record ${candidate.id}.factorTransfers ${factorId}.sourceMechanism`);
      text(transfer.candidateRealization, `record ${candidate.id}.factorTransfers ${factorId}.candidateRealization`);
      return factorId;
    });
    if (new Set(transferredIds).size !== transferredIds.length || transferredIds.length !== requiredViralFactorIds.length || requiredViralFactorIds.some((id) => !transferredIds.includes(id))) {
      throw new TypeError(`record ${candidate.id}.factorTransfers must carry every required viral factor exactly once`);
    }
    if (!Array.isArray(story.storyNodes) || story.storyNodes.length < 3) throw new TypeError(`record ${candidate.id} needs at least three material-backed story nodes for its following plan`);
    const storyNodeIds = new Set(); const factIds = new Set(); const normalizedStoryNodes = [];
    story.storyNodes.forEach((rawNode, nodeIndex) => {
      const node = record(rawNode, `record ${candidate.id} story node ${nodeIndex + 1}`);
      const id = text(node.id, `record ${candidate.id} story node id`);
      const factId = text(node.factId, `record ${candidate.id} story node factId`);
      const carrierLabel = text(node.carrierLabel, `record ${candidate.id} story node carrierLabel`);
      const development = text(node.development, `record ${candidate.id} story node development`);
      text(node.trackingContribution, `record ${candidate.id} story node trackingContribution`);
      if (storyNodeIds.has(id)) throw new TypeError(`record ${candidate.id} story node ids must be unique`);
      if (factIds.has(factId)) throw new TypeError(`record ${candidate.id} factId values must be unique; duplicate factId ${factId}`);
      const scopes = strings(node.scopeLabels, `record ${candidate.id} story node scopeLabels`);
      if (group === 'A' && labels.some((label) => !scopes.includes(label))) throw new TypeError(`record ${candidate.id} story node scope must retain every source anchor`);
      const fact = factsById.get(factId);
      if (!fact || !fact.statement.includes(carrierLabel) || !fact.statement.includes(development) || scopes.some((scope) => !fact.scopeLabels.includes(scope) || !fact.statement.includes(scope))) throw new TypeError(`record ${candidate.id} story node is not bound to its verified fact registry scope, carrier and development`);
      storyNodeIds.add(id); factIds.add(factId);
      normalizedStoryNodes.push({ id, carrierLabel });
    });
    const broadActionFlags = normalizedStoryNodes.map((node) => BROAD_COLLECTIVE_PATTERNS.some((pattern) => pattern.test(node.carrierLabel)));
    if (broadActionFlags.every(Boolean) || broadActionFlags.some((isBroad, index) => isBroad && broadActionFlags[index + 1])) {
      throw new TypeError(`record ${candidate.id} broad collective cannot continuously replace a concrete story carrier`);
    }
    validateStoryCapacityRecord(story, candidate, seriesMode, factsById);
    validateFollowingPlan(story, candidate, seriesMode, normalizedStoryNodes);
    const retention = record(story.anchorRetention, `record ${candidate.id}.anchorRetention`);
    if (group === 'A') {
      const aGroupMode = text(story.aGroupMode, `record ${candidate.id}.aGroupMode`);
      if (!['source_story_reframe', 'anchor_story_extension'].includes(aGroupMode)) throw new TypeError(`A record ${candidate.id} A group mode is invalid`);
      const sourceStoryRelation = record(story.sourceStoryRelation, `record ${candidate.id}.sourceStoryRelation`);
      if (sourceStoryRelation.status !== 'PASS') throw new TypeError(`A record ${candidate.id}.sourceStoryRelation must be PASS`);
      const overlapMode = text(sourceStoryRelation.overlapMode, `record ${candidate.id}.sourceStoryRelation.overlapMode`);
      const storyIdentity = text(sourceStoryRelation.storyIdentity, `record ${candidate.id}.sourceStoryRelation.storyIdentity`);
      text(sourceStoryRelation.difference, `record ${candidate.id}.sourceStoryRelation.difference`);
      if (aGroupMode === 'source_story_reframe' && overlapMode !== 'same_primary_story') throw new TypeError(`A record ${candidate.id} same-story reframe must use same_primary_story`);
      if (aGroupMode === 'anchor_story_extension' && overlapMode !== 'partial_overlap_or_distinct_story') throw new TypeError(`A record ${candidate.id} anchor story extension must use partial_overlap_or_distinct_story`);
      aGroupModes.push(aGroupMode);
      if (aGroupMode === 'anchor_story_extension') aExtensionStoryIdentities.push(storyIdentity);
      if (retention.status !== 'PASS') throw new TypeError(`A record ${candidate.id} anchorRetention must be PASS`);
      const retained = strings(retention.retainedLabels, `record ${candidate.id}.anchorRetention.retainedLabels`);
      const evidence = strings(retention.evidenceQuotes, `record ${candidate.id}.anchorRetention.evidenceQuotes`);
      const visible = `${candidate.title}\n${candidate.subject}\n${candidate.corePoint}\n${candidate.storySummary}`;
      for (const label of labels) {
        if (!retained.includes(label) || !visible.includes(label)) throw new TypeError(`A record ${candidate.id} must retain anchor ${label}`);
      }
      for (const quote of evidence) if (!sourceCopy.includes(quote)) throw new TypeError(`record ${candidate.id} anchor evidence must appear in sourceCopy`);
      const contrast = record(story.sourceEntryContrast, `record ${candidate.id}.sourceEntryContrast`);
      if (contrast.status !== 'PASS') throw new TypeError(`A record ${candidate.id}.sourceEntryContrast must be PASS`);
      text(contrast.sourceEntry, `record ${candidate.id}.sourceEntryContrast.sourceEntry`);
      const candidateEntry = text(contrast.candidateEntry, `record ${candidate.id}.sourceEntryContrast.candidateEntry`);
      text(contrast.difference, `record ${candidate.id}.sourceEntryContrast.difference`);
      if (!candidateEntry.includes(entryPointType) && !entryPointType.includes(candidateEntry)) throw new TypeError(`A record ${candidate.id} entry point contrast must bind entryPointType`);
    }
    const membership = record(story.groupMembership, `record ${candidate.id}.groupMembership`);
    text(membership.evidence, `record ${candidate.id}.groupMembership.evidence`);
    if (group === 'A' && (membership.type !== 'source_anchor' || membership.boundaryId !== 'source-anchor')) throw new TypeError(`group A record ${candidate.id} boundary is invalid`);
    if (group === 'B' && (membership.type !== 'same_series' || membership.boundaryId !== boundaryB.id)) throw new TypeError(`group B record ${candidate.id} boundary is invalid`);
    if (group === 'C') {
      if (membership.type !== 'same_era' || membership.boundaryId !== boundaryC.id) throw new TypeError(`group C record ${candidate.id} boundary is invalid`);
      if (!Number.isInteger(membership.year) || membership.year < boundaryC.startYear || membership.year > boundaryC.endYear) throw new TypeError(`group C record ${candidate.id} year is outside boundary`);
    }
    if (group === 'B' || group === 'C') {
      const membershipFact = factsById.get(text(membership.evidenceFactId, `record ${candidate.id}.groupMembership.evidenceFactId`));
      if (!membershipFact || !membershipFact.scopeLabels.includes(membership.boundaryId) || !membershipFact.statement.includes(candidate.subject)) throw new TypeError(`record ${candidate.id} membership fact does not verify its subject and boundary`);
      if (group === 'C' && membershipFact.year !== membership.year) throw new TypeError(`group C record ${candidate.id} membership year is not fact-bound`);
    }
  });

  for (const [key, ids] of Object.entries(groups)) {
    if (ids.length !== 5) throw new TypeError(`group ${key} must contain exactly 5 candidates`);
    const engineCount = new Set(ids.map((id) => recordsById.get(id).storyEngine)).size;
    const minimum = key === 'A' ? 5 : 3;
    if (engineCount < minimum) throw new TypeError(`group ${key} storyEngine diversity must be at least ${minimum}`);
  }
  if (new Set(entryPointTypes.A).size !== 5) throw new TypeError('A group entry point types must contain five distinct story entry points');
  if (aGroupModes.filter((mode) => mode === 'source_story_reframe').length !== 1 || aGroupModes.filter((mode) => mode === 'anchor_story_extension').length !== 4) {
    throw new TypeError('A group mode must contain one same-story reframe and four anchor story extensions');
  }
  if (new Set(aExtensionStoryIdentities).size !== 4) throw new TypeError('A group extension storyIdentity values must represent four distinct stories');

  return { ok: true, count: 15, groups: { A: 5, B: 5, C: 5 } };
}

async function readStdin() {
  let input = '';
  process.stdin.setEncoding('utf8');
  for await (const chunk of process.stdin) input += chunk;
  return input;
}

if (require.main === module) {
  readStdin().then((input) => process.stdout.write(`${JSON.stringify(validateTopicStoryability(JSON.parse(input)))}\n`))
    .catch((error) => { process.stderr.write(`Topic storyability validation failed: ${error.message}\n`); process.exitCode = 1; });
}

module.exports = { validateTopicStoryability };
