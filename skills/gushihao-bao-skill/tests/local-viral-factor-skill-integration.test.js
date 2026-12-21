const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const root = path.resolve(__dirname, '..');
const read = (relative) => fs.readFileSync(path.join(root, relative), 'utf8');

test('does not route active Part 1 through the retired long factor dependency', () => {
  const active = [read('SKILL.md'), read('config/settings.yaml'), read('references/baokuan-factor-integration.md')].join('\n');
  assert.doesNotMatch(active, /REQUIRED SUB-SKILL.*short-video-baokuan-factor-local/);
  assert.doesNotMatch(read('config/settings.yaml'), /viral_factor_dependency/);
  assert.match(active, /sourceNarrativeBlueprint/);
});

test('retains the old validator only as a historical compatibility adapter', () => {
  const wrapper = read('scripts/validate-viral-factor-brief.js');
  assert.match(wrapper, /short-video-baokuan-factor-local/);
  assert.match(wrapper, /module\.exports/);
  assert.doesNotMatch(wrapper, /REQUIRED_SUBPOINT_IDS\s*=\s*\{/);
  assert.doesNotMatch(read('SKILL.md'), /validate-viral-factor-brief\.js/);
});

test('historical adapter still reports its checked missing path', () => {
  const result = spawnSync(process.execPath, ['scripts/validate-viral-factor-brief.js'], {
    cwd: root,
    env: { ...process.env, SHORT_VIDEO_BAOKUAN_FACTOR_ROOT: path.join(root, 'tests', 'fixtures', 'missing-local-factor-skill') },
    input: '{}', encoding: 'utf8',
  });
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /short-video-baokuan-factor-local validator is unavailable/);
  assert.match(result.stderr, /missing-local-factor-skill/);
});
