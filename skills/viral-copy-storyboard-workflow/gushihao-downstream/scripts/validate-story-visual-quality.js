const OPENING_ROLES = new Set([
  'suspense_or_anomaly', 'character_action', 'relationship_tension', 'key_object_or_clue',
  'consequence_or_reversal', 'character_reaction', 'scene_danger', 'context_intensification',
]);
const VISUAL_PROGRESSION_TYPES = new Set([
  'action', 'relationship', 'clue', 'understanding', 'situation', 'result', 'character_reaction', 'object_state',
]);
const NARRATIVE_TASKS = new Set(['evidence', 'situation', 'emotion', 'relationship', 'clue', 'understanding', 'result']);
const VISUAL_TYPES = new Set(['environment', 'character_action', 'relationship_interaction', 'clue_detail', 'prop_detail', 'emotion_reaction', 'result_state', 'symbolic_montage']);
const VIDEO_CAMERA_MOVEMENT = /(?:镜头)?(?:缓慢|快速)?(?:推进|推近|拉远|环绕|摇摄|跟拍|手持|升降|平移)|运镜/;
const PLATFORM_UI = /点赞(?:按钮|图标)?|评论框|评论区|手机界面|短视频界面|关注按钮|转发按钮|小红心图标|平台图标|点击屏幕|宣传海报|主播(?:出镜|口播)/;
const FABRICATED_BOOK_ASSET = /完整书封|虚构(?:的)?(?:封面|书封|书名|包装)|封面上写着|书名为|商品包装/;
const HANDOFF_TYPES = new Set(['action', 'gaze', 'object', 'space', 'result']);

function nonEmptyString(value) {
  return typeof value === 'string' && value.trim().length > 0;
}

function objectRecord(value, label) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new TypeError(`${label} must be an object`);
  }
  return value;
}

function nonEmptyUniqueStrings(value, label) {
  if (!Array.isArray(value) || value.length === 0 || value.some((item) => !nonEmptyString(item))) {
    throw new TypeError(`${label} must be a non-empty string array`);
  }
  if (new Set(value).size !== value.length) throw new TypeError(`${label} must contain distinct values`);
  return value;
}

function uniqueStrings(value, label) {
  if (!Array.isArray(value) || value.some((item) => !nonEmptyString(item))) {
    throw new TypeError(`${label} must be a string array`);
  }
  if (new Set(value).size !== value.length) throw new TypeError(`${label} must contain distinct values`);
  return value;
}

function validateFirstFrame(firstFrameSelection) {
  const selection = objectRecord(firstFrameSelection, 'firstFrameSelection');
  if (!Array.isArray(selection.candidates) || selection.candidates.length !== 3) {
    throw new TypeError('firstFrameSelection must contain exactly 3 candidates');
  }
  const ids = new Set();
  selection.candidates.forEach((raw, index) => {
    const candidate = objectRecord(raw, `first-frame candidate ${index + 1}`);
    if (!nonEmptyString(candidate.id) || ids.has(candidate.id)) {
      throw new TypeError('first-frame candidate ids must be non-empty and unique');
    }
    ids.add(candidate.id);
    if (!nonEmptyString(candidate.concept)) throw new TypeError(`first-frame candidate ${candidate.id} concept must be non-empty`);
    for (const field of ['stopPower', 'conflict', 'suspense', 'copyRelevance', 'downstreamDifference']) {
      if (!Number.isInteger(candidate[field]) || candidate[field] < 1 || candidate[field] > 5) {
        throw new TypeError(`first-frame candidate ${candidate.id} ${field} must be an integer from 1 to 5`);
      }
    }
  });
  if (!ids.has(selection.winnerId)) throw new TypeError('firstFrameSelection winnerId must match a candidate');
  if (!nonEmptyString(selection.unresolvedQuestion)) {
    throw new TypeError('firstFrameSelection unresolvedQuestion must be non-empty');
  }
  return selection.winnerId;
}

