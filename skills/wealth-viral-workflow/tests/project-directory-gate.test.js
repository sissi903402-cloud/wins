const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const root = path.resolve(__dirname, '..');

function read(relativePath) {
  return fs.readFileSync(path.join(root, relativePath), 'utf8');
}

test('requires an explicit project-file location before any project-file access', () => {
  const skill = read('SKILL.md');
  const gates = read(path.join('references', 'stage-gated-interaction.md'));
  const contract = read(path.join('references', 'output-contract.md'));
  const guidance = `${skill}\n${gates}\n${contract}`;

  assert.match(guidance, /项目文件位置/);
  assert.match(guidance, /读取或写入/);
  assert.match(guidance, /先询问用户/);
  assert.match(guidance, /不得[^\n]*(当前工作区|当前项目目录)[^\n]*(默认|推断)/);
  assert.match(guidance, /不得[^\n]*(复用|沿用)[^\n]*(历史|旧任务|旧路径)/);
});

test('accepts a location already stated for the current task without asking twice', () => {
  const gates = read(path.join('references', 'stage-gated-interaction.md'));

  assert.match(gates, /当前任务[^\n]*明确提供[^\n]*项目文件位置/);
  assert.match(gates, /无需重复询问/);
});
