const fs = require('node:fs');
const path = require('node:path');

const DEFAULT_LOCAL_SKILL_ROOT = [
  path.resolve(__dirname, '..', '..', 'short-video-baokuan-factor-local'),
  path.resolve(__dirname, '..', '..', '..', 'short-video-baokuan-factor-local'),
].find((candidate) => fs.existsSync(candidate));
const LOCAL_SKILL_ROOT = process.env.SHORT_VIDEO_BAOKUAN_FACTOR_ROOT || DEFAULT_LOCAL_SKILL_ROOT;
const LOCAL_VALIDATOR_PATH = path.join(LOCAL_SKILL_ROOT, 'scripts', 'validate-viral-factor-brief.js');

if (!fs.existsSync(LOCAL_VALIDATOR_PATH)) {
  throw new Error(`short-video-baokuan-factor-local validator is unavailable: ${LOCAL_VALIDATOR_PATH}`);
}

const localValidator = require(LOCAL_VALIDATOR_PATH);

function readStdin() {
  return new Promise((resolve, reject) => {
    let input = '';
    process.stdin.setEncoding('utf8');
    process.stdin.on('data', (chunk) => { input += chunk; });
    process.stdin.on('end', () => resolve(input));
    process.stdin.on('error', reject);
  });
}

if (require.main === module) {
  readStdin()
    .then((input) => {
      const result = localValidator.validateViralFactorBrief(JSON.parse(input));
      process.stdout.write(`${JSON.stringify(result)}\n`);
    })
    .catch((error) => {
      process.stderr.write(`Viral factor brief validation failed: ${error.message}\n`);
      process.exitCode = 1;
    });
}

module.exports = {
  ...localValidator,
  DEFAULT_LOCAL_SKILL_ROOT,
  LOCAL_SKILL_ROOT,
  LOCAL_VALIDATOR_PATH,
};