function validatePrompts(prompts) {
  if (!Array.isArray(prompts) || prompts.length < 3) {
    throw new TypeError('prompts must contain at least 3 shots');
  }
  const promptMap = new Map();
  prompts.forEach((raw, index) => {
    const prompt = objectRecord(raw, `shot ${index + 1}`);
    const number = String(prompt.number ?? '').trim();
    if (!number || promptMap.has(number)) throw new TypeError('shot numbers must be non-empty and unique');
    promptMap.set(number, prompt);
    if (!nonEmptyString(prompt.imagePrompt)) throw new TypeError(`shot ${number} imagePrompt must be non-empty`);
    if (VIDEO_CAMERA_MOVEMENT.test(prompt.imagePrompt)) {
      throw new TypeError(`shot ${number} static imagePrompt must not contain video camera movement`);
    }
    if (prompt.segmentType === 'interaction') {
      if (!nonEmptyString(prompt.storyContinuityAnchor)) {
        throw new TypeError(`interaction shot ${number} storyContinuityAnchor must be non-empty`);
      }
      if (PLATFORM_UI.test(prompt.imagePrompt)) {
        throw new TypeError(`interaction shot ${number} must remain inside the story world`);
      }
    }
    for (const field of ['hasPeople', 'isEmptyShot']) {
      if (typeof prompt[field] !== 'boolean') throw new TypeError(`shot ${number} ${field} must be a boolean`);
    }
    if (prompt.isEmptyShot) throw new TypeError(`shot ${number} must not be an empty shot`);
    for (const field of ['storyEvent', 'actionOrChange', 'narrativeFunction', 'newInformation']) {
      if (!nonEmptyString(prompt[field])) throw new TypeError(`shot ${number} ${field} must be non-empty`);
    }
    const quotes = nonEmptyUniqueStrings(prompt.evidenceQuotes, `shot ${number} evidenceQuotes`);
    quotes.forEach((quote) => {
      if (!prompt.imagePrompt.includes(quote)) {
        throw new TypeError(`shot ${number} evidence quote must appear in imagePrompt`);
      }
    });
    if (!nonEmptyString(prompt.openingRole)) throw new TypeError(`shot ${number} openingRole must be non-empty`);
    const characterIds = uniqueStrings(prompt.characterIds, `shot ${number} characterIds`);
    uniqueStrings(prompt.visualProgressionIds, `shot ${number} visualProgressionIds`);
    if (prompt.primaryCharacterId !== null && !nonEmptyString(prompt.primaryCharacterId)) {
      throw new TypeError(`shot ${number} primaryCharacterId must be null or a non-empty string`);
    }
    if (prompt.primaryCharacterId !== null && !characterIds.includes(prompt.primaryCharacterId)) {
      throw new TypeError(`shot ${number} primaryCharacterId must appear in characterIds`);
    }
    if (!nonEmptyString(prompt.narrativeUnitId)) throw new TypeError(`shot ${number} narrativeUnitId must be non-empty`);
    if (!NARRATIVE_TASKS.has(prompt.narrativeTask)) throw new TypeError(`shot ${number} narrativeTask is unsupported`);
    for (const field of ['frozenMoment', 'primaryVisibleChange']) {
      if (!nonEmptyString(prompt[field])) throw new TypeError(`shot ${number} ${field} must be non-empty`);
    }
    if (!VISUAL_TYPES.has(prompt.visualType)) throw new TypeError(`shot ${number} visualType is unsupported`);
    const visibleEvidence = nonEmptyUniqueStrings(prompt.visibleEvidence, `shot ${number} visibleEvidence`);
    visibleEvidence.forEach((evidence) => {
      if (!prompt.imagePrompt.includes(evidence)) throw new TypeError(`shot ${number} visible evidence must appear in imagePrompt`);
    });
    if (!Array.isArray(prompt.inferredDetails)) throw new TypeError(`shot ${number} inferredDetails must be an array`);
    prompt.inferredDetails.forEach((raw, detailIndex) => {
      const detail = objectRecord(raw, `shot ${number} inferred detail ${detailIndex + 1}`);
      if (!nonEmptyString(detail.detail) || !nonEmptyString(detail.basis)) {
        throw new TypeError(`shot ${number} inferred detail and basis must be non-empty`);
      }
      if (detail.affectsKeyFact !== false) throw new TypeError(`shot ${number} inferred detail must not affect a key fact`);
    });
  });
  return promptMap;
}

