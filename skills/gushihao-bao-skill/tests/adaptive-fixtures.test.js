const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const { validateShots } = require('../scripts/validate-shots');

const fixtures = [
  { file: 'adaptive-short-quote.json', category: 'short-quote', shotCount: 10 },
  { file: 'adaptive-long-story.json', category: 'long-story', shotCount: 16 },
  { file: 'adaptive-mixed.json', category: 'mixed', shotCount: 14 },
];

for (const { file, category, shotCount } of fixtures) {
  test(`${category} fixture conserves real Chinese source across ${shotCount} nonempty shots`, () => {
    // Catches a missing replay artifact, altered source, lost text, or a truncated shot sequence.
    const fixturePath = path.join(__dirname, 'fixtures', file);
    assert.ok(fs.existsSync(fixturePath), `missing adaptive fixture: ${file}`);
    const fixture = JSON.parse(fs.readFileSync(fixturePath, 'utf8'));
    assert.equal(fixture.category, category);
    assert.match(fixture.source, /[\u4e00-\u9fff]/);
    assert.equal(fixture.shots.length, shotCount);
    fixture.shots.forEach((shot, index) => {
      assert.equal(shot.number, index + 1);
      assert.equal(typeof shot.title, 'string');
      assert.ok(shot.title.trim().length > 0);
      assert.equal(typeof shot.narration, 'string');
      assert.ok(shot.narration.trim().length > 0);
    });

    const result = validateShots(fixture.source, fixture.shots);
    assert.equal(result.valid, true, JSON.stringify(result.errors));
    assert.deepEqual(result.errors, []);
    assert.equal(result.shotCount, shotCount);
    assert.equal(result.concatenated, result.cleanedSource);
    assert.equal(result.lengths.length, shotCount);
    assert.ok(result.lengths.every((length) => length > 0));
  });
}
