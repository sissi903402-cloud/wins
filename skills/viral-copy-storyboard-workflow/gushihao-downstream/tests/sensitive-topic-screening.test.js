const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const root = path.resolve(__dirname, '..');
const read = (relativePath) => fs.readFileSync(path.join(root, relativePath), 'utf8');

test('screens only the single locked subject or current automatic candidate', () => {
  const screening = read(path.join('references', 'sensitive-topic-screening.md'));
  assert.match(screening, /same_subject_rewrite[\s\S]*specified_subject_replication[\s\S]*automatic_subject_replication/);
  assert.match(screening, /当前[\s\S]*(?:锁定题材|候选)/);
  assert.doesNotMatch(screening, /15个|批量候选列表|HOOK_SELECT|REPLICATION_TOPIC_SELECT/);
});

test('reports exact risky text, platform differences, evidence coverage, and current official sources', () => {
  const screening = read(path.join('references', 'sensitive-topic-screening.md'));
  assert.match(screening, /原句[\s\S]*具体原因/);
  assert.match(screening, /抖音[\s\S]*视频号[\s\S]*小红书[\s\S]*快手/);
  assert.match(screening, /完整[\s\S]*部分[\s\S]*无法核验/);
  assert.match(screening, /官方(?:规则|资料|来源)[\s\S]*核验日期/);
});

test('returns T2 and T3 to subject routing or stops without expanding a pool', () => {
  const screening = read(path.join('references', 'sensitive-topic-screening.md'));
  assert.match(screening, /T0[\s\S]*T1[\s\S]*T2[\s\S]*T3/);
  assert.match(screening, /T2[\s\S]*SUBJECT_ROUTE/);
  assert.match(screening, /T3[\s\S]*停止/);
  assert.match(screening, /automatic_subject_replication[\s\S]*最多[\s\S]*(?:一个|1个)[\s\S]*备选/);
});

test('classifies sensitive people and expression risks without treating every mention as a violation', () => {
  const screening = read(path.join('references', 'sensitive-topic-screening.md'));
  assert.match(screening, /党和国家领导人[\s\S]*革命领袖[\s\S]*英雄烈士/);
  assert.match(screening, /重大政治历史事件/);
  assert.match(screening, /民族[\s\S]*宗教/);
  assert.match(screening, /题材本身[\s\S]*(?:不等于|不必然)[\s\S]*违规/);
  assert.match(screening, /歪曲[\s\S]*侮辱[\s\S]*谣言[\s\S]*煽动/);
});