function validateVisualLanguageBible(rawBible, prompts) {
  const bible = objectRecord(rawBible, 'visualLanguageBible');
  for (const field of [
    'dominantComposition', 'subjectEnvironmentScale', 'actionDirection', 'textureNarrativeUse',
    'ensembleHierarchy', 'metaphorGrounding',
  ]) {
    if (!nonEmptyString(bible[field])) throw new TypeError(`visualLanguageBible ${field} must be non-empty`);
  }
  for (const field of ['spaceProgression', 'keyObjectStates', 'clicheBans']) {
    nonEmptyUniqueStrings(bible[field], `visualLanguageBible ${field}`);
  }
  for (const field of ['colorArc', 'lightArc']) {
    if (!Array.isArray(bible[field]) || bible[field].length < 2) {
      throw new TypeError(`visualLanguageBible ${field} must contain at least two story stages`);
    }
    const visualStates = new Set();
    bible[field].forEach((raw, index) => {
      const stage = objectRecord(raw, `visualLanguageBible ${field} stage ${index + 1}`);
      for (const key of ['stage', 'visualState', 'narrativeReason']) {
        if (!nonEmptyString(stage[key])) throw new TypeError(`visualLanguageBible ${field} stage ${index + 1} ${key} must be non-empty`);
      }
      visualStates.add(stage.visualState.trim());
    });
    if (visualStates.size < 2) throw new TypeError(`visualLanguageBible ${field} must change with the story`);
  }
  if (!Array.isArray(bible.visualHandoffs) || bible.visualHandoffs.length !== prompts.length - 1) {
    throw new TypeError('visualLanguageBible visualHandoffs must connect every adjacent shot');
  }
  bible.visualHandoffs.forEach((raw, index) => {
    const handoff = objectRecord(raw, `visual handoff ${index + 1}`);
    if (String(handoff.fromShot ?? '').trim() !== String(prompts[index].number).trim()
      || String(handoff.toShot ?? '').trim() !== String(prompts[index + 1].number).trim()) {
      throw new TypeError(`visual handoff ${index + 1} must match adjacent prompt order`);
    }
    if (!HANDOFF_TYPES.has(handoff.type) || !nonEmptyString(handoff.bridge)) {
      throw new TypeError(`visual handoff ${index + 1} type and bridge are invalid`);
    }
  });
  if (!Array.isArray(bible.memorySetPieces) || bible.memorySetPieces.length === 0) {
    throw new TypeError('visualLanguageBible memorySetPieces must be a non-empty array');
  }
  bible.memorySetPieces.forEach((raw, index) => {
    const setPiece = objectRecord(raw, `memory set piece ${index + 1}`);
    nonEmptyUniqueStrings(setPiece.shotNumbers, `memory set piece ${index + 1} shotNumbers`);
    if (!nonEmptyString(setPiece.narrativeReason) || !nonEmptyString(setPiece.uniqueVisualRelation)) {
      throw new TypeError(`memory set piece ${index + 1} must explain its story reason and unique visual relation`);
    }
  });
}

function validateBookVisualArc(prompts) {
  const bookIndexes = prompts
    .map((prompt, index) => (String(prompt.segmentType ?? '').startsWith('book_') ? index : -1))
    .filter((index) => index >= 0);
  if (bookIndexes.length === 0) return;
  let hasReading = false;
  let latestReadingIndex = -1;
  bookIndexes.forEach((index) => {
    const prompt = prompts[index];
    const number = String(prompt.number ?? '').trim();
    if (prompt.segmentType === 'book_gap') return;
    if (!['generic_reading', 'verified_product_asset'].includes(prompt.bookVisualMode)) {
      throw new TypeError(`book shot ${number} bookVisualMode is invalid`);
    }
    if (prompt.bookVisualMode === 'generic_reading' && FABRICATED_BOOK_ASSET.test(prompt.imagePrompt)) {
      throw new TypeError(`book shot ${number} must not fabricate a cover title or package`);
    }
    if (prompt.bookVisualMode === 'verified_product_asset') {
      if (prompt.productAssetVerified !== true || !nonEmptyString(prompt.productAssetId)) {
        throw new TypeError(`book shot ${number} verified product mode requires a verified product asset`);
      }
    }
    if (prompt.segmentType === 'book_reading') {
      hasReading = true;
      latestReadingIndex = Math.max(latestReadingIndex, index);
    }
  });
  if (!hasReading) throw new TypeError('book visual arc must contain a real reading scene');
  const returnsAfterReading = prompts.some((prompt, index) => index > latestReadingIndex && prompt.segmentType === 'story_return');
  if (!returnsAfterReading) throw new TypeError('book visual arc must return to the story after the reading scene');
}

