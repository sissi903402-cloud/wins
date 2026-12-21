const assert = require('node:assert/strict');
const test = require('node:test');

const { validateTopicStoryability } = require('../scripts/validate-topic-storyability');

const ENGINES = ['危机行动', '关键选择', '人物关系', '物件线索', '结果余波'];
const ENTRY_TYPES = ['人物决定', '阻援任务', '关键位置', '物件失灵', '结果余波'];
const REQUIRED_FACTORS = ['factor-hook', 'factor-pressure', 'factor-payoff'];

function buildStoryCapacityRecord({ id, leadLabel, scopeLabels, seriesMode, facts, themeLabel, trackingFocus, trackingPromise }) {
  const episodes = seriesMode === 'single' ? ['overall'] : seriesMode === 'duology' ? ['upper', 'lower'] : ['upper', 'middle', 'lower'];
  const developmentTypes = ['situation_detail', 'new_constraint', 'human_response', 'knowledge_or_state_change', 'stage_payoff'];
  const plotBeats = [];
  const opportunities = [];
  episodes.forEach((episode, episodeIndex) => {
    developmentTypes.forEach((developmentType, beatIndex) => {
      const beatId = `${id}-${seriesMode}-${episode}-beat-${beatIndex + 1}`;
      const factId = `${id}-${seriesMode}-${episode}-capacity-fact-${beatIndex + 1}`;
      const development = `${leadLabel}在${episode}阶段发生第${beatIndex + 1}个独立进展`;
      const stateChange = `${episode}阶段的局面由状态${beatIndex + 1}转为状态${beatIndex + 2}`;
      const previousBeat = plotBeats.at(-1);
      plotBeats.push({
        id: beatId,
        episode,
        developmentType,
        development,
        stateChange,
        primaryFactId: factId,
        mainlineContribution: `第${beatIndex + 1}个进展继续推进${trackingPromise}`,
        ...(previousBeat ? { previousBeatId: previousBeat.id, causalConnection: '前一进展造成新的处境并引出当前进展' } : {}),
      });
      facts.push({ factId, statement: `${scopeLabels.join('与')}中的${development}，${stateChange}`, sourceIds: [`capacity-source-${id}-${episodeIndex}-${beatIndex}`], scopeLabels, year: 1935 });
    });
    const opportunityTypes = ['scene_or_environment', 'action_process', 'emotion_response', 'situational_dialogue'];
    opportunityTypes.forEach((expressionType, opportunityIndex) => {
      opportunities.push({
        id: `${id}-${seriesMode}-${episode}-narrative-${opportunityIndex + 1}`,
        episode,
        expressionType,
        evidenceClass: opportunityIndex < 2 ? 'verified_detail' : 'situation_supported_reconstruction',
        description: `${episode}阶段用${expressionType}把人物处境和局势变化讲成可见的故事瞬间`,
        boundary: '只增强现场、动作和即时反应，不增加重大行动、决定性动机、人物原话或改变结果',
        linkedPlotBeatIds: [`${id}-${seriesMode}-${episode}-beat-${Math.min(opportunityIndex + 1, 5)}`],
      });
    });
  });
  return {
    status: 'PASS',
    targetFormat: seriesMode,
    fixedFiveStageFormulaApplied: false,
    materialDecision: 'ready_for_current_format',
    thinMaterialAction: 'replace_or_research_before_display',
    mainThemeBinding: { status: 'PASS', themeLabel, candidateRelevance: `${trackingFocus}直接发生在当前大主题范围内` },
    mainlineCapacityPlan: {
      status: 'PASS', trackingFocus, trackingPromise, requiredDevelopmentTypes: developmentTypes,
      richnessReason: '每个节点都由不同材料支撑，并让同一追踪问题发生新的变化',
    },
    plotBeats,
    protectedNarrativeSpace: {
      auditTreatment: 'protect_reasonable_storytelling',
      reasonableReconstructionAllowed: true,
      verbatimSourceNotRequired: true,
      opportunities,
    },
  };
}

function applyStoryCapacityMode(payload, seriesMode) {
  payload.seriesMode = seriesMode;
  payload.records.forEach((story) => {
    story.storyCapacityRecord = buildStoryCapacityRecord({
      id: story.candidateId,
      leadLabel: story.leadLabel,
      scopeLabels: story.storyNodes[0].scopeLabels,
      seriesMode,
      facts: payload.factRegistry.facts,
      themeLabel: payload.candidates[Number(story.candidateId) - 1].subject,
      trackingFocus: story.candidateFollowingPlan.trackingFocus,
      trackingPromise: story.candidateFollowingPlan.trackingPromise,
    });
  });
}

