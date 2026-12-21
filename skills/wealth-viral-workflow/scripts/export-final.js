const fs = require('node:fs');
const path = require('node:path');

function saveChecked(filePath,content) {
  const bytes=Buffer.from(content,'utf8');
  if (fs.existsSync(filePath)) {
    if(fs.lstatSync(filePath).isSymbolicLink()) throw Error('Invalid symlink');
    const old=fs.readFileSync(filePath);
    if (old.equals(bytes)) return;
    const dir=path.join(path.dirname(filePath),'历史版本');
    fs.mkdirSync(dir,{recursive:true});
    if(fs.lstatSync(dir).isSymbolicLink()) throw Error('Invalid backup directory');
    const backup=path.join(fs.mkdtempSync(path.join(dir,'revision-')),path.basename(filePath));
    fs.writeFileSync(backup,old);
    if(!fs.readFileSync(backup).equals(old)) throw Error('Backup failed');
  }
  fs.writeFileSync(filePath,bytes);
  if(!fs.readFileSync(filePath).equals(bytes)) throw Error('Read-back failed: '+filePath);
}

const EXPORTS = [
  ['part1', '二创文案.txt'],
  ['part2', '分镜头.txt'],
  ['part3', '提示词.txt'],
  ['part4', '平台发布内容.txt'],
];
const FIRST_THREE_EXPORTS = EXPORTS.slice(0, 3);

function exportPlatformContent(outputDir, content) {
  if (typeof outputDir !== 'string' || outputDir.trim().length === 0) {
    throw new TypeError('outputDir must be a non-empty string.');
  }
  if (typeof content !== 'string' || content.trim().length === 0) {
    throw new TypeError('part4 must be a non-empty string.');
  }

  const stats = fs.statSync(outputDir);
  if (!stats.isDirectory()) {
    throw new TypeError('outputDir must be an existing directory.');
  }

  const filename = '平台发布内容.txt';
  const filePath = path.join(outputDir, filename);
  saveChecked(filePath, content);
  return { field: 'part4', filename, path: filePath };
}

function exportComplianceReport(outputDir, content) {
  if (typeof outputDir !== 'string' || outputDir.trim().length === 0) {
    throw new TypeError('outputDir must be a non-empty string.');
  }
  if (typeof content !== 'string' || content.trim().length === 0) {
    throw new TypeError('complianceReport must be a non-empty string.');
  }

  const stats = fs.statSync(outputDir);
  if (!stats.isDirectory()) {
    throw new TypeError('outputDir must be an existing directory.');
  }

  const filename = '合规审核报告.txt';
  const filePath = path.join(outputDir, filename);
  saveChecked(filePath, content);
  return { field: 'complianceReport', filename, path: filePath };
}

function exportFirstThreeParts(outputDir, parts) {
  if (typeof outputDir !== 'string' || outputDir.trim().length === 0) {
    throw new TypeError('outputDir must be a non-empty string.');
  }
  if (!parts || typeof parts !== 'object' || Array.isArray(parts)) {
    throw new TypeError('parts must be an object.');
  }

  for (const [field] of FIRST_THREE_EXPORTS) {
    if (typeof parts[field] !== 'string' || parts[field].trim().length === 0) {
      throw new TypeError(`${field} must be a non-empty string.`);
    }
  }

  const stats = fs.statSync(outputDir);
  if (!stats.isDirectory()) {
    throw new TypeError('outputDir must be an existing directory.');
  }

  return FIRST_THREE_EXPORTS.map(([field, filename]) => {
    const filePath = path.join(outputDir, filename);
    saveChecked(filePath, parts[field]);
    return { field, filename, path: filePath };
  });
}

function exportFinalParts(outputDir, parts) {
  if (typeof outputDir !== 'string' || outputDir.trim().length === 0) {
    throw new TypeError('outputDir must be a non-empty string.');
  }
  if (!parts || typeof parts !== 'object' || Array.isArray(parts)) {
    throw new TypeError('parts must be an object.');
  }

  for (const [field] of EXPORTS) {
    if (typeof parts[field] !== 'string' || parts[field].trim().length === 0) {
      throw new TypeError(`${field} must be a non-empty string.`);
    }
  }

  const stats = fs.statSync(outputDir);
  if (!stats.isDirectory()) {
    throw new TypeError('outputDir must be an existing directory.');
  }

  return EXPORTS.map(([field, filename]) => {
    const filePath = path.join(outputDir, filename);
    saveChecked(filePath, parts[field]);
    return { field, filename, path: filePath };
  });
}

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
      const payload = JSON.parse(input);
      const result = payload.scope === 'part4'
        ? [exportPlatformContent(payload.outputDir, payload.part4)]
        : payload.scope === 'part1to3'
          ? exportFirstThreeParts(payload.outputDir, payload)
          : payload.scope === 'compliance'
            ? [exportComplianceReport(payload.outputDir, payload.complianceReport)]
            : exportFinalParts(payload.outputDir, payload);
      process.stdout.write(`${JSON.stringify({ files: result })}\n`);
    })
    .catch((error) => {
      process.stderr.write(`Final export failed: ${error.message}\n`);
      process.exitCode = 1;
    });
}

module.exports = {
  exportComplianceReport,
  exportFinalParts,
  exportFirstThreeParts,
  exportPlatformContent,
};