function validateSilentRetell(rawCheck) {
  const check = objectRecord(rawCheck, 'silentRetellCheck');
  if (check.status !== 'PASS') throw new TypeError('silentRetellCheck must be PASS');
  for (const field of ['subject', 'turningPoint', 'result']) {
    if (!nonEmptyString(check[field])) throw new TypeError(`silentRetellCheck ${field} must be non-empty`);
  }
}

function validateVisualOpeningPlan(plan, prompts) {
  const opening = objectRecord(plan, 'visualOpeningPlan');
  if (opening.status !== 'PASS') throw new TypeError('visualOpeningPlan must be PASS');
  if (opening.fixedThreeShotFormulaApplied !== false) throw new TypeError('visualOpeningPlan.fixedThreeShotFormulaApplied must be false');
  if (!nonEmptyString(opening.trackingPromise)) throw new TypeError('visualOpeningPlan.trackingPromise must be non-empty');
  if (!Array.isArray(opening.openingShots) || opening.openingShots.length !== 3) throw new TypeError('visualOpeningPlan must cover the first three shots');
  const information = new Set();
  opening.openingShots.forEach((raw, index) => {
    const record = objectRecord(raw, `visual opening shot ${index + 1}`);
    const prompt = prompts[index];
    const shotNumber = String(record.shotNumber ?? '').trim();
    if (shotNumber !== String(prompt.number ?? '').trim()) throw new TypeError(`visual opening shot ${index + 1} must match prompt order`);
    if (!OPENING_ROLES.has(record.role)) throw new TypeError(`visual opening shot ${shotNumber} role is invalid`);
    if (!VISUAL_PROGRESSION_TYPES.has(record.progressionType)) throw new TypeError(`visual opening shot ${shotNumber} progressionType is invalid`);
    if (record.newInformation !== prompt.newInformation) throw new TypeError(`visual opening shot ${shotNumber} newInformation must match prompt`);
    if (record.continuesSamePromise !== true) throw new TypeError(`visual opening shot ${shotNumber} must continue the same Hook promise`);
    if (prompt.openingRole !== record.role) throw new TypeError(`shot ${shotNumber} openingRole must match visualOpeningPlan`);
    const normalized = record.newInformation.trim().replace(/\s+/g, '');
    if (information.has(normalized)) throw new TypeError('the first three shots must each add different new information');
    information.add(normalized);
  });
  prompts.slice(3).forEach((prompt) => {
    if (prompt.openingRole !== 'continuation') throw new TypeError(`shot ${prompt.number} openingRole must be continuation after the opening plan`);
  });
  return opening.openingShots.map((item) => item.role);
}

function validateNarrativePromptContract(payload, promptMap) {
  if (!Array.isArray(payload.narrativeUnitDecisions)
    || payload.narrativeUnitDecisions.length !== promptMap.size) {
    throw new TypeError('narrativeUnitDecisions count must equal prompt count');
  }
  const storyProgressionBeatIds = nonEmptyUniqueStrings(payload.storyProgressionBeatIds, 'storyProgressionBeatIds');
  const knownStoryProgressionBeatIds = new Set(storyProgressionBeatIds);
  const directlyCovered = new Set();
  const unitMap = new Map();
  payload.narrativeUnitDecisions.forEach((raw, index) => {
    const unit = objectRecord(raw, `narrative unit ${index + 1}`);
    if (!nonEmptyString(unit.id) || unitMap.has(unit.id)) throw new TypeError('narrative unit ids must be non-empty and unique');
    const number = String(unit.shotNumber ?? '').trim();
    if (!promptMap.has(number)) throw new TypeError(`narrative unit ${unit.id} references unknown shot ${number}`);
    if (!nonEmptyString(unit.newInformation)) throw new TypeError(`narrative unit ${unit.id} newInformation must be non-empty`);
    if (!knownStoryProgressionBeatIds.has(unit.storyProgressionBeatId)) throw new TypeError(`narrative unit ${unit.id} references unknown storyProgressionBeatId`);
    if (!['direct', 'supporting'].includes(unit.progressionBindingMode)) throw new TypeError(`narrative unit ${unit.id} progressionBindingMode is invalid`);
    if (unit.progressionBindingMode === 'direct') directlyCovered.add(unit.storyProgressionBeatId);
    if (unit.progressionBindingMode === 'supporting' && !nonEmptyString(unit.attachmentReason)) throw new TypeError(`narrative unit ${unit.id} supporting binding needs attachmentReason`);
    unitMap.set(unit.id, { ...unit, shotNumber: number });
  });
  const usage = new Map([...unitMap.keys()].map((id) => [id, 0]));
  let previousFrozenMoment = null;
  promptMap.forEach((prompt, number) => {
    const unit = unitMap.get(prompt.narrativeUnitId);
    if (!unit) throw new TypeError(`shot ${number} references unknown narrative unit ${prompt.narrativeUnitId}`);
    if (unit.shotNumber !== number) throw new TypeError(`narrative unit ${unit.id} must be used by shot ${unit.shotNumber}`);
    if (unit.newInformation !== prompt.newInformation) throw new TypeError(`shot ${number} newInformation must match narrative unit ${unit.id}`);
    usage.set(unit.id, usage.get(unit.id) + 1);
    const frozen = prompt.frozenMoment.trim().replace(/\s+/g, '');
    if (frozen === previousFrozenMoment) throw new TypeError(`shot ${number} must not repeat the previous frozenMoment`);
    previousFrozenMoment = frozen;
  });
  usage.forEach((count, id) => {
    if (count !== 1) throw new TypeError(`narrative unit ${id} must be used exactly once`);
  });
  storyProgressionBeatIds.forEach((beatId) => {
    if (!directlyCovered.has(beatId)) throw new TypeError(`story progression beat ${beatId} must remain directly covered in visual prompts`);
  });
  return unitMap.size;
}

