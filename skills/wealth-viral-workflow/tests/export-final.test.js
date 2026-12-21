const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');

const exporter = require('../scripts/export-final');
const { exportFinalParts, exportFirstThreeParts } = exporter;

test('exports and overwrites the first three confirmed parts before platform selection', () => {
  const outputDir = fs.mkdtempSync(path.join(os.tmpdir(), 'viral-copy-first-three-'));

  try {
    const first = {
      part1: '第一版二创文案',
      part2: '【镜头01】\n口播文本：第一版',
      part3: '根据以下分镜生成图片。\n\n【镜头01】\n图片提示词：第一版',
    };
    const second = {
      part1: '第二版二创文案',
      part2: '【镜头01】\n口播文本：第二版',
      part3: '根据以下分镜生成图片。\n\n【镜头01】\n图片提示词：第二版',
    };

    const firstResult = exportFirstThreeParts(outputDir, first);
    const secondResult = exportFirstThreeParts(outputDir, second);

    assert.deepEqual(firstResult.map((item) => item.filename), [
      '二创文案.txt',
      '分镜头.txt',
      '提示词.txt',
    ]);
    assert.deepEqual(secondResult.map((item) => item.filename), [
      '二创文案.txt',
      '分镜头.txt',
      '提示词.txt',
    ]);
    assert.deepEqual(fs.readdirSync(outputDir).sort(), [
      '历史版本',
      '二创文案.txt',
      '分镜头.txt',
      '提示词.txt',
    ].sort());
    assert.equal(fs.readFileSync(path.join(outputDir, '二创文案.txt'), 'utf8'), second.part1);
    assert.equal(fs.readFileSync(path.join(outputDir, '分镜头.txt'), 'utf8'), second.part2);
    assert.equal(fs.readFileSync(path.join(outputDir, '提示词.txt'), 'utf8'), second.part3);
    assert.equal(fs.existsSync(path.join(outputDir, '平台发布内容.txt')), false);
  } finally {
    fs.rmSync(outputDir, { recursive: true, force: true });
  }
});

test('CLI accepts the part1to3 scope without requiring platform content', () => {
  const outputDir = fs.mkdtempSync(path.join(os.tmpdir(), 'viral-copy-first-three-cli-'));

  try {
    const script = path.join(__dirname, '..', 'scripts', 'export-final.js');
    const result = spawnSync(process.execPath, [script], {
      input: JSON.stringify({
        scope: 'part1to3',
        outputDir,
        part1: '已确认文案',
        part2: '已确认分镜',
        part3: '已确认提示词',
      }),
      encoding: 'utf8',
    });

    assert.equal(result.status, 0, result.stderr);
    assert.deepEqual(JSON.parse(result.stdout).files.map((item) => item.filename), [
      '二创文案.txt',
      '分镜头.txt',
      '提示词.txt',
    ]);
    assert.equal(fs.existsSync(path.join(outputDir, '平台发布内容.txt')), false);
  } finally {
    fs.rmSync(outputDir, { recursive: true, force: true });
  }
});

test('exports confirmed platform content immediately as one UTF-8 TXT file', () => {
  const outputDir = fs.mkdtempSync(path.join(os.tmpdir(), 'viral-copy-platform-export-'));

  try {
    assert.equal(typeof exporter.exportPlatformContent, 'function');

    const first = '【视频号】\n描述：先照顾好自己。';
    const second = '【小红书】\n正文：允许自己慢一点。';
    const firstResult = exporter.exportPlatformContent(outputDir, first);
    const secondResult = exporter.exportPlatformContent(outputDir, second);
    const filePath = path.join(outputDir, '平台发布内容.txt');

    assert.deepEqual(firstResult, {
      field: 'part4',
      filename: '平台发布内容.txt',
      path: filePath,
    });
    assert.deepEqual(secondResult, firstResult);
    assert.deepEqual(fs.readdirSync(outputDir).sort(), ['平台发布内容.txt','历史版本'].sort());
    const backups=path.join(outputDir,'历史版本');
    const versions=fs.readdirSync(backups);
    assert.equal(versions.length,1);
    assert.equal(fs.readFileSync(path.join(backups,versions[0],'平台发布内容.txt'),'utf8'),first);

    const bytes = fs.readFileSync(filePath);
    assert.equal(bytes.toString('utf8'), second);
    assert.equal(bytes.subarray(0, 3).equals(Buffer.from([0xef, 0xbb, 0xbf])), false);
  } finally {
    fs.rmSync(outputDir, { recursive: true, force: true });
  }
});

test('exports the four text parts independently of the optional generated cover', () => {
  const outputDir = fs.mkdtempSync(path.join(os.tmpdir(), 'viral-copy-export-'));

  try {
    const parts = {
      part1: '春风来了。',
      part2: '【镜头01】\n镜头标题：春风\n口播文本：春风来了。',
      part3: '【镜头01】\n原标题：春风\n图片提示词：暖阳下的田野',
      part4: '【视频号】\n发布标题：春风来了',
    };

    const result = exportFinalParts(outputDir, parts);

    assert.deepEqual(result.map((item) => item.filename), [
      '二创文案.txt',
      '分镜头.txt',
      '提示词.txt',
      '平台发布内容.txt',
    ]);

    const expected = new Map([
      ['二创文案.txt', parts.part1],
      ['分镜头.txt', parts.part2],
      ['提示词.txt', parts.part3],
      ['平台发布内容.txt', parts.part4],
    ]);

    assert.deepEqual(fs.readdirSync(outputDir).sort(), [...expected.keys()].sort());
    for (const [filename, content] of expected) {
      const bytes = fs.readFileSync(path.join(outputDir, filename));
      assert.equal(bytes.toString('utf8'), content);
      assert.equal(bytes.subarray(0, 3).equals(Buffer.from([0xef, 0xbb, 0xbf])), false);
      assert.doesNotMatch(content, /^第[一二三]部分[：:]/);
    }
  } finally {
    fs.rmSync(outputDir, { recursive: true, force: true });
  }
});

test('rejects missing or blank final content instead of creating partial exports', () => {
  const outputDir = fs.mkdtempSync(path.join(os.tmpdir(), 'viral-copy-export-'));

  try {
    assert.throws(() => exportFinalParts(outputDir, {
      part1: '有效文案',
      part2: '有效分镜',
      part3: '有效提示词',
      part4: '   ',
    }), /part4 must be a non-empty string/);
    assert.deepEqual(fs.readdirSync(outputDir), []);
  } finally {
    fs.rmSync(outputDir, { recursive: true, force: true });
  }
});

test('exports and overwrites the visible compliance audit report', () => {
  const outputDir = fs.mkdtempSync(path.join(os.tmpdir(), 'viral-copy-compliance-'));

  try {
    assert.equal(typeof exporter.exportComplianceReport, 'function');
    const first = exporter.exportComplianceReport(outputDir, '第一轮审核报告');
    const second = exporter.exportComplianceReport(outputDir, '第二轮审核报告');
    const filePath = path.join(outputDir, '合规审核报告.txt');

    assert.deepEqual(first, {
      field: 'complianceReport',
      filename: '合规审核报告.txt',
      path: filePath,
    });
    assert.deepEqual(second, first);
    assert.equal(fs.readFileSync(filePath, 'utf8'), '第二轮审核报告');
  } finally {
    fs.rmSync(outputDir, { recursive: true, force: true });
  }
});
