const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const root = path.resolve(__dirname, '..');

function read(relativePath) {
  return fs.readFileSync(path.join(root, relativePath), 'utf8');
}

test('routes valid part 4 directly to cover text selection and automatic cover generation', () => {
  const skill = read('SKILL.md');
  const metadata = read(path.join('agents', 'openai.yaml'));

  assert.match(skill, /# 财富爆：财富认知五阶段创作流程/);
  assert.match(skill, /AUTO_PART3_PART4[\s\S]*COVER_TEXT_OPTIONS[\s\S]*AUTO_COVER_FINAL[\s\S]*FINAL/);
  assert.match(skill, /10组[\s\S]*用户单选[\s\S]*自动生成封面/);
  assert.match(metadata, /五阶段/);
});

test('does not ask whether to generate a cover', () => {
  const skill = read('SKILL.md');

  assert.doesNotMatch(skill, /PART5_SETUP_PENDING[\s\S]*是否生成封面/);
  assert.match(skill, /封面默认生成/);
});

test('defines one generated 3:4 PNG cover with exact approved text and inherited visuals', () => {
  const skill = read('SKILL.md');
  const part5Path = path.join(root, 'references', 'part5-cover-generation.md');

  assert.equal(fs.existsSync(part5Path), true, 'part 5 reference must exist');
  const part5 = fs.readFileSync(part5Path, 'utf8');

  assert.match(skill, /part5-cover-generation\.md/);
  assert.match(part5, /REQUIRED TOOL[\s\S]*image_gen/);
  assert.match(part5, /ads-marketing/);
  assert.match(part5, /1张[\s\S]*3:4[\s\S]*PNG/);
  assert.match(part5, /coverTextSource[\s\S]*part4[\s\S]*custom/);
  assert.match(part5, /书名[\s\S]*作者[\s\S]*不得猜测/);
  assert.match(part5, /第三部分[\s\S]*视觉风格[\s\S]*人物[\s\S]*参考图/);
  assert.match(part5, /文字和画面[\s\S]*同一次生成/);
  assert.match(part5, /不后期叠字/);
  assert.match(part5, /中央安全区域/);
});

test('passes available local visual references into image generation', () => {
  const part5 = read(path.join('references', 'part5-cover-generation.md'));

  assert.match(part5, /本地参考图[\s\S]*referenced_image_paths/);
  assert.match(part5, /没有可用的本地参考图[\s\S]*省略 `referenced_image_paths`/);
  assert.match(part5, /不得同时[\s\S]*num_last_images_to_include/);
});

test('advertises cover generation in the discovery description', () => {
  const skill = read('SKILL.md');
  const frontmatter = skill.split('---', 3)[1];

  assert.match(frontmatter, /publishing cover/);
});

test('allows a custom cover title when selected platform output has no title or hook', () => {
  const part5Path = path.join(root, 'references', 'part5-cover-generation.md');
  assert.equal(fs.existsSync(part5Path), true, 'part 5 reference must exist');
  const part5 = fs.readFileSync(part5Path, 'utf8');

  assert.match(part5, /第四部分没有可用标题或钩子[\s\S]*自定义主标题/);
});

test('inspects exact text and stops without saving after three failed attempts', () => {
  const part5 = read(path.join('references', 'part5-cover-generation.md'));

  assert.match(part5, /每次生成后[\s\S]*检视图像/);
  assert.match(part5, /逐字对照[\s\S]*主标题[\s\S]*书名[\s\S]*作者[\s\S]*额外文字/);
  assert.match(part5, /最多3次/);
  assert.match(part5, /第3次[\s\S]*不保存[\s\S]*不进入 `FINAL`/);
  assert.match(part5, /新一轮[\s\S]*重置[\s\S]*3次/);
});

test('saves only the verified PNG to the resolved project directory target', () => {
  const part5 = read(path.join('references', 'part5-cover-generation.md'));

  assert.match(part5, /验证[\s\S]*第三部分已选项目目录/);
  assert.match(part5, /解析后[\s\S]*仍位于[\s\S]*项目目录内/);
  assert.match(part5, /只覆盖[\s\S]*通用封面\.png/);
});

test('invalidates the cover only when one of its tracked inputs changes', () => {
  const skill = read('SKILL.md');
  const part5 = read(path.join('references', 'part5-cover-generation.md'));

  assert.match(skill, /第一部分[\s\S]*第五部分[\s\S]*失效/);
  assert.match(part5, /第三部分[\s\S]*视觉风格[\s\S]*变化[\s\S]*失效/);
  assert.match(part5, /coverTextSource[\s\S]*part4[\s\S]*被引用[\s\S]*变化[\s\S]*失效/);
  assert.match(part5, /coverTextSource[\s\S]*custom[\s\S]*第四部分[\s\S]*不影响/);
  assert.match(part5, /第五部分调整[\s\S]*不使前四部分失效/);
});

test('delivers the cover when the automatically generated result is valid', () => {
  const contract = read(path.join('references', 'output-contract.md'));

  assert.match(contract, /封面默认生成[\s\S]*通过检查及审核[\s\S]*通用封面\.png/);
  assert.match(contract, /scripts\/export-final\.js[\s\S]*只负责[\s\S]*四个 TXT/);
});

test('evaluates all cover templates and automatically applies the best match', () => {
  const skill = read('SKILL.md');
  const part5 = read(path.join('references', 'part5-cover-generation.md'));

  assert.match(part5, /比较六种模板[\s\S]*首选推荐[\s\S]*自动采用[\s\S]*COVER_TEXT_OPTIONS/);
  assert.match(part5, /黑白纪实人物/);
  assert.match(part5, /历史档案揭秘/);
  assert.match(part5, /电影史诗人物/);
  assert.match(part5, /古画传记/);
  assert.match(part5, /极简人物肖像/);
  assert.match(part5, /首选推荐[\s\S]*推荐理由[\s\S]*自动采用首选/);
});

test('reviews ten complete cover-copy pairs after style selection and before image generation', () => {
  const skill = read('SKILL.md');
  const part5 = read(path.join('references', 'part5-cover-generation.md'));
  const compliance = read(path.join('references', 'compliance-gates.md'));

  assert.match(part5, /COVER_TEXT_OPTIONS[\s\S]*用户选择[\s\S]*精确文字[\s\S]*image_gen/);
  assert.match(part5, /恰好 10 组[\s\S]*每组[\s\S]*大标题[\s\S]*小号悬念文案/);
  assert.match(part5, /10组[\s\S]*完整展示[\s\S]*用户选择/);
  assert.match(part5, /人物命运[\s\S]*关键冲突[\s\S]*事件结果[\s\S]*认知反差[\s\S]*未解选择[\s\S]*身份落差/);
  assert.match(compliance, /10组封面文字[\s\S]*完整审核[\s\S]*等待用户选择/);
  assert.match(part5, /当前精确文字[\s\S]*PASS[\s\S]*自动调用[\s\S]*image_gen/);
  assert.match(part5, /大标题[\s\S]*不设[\s\S]*固定字数/);
  assert.match(part5, /单列[\s\S]*双列[\s\S]*多列/);
  assert.match(part5, /人物、背景和全部中文文字[\s\S]*同一次生成/);
});

test('invalidates selected cover-copy review after any text edit', () => {
  const part5 = read(path.join('references', 'part5-cover-generation.md'));
  const compliance = read(path.join('references', 'compliance-gates.md'));

  assert.match(part5, /当前采用文字[\s\S]*任何修改[\s\S]*旧审核[\s\S]*失效/);
  assert.match(compliance, /当前采用文字[\s\S]*新 revision[\s\S]*重新审核/);
});

test('cover text selection is the only cover-related human gate', () => {
  const skill = read('SKILL.md');
  const contract = read(path.join('references', 'output-contract.md'));

  assert.match(skill, /COVER_TEXT_OPTIONS[^\n]*10组[^\n]*用户单选/);
  assert.match(contract, /文字选定[\s\S]*自动[\s\S]*image_gen[\s\S]*最终组合审核[\s\S]*自动导出/);
});

test('defines the black-and-white documentary template from the approved reference', () => {
  const part5 = read(path.join('references', 'part5-cover-generation.md'));

  assert.match(part5, /黑白纪实人物[\s\S]*历史人物/);
  assert.match(part5, /人物姓名[\s\S]*中国红/);
  assert.match(part5, /事件／身份词[\s\S]*鎏金/);
  assert.match(part5, /人物[\s\S]*右侧[\s\S]*半身|胸像/);
  assert.match(part5, /大标题[\s\S]*左侧[\s\S]*竖排/);
  assert.match(part5, /第三部分分镜[\s\S]*历史环境/);
  assert.match(part5, /网络资料[\s\S]*第三部分[\s\S]*角色/);
  assert.match(part5, /时长[\s\S]*点赞[\s\S]*平台[\s\S]*水印/);
});

test('defines a text-led wealth cognition illustration template with adaptive people rules', () => {
  const skill = read('SKILL.md');
  const part5 = read(path.join('references', 'part5-cover-generation.md'));
  const contract = read(path.join('references', 'output-contract.md'));

  assert.match(skill, /模板[\s\S]*推荐与理由/);
  assert.match(part5, /六种模板/);
  assert.match(part5, /财富认知插画/);
  assert.match(part5, /第三部分[\s\S]*插画风格/);
  assert.match(part5, /文字[\s\S]*第一视觉重点/);
  assert.match(part5, /颜色[\s\S]*大小[\s\S]*重点/);
  assert.match(part5, /整篇[\s\S]*经历[\s\S]*观点[\s\S]*人物主体/);
  assert.match(part5, /顺带引用[\s\S]*不[\s\S]*人物主体/);
  assert.match(part5, /单一核心人物[\s\S]*两位人物[\s\S]*三位及以上/);
  assert.match(part5, /三位及以上[\s\S]*不做[\s\S]*头像拼贴/);
  assert.match(part5, /强调色[\s\S]*第三部分[\s\S]*色板/);
});

test('distributes ten cover pairs across all eight labeled headline directions', () => {
  const skill = read('SKILL.md');
  const part5 = read(path.join('references', 'part5-cover-generation.md'));
  const compliance = read(path.join('references', 'compliance-gates.md'));
  const contract = read(path.join('references', 'output-contract.md'));

  const directions = [
    '认知反转型',
    '隐形损失型',
    '人群场景型',
    '方法清单型',
    '选择冲突型',
    '故事结果型',
    '自测诊断型',
    '代价警示型',
  ];

  for (const direction of directions) {
    assert.match(part5, new RegExp(direction), `missing cover direction: ${direction}`);
  }

  assert.match(part5, /八种方向[\s\S]*每种至少 1 组/);
  assert.match(part5, /剩余 2 组[\s\S]*动态/);
  assert.match(part5, /方向标签/);
  assert.match(part5, /同一方向[\s\S]*不同[\s\S]*(事实切口|叙事角度)/);
  assert.match(part5, /大标题[\s\S]*一个核心[\s\S]*小号悬念文案[\s\S]*补充/);
  assert.match(part5, /数字[\s\S]*行动词[\s\S]*(按需|不再[\s\S]*必填)/);
  assert.match(part5, /数字[\s\S]*当前有效内容/);
  assert.doesNotMatch(part5, /每组的大标题必须同时包含“关键词＋数字＋痛点＋行动”四项/);

  assert.match(skill, /八种标题方向[\s\S]*剩余 2 组[\s\S]*动态/);
  assert.match(compliance, /八种方向[\s\S]*完整覆盖[\s\S]*方向标签/);
  assert.match(compliance, /空洞悬念[\s\S]*保证收益[\s\S]*正文/);
  assert.match(contract, /八种方向[\s\S]*每种至少 1 组[\s\S]*剩余 2 组[\s\S]*动态/);
});

test('screens cover copy with xiaohongshu click logic without leaving the core topic', () => {
  const part5 = read(path.join('references', 'part5-cover-generation.md'));
  const contract = read(path.join('references', 'output-contract.md'));

  assert.match(part5, /小红书点击逻辑/);
  assert.match(part5, /主题一眼(?:能|可)懂[\s\S]*冲突具体[\s\S]*口语[\s\S]*移动端/);
  assert.match(part5, /core_topic[\s\S]*(?:空泛|泛化)[\s\S]*(?:财富认知|改变思维)/);
  assert.match(part5, /正文[\s\S]*(?:承接|回答)[\s\S]*(?:悬念|标题)/);
  assert.match(contract, /小红书[\s\S]*封面[\s\S]*core_topic[\s\S]*点击/);
});

test('keeps all ten cover headlines on the locked source macro-theme', () => {
  const skill = read('SKILL.md');
  const part5 = read(path.join('references', 'part5-cover-generation.md'));
  const compliance = read(path.join('references', 'compliance-gates.md'));
  const contract = read(path.join('references', 'output-contract.md'));
  const scenario = read(path.join('tests', 'macro-theme-lock-scenario.md'));

  assert.match(part5, /source_theme_brief[\s\S]*cover_topic_brief/);
  assert.match(part5, /10\s*组[\s\S]*全部[\s\S]*(?:macro_topic|core_topic|母题)/);
  assert.match(part5, /案例[、，]?人物[、，]?方法[、，]?技巧[和、，]?工具[\s\S]*只能[\s\S]*(?:小号悬念文案|画面)/);
  assert.match(part5, /案例主导[\s\S]*(?:0\s*组|不得进入大标题|不得作为大标题)/);
  assert.match(compliance, /封面[\s\S]*source_theme_brief[\s\S]*10\s*组[\s\S]*主题守恒/);
  assert.match(contract, /封面[\s\S]*10\s*组[\s\S]*全部[\s\S]*(?:母题|macro_topic|core_topic)/);
  assert.match(skill, /第五部分[\s\S]*source_theme_brief[\s\S]*10\s*组[\s\S]*全部/);
  assert.match(scenario, /普通人必须先存钱[\s\S]*三账户法[\s\S]*第二收入/);
});

test('makes every visual template subordinate to the macro-theme headline', () => {
  const part5 = read(path.join('references', 'part5-cover-generation.md'));

  assert.match(part5, /模板[\s\S]*视觉[\s\S]*(?:服从|不得覆盖|不能覆盖)[\s\S]*(?:母题|core_topic)/);
  assert.doesNotMatch(part5, /姓名最大/);
  assert.match(part5, /案例人物[\s\S]*姓名[\s\S]*只能[\s\S]*小号悬念文案/);
  assert.match(part5, /房贷[\s\S]*只能[\s\S]*(?:小号悬念文案|画面)/);
  assert.doesNotMatch(part5, /房贷可进入少量候选/);
});

test('keeps the method-list direction from becoming a how-to subtopic', () => {
  const part5 = read(path.join('references', 'part5-cover-generation.md'));

  assert.match(part5, /方法清单型[\s\S]*大标题[\s\S]*(?:不得|不能)[\s\S]*(?:如何|怎么|几步|几招)[\s\S]*小号悬念文案[\s\S]*(?:步骤|方法|工具)/);
});