function validateContinuityCard(card, coreCharacters) {
  const continuity = objectRecord(card, 'continuityCard');
  if (!nonEmptyString(continuity.overallLook)) throw new TypeError('continuityCard overallLook must be non-empty');
  if (!Array.isArray(continuity.characters)) throw new TypeError('continuityCard characters must be an array');
  const ids = new Set();
  continuity.characters.forEach((raw, index) => {
    const character = objectRecord(raw, `continuity character ${index + 1}`);
    if (!nonEmptyString(character.id) || ids.has(character.id)) throw new TypeError('continuity character ids must be non-empty and unique');
    nonEmptyUniqueStrings(character.stages, `continuity character ${character.id} stages`);
    ids.add(character.id);
  });
  coreCharacters.forEach((character) => {
    if (!ids.has(character.id)) throw new TypeError(`continuityCard is missing core character ${character.id}`);
  });
  return ids.size;
}

function validateCharacterVisualProgression(coreCharacters, visualProgressionDecisions, promptMap) {
  if (!Array.isArray(coreCharacters)) throw new TypeError('coreCharacters must be an array');
  if (!Array.isArray(visualProgressionDecisions)) throw new TypeError('visualProgressionDecisions must be an array');

  const characterMap = new Map();
  coreCharacters.forEach((raw, index) => {
    const character = objectRecord(raw, `core character ${index + 1}`);
    if (!nonEmptyString(character.id) || characterMap.has(character.id)) {
      throw new TypeError('core character ids must be non-empty and unique');
    }
    if (!['established', 'joint_event_exempt'].includes(character.status)) {
      throw new TypeError(`core character ${character.id} status must be established or joint_event_exempt`);
    }
    if (character.status === 'established') {
      if (!['identity', 'independent_action'].includes(character.establishmentKind)) {
        throw new TypeError(`core character ${character.id} establishmentKind must be identity or independent_action`);
      }
      const shotNumber = String(character.establishmentShotNumber ?? '').trim();
      if (!promptMap.has(shotNumber)) {
        throw new TypeError(`character ${character.id} references unknown establishment shot ${shotNumber}`);
      }
    }
    characterMap.set(character.id, character);
  });

  const progressionMap = new Map();
  visualProgressionDecisions.forEach((raw, index) => {
    const progression = objectRecord(raw, `visual progression ${index + 1}`);
    if (!nonEmptyString(progression.id) || progressionMap.has(progression.id)) {
      throw new TypeError('visual progression ids must be non-empty and unique');
    }
    if (!VISUAL_PROGRESSION_TYPES.has(progression.progressionType)) throw new TypeError(`visual progression ${progression.id} progressionType is invalid`);
    const carrierIds = uniqueStrings(progression.carrierIds, `visual progression ${progression.id} carrierIds`);
    carrierIds.forEach((characterId) => {
      if (!characterMap.has(characterId)) throw new TypeError(`visual progression ${progression.id} references unknown core character ${characterId}`);
    });
    let actorIds = [];
    if (progression.progressionType === 'action') {
      actorIds = nonEmptyUniqueStrings(progression.actorIds, `action progression ${progression.id} actorIds`);
      actorIds.forEach((actorId) => {
        if (!characterMap.has(actorId)) throw new TypeError(`action progression ${progression.id} references unknown core character ${actorId}`);
      });
      if (!['independent', 'joint', 'micro_chain'].includes(progression.kind)) throw new TypeError(`action progression ${progression.id} kind is invalid`);
    }
    const shotNumber = String(progression.shotNumber ?? '').trim();
    if (!promptMap.has(shotNumber)) throw new TypeError(`visual progression ${progression.id} references unknown shot ${shotNumber}`);
    progressionMap.set(progression.id, { ...progression, shotNumber, carrierIds, actorIds });
  });

  const progressionCoverage = new Map([...progressionMap.keys()].map((id) => [id, 0]));
  promptMap.forEach((prompt, shotNumber) => {
    prompt.characterIds.forEach((characterId) => {
      if (!characterMap.has(characterId)) throw new TypeError(`shot ${shotNumber} references unknown core character ${characterId}`);
    });
    prompt.visualProgressionIds.forEach((progressionId) => {
      const progression = progressionMap.get(progressionId);
      if (!progression) throw new TypeError(`shot ${shotNumber} references unknown visual progression ${progressionId}`);
      if (progression.shotNumber !== shotNumber) {
        throw new TypeError(`visual progression ${progressionId} must be fulfilled by shot ${progression.shotNumber}`);
      }
      [...new Set([...progression.carrierIds, ...progression.actorIds])].forEach((characterId) => {
        if (!prompt.characterIds.includes(characterId)) {
          throw new TypeError(`visual progression ${progressionId} character ${characterId} must appear in shot ${shotNumber}`);
        }
      });
      progressionCoverage.set(progressionId, progressionCoverage.get(progressionId) + 1);
    });
  });

  progressionCoverage.forEach((count, progressionId) => {
    const progression = progressionMap.get(progressionId);
    if (count !== 1) throw new TypeError(`visual progression ${progressionId} must be fulfilled by shot ${progression.shotNumber}`);
  });

  characterMap.forEach((character, characterId) => {
    if (character.status !== 'established') return;
    const shotNumber = String(character.establishmentShotNumber).trim();
    const prompt = promptMap.get(shotNumber);
    if (prompt.primaryCharacterId !== characterId) {
      throw new TypeError(`character ${characterId} must be the primary character in establishment shot ${shotNumber}`);
    }
    if (!prompt.hasPeople || !prompt.characterIds.includes(characterId)) {
      throw new TypeError(`character ${characterId} must visibly appear in establishment shot ${shotNumber}`);
    }
    if (character.establishmentKind === 'independent_action') {
      const hasIndependentBeat = prompt.visualProgressionIds.some((progressionId) => {
        const progression = progressionMap.get(progressionId);
        return progression && progression.progressionType === 'action' && progression.kind === 'independent' && progression.actorIds.length === 1 && progression.actorIds[0] === characterId;
      });
      if (!hasIndependentBeat) {
        throw new TypeError(`character ${characterId} establishment shot ${shotNumber} must fulfill an independent action beat`);
      }
    }
  });

  return { checkedCoreCharacters: characterMap.size, checkedVisualProgressions: progressionMap.size };
}