function validPayload(fixtureName = 'topic-storyability-event.json') {
  const base = structuredClone(require(`./fixtures/${fixtureName}`));
  const sourceLabels = [
    ...base.sourceStoryAnchor.personLabels,
    base.sourceStoryAnchor.eventLabel,
    base.sourceStoryAnchor.groupLabel,
  ].filter(Boolean);
  const candidates = [];
  const records = [];
  const facts = [];
  for (let index = 1; index <= 15; index += 1) {
    const group = index <= 5 ? 'A组源稿锚定' : index <= 10 ? 'B组同系列' : 'C组同时代';
    const id = String(index).padStart(2, '0');
    const isA = index <= 5;
    const labels = [
      ...base.sourceStoryAnchor.personLabels,
      base.sourceStoryAnchor.eventLabel,
      base.sourceStoryAnchor.groupLabel,
    ].filter(Boolean);
    const anchorText = isA ? labels.join('与') : index <= 10 ? '长征同系列人物' : '同时代人物';
    const leadLabel = index % 2 ? `人物${id}` : `渡口搜索小队${id}`;
    candidates.push({
      id,
      title: `${anchorText}切口${id}`,
      subject: anchorText,
      corePoint: `${anchorText}中的行动与变化`,
      storySummary: `${leadLabel}在道路被封锁时停在路口，他们先改变走法，再穿过封锁，最终带着结果离开现场。`,
      group,
    });
    const storyNodes = [1, 2, 3].map((n) => ({
      id: `${id}-a${n}`,
      factId: `${id}-f${n}`,
      carrierLabel: leadLabel,
      development: `进展${n}`,
      trackingContribution: `第${n}步继续推动${leadLabel}穿过封锁并带回结果`,
      scopeLabels: isA ? labels : [anchorText],
    }));
    storyNodes.forEach((node) => facts.push({ factId: node.factId, statement: `${node.scopeLabels.join('与')}中的${leadLabel}发生${node.development}`, sourceIds: [`source-${id}`], scopeLabels: node.scopeLabels, year: 1935 }));
    const trackingFocus = `${leadLabel}怎样穿过封锁`;
    const trackingPromise = `${leadLabel}能否完成任务并带回结果`;
    const storyCapacityRecord = buildStoryCapacityRecord({ id, leadLabel, scopeLabels: isA ? labels : [anchorText], seriesMode: 'single', facts, themeLabel: anchorText, trackingFocus, trackingPromise });
    if (!isA) facts.push({ factId: `${id}-membership`, statement: `${anchorText}经核实属于${index <= 10 ? '长征同系列' : '1934至1936年历史阶段'}`, sourceIds: [`source-${id}`], scopeLabels: [index <= 10 ? 'long-march-series' : 'long-march-era'], year: 1935 });
    records.push({
      candidateId: id,
      aGroupMode: isA ? (index === 1 ? 'source_story_reframe' : 'anchor_story_extension') : 'N/A',
      sourceStoryRelation: isA ? {
        status: 'PASS',
        overlapMode: index === 1 ? 'same_primary_story' : 'partial_overlap_or_distinct_story',
        storyIdentity: index === 1 ? 'source-primary-story' : `anchor-extension-story-${id}`,
        difference: index === 1 ? '保留源稿同一主故事，改用新的切入口与信息顺序' : '保留源稿锚点和必要背景，另立核心冲突、行动链与结果',
      } : { status: 'N/A' },
      anchorRetention: {
        status: isA ? 'PASS' : 'N/A',
        retainedLabels: isA ? labels : [],
        evidenceQuotes: isA ? base.sourceStoryAnchor.anchorEvidenceQuotes : [],
      },
      leadType: index % 2 ? 'person' : 'core_group',
      leadLabel,
      candidateFollowingPlan: {
        status: 'PASS',
        trackingFocus,
        trackingPromise,
        storySpecificReason: `当前故事的压力、选择和结果都围绕${leadLabel}展开`,
        sourceMechanismTransfer: '只迁移参考稿持续制造追踪期待的作用，不复制固定人物数量或行动顺序',
        storyNodeIds: storyNodes.map((node) => node.id),
        transitions: storyNodes.slice(1).map((node, nodeIndex) => ({
          fromStoryNodeId: storyNodes[nodeIndex].id,
          toStoryNodeId: node.id,
          causeOrConnection: '前一进展改变处境并引出下一进展',
          effectOnMainline: `继续推进${trackingPromise}`,
        })),
      },
      storyNodes,
      storyCapacityRecord,
      obstacleOrConstraint: '道路被封锁',
      stateChangeOrResult: '行动后处境发生变化',
      openingMoment: '人物在路口停下并作出选择',
      endingLanding: '人物带着结果离开现场',
      storyEngine: ENGINES[(index - 1) % ENGINES.length],
      entryPointType: ENTRY_TYPES[(index - 1) % ENTRY_TYPES.length],
      storyArc: {
        mainlineFocus: `${leadLabel}能否穿过封锁并带回结果`,
        openingState: `${leadLabel}在道路被封锁时停在路口`,
        centralProgression: '改变走法后穿过封锁',
        payoff: '带着结果离开现场',
        summaryBindings: {
          leadOrFocus: leadLabel,
          centralChange: '改变走法',
          payoff: '带着结果离开现场',
        },
      },
      sourceEntryContrast: isA ? {
        status: 'PASS',
        sourceEntry: '源稿从总结果进入',
        candidateEntry: ENTRY_TYPES[(index - 1) % ENTRY_TYPES.length],
        difference: '改用不同人物、任务、位置、物件或结果阶段进入同一锚点事件',
      } : { status: 'N/A' },
      leadSpecificity: { status: 'PASS', evidence: `锁定${leadLabel}持续行动` },
      factorTransfers: REQUIRED_FACTORS.map((factorId) => ({
        factorId,
        sourceMechanism: `${factorId}在源稿中的停留或推进作用`,
        candidateRealization: `${factorId}由当前人物的具体行动承接`,
      })),
      notChronicleReason: '由连续行动推动，不靠年份和意义串联',
      status: 'PASS',
      groupMembership: isA ? { type: 'source_anchor', boundaryId: 'source-anchor', evidence: labels.join('与') }
        : index <= 10
          ? { type: 'same_series', boundaryId: 'long-march-series', evidence: '候选属于长征同系列', evidenceFactId: `${id}-membership`, year: 1935 }
          : { type: 'same_era', boundaryId: 'long-march-era', evidence: '候选发生在界定时期', evidenceFactId: `${id}-membership`, year: 1935 },
    });
  }
  return {
    ...base,
    seriesMode: 'single',
    sourceNarrativeFollowingMap: {
      status: 'PASS',
      sampleTreatment: 'reference_only',
      trackingFocus: base.sourceStoryAnchor.primaryActionLine,
      trackingPromise: `源稿中的${sourceLabels.join('与')}行动最后会带来什么结果`,
      observedFollowingMechanisms: ['具体行动连续推进', '局势变化后调整关注对象'],
      sourceEvidenceQuotes: [base.sourceStoryAnchor.anchorEvidenceQuotes[0]],
    },
    groupBoundaries: {
      B: { id: 'long-march-series', definition: '长征相关人物与事件', evidenceBasis: '候选需有可核实的长征归属', candidateIds: ['06', '07', '08', '09', '10'] },
      C: { id: 'long-march-era', definition: '长征主要历史阶段', evidenceBasis: '按1934至1936年边界判断', startYear: 1934, endYear: 1936, candidateIds: ['11', '12', '13', '14', '15'] },
    },
    factRegistry: { revision: 'facts-r1', facts },
    requiredViralFactorIds: REQUIRED_FACTORS,
    candidates,
    records,
  };
}

