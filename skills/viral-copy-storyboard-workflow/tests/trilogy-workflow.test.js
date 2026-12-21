const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const root = path.resolve(__dirname, '..');

function read(relativePath) {
  return fs.readFileSync(path.join(root, relativePath), 'utf8');
}

test('routes three ordered TXT sources into trilogy mode without changing single-source mode', () => {
  const skill = read('SKILL.md');

  assert.match(skill, /单篇模式[\s\S]*保持不变/);
  assert.match(skill, /恰好\s*3\s*个[^\n]*TXT[\s\S]*上[^\n]*中[^\n]*下[\s\S]*三集连载模式/);
  assert.match(skill, /无法[^\n]*(?:识别|确定)[^\n]*顺序[\s\S]*询问[^\n]*顺序/);
  assert.match(skill, /三个文件[\s\S]*全部[^\n]*(?:读取|读完)[\s\S]*(?:创作|改写)/);
});

test('creates one locked continuity brief before episode creation', () => {
  const skill = read('SKILL.md');

  assert.match(skill, /series_continuity_brief/);
  assert.match(skill, /人物[^\n]*称呼[\s\S]*时间线[\s\S]*事实[\s\S]*伏笔[\s\S]*结局/);
  assert.match(skill, /三集[^\n]*整体[^\n]*(?:预检|TOPIC_SCREEN)/);
  assert.match(skill, /第一部分模式[^\n]*只锁定一次[^\n]*三集/);
  assert.match(skill, /每集[^\n]*(?:独立|分别)[^\n]*Hook/);
});

test('tracks episode-local approvals and invalidation while protecting shared continuity', () => {
  const skill = read('SKILL.md');
  const trilogy = read(path.join('references', 'trilogy-mode.md'));

  assert.match(skill, /episode_id/);
  assert.match(skill, /上集[^\n]*中集[^\n]*下集/);
  assert.match(skill, /只使[^\n]*该集[^\n]*下游[^\n]*失效/);
  assert.match(skill, /共同人物[^\n]*事实[^\n]*时间线[\s\S]*三集[^\n]*连续性[^\n]*(?:失效|重做)/);
  assert.match(skill, /人物档案[^\n]*(?:视觉风格|风格)[^\n]*(?:共享|统一)/);
  assert.match(trilogy, /创作模式[^\n]*父项目目录[^\n]*只确认一次/);
  assert.match(trilogy, /上集[^\n]*中集[^\n]*下集[\s\S]*Hook[\s\S]*同一[\s\S]*批量/);
  assert.match(trilogy, /第一部分[\s\S]*三份对比报告[\s\S]*一次确认/);
});

test('exports each episode into an 上中下 child directory using the existing artifact contract', () => {
  const contract = read(path.join('references', 'output-contract.md'));

  assert.match(contract, /三集连载模式/);
  assert.match(contract, /项目目录[\s\S]*上[\s\S]*中[\s\S]*下[\s\S]*子目录/);
  assert.match(contract, /每个子目录[\s\S]*二创文案\.txt[\s\S]*分镜头\.txt[\s\S]*提示词\.txt[\s\S]*平台发布内容\.txt[\s\S]*合规审核报告\.txt/);
  assert.match(contract, /单篇模式[^\n]*项目目录[^\n]*直接导出/);
});

test('applies the existing five-stage checks to each episode without merging source boundaries', () => {
  const part1 = read(path.join('references', 'part1-rewriting.md'));
  const part2 = read(path.join('references', 'part2-shot-splitting.md'));
  const part3 = read(path.join('references', 'part3-visual-composition.md'));
  const part4 = read(path.join('references', 'part4-platform-publishing.md'));
  const part5 = read(path.join('references', 'part5-cover-generation.md'));
  const compliance = read(path.join('references', 'compliance-gates.md'));

  assert.match(part1, /三集连载模式[\s\S]*每集[^\n]*原始[^\n]*改写[\s\S]*compare-copy\.js/);
  assert.match(part2, /三集连载模式[\s\S]*每集[^\n]*至少\s*10\s*镜[\s\S]*镜头01/);
  assert.match(part3, /三集连载模式[\s\S]*人物档案[^\n]*(?:视觉风格|风格)[^\n]*(?:共享|统一)[\s\S]*每集[^\n]*第一帧/);
  assert.match(part4, /三集连载模式[\s\S]*每集[^\n]*当前有效第一部分/);
  assert.match(part5, /三集连载模式[\s\S]*每集[\s\S]*10组[\s\S]*文字[\s\S]*共享[\s\S]*视觉风格/);
  assert.match(compliance, /episode_id[\s\S]*上集[\s\S]*中集[\s\S]*下集/);
  assert.match(compliance, /publication_ready[\s\S]*三集[^\n]*全部[^\n]*PASS/);
});

test('removes ambiguity around locking, aggregate risk, stage transitions, and shared invalidation', () => {
  const trilogy = read(path.join('references', 'trilogy-mode.md'));
  const contract = read(path.join('references', 'output-contract.md'));

  assert.match(trilogy, /初始[^\n]*series_continuity_brief[\s\S]*TOPIC_SCREEN[\s\S]*(?:更新|补入)[^\n]*safe_scope_brief[\s\S]*重新锁定/);
  assert.match(trilogy, /总体等级[^\n]*(?:最高|取高)[^\n]*T0[^\n]*T1[^\n]*T2[^\n]*T3/);
  assert.match(trilogy, /三集[\s\S]*第三部分[\s\S]*自动[\s\S]*分别保存[\s\S]*第四部分/);
  assert.match(trilogy, /共同人物[^\n]*事实[^\n]*时间线[^\n]*结局[\s\S]*三集[^\n]*第一部分[^\n]*全部下游[^\n]*失效/);
  assert.match(trilogy, /共享人物档案[^\n]*视觉风格[\s\S]*三集[^\n]*第三部分[^\n]*第五部分[^\n]*失效/);
  assert.match(trilogy, /改变三集顺序[^\n]*替换任一源文件[^\n]*改变安全创作方向[\s\S]*整套题材预检[^\n]*series_continuity_brief[^\n]*三集第一部分[^\n]*全部下游[^\n]*失效/);
  assert.match(contract, /三集连载模式[\s\S]*每次[^\n]*(?:中间|阶段)[^\n]*保存[\s\S]*当前集[^\n]*子目录/);
  assert.match(contract, /通用封面\.png[^\n]*当前集[^\n]*子目录/);
});
