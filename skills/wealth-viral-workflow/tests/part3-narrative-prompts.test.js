const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const root = path.resolve(__dirname, '..');

function read(relativePath) {
  return fs.readFileSync(path.join(root, relativePath), 'utf8');
}

test('requires every image prompt to describe a story event rather than a portrait', () => {
  const skill = read('SKILL.md');

  assert.match(skill, /地点或空间[\s\S]*角色[\s\S]*关系[\s\S]*核心动作[\s\S]*情绪[\s\S]*关键(?:环境)?细节[\s\S]*叙事作用/);
  assert.match(skill, /事件正在发生/);
  assert.match(skill, /人物摆拍[\s\S]*影棚写真/);
  assert.match(skill, /识别五官[\s\S]*自然情境[\s\S]*动作/);
});

test('rejects prompts that keep the same scene characters and action while changing only camera language', () => {
  const skill = read('SKILL.md');
  const contract = read(path.join('references', 'output-contract.md'));

  assert.match(skill, /主要场景[\s\S]*角色组合[\s\S]*核心动作[\s\S]*基本一致/);
  assert.match(skill, /景别[\s\S]*机位[\s\S]*焦段[\s\S]*构图[\s\S]*光线[\s\S]*表情/);
  assert.match(skill, /叙事重复[\s\S]*必须重写/);
  assert.match(contract, /重复检查失败[\s\S]*不得展示[\s\S]*不得进入[\s\S]*合规审核/);
});

test('allows continuity only when at least three narrative elements change materially', () => {
  const skill = read('SKILL.md');

  assert.match(skill, /至少[\s\S]*三项[\s\S]*实质变化/);
  assert.match(skill, /主体[、，]?场景[、，]?动作[、，]?事件阶段[\s\S]*至少[\s\S]*一项/);
  assert.match(skill, /主体[\s\S]*场景[\s\S]*动作[\s\S]*事件阶段[\s\S]*角色组合[\s\S]*人物关系[\s\S]*关键物件[\s\S]*观看立场[\s\S]*情绪状态[\s\S]*时间状态[\s\S]*新信息[\s\S]*故事结果/);
  assert.match(skill, /同一场景[\s\S]*动作链[\s\S]*事件推进/);
  assert.match(skill, /发现旧信[\s\S]*拆开信封[\s\S]*读到关键内容[\s\S]*寻找照片/);
});

test('checks narrative difference before compliance review and preserves visual continuity', () => {
  const skill = read('SKILL.md');
  const compliance = read(path.join('references', 'compliance-gates.md'));

  assert.match(compliance, /跨镜[\s\S]*叙事差异检查[\s\S]*合规审核/);
  assert.match(skill, /持续角色[\s\S]*外貌[\s\S]*服装[\s\S]*时代[\s\S]*母风格[\s\S]*保持一致/);
  assert.match(skill, /连续性[\s\S]*不能[\s\S]*重复动作/);
});

test('makes the opening visually compelling without unsafe clickbait', () => {
  const skill = read('SKILL.md');

  assert.match(skill, /问题或悬念[\s\S]*人物采取行动[\s\S]*新信息或冲突/);
  assert.match(skill, /异常处境[\s\S]*动作悬念[\s\S]*关系冲突[\s\S]*关键物件[\s\S]*结果前置[\s\S]*命运转折/);
  assert.match(skill, /血腥[\s\S]*惊吓[\s\S]*危险模仿[\s\S]*低俗暗示[\s\S]*夸张财富[\s\S]*违规猎奇/);
});
