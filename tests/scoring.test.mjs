import test from 'node:test';
import assert from 'node:assert/strict';
import { TYPES, QUESTIONS, CHAPTERS, optionWeights } from '../data.js';
import {
  QUESTION_COUNT,
  MAX_PER_TYPE,
  createEmptyAnswers,
  normalizeAnswers,
  completedCount,
  isCompleteAnswers,
  firstUnanswered,
  scoreAnswers,
  encodeAnswers,
  decodeAnswers,
} from '../scoring.js';

test('八宗设定完整且标识唯一', () => {
  assert.equal(TYPES.length, 8);
  assert.equal(new Set(TYPES.map((type) => type.id)).size, 8);
  assert.deepEqual(TYPES.map((type) => type.name), ['青云门', '蜀山派', '峨眉派', '合欢宗', '少林寺', '药王谷', '唐门', '鬼王宗']);
  for (const type of TYPES) {
    for (const field of ['name', 'glyph', 'school', 'title', 'motto', 'essence', 'talent', 'shadow', 'practice', 'quote']) {
      assert.ok(typeof type[field] === 'string' && type[field].length > 0, `${type.id}.${field}`);
    }
    assert.equal(type.keywords.length, 3);
  }
});

test('二十四问、四卷、每问四个不同主倾向', () => {
  assert.equal(QUESTION_COUNT, 24);
  assert.equal(CHAPTERS.length, 4);
  assert.deepEqual(CHAPTERS.map((chapter) => chapter.range), [[0, 6], [6, 12], [12, 18], [18, 24]]);
  QUESTIONS.forEach((question, index) => {
    assert.equal(question.chapter, Math.floor(index / 6));
    assert.equal(question.options.length, 4);
    assert.equal(new Set(question.options.map((option) => option.type)).size, 4);
    for (const option of question.options) assert.ok(option.text.length >= 14);
  });
});

test('八宗作为主修与辅修的可命中次数完全相等', () => {
  const primary = Object.fromEntries(TYPES.map((type) => [type.id, 0]));
  const secondary = { ...primary };
  for (let question = 0; question < QUESTION_COUNT; question += 1) {
    for (let option = 0; option < 4; option += 1) {
      const weight = optionWeights(question, option);
      assert.notEqual(weight.primary, weight.secondary);
      primary[weight.primary] += 1;
      secondary[weight.secondary] += 1;
    }
  }
  for (const type of TYPES) {
    assert.equal(primary[type.id], 12);
    assert.equal(secondary[type.id], 12);
  }
});

test('空答卷与不完整答卷可被识别', () => {
  const empty = createEmptyAnswers();
  assert.equal(empty.length, 24);
  assert.equal(completedCount(empty), 0);
  assert.equal(firstUnanswered(empty), 0);
  assert.equal(isCompleteAnswers(empty), false);
  const partial = normalizeAnswers([0, 1, 99, -1, '2', ...Array(19).fill(null)]);
  assert.deepEqual(partial.slice(0, 5), [0, 1, null, null, null]);
  assert.equal(completedCount(partial), 2);
  assert.equal(firstUnanswered(partial), 2);
});

test('每次选择固定贡献 4 分，整卷合计 96 分', () => {
  for (let seed = 1; seed <= 50; seed += 1) {
    const answers = Array.from({ length: 24 }, (_, index) => (index * 7 + seed * 3) % 4);
    const result = scoreAnswers(answers);
    assert.equal(Object.values(result.raw).reduce((sum, value) => sum + value, 0), 96);
    assert.equal(result.items.reduce((sum, item) => sum + item.percent, 0), 100);
    for (const item of result.items) {
      assert.ok(item.raw >= 0 && item.raw <= MAX_PER_TYPE);
      assert.ok(Number.isFinite(item.normalized));
      assert.ok(item.percent >= 0);
    }
  }
});

test('八宗均可成为本命，且目标宗门的原始分达到 36 分时稳定居首', () => {
  for (const target of TYPES) {
    const answers = QUESTIONS.map((question) => {
      const preferred = question.options.findIndex((option) => option.type === target.id);
      return preferred === -1 ? 0 : preferred;
    });
    const result = scoreAnswers(answers);
    assert.equal(result.top.id, target.id);
    assert.equal(result.top.raw, 36);
    assert.equal(result.answered, 24);
    assert.equal(result.tiedTop, false);
  }
});

test('排序依次比较原始分、主修命中数与固定顺序', () => {
  const result = scoreAnswers(Array(24).fill(0));
  const sorted = [...result.items].sort((a, b) => b.raw - a.raw || b.primaryHits - a.primaryHits || a.index - b.index);
  assert.deepEqual(result.ranking.map((item) => item.id), sorted.map((item) => item.id));
  assert.equal(result.top.raw >= result.second.raw, true);
});

test('分享码可无损还原所有选择，并拒绝非法输入', () => {
  const patterns = [
    Array(24).fill(0),
    Array(24).fill(3),
    Array.from({ length: 24 }, (_, index) => index % 4),
    Array.from({ length: 24 }, (_, index) => (index * 3 + 1) % 4),
  ];
  for (const answers of patterns) {
    const code = encodeAnswers(answers);
    assert.match(code, /^[A-Za-z0-9_-]{8}$/);
    assert.deepEqual(decodeAnswers(code), answers);
  }
  for (let seed = 1; seed <= 200; seed += 1) {
    const answers = Array.from({ length: 24 }, (_, index) => (seed * (index + 3) + index * index) % 4);
    assert.deepEqual(decodeAnswers(encodeAnswers(answers)), answers);
  }
  for (const invalid of ['', 'short', '123456789', 'ABC!EFGH', 'ABC DEFG', '中文测试1234', null, 123]) {
    assert.equal(decodeAnswers(invalid), null);
  }
  assert.throws(() => encodeAnswers(Array(23).fill(0)), /complete answer sheet/i);
  assert.throws(() => encodeAnswers([...Array(23).fill(0), null]), /complete answer sheet/i);
});
