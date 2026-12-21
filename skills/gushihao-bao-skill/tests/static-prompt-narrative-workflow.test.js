const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const root = path.resolve(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');

test('makes every static prompt consume the Part 2 narrative value', () => {
  const visual = read('references/part3-visual-composition.md');
  assert.match(visual, /narrativeUnitDecisions/);
  assert.match(visual, /新增了什么信息[\s\S]*提供证据[\s\S]*还原处境[\s\S]*承接情绪[\s\S]*删掉/);
  assert.match(visual, /narrativeUnitId[\s\S]*narrativeTask[\s\S]*frozenMoment[\s\S]*visibleEvidence[\s\S]*primaryVisibleChange/);
});

test('defines five useful historical-story visual types without quotas', () => {
  const visual = read('references/part3-visual-composition.md');
  assert.match(visual, /环境建立[\s\S]*人物行动[\s\S]*道具特写[\s\S]*情绪反应[\s\S]*象征(?:或|／)蒙太奇/);
  assert.match(visual, /不设[\s\S]*配额/);
});

test('turns abstractions into visible evidence and permits only low-risk inferred details', () => {
  const visual = read('references/part3-visual-composition.md');
  assert.match(visual, /坚持[\s\S]*野心[\s\S]*孤独[\s\S]*绝境[\s\S]*可见证据/);
  assert.match(visual, /允许补充[\s\S]*时代[\s\S]*动作[\s\S]*道具[\s\S]*天气[\s\S]*人物反应/);
  assert.match(visual, /不得改变[\s\S]*史实[\s\S]*因果[\s\S]*结果/);
});

test('requires one frozen action and a continuity card for static images', () => {
  const visual = read('references/part3-visual-composition.md');
  assert.match(visual, /每张静态图[\s\S]*一个主要动作[\s\S]*一个主要状态变化/);
  assert.match(visual, /continuityCard[\s\S]*年龄[\s\S]*脸型[\s\S]*发型[\s\S]*服装[\s\S]*道具[\s\S]*场景布局[\s\S]*时间[\s\S]*天气/);
});

test('uses a fixed static prompt order and excludes video movement instructions', () => {
  const visual = read('references/part3-visual-composition.md');
  assert.match(visual, /人物固定设定[\s\S]*时代[\s\S]*单一主要动作[\s\S]*情绪证据[\s\S]*景别[\s\S]*光影[\s\S]*环境或道具[\s\S]*连续性[\s\S]*负面提示/);
  assert.match(visual, /静态图片提示词[\s\S]*不写[\s\S]*推进[\s\S]*环绕[\s\S]*手持/);
});

test('threads narrative units and continuity through the main skill and quality gate', () => {
  for (const file of ['references/part3-visual-composition.md', 'references/output-contract.md']) {
    const text = read(file);
    assert.match(text, /narrativeUnitDecisions[\s\S]*continuityCard[\s\S]*validate-story-visual-quality\.js/);
  }
});

test('requires the exact character negative prompt on people shots and no text on every shot', () => {
  const exact = '生成的角色不要出现以下表现：劣质，低分辨率，画质模糊，人体结构畸变，解剖错误，肢体残缺，多余肢体，多余手指，缺少手指，手指粘连，手部扭曲变形，五官扭曲，斗鸡眼，大小眼，表情诡异，面部变形，比例失调，反关节，僵硬姿态，噪点，水印，文字，签名。';
  for (const file of ['references/part3-visual-composition.md']) {
    const text = read(file);
    assert.ok(text.includes(exact), `${file} must contain the exact fixed character negative prompt`);
    assert.match(text, /画面中不要出现任何文字。/);
  }
  const visual = read('references/part3-visual-composition.md');
  assert.match(visual, /有角色[\s\S]*逐字加入[\s\S]*生成的角色不要出现以下表现/);
  assert.match(visual, /所有分镜[\s\S]*画面中不要出现任何文字/);
  assert.match(visual, /书封[\s\S]*信件[\s\S]*牌匾[\s\S]*不可辨识/);
});
