const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const skillPath = path.resolve(__dirname, '..', 'SKILL.md');
const openaiConfigPath = path.resolve(__dirname, '..', 'agents', 'openai.yaml');
const settingsPath = path.resolve(__dirname, '..', 'config', 'settings.yaml');

test('advertises the story-replication workflow and its controlled visual style catalog', () => {
  const skill = fs.readFileSync(skillPath, 'utf8');
  const openaiConfig = fs.readFileSync(openaiConfigPath, 'utf8');
  const settings = fs.readFileSync(settingsPath, 'utf8');
  const frontmatter = skill.match(/^---\r?\n([\s\S]*?)\r?\n---/);

  assert.ok(frontmatter, 'SKILL.md must contain YAML frontmatter');
  assert.match(frontmatter[1], /^name:\s*gushihao-bao-skill\s*$/m);
  assert.match(frontmatter[1], /description:[^\n]*故事号爆skill/);
  assert.match(frontmatter[1], /description:[^\n]*调用来财[^\n]*skill/i);
  assert.match(frontmatter[1], /description:[^\n]*使用来财/);
  assert.match(frontmatter[1], /description:[^\n]*故事爆款复刻/);
  assert.doesNotMatch(frontmatter[1], /二创|伪原创2?\.0?/);
  assert.match(openaiConfig, /^\s*display_name:\s*"故事号爆skill"\s*$/m);
  assert.match(openaiConfig, /\$gushihao-bao-skill/);
  assert.match(openaiConfig, /故事复刻专用五阶段流程/);
  assert.doesNotMatch(settings, /topic_candidates|total:\s*15|group_size:\s*5/);
  assert.match(skill, /same_subject_rewrite[\s\S]*specified_subject_replication[\s\S]*automatic_subject_replication/);
  assert.match(settings, /default_aspect_ratio:\s*"9:16"/);
  const styleIds = [...settings.matchAll(/^\s*- id:\s*"([^"]+)"\s*$/gm)].map((match) => match[1]);
  assert.deepEqual(styleIds, [
    'black-and-white-historical-documentary',
    'woodcut-charcoal-narrative',
    'limited-color-printmaking-narrative',
    'period-lianhuanhua-line-art',
  ]);
  assert.match(settings, /selection_required:\s*true/);
  assert.match(settings, /allow_auto_select:\s*false/);
});
