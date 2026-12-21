const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const root = path.resolve(__dirname, '..');

test('auto-runs platform publishing after part 3 and before cover text selection', () => {
  const skill = fs.readFileSync(path.join(root, 'SKILL.md'), 'utf8');
  const contract = fs.readFileSync(path.join(root, 'references', 'output-contract.md'), 'utf8');
  const part4Path = path.join(root, 'references', 'part4-platform-publishing.md');

  assert.equal(fs.existsSync(part4Path), true, 'part 4 reference must exist');
  assert.match(skill, /PART3_SETUP_PENDING[\s\S]*AUTO_PART3_PART4[\s\S]*COVER_TEXT_OPTIONS/);
  assert.match(skill, /part4-platform-publishing\.md/);
  assert.match(contract, /平台发布内容\.txt/);
});

test('uses the three fixed default platforms without a part 4 confirmation gate', () => {
  const skill = fs.readFileSync(path.join(root, 'SKILL.md'), 'utf8');
  const part4 = fs.readFileSync(
    path.join(root, 'references', 'part4-platform-publishing.md'),
    'utf8',
  );

  assert.match(skill, /抖音[、／,，\s]*视频号[、／,，\s]*小红书/);
  assert.match(part4, /固定[\s\S]*抖音[\s\S]*视频号[\s\S]*小红书/);
  assert.match(part4, /无需用户确认[\s\S]*自动保存/);
});

test('declares part 4 as depending only on the confirmed part 1 copy', () => {
  const skill = fs.readFileSync(path.join(root, 'SKILL.md'), 'utf8');
  const part4 = fs.readFileSync(
    path.join(root, 'references', 'part4-platform-publishing.md'),
    'utf8',
  );

  assert.match(skill, /第四部分[\s\S]*只依赖[\s\S]*第一部分/);
  assert.match(part4, /视频号/);
  assert.match(part4, /小红书/);
  assert.match(part4, /抖音/);
});

test('exports the first three valid parts and continues automatically to platform copy', () => {
  const skill = fs.readFileSync(path.join(root, 'SKILL.md'), 'utf8');
  const contract = fs.readFileSync(path.join(root, 'references', 'output-contract.md'), 'utf8');

  assert.match(skill, /AUTO_PART3_PART4[\s\S]*保存前三部分[\s\S]*平台发布内容/);
  assert.match(contract, /"scope": "part1to3"/);
  assert.match(contract, /保存成功后[\s\S]*自动进入第四部分/);
  assert.match(contract, /保存失败[\s\S]*异常暂停/);
  assert.match(contract, /后续[\s\S]*再次有效[\s\S]*覆盖/);
});

test('uses a topic plus one real click driver without forcing numbers into every title', () => {
  const part4 = fs.readFileSync(
    path.join(root, 'references', 'part4-platform-publishing.md'),
    'utf8',
  );

  assert.match(part4, /每个标题[\s\S]*核心主题[\s\S]*一个[\s\S]*(?:点击理由|传播切口)/);
  assert.match(part4, /痛点[\s\S]*反差[\s\S]*场景[\s\S]*行动[\s\S]*结果[\s\S]*悬念/);
  assert.match(part4, /步骤[\s\S]*方法[\s\S]*清单[\s\S]*实际/);
  assert.match(part4, /不得[\s\S]*虚构[\s\S]*(?:收益|比例|金额|期限|结果)/);
  assert.match(part4, /数字[\s\S]*(?:按需|不是必填|不强制)/);
  assert.doesNotMatch(part4, /每个标题都必须同时包含“关键词＋数字＋痛点＋行动”四项/);
});

test('keeps xiaohongshu titles native, varied and anchored to the topic', () => {
  const part4 = fs.readFileSync(
    path.join(root, 'references', 'part4-platform-publishing.md'),
    'utf8',
  );

  assert.match(part4, /8个标题[\s\S]*至少(?:使用)?\s*5\s*种[\s\S]*(?:开头|结构)/);
  assert.match(part4, /不得[\s\S]*(?:(?:近义词|同义)[\s\S]*(?:替换|改写)|(?:替换|改写)[\s\S]*(?:近义词|同义))/);
  assert.match(part4, /核心主题[\s\S]*点击理由[\s\S]*网感[\s\S]*正文/);
  assert.match(part4, /口语[\s\S]*(?:具体|场景|反差)/);
});

test('keeps xiaohongshu body concise and requires ten relevant deduplicated tags', () => {
  const part4 = fs.readFileSync(
    path.join(root, 'references', 'part4-platform-publishing.md'),
    'utf8',
  );

  assert.match(part4, /正文1条[\s\S]*300字以内/);
  assert.match(part4, /不(?:复述|照搬)[\s\S]*完整口播/);
  assert.match(part4, /场景[／/]痛点[\s\S]*核心反差[\s\S]*一个可执行动作[\s\S]*自然互动/);
  assert.match(part4, /标签恰好10个/);
  assert.match(part4, /核心主题[\s\S]*长尾搜索[\s\S]*人群[／/]场景[\s\S]*痛点[／/]情绪[\s\S]*行动/);
  assert.match(part4, /标签[\s\S]*去重[\s\S]*(?:无关|不相关)[\s\S]*(?:热词|流量词)/);
});

test('shares the source macro-theme across all three publishing platforms', () => {
  const skill = fs.readFileSync(path.join(root, 'SKILL.md'), 'utf8');
  const part4 = fs.readFileSync(
    path.join(root, 'references', 'part4-platform-publishing.md'),
    'utf8',
  );
  const contract = fs.readFileSync(path.join(root, 'references', 'output-contract.md'), 'utf8');

  assert.match(part4, /publishing_topic_brief/);
  assert.match(part4, /source_theme_brief[\s\S]*已确认选题[\s\S]*Hook[\s\S]*局部案例/);
  assert.match(part4, /视频号[\s\S]*macro_topic[\s\S]*(?:案例|方法)[\s\S]*(?:不得|不能)[\s\S]*主承诺/);
  assert.match(part4, /抖音[\s\S]*macro_topic[\s\S]*(?:案例|方法)[\s\S]*(?:不得|不能)[\s\S]*主承诺/);
  assert.match(part4, /小红书[\s\S]*source_theme_brief[\s\S]*macro_topic/);
  assert.match(part4, /删除[\s\S]*案例名[\s\S]*技巧名[\s\S]*仍[\s\S]*macro_topic/);
  assert.match(contract, /平台发布内容[\s\S]*source_theme_brief[\s\S]*主题守恒/);
  assert.match(skill, /第四部分[\s\S]*publishing_topic_brief[\s\S]*source_theme_brief/);
});

test('keeps compliance review aligned with optional-number title rules', () => {
  const compliance = fs.readFileSync(
    path.join(root, 'references', 'compliance-gates.md'),
    'utf8',
  );

  assert.doesNotMatch(compliance, /关键词＋数字＋痛点＋行动/);
  assert.match(compliance, /source_theme_brief[\s\S]*母题[\s\S]*一个[\s\S]*点击理由/);
  assert.match(compliance, /数字[\s\S]*(?:按需|不是必填|不强制)/);
  assert.match(compliance, /修改后[\s\S]*主题守恒/);
});
