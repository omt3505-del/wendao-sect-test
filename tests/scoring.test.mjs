import test from 'node:test';
import assert from 'node:assert/strict';
import { TYPES, QUESTIONS, CHAPTERS, optionWeights } from '../data.js';
import {
  QUESTION_COUNT,
  MAX_SCORES,
  createEmptyAnswers,
  normalizeAnswers,
  completedCount,
  isCompleteAnswers,
  firstUnanswered,
  scoreAnswers,
  encodeAnswers,
  decodeAnswers,
} from '../scoring.js';

test('九宗设定完整且标识唯一', () => {
  assert.equal(TYPES.length, 9);
  assert.equal(new Set(TYPES.map((type) => type.id)).size, 9);
  assert.deepEqual(TYPES.map((type) => type.name), ['青云门', '蜀山派', '峨眉派', '合欢宗', '少林寺', '御兽宗', '药王谷', '唐门', '鬼王宗']);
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
    for (const option of question.options) {
      assert.ok(option.text.endsWith('。'), option.text);
      assert.equal(option.text.includes('我会'), false, option.text);
      assert.equal(/灵兽|小兽/.test(option.text), false, option.text);
      assert.ok(option.text.length >= 14 && option.text.length <= 32, option.text);
    }
  });
  const lengths = QUESTIONS.flatMap((question) => question.options.map((option) => option.text.length));
  assert.ok(lengths.reduce((sum, length) => sum + length, 0) / lengths.length <= 25, '选项应保持简洁的完整句节奏');
});

test('九宗的出现次数为十至十二次，主辅机会相等并各自归一化', () => {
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
    assert.ok(primary[type.id] >= 10 && primary[type.id] <= 12);
    assert.equal(secondary[type.id], primary[type.id]);
    assert.equal(MAX_SCORES[type.id], primary[type.id] * 4);
  }
  assert.deepEqual(primary, { qingyun: 10, shushan: 11, emei: 10, hehuan: 10, shaolin: 11, yushou: 12, yaowang: 11, tangmen: 11, guiwang: 10 });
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

test('关键两难保留真实代价和不同立场，不设置全员唯一正确答案', () => {
  const antidote = QUESTIONS[8];
  assert.match(antidote.prompt, /没有时间另找解药，只能把药给一个人/);
  assert.equal(antidote.options.length, 4);
  assert.ok(antidote.options.some((option) => option.type === 'shaolin' && option.text.includes('最重')));
  assert.ok(antidote.options.some((option) => option.type === 'yaowang' && option.text.includes('最有机会活下来')));
  assert.ok(antidote.options.some((option) => option.type === 'guiwang' && option.text.includes('最有本事')));
  assert.ok(antidote.options.every((option) => !/再想办法多救|别的解药|都能救/.test(option.text)));

  const border = QUESTIONS[9];
  assert.equal(border.options.filter((option) => option.text.startsWith('愿意去')).length, 2);
  assert.equal(border.options.filter((option) => option.text.startsWith('不愿意')).length, 2);
  assert.ok(border.options.some((option) => option.text.includes('耽误自己的修行')));
  assert.ok(border.options.some((option) => option.text.includes('舍不得喜欢的人')));
});

test('每次选择固定贡献 4 分，整卷合计 96 分', () => {
  for (let seed = 1; seed <= 50; seed += 1) {
    const answers = Array.from({ length: 24 }, (_, index) => (index * 7 + seed * 3) % 4);
    const result = scoreAnswers(answers);
    assert.equal(Object.values(result.raw).reduce((sum, value) => sum + value, 0), 96);
    assert.equal(result.items.reduce((sum, item) => sum + item.percent, 0), 100);
    for (const item of result.items) {
      assert.ok(item.raw >= 0 && item.raw <= item.maxPossible);
      assert.ok(Number.isFinite(item.normalized));
      assert.ok(item.percent >= 0);
    }
  }
});

test('九宗均可成为本命，且归一化后目标宗门的倾向最高', () => {
  for (const target of TYPES) {
    const answers = QUESTIONS.map((question) => {
      const preferred = question.options.findIndex((option) => option.type === target.id);
      return preferred === -1 ? 0 : preferred;
    });
    const result = scoreAnswers(answers);
    assert.equal(result.top.id, target.id);
    assert.ok(result.top.normalized >= 0.75);
    assert.equal(result.top.normalized, Math.max(...result.items.map((item) => item.normalized)));
    assert.equal(result.answered, 24);
    assert.equal(result.tiedTop, false);
  }
});

test('排序依次比较归一化分、原始分、主修命中数与固定顺序', () => {
  const result = scoreAnswers(Array(24).fill(0));
  const sorted = [...result.items].sort((a, b) => b.normalized - a.normalized || b.raw - a.raw || b.primaryHits - a.primaryHits || a.index - b.index);
  assert.deepEqual(result.ranking.map((item) => item.id), sorted.map((item) => item.id));
  assert.equal(result.top.normalized >= result.second.normalized, true);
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
