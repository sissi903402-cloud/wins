const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const root = path.resolve(__dirname, '..');
const read = (relative) => fs.readFileSync(path.join(root, relative), 'utf8');

test('requires every prompt to show its current story event and visible change', () => {
  const contract = read('references/output-contract.md');
  assert.match(contract, /地点或空间[\s\S]*当前角色或叙事主体[\s\S]*核心动作或其他可见变化[\s\S]*人物反应或关系[\s\S]*关键环境细节／物件／线索[\s\S]*变化后的状态[\s\S]*叙事作用/);
});

test('rejects camera-only variation and checks cross-shot narrative difference first', () => {
  const contract = read('references/output-contract.md');
  assert.match(contract, /主要场景[\s\S]*角色组合[\s\S]*核心动作[\s\S]*只换镜头语言[\s\S]*拒绝/);
  assert.match(contract, /至少一项叙事元素实质变化/);
  assert.match(contract, /跨镜叙事差异检查[\s\S]*合规审核之前/);
});

test('uses a source-adaptive opening plan without a fixed three-shot formula', () => {
  const contract = read('references/output-contract.md');
  assert.match(contract, /visualOpeningPlan[\s\S]*动态选择前三镜[\s\S]*不同新信息[\s\S]*同一 Hook 承诺[\s\S]*fixedThreeShotFormulaApplied: false/);
  assert.match(contract, /血腥[\s\S]*惊吓[\s\S]*危险模仿[\s\S]*低俗暗示[\s\S]*夸张财富[\s\S]*违规猎奇/);
});

test('applies the user-selected visual style brief to every prompt', () => {
  const interaction = read('references/stage-gated-interaction.md');
  const visual = read('references/part3-visual-composition.md');
  assert.match(interaction, /VISUAL_STYLE_SELECT[\s\S]*用户单选[\s\S]*visual_style_brief/);
  assert.match(visual, /visual_style_brief[\s\S]*每条[\s\S]*图片提示词/);
});

test('adapts shot density to visual richness rather than punctuation', () => {
  const part2 = read('references/part2-shot-splitting.md');
  assert.match(part2, /画面信息丰富[\s\S]*加密/);
  assert.match(part2, /单一说明[\s\S]*同一动作[\s\S]*合并/);
  assert.match(part2, /不机械[\s\S]*一句一镜/);
});
