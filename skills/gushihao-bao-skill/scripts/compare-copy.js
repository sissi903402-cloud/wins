function findLCS(text1, text2) {
  const m = text1.length;
  const n = text2.length;
  const dp = Array(m + 1).fill().map(() => Array(n + 1).fill(0));

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      if (text1[i - 1] === text2[j - 1]) {
        dp[i][j] = dp[i - 1][j - 1] + 1;
      } else {
        dp[i][j] = Math.max(dp[i - 1][j], dp[i][j - 1]);
      }
    }
  }

  const lcs = [];
  let i = m;
  let j = n;

  while (i > 0 && j > 0) {
    if (text1[i - 1] === text2[j - 1]) {
      lcs.unshift({ char: text1[i - 1], pos1: i - 1, pos2: j - 1 });
      i--;
      j--;
    } else if (dp[i - 1][j] > dp[i][j - 1]) {
      i--;
    } else {
      j--;
    }
  }

  return lcs;
}

function segmentText(text) {
  const words = [];
  const punctuation = /[，。！？；：、""''《》【】（）,.!?;:'"<>[\]()]/g;
  const withoutPunctuation = text.replace(punctuation, ' ');

  for (let len = 4; len >= 2; len--) {
    for (let i = 0; i <= withoutPunctuation.length - len; i++) {
      const word = withoutPunctuation.substr(i, len);
      if (!/\s/.test(word)) {
        words.push(word);
      }
    }
  }

  for (let i = 0; i < withoutPunctuation.length; i++) {
    const char = withoutPunctuation[i];
    if (!/\s/.test(char)) {
      words.push(char);
    }
  }

  return words;
}

function calculateCosineSimilarity(words1, words2) {
  const allWords = new Set([...words1, ...words2]);
  const vector1 = {};
  const vector2 = {};

  allWords.forEach((word) => {
    vector1[word] = words1.filter((candidate) => candidate === word).length;
    vector2[word] = words2.filter((candidate) => candidate === word).length;
  });

  let dotProduct = 0;
  let magnitude1 = 0;
  let magnitude2 = 0;

  allWords.forEach((word) => {
    dotProduct += vector1[word] * vector2[word];
    magnitude1 += vector1[word] * vector1[word];
    magnitude2 += vector2[word] * vector2[word];
  });

  magnitude1 = Math.sqrt(magnitude1);
  magnitude2 = Math.sqrt(magnitude2);

  if (magnitude1 === 0 || magnitude2 === 0) return 0;

  return dotProduct / (magnitude1 * magnitude2);
}

function validateText(text, name) {
  if (typeof text !== 'string' || text.trim().length === 0) {
    throw new TypeError(`${name} must be a non-empty string.`);
  }
}

function compareTexts(text1, text2) {
  validateText(text1, 'text1');
  validateText(text2, 'text2');

  const lcs = findLCS(text1, text2);
  const character = Math.round((lcs.length * 2 / (text1.length + text2.length)) * 100);
  const words1 = segmentText(text1);
  const words2 = segmentText(text2);
  const set1 = new Set(words1);
  const set2 = new Set(words2);
  const intersection = new Set([...set1].filter((word) => set2.has(word)));
  const union = new Set([...set1, ...set2]);
  const jaccardSimilarity = union.size > 0 ? intersection.size / union.size : 0;
  const cosineSimilarity = calculateCosineSimilarity(words1, words2);
  const semantic = Math.round(((jaccardSimilarity + cosineSimilarity) / 2) * 100);
  const difference = 100 - Math.round((character + semantic) / 2);

  return {
    character,
    semantic,
    difference,
    text1Length: text1.length,
    text2Length: text2.length,
    commonKeywords: [...intersection].filter((word) => word.length >= 2).slice(0, 10),
    uniqueKeywords1: [...set1].filter((word) => !set2.has(word) && word.length >= 2).slice(0, 10),
    uniqueKeywords2: [...set2].filter((word) => !set1.has(word) && word.length >= 2).slice(0, 10),
  };
}

if (require.main === module) {
  let input;
  try {
    input = JSON.parse(require('node:fs').readFileSync(0, 'utf8'));
    process.stdout.write(`${JSON.stringify(compareTexts(input.text1, input.text2))}\n`);
  } catch (error) {
    process.stderr.write(`Invalid comparison input: ${error.message}\n`);
    process.exitCode = 1;
  }
}

module.exports = { segmentText, findLcs: findLCS, calculateCosineSimilarity, compareTexts };
