const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const read = (name) => fs.readFileSync(path.join(root, 'references', name), 'utf8');

test('defines confirmed-hit success replication without mandatory diagnosis', () => {
  const contract = read('analysis-contract.md');
  assert.match(contract, /confirmed_hit/);
  assert.match(contract, /成功机制复盘/);
  assert.match(contract, /不主动.*问题诊断|不输出.*问题清单/);
  assert.match(contract, /performance_unknown/);
  assert.match(contract, /不能断言|不得断言/);
});

test('covers all six dimensions and the user-approved subpoints', () => {
  const dimensions = read('six-dimensions.md');
  for (const heading of ['整体爆款特征', '选题与内容价值', '黄金开头三秒钩子', '文案结构与节奏', '语言风格与共鸣表达', '图书／商品转化爆款特征']) {
    assert.match(dimensions, new RegExp(heading.replace('／', '[／/]')));
  }
  for (const point of ['核心情绪', '留存潜力', '目标受众', '答案是否被合理延迟', '段间钩子', '中老年', '心理、对话和动作', '转化前.*未满足需求', '商品介绍之后.*回到故事', '评论、转发和商品点击']) {
    assert.match(dimensions, new RegExp(point));
  }
  assert.match(dimensions, /价格.*不得|禁止.*价格/);
});

test('requires concrete short cards and a complete long report', () => {
  const output = read('output-contract.md');
  for (const label of ['一句话爆款总密码', '六维', '5张核心迁移卡', '完整长报告']) assert.match(output, new RegExp(label));
  for (const label of ['原稿怎么做', '为什么会爆', '后续怎么写', '怎么验收']) assert.match(output, new RegExp(label));
  for (const field of ['原稿具体做了什么', '观众为什么会被抓住', '主要推动什么行为', '素材筛选标准', '写法顺序', '新题材示意', '怎样判断写到了']) assert.match(output, new RegExp(field));
  assert.match(output, /减少.*卡片数量/);
  assert.match(output, /不能.*抽象|不得.*抽象/);
  assert.match(output, /subpointRecords/);
  assert.match(output, /sourceAnchors/);
  assert.match(output, /创作兑现总表/);
  assert.match(output, /数据作用/);
});

test('requires factor tiers and split book-conversion mechanisms', () => {
  const analysis = read('analysis-contract.md');
  const dimensions = read('six-dimensions.md');
  assert.match(analysis, /core_required/);
  assert.match(analysis, /conditional/);
  assert.match(analysis, /supporting_optional/);
  assert.match(dimensions, /bookConversionFactors/);
  assert.match(dimensions, /转入时机/);
  assert.match(dimensions, /知识缺口/);
  assert.match(dimensions, /回到故事/);
  assert.match(dimensions, /数据复测/);
});

test('requires the complete report to be human-readable and concretely reusable', () => {
  const output = read('output-contract.md');
  assert.match(output, /不展示内部字段/);
  assert.match(output, /观众心理过程/);
  assert.match(output, /素材筛选标准/);
  assert.match(output, /写法顺序/);
  assert.match(output, /新题材示意/);
  assert.match(output, /不能在多个子点重复/);
});

test('preserves episode boundaries and per-episode differences', () => {
  const series = read('series-mode.md');
  assert.match(series, /upper/);
  assert.match(series, /lower/);
  assert.match(series, /不得.*拼成一篇|不能.*拼成一篇/);
  assert.match(series, /共同机制/);
  assert.match(series, /逐集差异/);
  assert.match(series, /断点|承接/);
});
