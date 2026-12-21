const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const root = path.resolve(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');

test('splits Part 2 by new information rather than punctuation', () => {
  const part2 = read('references/part2-shot-splitting.md');
  assert.match(part2, /不按标点[\s\S]*按[^\n]*新信息/);
  assert.match(part2, /time_change[\s\S]*location_change[\s\S]*subject_change[\s\S]*action_change[\s\S]*emotion_change[\s\S]*turn_change[\s\S]*result_change[\s\S]*new_information/);
  assert.match(part2, /关键词[\s\S]*不能[\s\S]*机械切分/);
});

test('keeps one subject and one primary beat while allowing a meaningful micro chain', () => {
  const part2 = read('references/part2-shot-splitting.md');
  assert.match(part2, /一个主要主体[\s\S]*一个核心动作、关系变化、线索、认识变化、情绪结果、事实或状态变化/);
  assert.match(part2, /主语[＋+]动词/);
  assert.match(part2, /关系、线索、认识、处境和结果型段落[\s\S]*不强行补造动作/);
  assert.match(part2, /同一主体[\s\S]*同一目标[\s\S]*同一结果[\s\S]*合并/);
});

test('uses three independent-value questions and never deletes weak text in Part 2', () => {
  const part2 = read('references/part2-shot-splitting.md');
  assert.match(part2, /新人物、新动作或新事实[\s\S]*改变观众[\s\S]*冲突、转折或结果/);
  assert.match(part2, /不能删除[\s\S]*并入/);
  assert.match(part2, /attachedNonIndependentText/);
});

test('runs conservation, narrative-unit and action-structure validators in order', () => {
  for (const file of ['SKILL.md', 'references/part2-shot-splitting.md']) {
    const text = read(file);
    assert.match(text, /validate-shots\.js[\s\S]*validate-narrative-units\.js[\s\S]*validate-shot-structure\.js/);
  }
});

test('keeps internal split annotations out of visible narration and deliverables', () => {
  const part2 = read('references/part2-shot-splitting.md');
  assert.match(part2, /【转】[\s\S]*【悬】[\s\S]*【果】[\s\S]*【书】/);
  assert.match(part2, /不得写入[\s\S]*shots\.narration[\s\S]*分镜头\.txt/);
});