test('accepts fifteen storyable candidates while retaining an event anchor in every A item', () => {
  assert.deepEqual(validateTopicStoryability(validPayload()), {
    ok: true,
    count: 15,
    groups: { A: 5, B: 5, C: 5 },
  });
});

test('rejects a candidate set that has only three fact actions and no story-capacity or protected narrative-space record', () => {
  const payload = validPayload();
  delete payload.records[0].storyCapacityRecord;
  assert.throws(
    () => validateTopicStoryability(payload),
    /storyCapacityRecord|story capacity|故事容量|narrative space/i,
  );
});

test('rejects a three-beat event outline even when it is labeled as a complete story', () => {
  const payload = validPayload();
  payload.records[0].storyCapacityRecord.plotBeats = payload.records[0].storyCapacityRecord.plotBeats.slice(0, 3);
  assert.throws(() => validateTopicStoryability(payload), /five independent plot beats|three-step event summary|story capacity/i);
});

test('accepts five material-backed relationship developments without forcing entry-pressure-action-turn-result labels', () => {
  const payload = validPayload();
  const candidate = payload.candidates[0];
  const story = payload.records[0];
  const types = ['relationship_baseline', 'object_clue', 'misunderstanding_shift', 'relationship_change', 'emotional_payoff'];
  story.storyEngine = '人物关系';
  payload.records[2].storyEngine = '危机行动';
  story.storyCapacityRecord.fixedFiveStageFormulaApplied = false;
  story.storyCapacityRecord.mainThemeBinding = {
    status: 'PASS', themeLabel: candidate.subject, candidateRelevance: '照片线始终属于当前锚点人物与事件',
  };
  story.storyCapacityRecord.mainlineCapacityPlan = {
    status: 'PASS',
    trackingFocus: story.candidateFollowingPlan.trackingFocus,
    trackingPromise: story.candidateFollowingPlan.trackingPromise,
    requiredDevelopmentTypes: types,
    richnessReason: '五个节点依次改变观众对照片和人物关系的理解',
  };
  story.storyCapacityRecord.plotBeats.forEach((beat, index) => {
    beat.developmentType = types[index];
    delete beat.beatType;
    beat.mainlineContribution = `第${index + 1}步继续揭开照片背后的关系真相`;
    if (index > 0) {
      beat.previousBeatId = story.storyCapacityRecord.plotBeats[index - 1].id;
      beat.causalConnection = '前一个发现引出新的理解和下一步追查';
    }
  });
  story.storyArc = {
    mainlineFocus: '人物怎样重新理解照片背后的关系',
    openingState: `${story.leadLabel}一直误解照片中的关系`,
    centralProgression: '照片背后的字让原先理解发生变化',
    payoff: '终于明白多年等待的对象',
    summaryBindings: { leadOrFocus: story.leadLabel, centralChange: '改变走法', payoff: '带着结果离开现场' },
  };

  assert.doesNotThrow(() => validateTopicStoryability(payload));
});

