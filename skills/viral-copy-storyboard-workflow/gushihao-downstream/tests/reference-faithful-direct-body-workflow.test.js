const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const skillRoot = path.resolve(__dirname, '..');

function read(relativePath) {
  return fs.readFileSync(path.join(skillRoot, relativePath), 'utf8');
}

test('routes same subject, specified new subject, and source-only input directly to a full draft', () => {
  const skill = read('SKILL.md');
  const interaction = read(path.join('references', 'stage-gated-interaction.md'));
  const combined = `${skill}\n${interaction}`;

  assert.match(combined, /same_subject_rewrite/);
  assert.match(combined, /specified_subject_replication/);
  assert.match(combined, /automatic_subject_replication/);
  assert.match(combined, /保留(?:原人物|原事件)[\s\S]*same_subject_rewrite/);
  assert.match(combined, /用户(?:指定|提供)[\s\S]*新题材[\s\S]*直接锁定/);
  assert.match(combined, /只提供[\s\S]*参考爆款[\s\S]*一个[\s\S]*(?:候选|题材)[\s\S]*最多[\s\S]*(?:一个|1个)[\s\S]*备选/);
  assert.match(combined, /DIRECT_DRAFT[\s\S]*完整正文/);
});

test('does not generate the retired strategy topic and Hook candidate funnel', () => {
  const skill = read('SKILL.md');
  const interaction = read(path.join('references', 'stage-gated-interaction.md'));
  const combined = `${skill}\n${interaction}`;

  assert.doesNotMatch(combined, /固定4套|恰好15个|固定10个|1个源结构复刻|7个正式库候选/);
  assert.doesNotMatch(combined, /REPLICATION_STRATEGY_SELECT|REPLICATION_TOPIC_SELECT|HOOK_SELECT/);
  assert.match(combined, /不得[\s\S]*后台[\s\S]*(?:生成|保留)[\s\S]*(?:策略|选题|Hook)/);
});

test('delivers both source-quality comparison and surface-difference results before Part 2', () => {
  const skill = read('SKILL.md');
  const contract = read(path.join('references', 'output-contract.md'));
  const combined = `${skill}\n${contract}`;

  assert.match(combined, /爆款质量对照/);
  assert.match(combined, /compare-copy\.js/);
  assert.match(combined, /差异化报告/);
  assert.match(combined, /REVIEW_PART1[\s\S]*用户确认[\s\S]*AUTO_PART2/);
});

test('preserves storyboard image prompt publishing and cover stages after Part 1', () => {
  const skill = read('SKILL.md');

  assert.match(skill, /阶段二：分镜/);
  assert.match(skill, /阶段三：图片提示词/);
  assert.match(skill, /阶段四：平台发布内容/);
  assert.match(skill, /阶段五：封面/);
  assert.match(skill, /第一部分[\s\S]*确认[\s\S]*第二部分/);
});

