const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const root = path.resolve(__dirname, '..');

function read(relativePath) {
  return fs.readFileSync(path.join(root, relativePath), 'utf8');
}

test('tracks only leads and major supporting characters with source-grounded importance', () => {
  const part2 = read('references/part2-shot-splitting.md');

  assert.match(part2, /coreCharacters/);
  assert.match(part2, /lead[\s\S]*major_supporting/);
  assert.match(part2, /importanceEvidence[\s\S]*原文/);
  assert.match(part2, /不(?:把|要求)[\s\S]*所有[\s\S]*(?:被点名|有名字)[\s\S]*核心角色/);
});

test('establishes a core character at the first natural independent opportunity', () => {
  const part2 = read('references/part2-shot-splitting.md');

  assert.match(part2, /首次[\s\S]*多人共同事件[\s\S]*不[\s\S]*强拆/);
  assert.match(part2, /后文[\s\S]*第一次[\s\S]*(?:独立身份|独立行动)[\s\S]*角色主导镜头/);
  assert.match(part2, /joint_event_exempt[\s\S]*全文[\s\S]*没有[\s\S]*独立机会/);
  assert.match(part2, /唯一主要视觉主体[\s\S]*人物摆拍/);
});

test('keeps action-specific structure inside the broader visual progression contract', () => {
  const part2 = read('references/part2-shot-splitting.md');

  assert.match(part2, /不同角色[\s\S]*不同动作[\s\S]*必须[\s\S]*拆/);
  assert.match(part2, /同一角色[\s\S]*多个[\s\S]*(?:独立行动|故事状态)[\s\S]*必须[\s\S]*拆/);
  assert.match(part2, /多人[\s\S]*同一个[\s\S]*不可分割[\s\S]*保持[\s\S]*一镜/);
  assert.match(part2, /连续微动作[\s\S]*同一目标[\s\S]*同一结果[\s\S]*(?:合并|一镜)/);
  assert.match(part2, /visualProgressionDecisions[\s\S]*action[\s\S]*independent[\s\S]*joint[\s\S]*micro_chain/);
  assert.match(part2, /关系[\s\S]*线索[\s\S]*认识[\s\S]*处境[\s\S]*结果/);
});

test('makes new information primary, uses visual progression as review, and keeps length weak', () => {
  const part2 = read('references/part2-shot-splitting.md');

  assert.match(part2, /按新信息建立镜头单位[\s\S]*角色与视觉推进节点复核/);
  assert.match(part2, /先按新信息[\s\S]*再按当前故事发动机检查视觉推进/);
  assert.match(part2, /35[—-]60[\s\S]*(?:弱提示|弱均衡)/);
  assert.match(part2, /不再追求[\s\S]*(?:长度接近|平均字数)/);
});

test('runs both deterministic Part 2 validators before compliance or validity', () => {
  const skill = read('SKILL.md');
  const part2 = read('references/part2-shot-splitting.md');
  const quality = read('references/hard-quality-gates.md');

  for (const text of [skill, part2]) {
    assert.match(text, /validate-shots\.js[\s\S]*validate-shot-structure\.js/);
  }
  assert.match(part2, /validate-shot-structure\.js[\s\S]*合规审核[\s\S]*(?:当前有效|标为当前有效)/);
});

test('keeps structure records internal, passes them to Part 3, and invalidates Part 3 on change', () => {
  const part2 = read('references/part2-shot-splitting.md');
  const contract = read('references/output-contract.md');
  const skill = read('SKILL.md');

  assert.match(part2, /coreCharacters[\s\S]*visualProgressionDecisions[\s\S]*第三部分/);
  assert.match(part2, /不得[\s\S]*(?:展示|写入)[\s\S]*分镜头\.txt/);
  assert.match(contract, /coreCharacters[\s\S]*visualProgressionDecisions[\s\S]*内部/);
  assert.match(skill, /coreCharacters[\s\S]*visualProgressionDecisions[\s\S]*第三部分[\s\S]*失效/);
});

test('tracks a group object or environment when named core characters are not the right carrier', () => {
  const part2 = read('references/part2-shot-splitting.md');

  assert.match(part2, /visualTrackingCarriers/);
  assert.match(part2, /人物[\s\S]*群像[\s\S]*关键物件[\s\S]*环境状态/);
  assert.match(part2, /coreCharacters[\s\S]*空数组[\s\S]*视觉跟踪载体/);
  assert.match(part2, /前态[\s\S]*发生中的[\s\S]*后态/);
  assert.match(part2, /(?:冲突|信息)[\s\S]*凝固瞬间/);
});

