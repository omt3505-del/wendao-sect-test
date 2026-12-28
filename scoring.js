import { QUESTIONS, TYPES, optionWeights } from './data.js';

export const QUESTION_COUNT = QUESTIONS.length;
/** 各宗在全部选项中的理论最高原始分：命中主修记 3 分，命中辅修记 1 分。 */
export const MAX_SCORES = (() => {
  const totals = Object.fromEntries(TYPES.map((type) => [type.id, 0]));
  QUESTIONS.forEach((question, questionIndex) => {
    question.options.forEach((_, optionIndex) => {
      const weight = optionWeights(questionIndex, optionIndex);
      totals[weight.primary] += 3;
      totals[weight.secondary] += 1;
    });
  });
  return totals;
})();
const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
const VALID_CODE = /^[A-Za-z0-9_-]{8}$/;

export function createEmptyAnswers() {
  return Array(QUESTION_COUNT).fill(null);
}

export function normalizeAnswers(input) {
  const source = Array.isArray(input) ? input : [];
  return Array.from({ length: QUESTION_COUNT }, (_, index) => (
    Number.isInteger(source[index]) && source[index] >= 0 && source[index] < 4 ? source[index] : null
  ));
}

export function completedCount(answers) {
  return normalizeAnswers(answers).filter((answer) => answer !== null).length;
}

export function isCompleteAnswers(answers) {
  return completedCount(answers) === QUESTION_COUNT;
}

export function firstUnanswered(answers) {
  return normalizeAnswers(answers).findIndex((answer) => answer === null);
}

function largestRemainderPercentages(values) {
  const total = values.reduce((sum, value) => sum + value, 0);
  if (!total) return values.map(() => 0);
  const exact = values.map((value) => (value / total) * 100);
  const floors = exact.map(Math.floor);
  let remaining = 100 - floors.reduce((sum, value) => sum + value, 0);
  const order = exact
    .map((value, index) => ({ index, remainder: value - floors[index] }))
    .sort((a, b) => b.remainder - a.remainder || a.index - b.index);
  for (let i = 0; i < remaining; i += 1) floors[order[i].index] += 1;
  return floors;
}

/**
 * 九宗在 24 题里的可命中次数为 10–12 次，并不完全相同。先按各宗自己的理论满分归一化，
 * 再折算为合计 100 的整数占比；排序依次比较归一化分、原始分、主修命中数、固定顺序。
 * 结果只描述这 24 次选择里的相对倾向，不是概率、天赋鉴定或现实心理测量。
 */
export function scoreAnswers(input) {
  const answers = normalizeAnswers(input);
  const raw = Object.fromEntries(TYPES.map((type) => [type.id, 0]));
  const primaryHits = { ...raw };
  const secondaryHits = { ...raw };

  answers.forEach((answer, questionIndex) => {
    if (answer === null) return;
    const weight = optionWeights(questionIndex, answer);
    raw[weight.primary] += 3;
    raw[weight.secondary] += 1;
    primaryHits[weight.primary] += 1;
    secondaryHits[weight.secondary] += 1;
  });

  const normalized = Object.fromEntries(TYPES.map((type) => [type.id, raw[type.id] / MAX_SCORES[type.id]]));
  const percentList = largestRemainderPercentages(TYPES.map((type) => normalized[type.id]));
  const items = TYPES.map((type, index) => ({
    ...type,
    index,
    raw: raw[type.id],
    maxPossible: MAX_SCORES[type.id],
    primaryHits: primaryHits[type.id],
    secondaryHits: secondaryHits[type.id],
    normalized: normalized[type.id],
    percent: percentList[index],
  }));
  const ranking = [...items].sort((a, b) => (
    b.normalized - a.normalized || b.raw - a.raw || b.primaryHits - a.primaryHits || a.index - b.index
  ));

  return {
    answers,
    raw,
    normalized,
    maxScores: { ...MAX_SCORES },
    items,
    ranking,
    top: ranking[0],
    second: ranking[1],
    tiedTop: ranking[0].raw * ranking[1].maxPossible === ranking[1].raw * ranking[0].maxPossible,
    answered: completedCount(answers),
  };
}

export function encodeAnswers(input) {
  const answers = normalizeAnswers(input);
  if (!isCompleteAnswers(answers)) throw new TypeError('A complete answer sheet is required.');
  let bits = 0n;
  answers.forEach((answer) => { bits = (bits << 2n) | BigInt(answer); });
  let code = '';
  for (let shift = 42n; shift >= 0n; shift -= 6n) {
    code += ALPHABET[Number((bits >> shift) & 63n)];
  }
  return code;
}

export function decodeAnswers(code) {
  if (typeof code !== 'string' || !VALID_CODE.test(code)) return null;
  let bits = 0n;
  for (const char of code) bits = (bits << 6n) | BigInt(ALPHABET.indexOf(char));
  const answers = [];
  for (let index = 0; index < QUESTION_COUNT; index += 1) {
    const shift = BigInt((QUESTION_COUNT - 1 - index) * 2);
    answers.push(Number((bits >> shift) & 3n));
  }
  return answers;
}

export function makeShareUrl(answers, locationLike = window.location) {
  const url = new URL(locationLike.href);
  url.search = '';
  url.hash = '';
  url.searchParams.set('r', encodeAnswers(answers));
  return url.toString();
}
