const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const root = path.resolve(__dirname, '..');
const visualDirectorPath = path.resolve(
  root,
  '..',
  'AI分镜视觉导演-Skill-v1.0',
  'AI分镜视觉导演-Skill',
  'storyboard-visual-director',
  'SKILL.md',
);

function read(relativePath) {
  return fs.readFileSync(path.join(root, relativePath), 'utf8');
}

test('requests five visual directions and the visual-director dependency supports that override', () => {
  const skill = read('SKILL.md');
  const visualDirector = fs.readFileSync(visualDirectorPath, 'utf8');

  assert.match(skill, /5种视觉风格/);
  assert.match(visualDirector, /父流程[^\n]*明确请求[^\n]*5[^\n]*方向[\s\S]*恰好5个/);
  assert.match(visualDirector, /未指定[^\n]*默认[^\n]*3/);
});

test('routes story, opinion and mixed copy to different character-continuity rules', () => {
  const visual = read(path.join('references', 'part3-visual-composition.md'));

  assert.match(visual, /人物故事类[\s\S]*同一角色[\s\S]*事件阶段/);
  assert.match(visual, /情感观点[\s\S]*财富经济[\s\S]*不默认[\s\S]*贯穿主角/);
  assert.match(visual, /不要求每镜[\s\S]*人物/);
  assert.match(visual, /人物中心画面[\s\S]*不连续超过两镜/);
  assert.match(visual, /混合类[\s\S]*逐段/);
});

test('gives every shot one primary visual point and one primary function', () => {
  const visual = read(path.join('references', 'part3-visual-composition.md'));

  assert.match(visual, /每镜[\s\S]*一个核心展示点/);
  assert.match(visual, /semantic_core[\s\S]*visual_function/);
  assert.match(visual, /画面功能[\s\S]*一个为主/);
  assert.match(visual, /多个平级主体[\s\S]*争夺注意力/);
});

test('plans hidden visual metadata without changing visible Part 2 output', () => {
  const part2 = read(path.join('references', 'part2-shot-splitting.md'));
  const contract = read(path.join('references', 'output-contract.md'));

  for (const field of ['content_type', 'semantic_core', 'visual_function', 'carrier_type', 'emotion_function']) {
    assert.match(part2, new RegExp(`\\b${field}\\b`));
  }
  assert.match(part2, /内部[\s\S]*不得展示[\s\S]*不得写入/);
  assert.match(contract, /第二部分[\s\S]*只有编号、标题、口播/);
});

test('selects one opening from three internal candidates and may preview a later highlight safely', () => {
  const visual = read(path.join('references', 'part3-visual-composition.md'));

  assert.match(visual, /三个[\s\S]*候选/);
  assert.match(visual, /停滑力[\s\S]*矛盾感[\s\S]*故事悬念[\s\S]*文案关联度[\s\S]*差异度/);
  assert.match(visual, /只输出[\s\S]*胜出/);
  assert.match(visual, /后文高光[\s\S]*视觉预告/);
  assert.match(visual, /首段主题[\s\S]*事实/);
  assert.match(visual, /正式出现[\s\S]*(?:事件阶段|视觉表达)[\s\S]*不得重复/);
});

test('requires substantive adjacent-shot differences instead of camera-only changes', () => {
  const visual = read(path.join('references', 'part3-visual-composition.md'));

  assert.match(visual, /主体[\s\S]*场景[\s\S]*动作[\s\S]*情绪[\s\S]*时间尺度[\s\S]*表现形式/);
  assert.match(visual, /至少[\s\S]*两项[\s\S]*实质变化/);
  assert.match(visual, /故事类[\s\S]*事件阶段[\s\S]*放宽[\s\S]*一项/);
  assert.match(visual, /角度[\s\S]*景别[\s\S]*焦段[\s\S]*构图[\s\S]*光线[\s\S]*姿势[\s\S]*表情[\s\S]*不算/);
});

test('uses comprehensible abstraction and semantic emotional triggers without invented biography', () => {
  const visual = read(path.join('references', 'part3-visual-composition.md'));

  assert.match(visual, /可理解[\s\S]*视觉隐喻/);
  assert.match(visual, /空间[\s\S]*物件[\s\S]*尺度[\s\S]*秩序[\s\S]*光影/);
  assert.match(visual, /关系转折[\s\S]*遗憾[\s\S]*期待[\s\S]*选择[\s\S]*失去[\s\S]*释怀[\s\S]*结尾落点/);
  assert.match(visual, /真实动作[\s\S]*生活物件[\s\S]*环境细节/);
  assert.match(visual, /不按[\s\S]*数量[\s\S]*不虚构/);
});

test('rewrites failed visuals before display and before compliance review', () => {
  const skill = read('SKILL.md');
  const contract = read(path.join('references', 'output-contract.md'));

  assert.match(skill, /visual_composition_brief/);
  assert.match(skill, /普通人物站立[\s\S]*空镜[\s\S]*连续两镜人物居中[\s\S]*连续两镜同一空间[\s\S]*只能依靠旁白/);
  assert.match(skill, /已确认设置内重写相关提示词[\s\S]*重新检查/);
  assert.match(contract, /画面构成检查[\s\S]*不得展示[\s\S]*不得进入[\s\S]*合规审核/);
});
