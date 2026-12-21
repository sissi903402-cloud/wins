const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const root = path.resolve(__dirname, '..');

function read(relativePath) {
  return fs.readFileSync(path.join(root, relativePath), 'utf8');
}

test('screens topic and people before the first stage setup', () => {
  const skill = read('SKILL.md');
  const screening = read(path.join('references', 'sensitive-topic-screening.md'));

  assert.match(skill, /AWAIT_SOURCE[\s\S]*TOPIC_SCREEN[\s\S]*PART1_SETUP_PENDING/);
  assert.match(skill, /sensitive-topic-screening\.md/);
  assert.match(screening, /T0[\s\S]*T1[\s\S]*T2[\s\S]*T3/);
  assert.match(screening, /推荐人物前[\s\S]*人物题材[\s\S]*发布组合/);
});

test('reports exact risky text, platform differences, evidence coverage, and current official sources', () => {
  const screening = read(path.join('references', 'sensitive-topic-screening.md'));

  assert.match(screening, /原句[\s\S]*具体原因/);
  assert.match(screening, /抖音[\s\S]*视频号[\s\S]*小红书[\s\S]*快手/);
  assert.match(screening, /完整[\s\S]*部分[\s\S]*无法核验/);
  assert.match(screening, /官方(?:规则|资料|来源)[\s\S]*核验日期/);
  assert.match(screening, /不得[\s\S]*(?:敏感词|黑名单)[\s\S]*(?:唯一|单独|直接)/);
});

test('pauses high-risk topics and offers two or three safe directions', () => {
  const skill = read('SKILL.md');
  const screening = read(path.join('references', 'sensitive-topic-screening.md'));

  assert.match(skill, /TOPIC_DECISION/);
  assert.match(screening, /T2[\s\S]*暂停[\s\S]*2[–-]3 个[\s\S]*安全/);
  assert.match(screening, /T3[\s\S]*停止/);
  assert.match(screening, /用户选择[\s\S]*安全创作方向[\s\S]*继续/);
});

test('classifies sensitive people and expression risks without treating every mention as a violation', () => {
  const screening = read(path.join('references', 'sensitive-topic-screening.md'));

  assert.match(screening, /党和国家领导人[\s\S]*革命领袖[\s\S]*英雄烈士/);
  assert.match(screening, /重大政治历史事件/);
  assert.match(screening, /民族[\s\S]*宗教/);
  assert.match(screening, /现实公共事件/);
  assert.match(screening, /题材本身[\s\S]*(?:不等于|不必然)[\s\S]*违规/);
  assert.match(screening, /歪曲[\s\S]*侮辱[\s\S]*谣言[\s\S]*煽动/);
});

test('restricted people override face-visibility and public-likeness defaults', () => {
  const skill = read('SKILL.md');
  const contract = read(path.join('references', 'output-contract.md'));

  assert.match(skill, /restricted_symbolic/);
  assert.match(skill, /受限人物[\s\S]*(?:不适用|不得套用|优先于)[\s\S]*识别五官/);
  assert.match(contract, /restricted_symbolic/);
  assert.match(contract, /建筑[\s\S]*场景[\s\S]*物件[\s\S]*(?:背影|群体关系)/);
  assert.match(contract, /不得[\s\S]*档案原照/);
});