test('rejects a capacity record that restores the global five-stage formula', () => {
  const payload = validPayload();
  payload.records[0].storyCapacityRecord.fixedFiveStageFormulaApplied = true;
  assert.throws(() => validateTopicStoryability(payload), /fixed five-stage|fixedFiveStage|固定五段/i);
});

test('rejects rich-looking nodes that do not form one connected mainline', () => {
  const payload = validPayload();
  const beats = payload.records[0].storyCapacityRecord.plotBeats;
  beats[3].previousBeatId = 'unrelated-story-node';
  beats[3].causalConnection = '突然插入同一时期的另一件事';
  assert.throws(() => validateTopicStoryability(payload), /mainline|previousBeatId|connected|主线/i);
});

test('rejects a mainline capacity plan that drifts outside the candidate big theme', () => {
  const payload = validPayload();
  payload.records[0].storyCapacityRecord.mainThemeBinding = {
    status: 'PASS', themeLabel: '另一个无关历史事件', candidateRelevance: '同一时期发生',
  };
  assert.throws(() => validateTopicStoryability(payload), /main theme|mainTheme|大主题/i);
});

test('keeps situation-supported scenes, actions, emotions and situational dialogue as protected narrative space', () => {
  const payload = validPayload();
  payload.records.forEach((story) => {
    story.storyCapacityRecord.protectedNarrativeSpace.opportunities.forEach((opportunity) => {
      opportunity.evidenceClass = 'situation_supported_reconstruction';
    });
  });
  assert.doesNotThrow(() => validateTopicStoryability(payload));
});

test('rejects audit treatment that flattens protected narrative space into a fact summary', () => {
  const payload = validPayload();
  payload.records[0].storyCapacityRecord.protectedNarrativeSpace.auditTreatment = 'delete_without_verbatim_source';
  assert.throws(() => validateTopicStoryability(payload), /protect reasonable storytelling|narrative space|故事化/i);
});

test('requires both person and event labels for a dual anchor', () => {
  const payload = validPayload('topic-storyability-person.json');
  payload.records[0].anchorRetention.retainedLabels = ['陈树湘'];
  assert.throws(() => validateTopicStoryability(payload), /anchor.*湘江战役|湘江战役.*anchor/i);
});

