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

test('external visual-director supports explicit direction-count overrides', { skip: !fs.existsSync(visualDirectorPath) }, () => {
  const skill = read('SKILL.md');
  const visualDirector = fs.readFileSync(visualDirectorPath, 'utf8');

  assert.match(skill, /用户明确[\s\S]*覆盖/);
  assert.match(visualDirector, /父流程[^\n]*明确请求[^\n]*5[^\n]*方向[\s\S]*恰好5个/);
  assert.match(visualDirector, /未指定[^\n]*默认[^\n]*3/);
});

test('defines four selectable visual systems while keeping the documentary option', () => {
  const visual = read(path.join('references', 'part3-visual-composition.md'));

  assert.match(visual, /9:16/);
  assert.match(visual, /恰好4种风格/);
  assert.match(visual, /黑白历史纪实/);
  assert.match(visual, /黑白木刻版画与炭笔叙事插画/);
  assert.match(visual, /版画淡彩混合插画/);
  assert.match(visual, /年代连环画线描插画/);
  assert.match(visual, /不得自动选定/);
  assert.match(visual, /黑白纪实摄影[\s\S]*历史档案[\s\S]*高反差[\s\S]*胶片颗粒[\s\S]*磨损[\s\S]*暗角/);
  assert.match(visual, /事件现场感/);
  assert.match(visual, /影棚写真[\s\S]*摆拍/);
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

test('requires a visible subject or ensemble in the first frame whenever the later copy contains one', () => {
  const skill = read('SKILL.md');
  const visual = read(path.join('references', 'part3-visual-composition.md'));
  const gates = read(path.join('references', 'hard-quality-gates.md'));

  for (const text of [skill, visual]) {
    assert.match(text, /主体形象|群像/);
    assert.match(text, /第一(?:张分镜图|帧)[\s\S]*必须[\s\S]*(?:出现|呈现)[\s\S]*(?:人物|角色|群像)/);
  }
  assert.match(visual, /高潮[\s\S]*悬念/);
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

test('distinguishes useful people-free narrative shots from empty shots', () => {
  const visual = read(path.join('references', 'part3-visual-composition.md'));

  assert.match(visual, /没有人物[\s\S]*不等于空镜/);
  assert.match(visual, /没有叙事信息[\s\S]*无效空镜/);
  assert.match(visual, /揭示线索[\s\S]*行动痕迹[\s\S]*处境[\s\S]*转场[\s\S]*情绪/);
  assert.match(visual, /避免连续[\s\S]*无人物镜头/);
});

test('keeps people-free shots rare and separated in stories with a subject or ensemble', () => {
  const skill = read('SKILL.md');
  const visual = read(path.join('references', 'part3-visual-composition.md'));
  const gates = read(path.join('references', 'hard-quality-gates.md'));

  for (const text of [skill, visual]) {
    assert.match(text, /无人物镜头[\s\S]*20%/);
    assert.match(text, /无人物镜头[\s\S]*(?:不得连续|不能连续)/);
  }
  assert.match(visual, /优先[\s\S]*(?:主体人物|角色|群像)[\s\S]*参与/);
});

test('requires each prompt to show its current story-specific visible change', () => {
  const visual = read(path.join('references', 'part3-visual-composition.md'));

  assert.match(visual, /正在发生或刚刚发生/);
  assert.match(visual, /叙事主体[\s\S]*环境[\s\S]*核心动作或其他可见变化[\s\S]*人物反应或关系[\s\S]*关键物件／线索[\s\S]*变化后的状态[\s\S]*叙事作用/);
  assert.match(visual, /行动型节点[\s\S]*阻碍[\s\S]*关系、线索、认识、处境和结果型节点[\s\S]*不强行补造/);
});

test('visually fulfills core-character establishment and dynamic visual progression', () => {
  const skill = read('SKILL.md');
  const visual = read(path.join('references', 'part3-visual-composition.md'));

  for (const text of [skill, visual]) {
    assert.match(text, /coreCharacters[\s\S]*visualProgressionDecisions/);
    assert.match(text, /characterIds[\s\S]*primaryCharacterId[\s\S]*visualProgressionIds/);
  }
  assert.match(visual, /角色主导镜头[\s\S]*唯一主要视觉主体[\s\S]*人物摆拍/);
  assert.match(visual, /行动节点[\s\S]*执行者[\s\S]*阻碍[\s\S]*动作[\s\S]*可见结果/);
  assert.match(visual, /非行动型视觉推进[\s\S]*关系节点[\s\S]*线索节点[\s\S]*认识节点[\s\S]*前后状态或具体影响/);
});

test('builds project-specific visual language instead of applying one uniform style filter', () => {
  const visual = read(path.join('references', 'part3-visual-composition.md'));

  assert.match(visual, /visualLanguageBible/);
  assert.match(visual, /主导构图[\s\S]*人物与环境比例[\s\S]*空间变化[\s\S]*行动方向/);
  assert.match(visual, /色彩轨迹[\s\S]*光线轨迹[\s\S]*材质[\s\S]*群像层级/);
  assert.match(visual, /视觉接力[\s\S]*动作[\s\S]*视线[\s\S]*物件[\s\S]*空间[\s\S]*结果/);
  assert.match(visual, /统一滤镜|等量滤镜/);
  assert.match(visual, /当前故事[\s\S]*动态[\s\S]*不得[\s\S]*固定模板/);
});

test('keeps interaction and book visuals inside the story world', () => {
  const visual = read(path.join('references', 'part3-visual-composition.md'));

  assert.match(visual, /互动镜头[\s\S]*故事现场/);
  assert.match(visual, /主播[\s\S]*手机界面[\s\S]*点赞[\s\S]*评论框/);
  assert.match(visual, /图书段[\s\S]*了解缺口[\s\S]*阅读场景[\s\S]*回到[\s\S]*故事/);
  assert.match(visual, /真实商品素材[\s\S]*不得[\s\S]*虚构[\s\S]*(?:封面|书名|包装)/);
});

test('requires memory scenes and a silent retell check without fixing their count or formula', () => {
  const visual = read(path.join('references', 'part3-visual-composition.md'));
  const gates = read(path.join('references', 'visual-quality-gates.md'));

  assert.match(visual, /记忆点场面[\s\S]*篇幅[\s\S]*动态/);
  assert.match(visual, /静音复述/);
  assert.match(gates, /遮住旁白[\s\S]*主体[\s\S]*转折[\s\S]*结果/);
  assert.match(visual, /不固定[\s\S]*(?:数量|顺序|公式)/);
});
