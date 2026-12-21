const test = require('node:test');
const assert = require('node:assert/strict');

const {
  ASIAN_FACE_RULE,
  CHARACTER_NEGATIVE_PROMPT,
  NO_TEXT_RULE,
  validatePart3Prompts,
} = require('../scripts/validate-part3-prompts');

const EXPECTED_CHARACTER_NEGATIVE_PROMPT = '生成的角色不要出现以下表现：劣质，低分辨率，画质模糊，人体结构畸变，解剖错误，肢体残缺，多余肢体，多余手指，缺少手指，手指粘连，手部扭曲变形，五官扭曲，斗鸡眼，大小眼，表情诡异，面部变形，比例失调，反关节，僵硬姿态，噪点，水印，文字，签名。';
const EXPECTED_NO_TEXT_RULE = '画面中不要出现任何文字。';

function validPayload() {
  return {
    shots: [
      { number: '01', title: '走出牢门' },
      { number: '02', title: '雨夜中的旧城' },
    ],
    prompts: [
      {
        number: '01',
        title: '走出牢门',
        imagePrompt: `9:16竖版，人物推开沉重木门进入雨中。${ASIAN_FACE_RULE}${EXPECTED_CHARACTER_NEGATIVE_PROMPT}${EXPECTED_NO_TEXT_RULE}`,
        hasPeople: true,
        verifiedNonAsianIdentity: false,
        identityEvidence: '',
      },
      {
        number: '02',
        title: '雨夜中的旧城',
        imagePrompt: `9:16竖版，空旷旧城街巷被雨水浸湿，无人物。${EXPECTED_NO_TEXT_RULE}`,
        hasPeople: false,
        verifiedNonAsianIdentity: false,
        identityEvidence: '',
      },
    ],
  };
}

test('accepts and renders a complete one-to-one prompt list', () => {
  const result = validatePart3Prompts(validPayload());
  assert.equal(result.ok, true);
  assert.equal(result.count, 2);
  assert.match(result.output, /【分镜01】/);
  assert.match(result.output, /镜头标题：走出牢门/);
  assert.match(result.output, new RegExp(ASIAN_FACE_RULE.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
});

test('exports the exact fixed character negative prompt and no-text rule', () => {
  assert.equal(CHARACTER_NEGATIVE_PROMPT, EXPECTED_CHARACTER_NEGATIVE_PROMPT);
  assert.equal(NO_TEXT_RULE, EXPECTED_NO_TEXT_RULE);
});

test('rejects a people shot without the fixed character negative prompt', () => {
  const payload = validPayload();
  payload.prompts[0].imagePrompt = payload.prompts[0].imagePrompt.replace(EXPECTED_CHARACTER_NEGATIVE_PROMPT, '');
  assert.throws(() => validatePart3Prompts(payload), /shot 01 must include the fixed character negative prompt/);
});

test('requires the no-text rule for both people and people-free shots', () => {
  const people = validPayload();
  people.prompts[0].imagePrompt = people.prompts[0].imagePrompt.replace(EXPECTED_NO_TEXT_RULE, '');
  assert.throws(() => validatePart3Prompts(people), /shot 01 must include the no-text rule/);

  const empty = validPayload();
  empty.prompts[1].imagePrompt = empty.prompts[1].imagePrompt.replace(EXPECTED_NO_TEXT_RULE, '');
  assert.throws(() => validatePart3Prompts(empty), /shot 02 must include the no-text rule/);
});

test('rejects a missing prompt', () => {
  const payload = validPayload();
  payload.prompts.pop();
  assert.throws(() => validatePart3Prompts(payload), /prompt count must equal shot count/);
});

test('rejects prompts in the wrong order', () => {
  const payload = validPayload();
  payload.prompts.reverse();
  assert.throws(() => validatePart3Prompts(payload), /position 1 number must equal shot number 01/);
});

test('rejects an original title mismatch', () => {
  const payload = validPayload();
  payload.prompts[0].title = '新的自创标题';
  assert.throws(() => validatePart3Prompts(payload), /shot 01 title must match the original title/);
});

test('rejects 同上 instead of an independent prompt', () => {
  const payload = validPayload();
  payload.prompts[1].imagePrompt = '同上';
  assert.throws(() => validatePart3Prompts(payload), /shot 02 imagePrompt must not use 同上/);
});

test('rejects a people shot without the Asian-face rule', () => {
  const payload = validPayload();
  payload.prompts[0].imagePrompt = '9:16竖版，人物推开沉重木门进入雨中。';
  assert.throws(() => validatePart3Prompts(payload), /shot 01 must include the Asian-face rule/);
});

test('allows a verified non-Asian real identity with evidence', () => {
  const payload = validPayload();
  payload.prompts[0] = {
    number: '01',
    title: '走出牢门',
    imagePrompt: `9:16竖版，已核实的欧洲籍历史人物推开木门进入雨中，保持其真实外貌。${EXPECTED_CHARACTER_NEGATIVE_PROMPT}${EXPECTED_NO_TEXT_RULE}`,
    hasPeople: true,
    verifiedNonAsianIdentity: true,
    identityEvidence: '权威人物档案确认其欧洲籍身份与公开形象。',
  };
  assert.equal(validatePart3Prompts(payload).ok, true);
});

test('rejects a non-Asian exception without identity evidence', () => {
  const payload = validPayload();
  payload.prompts[0].verifiedNonAsianIdentity = true;
  payload.prompts[0].identityEvidence = ' ';
  payload.prompts[0].imagePrompt = `9:16竖版，欧洲人物进入雨中。${EXPECTED_CHARACTER_NEGATIVE_PROMPT}${EXPECTED_NO_TEXT_RULE}`;
  assert.throws(() => validatePart3Prompts(payload), /shot 01 identityEvidence must be non-empty/);
});

test('does not require a face rule for a no-people shot', () => {
  const payload = validPayload();
  payload.shots = [payload.shots[1]];
  payload.prompts = [payload.prompts[1]];
  assert.equal(validatePart3Prompts(payload).ok, true);
});