test('rejects A-group drift away from the source event', () => {
  const payload = validPayload();
  payload.records[1].anchorRetention.retainedLabels = ['长征'];
  assert.throws(() => validateTopicStoryability(payload), /anchor.*湘江战役|湘江战役.*anchor/i);
});

test('rejects unsupported anchor evidence and fewer than three sourced action nodes', () => {
  const evidence = validPayload();
  evidence.sourceStoryAnchor.anchorEvidenceQuotes = ['源稿里没有的证据'];
  evidence.records.slice(0, 5).forEach((record) => { record.anchorRetention.evidenceQuotes = ['源稿里没有的证据']; });
  assert.throws(() => validateTopicStoryability(evidence), /evidence.*source|source.*evidence/i);

  const actions = validPayload();
  actions.records[7].storyNodes = actions.records[7].storyNodes.slice(0, 2);
  assert.throws(() => validateTopicStoryability(actions), /three.*story|story.*3|story nodes/i);
});

test('rejects duplicate fact/action nodes and knowledge-only records', () => {
  const duplicate = validPayload();
  duplicate.records[4].storyNodes[2].factId = duplicate.records[4].storyNodes[1].factId;
  assert.throws(() => validateTopicStoryability(duplicate), /factId.*unique|duplicate.*fact/i);

  const knowledge = validPayload();
  knowledge.records[4].obstacleOrConstraint = '';
  assert.throws(() => validateTopicStoryability(knowledge), /obstacleOrConstraint/);
});

test('allows a fact-bound specific formation as one stage actor without turning it into a universal template', () => {
  const payload = validPayload();
  const story = payload.records[1];
  story.storyNodes.forEach((node) => {
    node.carrierLabel = '第七十四军';
    node.trackingContribution = '第七十四军的阶段行动继续推动当前故事承诺';
    const fact = payload.factRegistry.facts.find((item) => item.factId === node.factId);
    fact.statement = `${node.scopeLabels.join('与')}中的第七十四军发生${node.development}`;
  });
  assert.doesNotThrow(() => validateTopicStoryability(payload));
});

test('requires the following plan to cover every main action node exactly once', () => {
  const payload = validPayload();
  payload.records[1].candidateFollowingPlan.storyNodeIds = payload.records[1].candidateFollowingPlan.storyNodeIds.slice(0, 2);
  assert.throws(() => validateTopicStoryability(payload), /following plan|storyNodeIds|story node/i);
});

test('accepts a source-adaptive multi-actor story when every handoff advances one tracking promise', () => {
  const payload = validPayload();
  const story = payload.records[0];
  const actors = ['前线观察员', '阻击小队', '渡口护送队'];
  story.storyNodes.forEach((node, index) => {
    node.carrierLabel = actors[index];
    node.trackingContribution = `${actors[index]}接力推进主力能否及时过江这一追踪问题`;
    const fact = payload.factRegistry.facts.find((item) => item.factId === node.factId);
    fact.statement = `${node.scopeLabels.join('与')}中的${actors[index]}发生${node.development}`;
  });
  story.candidateFollowingPlan.trackingFocus = '三支具体队伍怎样接力为主力争取渡江时间';
  story.candidateFollowingPlan.trackingPromise = '主力能否在封锁收紧前通过湘江';
  story.storyCapacityRecord.mainlineCapacityPlan.trackingFocus = story.candidateFollowingPlan.trackingFocus;
  story.storyCapacityRecord.mainlineCapacityPlan.trackingPromise = story.candidateFollowingPlan.trackingPromise;
  story.candidateFollowingPlan.transitions = [
    { fromStoryNodeId: '01-a1', toStoryNodeId: '01-a2', causeOrConnection: '观察员发现封锁逼近，阻击任务随即启动', effectOnMainline: '追踪线从发现危险推进到争取时间' },
    { fromStoryNodeId: '01-a2', toStoryNodeId: '01-a3', causeOrConnection: '阻击小队争取到短暂窗口，护送队立即接手', effectOnMainline: '追踪线从拖住敌人推进到主力过江' },
  ];

  assert.doesNotThrow(() => validateTopicStoryability(payload));
});