function validateDensity(decisions, shotNumbers) {
  if (!Array.isArray(decisions) || decisions.length === 0) {
    throw new TypeError('densityDecisions must be a non-empty array');
  }
  const coverage = new Map([...shotNumbers].map((number) => [number, 0]));
  decisions.forEach((raw, index) => {
    const decision = objectRecord(raw, `density unit ${index + 1}`);
    if (!nonEmptyString(decision.sourceUnit) || !nonEmptyString(decision.rationale)) {
      throw new TypeError(`density unit ${index + 1} sourceUnit and rationale must be non-empty`);
    }
    if (!['high', 'medium', 'low'].includes(decision.richness)) {
      throw new TypeError(`density unit ${index + 1} richness must be high, medium, or low`);
    }
    const beats = nonEmptyUniqueStrings(decision.visualBeats, `density unit ${index + 1} visualBeats`);
    const numbers = nonEmptyUniqueStrings(decision.shotNumbers, `density unit ${index + 1} shotNumbers`);
    if (decision.richness === 'high' && beats.length < 2) {
      throw new TypeError(`high-richness density unit ${index + 1} must contain at least 2 distinct visual beats`);
    }
    if (decision.richness === 'low' && beats.length !== 1) {
      throw new TypeError(`low-richness density unit ${index + 1} must contain exactly 1 visual beat`);
    }
    if (numbers.length !== beats.length) {
      throw new TypeError(`density unit ${index + 1} shot count must equal visual beat count`);
    }
    numbers.forEach((number) => {
      if (!coverage.has(number)) throw new TypeError(`density unit ${index + 1} references unknown shot ${number}`);
      coverage.set(number, coverage.get(number) + 1);
    });
  });
  coverage.forEach((count, number) => {
    if (count !== 1) throw new TypeError(`shot ${number} must be covered by exactly one density decision`);
  });
}

