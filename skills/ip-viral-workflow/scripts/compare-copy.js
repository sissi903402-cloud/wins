function validateText(text, name) {
  if (typeof text !== 'string' || text.trim().length === 0) {
    throw new TypeError(`${name} must be a non-empty string.`);
  }
}

function lcsLength(text1, text2) {
  let rows = text1;
  let columns = text2;
  if (columns.length > rows.length) {
    [rows, columns] = [columns, rows];
  }

  let previous = new Uint32Array(columns.length + 1);
  let current = new Uint32Array(columns.length + 1);

  for (let row = 1; row <= rows.length; row += 1) {
    for (let column = 1; column <= columns.length; column += 1) {
      current[column] = rows[row - 1] === columns[column - 1]
        ? previous[column - 1] + 1
        : Math.max(previous[column], current[column - 1]);
    }
    [previous, current] = [current, previous];
    current.fill(0);
  }

  return previous[columns.length];
}

function segmentText(text) {
  const words = [];
  const withoutPunctuation = text.replace(/[，。！？；：、“”‘’"'《》【】（）,.!?;:<>\[\]()]/g, ' ');

  for (let length = 4; length >= 2; length -= 1) {
    for (let index = 0; index <= withoutPunctuation.length - length; index += 1) {
      const word = withoutPunctuation.slice(index, index + length);
      if (!/\s/.test(word)) words.push(word);
    }
  }

  for (const character of withoutPunctuation) {
    if (!/\s/.test(character)) words.push(character);
  }

  return words;
}

function frequencies(words) {
  const counts = new Map();
  for (const word of words) counts.set(word, (counts.get(word) || 0) + 1);
  return counts;
}

function cosineSimilarity(words1, words2) {
  const counts1 = frequencies(words1);
  const counts2 = frequencies(words2);
  const allWords = new Set([...counts1.keys(), ...counts2.keys()]);
  let dotProduct = 0;
  let magnitude1 = 0;
  let magnitude2 = 0;

  for (const word of allWords) {
    const value1 = counts1.get(word) || 0;
    const value2 = counts2.get(word) || 0;
    dotProduct += value1 * value2;
    magnitude1 += value1 * value1;
    magnitude2 += value2 * value2;
  }

  if (magnitude1 === 0 || magnitude2 === 0) return 0;
  return dotProduct / (Math.sqrt(magnitude1) * Math.sqrt(magnitude2));
}

function compareTexts(text1, text2) {
  validateText(text1, 'text1');
  validateText(text2, 'text2');

  const character = Math.round((lcsLength(text1, text2) * 2 / (text1.length + text2.length)) * 100);
  const words1 = segmentText(text1);
  const words2 = segmentText(text2);
  const set1 = new Set(words1);
  const set2 = new Set(words2);
  const intersection = [...set1].filter((word) => set2.has(word));
  const union = new Set([...set1, ...set2]);
  const jaccard = union.size === 0 ? 0 : intersection.length / union.size;
  const semantic = Math.round(((jaccard + cosineSimilarity(words1, words2)) / 2) * 100);
  const difference = 100 - Math.round((character + semantic) / 2);

  return {
    character,
    semantic,
    difference,
    text1Length: text1.length,
    text2Length: text2.length,
    commonKeywords: intersection.filter((word) => word.length >= 2).slice(0, 10),
    uniqueKeywords1: [...set1].filter((word) => !set2.has(word) && word.length >= 2).slice(0, 10),
    uniqueKeywords2: [...set2].filter((word) => !set1.has(word) && word.length >= 2).slice(0, 10),
  };
}

if (require.main === module) {
  try {
    const input = JSON.parse(require('node:fs').readFileSync(0, 'utf8'));
    process.stdout.write(`${JSON.stringify(compareTexts(input.text1, input.text2))}\n`);
  } catch (error) {
    process.stderr.write(`Invalid comparison input: ${error.message}\n`);
    process.exitCode = 1;
  }
}

module.exports = { compareTexts, cosineSimilarity, lcsLength, segmentText };