test('rejects an actor change without a causal handoff tied to the tracking promise', () => {
  const payload = validPayload();
  const story = payload.records[0];
  story.storyNodes[1].carrierLabel = '另一支队伍';
  story.storyNodes[1].trackingContribution = '另一支队伍突然开始另一段行动';
  story.candidateFollowingPlan.transitions = [];
  const fact = payload.factRegistry.facts.find((item) => item.factId === story.storyNodes[1].factId);
  fact.statement = `${story.storyNodes[1].scopeLabels.join('与')}中的另一支队伍发生${story.storyNodes[1].development}`;

  assert.throws(() => validateTopicStoryability(payload), /transition|mainline|切换|tracking/i);
});

test('rejects broad collectives as the only action carriers while allowing them as context', () => {
  const payload = validPayload();
  const story = payload.records[0];
  story.storyNodes.forEach((node) => {
    node.carrierLabel = '中国军队';
    node.trackingContribution = '中国军队继续推进战局';
    const fact = payload.factRegistry.facts.find((item) => item.factId === node.factId);
    fact.statement = `${node.scopeLabels.join('与')}中的中国军队发生${node.development}`;
  });

  assert.throws(() => validateTopicStoryability(payload), /broad collective|具体行动主体|宽泛集合/i);
});

test('requires every source sample to be marked reference-only instead of a universal template', () => {
  const payload = validPayload();
  payload.sourceNarrativeFollowingMap.sampleTreatment = 'universal_template';
  assert.throws(() => validateTopicStoryability(payload), /reference_only|reference only|参考样本/i);
});

test('allows different episode actors when each episode advances the same overall tracking line', () => {
  const payload = validPayload();
  applyStoryCapacityMode(payload, 'duology');
  payload.candidates.forEach((candidate, index) => {
    candidate.episodeSummaries = {
      upper: `侦察员先发现封锁正在收紧并送出消息，给后续阻击行动留下一个短暂窗口。`,
      lower: `阻击小队接过任务拖住追兵，最终让护送队带着主力穿过封锁并完成撤离。`,
    };
    payload.records[index].candidateFollowingPlan.episodeBindings = {
      upper: { summaryBinding: '留下一个短暂窗口', progression: '发现危险并制造行动窗口' },
      lower: { summaryBinding: '完成撤离', progression: '接力完成追踪问题的最终兑现' },
    };
  });

  assert.doesNotThrow(() => validateTopicStoryability(payload));
});

test('rejects a group whose five candidates all use the same story engine', () => {
  const payload = validPayload();
  payload.records.slice(5, 10).forEach((record) => { record.storyEngine = '危机行动'; });
  assert.throws(() => validateTopicStoryability(payload), /storyEngine.*diversity|diversity.*storyEngine/i);
});

test('rejects a forged anchor label supported only by an unrelated source quote', () => {
  const payload = validPayload();
  payload.sourceStoryAnchor.eventLabel = '虚构战役';
  payload.records.slice(0, 5).forEach((record) => {
    record.anchorRetention.retainedLabels = ['虚构战役'];
    record.storyNodes.forEach((node) => { node.scopeLabels = ['虚构战役']; });
  });
  payload.candidates.slice(0, 5).forEach((candidate) => {
    candidate.title = `虚构战役${candidate.id}`;
    candidate.subject = '虚构战役';
    candidate.corePoint = '虚构战役中的行动';
  });
  assert.throws(() => validateTopicStoryability(payload), /anchor label.*evidence|evidence.*anchor label/i);
});

test('rejects an A item whose actions belong to another event despite mentioning the anchor', () => {
  const payload = validPayload();
  payload.records[0].storyNodes.forEach((node) => { node.scopeLabels = ['四渡赤水']; });
  assert.throws(() => validateTopicStoryability(payload), /action.*scope|scope.*anchor/i);
});

test('rejects B and C candidates outside their declared series or era boundary', () => {
  const series = validPayload();
  series.records[5].groupMembership.boundaryId = 'unrelated-series';
  assert.throws(() => validateTopicStoryability(series), /group B.*boundary|boundary.*group B/i);

  const era = validPayload();
  era.records[10].groupMembership.year = 1949;
  assert.throws(() => validateTopicStoryability(era), /group C.*year|year.*boundary/i);
});

test('rejects action or membership claims that are not bound to the verified fact registry', () => {
  const action = validPayload();
  action.records[0].storyNodes[0].development = '四渡赤水行动';
  assert.throws(() => validateTopicStoryability(action), /fact registry|fact.*action|action.*fact/i);

  const membership = validPayload();
  membership.candidates[5].subject = '秦始皇统一六国';
  assert.throws(() => validateTopicStoryability(membership), /membership.*fact|fact.*subject|verified|main theme/i);
});