function validatePeoplePresence(prompts, storyHasSubjectOrGroup) {
  if (!storyHasSubjectOrGroup) return;
  const peopleFreeIndexes = [];
  prompts.forEach((prompt, index) => {
    if (!prompt.hasPeople) peopleFreeIndexes.push(index);
  });
  const maxPeopleFreeShots = Math.floor(prompts.length * 0.2);
  if (peopleFreeIndexes.length > maxPeopleFreeShots) {
    throw new TypeError('people-free shots must not exceed 20% when the story has a subject or ensemble');
  }
  for (let index = 1; index < peopleFreeIndexes.length; index += 1) {
    if (peopleFreeIndexes[index] === peopleFreeIndexes[index - 1] + 1) {
      throw new TypeError('people-free shots must not be consecutive when the story has a subject or ensemble');
    }
  }
}

function validateStoryVisualQuality(payload) {
  objectRecord(payload, 'payload');
  if (typeof payload.storyHasSubjectOrGroup !== 'boolean') {
    throw new TypeError('storyHasSubjectOrGroup must be a boolean');
  }
  const promptMap = validatePrompts(payload.prompts);
  validateBookVisualArc(payload.prompts);
  validateVisualLanguageBible(payload.visualLanguageBible, payload.prompts);
  validateSilentRetell(payload.silentRetellCheck);
  const openingRoles = validateVisualOpeningPlan(payload.visualOpeningPlan, payload.prompts);
  const checkedNarrativeUnits = validateNarrativePromptContract(payload, promptMap);
  const continuityCharacters = validateContinuityCard(payload.continuityCard, payload.coreCharacters);
  if (payload.storyHasSubjectOrGroup && payload.prompts[0].hasPeople !== true) {
    throw new TypeError('shot 01 must show a person or group because the story has a subject or ensemble');
  }
  validatePeoplePresence(payload.prompts, payload.storyHasSubjectOrGroup);
  if ('actionBeatDecisions' in payload) throw new TypeError('legacy actionBeatDecisions are not allowed; use visualProgressionDecisions');
  const characterActionResult = validateCharacterVisualProgression(
    payload.coreCharacters,
    payload.visualProgressionDecisions,
    promptMap,
  );
  const winnerId = validateFirstFrame(payload.firstFrameSelection);
  validateDensity(payload.densityDecisions, new Set(promptMap.keys()));
  return {
    ok: true,
    checkedPrompts: payload.prompts.length,
    emptyShots: 0,
    openingWinnerId: winnerId,
    openingRoles,
    densityUnits: payload.densityDecisions.length,
    checkedNarrativeUnits,
    continuityCharacters,
    ...characterActionResult,
  };
}

function readStdin() {
  return new Promise((resolve, reject) => {
    let input = '';
    process.stdin.setEncoding('utf8');
    process.stdin.on('data', (chunk) => { input += chunk; });
    process.stdin.on('end', () => resolve(input));
    process.stdin.on('error', reject);
  });
}

if (require.main === module) {
  readStdin()
    .then((input) => {
      const result = validateStoryVisualQuality(JSON.parse(input));
      process.stdout.write(`${JSON.stringify(result)}\n`);
    })
    .catch((error) => {
      process.stderr.write(`Story visual quality validation failed: ${error.message}\n`);
      process.exitCode = 1;
    });
}

module.exports = { validateStoryVisualQuality };