test('rejects a topic card whose visible one-sentence story does not contain a complete action arc', () => {
  const payload = validPayload();
  payload.candidates[0].storySummary = '这条内容主要讲湘江战役为什么重要。';
  assert.throws(() => validateTopicStoryability(payload), /storySummary|story arc|summaryBindings/i);
});

test('rejects an A group that only renames the same story entry point', () => {
  const payload = validPayload();
  payload.records.slice(0, 5).forEach((record) => {
    record.entryPointType = '战役总结果';
    record.sourceEntryContrast.candidateEntry = '战役总结果';
  });
  assert.throws(() => validateTopicStoryability(payload), /entry point|entryPoint|切入点/i);
});

test('requires exactly one same-story reframe and four distinct anchor story extensions in group A', () => {
  const tooManyReframes = validPayload();
  tooManyReframes.records[1].aGroupMode = 'source_story_reframe';
  tooManyReframes.records[1].sourceStoryRelation.overlapMode = 'same_primary_story';
  tooManyReframes.records[1].sourceStoryRelation.storyIdentity = 'source-primary-story';
  assert.throws(() => validateTopicStoryability(tooManyReframes), /one same-story|four.*extension|A group mode/i);

  const duplicateExtensions = validPayload();
  duplicateExtensions.records[2].sourceStoryRelation.storyIdentity = duplicateExtensions.records[1].sourceStoryRelation.storyIdentity;
  assert.throws(() => validateTopicStoryability(duplicateExtensions), /extension.*distinct|storyIdentity|different stor/i);
});

test('rejects a candidate that does not carry every required viral factor into its story plan', () => {
  const payload = validPayload();
  payload.records[3].factorTransfers = payload.records[3].factorTransfers.slice(0, 2);
  assert.throws(() => validateTopicStoryability(payload), /viral factor|factorTransfers|爆款因子/i);
});

test('requires overall upper and lower summaries for every two-part candidate', () => {
  const payload = validPayload();
  applyStoryCapacityMode(payload, 'duology');
  payload.candidates.forEach((candidate) => {
    candidate.episodeSummaries = {
      upper: `${payload.records[Number(candidate.id) - 1].leadLabel}先在压力下作出行动，局势刚发生变化时又出现新的危险。`,
      lower: `${payload.records[Number(candidate.id) - 1].leadLabel}接着处理新的危险，推动局势完成转折并承担最后结果。`,
    };
    payload.records[Number(candidate.id) - 1].candidateFollowingPlan.episodeBindings = {
      upper: { summaryBinding: '出现新的危险', progression: '上篇推进到新的压力' },
      lower: { summaryBinding: '承担最后结果', progression: '下篇兑现总体追踪线' },
    };
  });
  assert.deepEqual(validateTopicStoryability(payload).groups, { A: 5, B: 5, C: 5 });

  delete payload.candidates[0].episodeSummaries.lower;
  assert.throws(() => validateTopicStoryability(payload), /lower|下篇|episodeSummaries/i);
});

test('requires overall upper middle and lower summaries for every three-part candidate', () => {
  const payload = validPayload();
  applyStoryCapacityMode(payload, 'trilogy');
  payload.candidates.forEach((candidate) => {
    candidate.episodeSummaries = {
      upper: `${payload.records[Number(candidate.id) - 1].leadLabel}先遇到阻力并采取行动，在新的危险出现时停住。`,
      middle: `${payload.records[Number(candidate.id) - 1].leadLabel}继续推进却付出代价，关键选择让局势再次改变。`,
      lower: `${payload.records[Number(candidate.id) - 1].leadLabel}在最后压力下完成行动，交代结果、代价和人物落点。`,
    };
    payload.records[Number(candidate.id) - 1].candidateFollowingPlan.episodeBindings = {
      upper: { summaryBinding: '新的危险出现', progression: '上篇建立压力并留下承接' },
      middle: { summaryBinding: '局势再次改变', progression: '中篇完成升级和关键转折' },
      lower: { summaryBinding: '交代结果', progression: '下篇兑现总体追踪线' },
    };
  });
  assert.deepEqual(validateTopicStoryability(payload).groups, { A: 5, B: 5, C: 5 });

  delete payload.candidates[7].episodeSummaries.middle;
  assert.throws(() => validateTopicStoryability(payload), /middle|中篇|episodeSummaries/i);
});

module.exports = { validPayload };
