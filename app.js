import { TYPES, TYPE_MAP, QUESTIONS, CHAPTERS, getChapter } from './data.js';
import {
  QUESTION_COUNT,
  createEmptyAnswers,
  normalizeAnswers,
  completedCount,
  isCompleteAnswers,
  firstUnanswered,
  scoreAnswers,
  encodeAnswers,
  decodeAnswers,
} from './scoring.js';
import { radarSvg } from './chart.js';
import { createPosterBlob } from './poster.js';

const STORAGE_KEY = 'wendao-sect-test:v1';
const DEFAULT_TITLE = '问心入道 · 若入修仙界，你会拜入哪一宗？';
const OPTION_KEYS = ['A', 'B', 'C', 'D'];
const NUMBER_KEYS = ['1', '2', '3', '4'];
const CHAPTER_MARKS = ['壹', '贰', '叁', '肆'];
const HTML_ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

const esc = (value) => String(value).replace(/[&<>"']/g, (char) => HTML_ESCAPES[char]);
const pad2 = (value) => String(value).padStart(2, '0');
const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const optionClauses = (text) => {
  const split = text.indexOf('，');
  if (split === -1) return text;
  return `<span class="option__clause">${text.slice(0, split + 1)}</span><span class="option__clause">${text.slice(split + 1)}</span>`;
};

const el = {
  views: [...document.querySelectorAll('.view')],
  home: document.getElementById('home'),
  quiz: document.getElementById('quiz'),
  result: document.getElementById('result'),
  main: document.getElementById('main-content'),
  header: document.getElementById('site-header'),
  heroResume: document.getElementById('hero-resume'),
  heroResultLink: document.getElementById('hero-result-link'),
  heroOrbit: document.getElementById('hero-orbit'),
  verseTrack: document.getElementById('verse-track'),
  atlasGrid: document.getElementById('atlas-grid'),
  resultRoot: document.getElementById('result-root'),
  chapterList: document.getElementById('chapter-list'),
  quizCount: document.getElementById('quiz-count'),
  quizChapterNo: document.getElementById('quiz-chapter-no'),
  quizChapterName: document.getElementById('quiz-chapter-name'),
  quizProgress: document.getElementById('quiz-progress'),
  quizProgressFill: document.getElementById('quiz-progress-fill'),
  quizCard: document.getElementById('quiz-card'),
  questionWatermark: document.getElementById('question-watermark'),
  questionNo: document.getElementById('question-no'),
  questionChapterNote: document.getElementById('question-chapter-note'),
  quizTitle: document.getElementById('quiz-title'),
  optionList: document.getElementById('option-list'),
  quizPrev: document.getElementById('quiz-prev'),
  quizNext: document.getElementById('quiz-next'),
  quizAnnouncer: document.getElementById('quiz-announcer'),
  sectDialog: document.getElementById('sect-dialog'),
  sectContent: document.getElementById('sect-dialog-content'),
  toast: document.getElementById('toast'),
};

let stored = loadState();
let currentView = 'home';
let sharedAnswers = null;
let invalidShare = false;
let currentResult = null;
let advanceTimer = 0;
let toastTimer = 0;

/* ───────────────────────── 本地状态与分享链接 ───────────────────────── */

function loadState() {
  try {
    const raw = JSON.parse(window.localStorage.getItem(STORAGE_KEY) || 'null');
    const answers = normalizeAnswers(raw?.answers);
    const fallback = firstUnanswered(answers);
    const current = Number.isInteger(raw?.current) && raw.current >= 0 && raw.current < QUESTION_COUNT
      ? raw.current
      : (fallback === -1 ? QUESTION_COUNT - 1 : Math.max(0, fallback));
    return { answers, current };
  } catch (error) {
    return { answers: createEmptyAnswers(), current: 0 };
  }
}

function saveState() {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(stored));
  } catch (error) {
    /* Local progress remains available for the current page if storage is blocked. */
  }
}

function readSharedAnswers() {
  const raw = new URLSearchParams(window.location.search).get('r');
  if (!raw) return;
  const decoded = decodeAnswers(raw);
  if (decoded) sharedAnswers = decoded;
  else invalidShare = true;
}

function clearSharedQuery() {
  sharedAnswers = null;
  const url = new URL(window.location.href);
  url.searchParams.delete('r');
  return `${url.pathname}${url.search}`;
}

function showToast(message) {
  window.clearTimeout(toastTimer);
  el.toast.textContent = message;
  el.toast.classList.add('is-visible');
  toastTimer = window.setTimeout(() => el.toast.classList.remove('is-visible'), 2600);
}

/* ───────────────────────── 首页静态内容 ───────────────────────── */

function buildHome() {
  el.heroOrbit.innerHTML = TYPES.map((type, index) => {
    const angle = (-90 + index * 360 / TYPES.length) * Math.PI / 180;
    const x = 50 + Math.cos(angle) * 42.2;
    const y = 50 + Math.sin(angle) * 42.2;
    return `<button class="sect-node" type="button" data-preview="${type.id}" style="--x:${x.toFixed(1)}%;--y:${y.toFixed(1)}%;--accent:${type.color};--soft:${type.soft}" aria-label="查看${type.name}的门风"><span class="sect-node__seal" aria-hidden="true">${type.glyph}</span><span class="sect-node__name">${type.name}</span></button>`;
  }).join('');

  el.atlasGrid.innerHTML = TYPES.map((type) => `<button class="atlas-card" type="button" data-preview="${type.id}" data-glyph="${type.glyph}" style="--accent:${type.color};--soft:${type.soft}" aria-label="翻开${type.name}的宗门小传">
    <span class="atlas-card__top"><span class="atlas-card__seal" aria-hidden="true">${type.glyph}</span><span class="atlas-card__school">${type.school}<span class="atlas-card__roman"> · ${type.roman}</span></span></span>
    <h3>${type.name}</h3><p class="atlas-card__title">${type.title}</p><p class="atlas-card__motto">${type.motto}</p>
    <span class="atlas-card__more">翻开这页小传 <span aria-hidden="true">→</span></span>
  </button>`).join('');

  const verses = ['山门不问出身，只问本心', '青云门 · 能力越大，越要记得为何拔剑', '蜀山派 · 剑在手中，路在脚下', '峨眉派 · 剑下犹留一寸春', '合欢宗 · 偏要在有情处成仙', '少林寺 · 不让七情六欲替我拿主意', '御兽宗 · 不驯服风与兽，只与它们并肩', '药王谷 · 最难修的是分寸', '唐门 · 不赌运气，只留后手', '鬼王宗 · 命运从不求人施舍'];
  const group = verses.map((verse) => `<span>${verse}</span><i>✦</i>`).join('');
  el.verseTrack.innerHTML = `<div class="verse-strip__group">${group}</div><div class="verse-strip__group" aria-hidden="true">${group}</div>`;

  el.chapterList.innerHTML = CHAPTERS.map((chapter, index) => `<li class="chapter-step" data-chapter="${index}"><span class="chapter-step__dot">${['01', '02', '03', '04'][index]}</span><span class="chapter-step__copy"><strong>${chapter.name}</strong><small>${chapter.no} · 六问</small></span></li>`).join('');
}

function updateStartCopy() {
  const count = completedCount(stored.answers);
  const heroLabel = document.querySelector('.hero [data-start] .cta-label');
  if (heroLabel) {
    heroLabel.textContent = count === QUESTION_COUNT
      ? '重新测一次 · 重新问心'
      : count > 0 ? `继续问心 · 已答 ${count} / 24` : '踏入山门 · 开始问心';
  }
  el.heroResultLink.hidden = count !== QUESTION_COUNT;
  if (count > 0 && count < QUESTION_COUNT) {
    el.heroResume.hidden = false;
    el.heroResume.textContent = `上次行至第 ${pad2(stored.current + 1)} 问，答案还替你留着。`;
  } else {
    el.heroResume.hidden = true;
  }
}

/* ───────────────────────── 视图路由 ───────────────────────── */

function switchView(name) {
  currentView = name;
  document.body.dataset.view = name;
  el.views.forEach((view) => { view.hidden = view.dataset.view !== name; });
  if (name === 'home') document.title = DEFAULT_TITLE;
  const homeComplete = name === 'home' && isCompleteAnswers(stored.answers);
  document.querySelector('.nav-cta__full').textContent = name === 'result' ? (sharedAnswers ? '我也要测' : '重新测试') : homeComplete ? '重新测试' : '踏入山门';
  document.querySelector('.nav-cta__short').textContent = name === 'result' ? (sharedAnswers ? '我也测' : '重测') : homeComplete ? '重测' : '问心';
}

function renderRoute({ preserveScroll = false } = {}) {
  window.clearTimeout(advanceTimer);
  if (invalidShare) {
    invalidShare = false;
    const clean = new URL(window.location.href);
    clean.searchParams.delete('r');
    window.history.replaceState(null, '', `${clean.pathname}${clean.search}`);
    showToast('这枚结果印记已经模糊，先为你打开山门首页。');
  }

  const hash = window.location.hash.replace('#', '');
  if (sharedAnswers) {
    renderResult(scoreAnswers(sharedAnswers), true);
    return;
  }

  if (hash === 'quiz') {
    if (isCompleteAnswers(stored.answers)) {
      window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}#result`);
      renderResult(scoreAnswers(stored.answers), false);
      return;
    }
    if (stored.answers[stored.current] === null && stored.current < QUESTION_COUNT - 1) {
      const next = firstUnanswered(stored.answers);
      if (next !== -1) stored.current = next;
    }
    switchView('quiz');
    document.title = '问心进行中 · 问心入道';
    renderQuestion(false);
    return;
  }

  if (hash === 'result' && isCompleteAnswers(stored.answers)) {
    renderResult(scoreAnswers(stored.answers), false);
    return;
  }

  if (hash === 'result' && !isCompleteAnswers(stored.answers)) {
    window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}#home`);
  }
  switchView('home');
  updateStartCopy();
  if (!preserveScroll) window.scrollTo({ top: 0, behavior: 'auto' });
}

/* ───────────────────────── 宗门小传与预览 ───────────────────────── */

function openSectDialog(typeId) {
  const type = TYPE_MAP[typeId];
  if (!type) return;
  el.sectContent.innerHTML = `<article class="sect-preview" style="--accent:${type.color};--soft:${type.soft}">
    <div class="sect-preview__top"><span class="sect-preview__seal" aria-hidden="true">${type.glyph}</span><div><p class="sect-preview__school">${type.school} · ${type.roman}</p><h2 id="sect-dialog-title">${type.name}</h2></div></div>
    <p class="sect-preview__title">${type.title}</p>
    <p class="sect-preview__motto">「${type.motto}」</p>
    <p class="sect-preview__essence">${type.essence}</p>
    <div class="sect-preview__meta"><div><small>山门所在</small><strong>${type.home}</strong></div><div><small>修行法脉</small><strong>${type.path}</strong></div><div><small>本命气质</small><strong>${type.element}</strong></div></div>
    <div class="sect-preview__keys">${type.keywords.map((keyword) => `<span>${keyword}</span>`).join('')}</div>
    <button class="button button--cinnabar sect-preview__cta" type="button" data-dialog-start>带着本心去问一问 <span aria-hidden="true">→</span></button>
  </article>`;
  if (!el.sectDialog.open) el.sectDialog.showModal();
  window.requestAnimationFrame(() => el.sectDialog.querySelector('.dialog-close')?.focus());
}

function closeDialogs() {
  if (el.sectDialog.open) el.sectDialog.close();
}

/* ───────────────────────── 二十四问 ───────────────────────── */

function renderQuestion(animate = true) {
  window.clearTimeout(advanceTimer);
  if (stored.current < 0 || stored.current >= QUESTION_COUNT) stored.current = 0;
  const questionIndex = stored.current;
  const question = QUESTIONS[questionIndex];
  const chapter = getChapter(questionIndex);
  const answer = stored.answers[questionIndex];
  const answered = completedCount(stored.answers);

  el.quizCount.textContent = pad2(questionIndex + 1);
  el.quizChapterNo.textContent = chapter.no;
  el.quizChapterName.textContent = chapter.name;
  el.quizProgress.setAttribute('aria-valuenow', String(answered));
  el.quizProgressFill.style.width = `${answered / QUESTION_COUNT * 100}%`;
  el.questionWatermark.textContent = CHAPTER_MARKS[chapter.id === 'heart' ? 2 : chapter.id === 'night' ? 3 : chapter.id === 'journey' ? 1 : 0];
  el.questionNo.textContent = `第 ${pad2(questionIndex + 1)} 问 · ${chapter.no}`;
  el.questionChapterNote.textContent = chapter.note;
  el.quizTitle.textContent = question.prompt;

  el.optionList.innerHTML = question.options.map((option, index) => `<button class="option${answer === index ? ' is-selected' : ''}" type="button" role="radio" aria-checked="${answer === index}" data-option="${index}"><span class="option__key" aria-hidden="true">${OPTION_KEYS[index]}</span><span class="option__text">${optionClauses(option.text)}</span><span class="option__mark" aria-hidden="true">${answer === index ? '✓' : '○'}</span></button>`).join('');
  el.quizPrev.disabled = questionIndex === 0;
  el.quizNext.disabled = answer === null;
  el.quizNext.querySelector('span:first-child').textContent = questionIndex === QUESTION_COUNT - 1 ? '查看命盘' : '下一问';

  el.chapterList.querySelectorAll('.chapter-step').forEach((step) => {
    const chapterIndex = Number(step.dataset.chapter);
    const [start, end] = CHAPTERS[chapterIndex].range;
    const done = stored.answers.slice(start, end).every((value) => value !== null);
    step.classList.toggle('is-active', chapterIndex === question.chapter);
    step.classList.toggle('is-done', done);
  });

  if (animate) {
    el.quizCard.classList.remove('is-entering');
    void el.quizCard.offsetWidth;
    el.quizCard.classList.add('is-entering');
    window.requestAnimationFrame(() => el.quizTitle.focus({ preventScroll: true }));
  }
}

function chooseOption(index) {
  if (currentView !== 'quiz' || index < 0 || index >= 4) return;
  const questionIndex = stored.current;
  window.clearTimeout(advanceTimer);
  stored.answers[questionIndex] = index;
  saveState();
  renderQuestion(false);
  const question = QUESTIONS[questionIndex];
  el.quizAnnouncer.textContent = `已选择 ${OPTION_KEYS[index]}：${question.options[index].text}`;

  advanceTimer = window.setTimeout(() => {
    if (currentView !== 'quiz') return;
    if (questionIndex < QUESTION_COUNT - 1) {
      stored.current = questionIndex + 1;
      saveState();
      renderQuestion(true);
      window.scrollTo({ top: 0, behavior: reducedMotion() ? 'auto' : 'smooth' });
    } else {
      saveState();
      updateStartCopy();
      window.location.hash = 'result';
    }
  }, reducedMotion() ? 30 : 320);
}

function previousQuestion() {
  window.clearTimeout(advanceTimer);
  if (stored.current <= 0) return;
  stored.current -= 1;
  saveState();
  renderQuestion(true);
  window.scrollTo({ top: 0, behavior: reducedMotion() ? 'auto' : 'smooth' });
}

function nextQuestion() {
  window.clearTimeout(advanceTimer);
  if (stored.answers[stored.current] === null) return;
  if (stored.current >= QUESTION_COUNT - 1) {
    saveState();
    updateStartCopy();
    window.location.hash = 'result';
    return;
  }
  stored.current += 1;
  saveState();
  renderQuestion(true);
  window.scrollTo({ top: 0, behavior: reducedMotion() ? 'auto' : 'smooth' });
}

/* ───────────────────────── 命盘解读 ───────────────────────── */

function renderResult(result, isShared) {
  currentResult = result;
  const top = result.top;
  const second = result.second;
  switchView('result');
  document.title = `你的本命宗门：${top.name}｜问心入道`;
  const topNormalized = Math.max(top.normalized, Number.EPSILON);
  const sharedBanner = isShared ? `<div class="shared-banner"><p><strong>友人递来一枚命盘</strong>这是 TA 问出的本命宗门。你的道心又归哪一宗？</p><button class="button button--outline-light" type="button" data-own-start>测测我的道心 <span aria-hidden="true">→</span></button></div>` : '';
  const spectrumRows = result.ranking.map((item) => `<li class="spectrum-row${item.id === top.id ? ' is-top' : ''}" style="--accent:${item.color};--soft:${item.soft};--bar-width:${(item.normalized / topNormalized * 100).toFixed(1)}%">
      <span class="spectrum-row__seal" aria-hidden="true">${item.glyph}</span>
      <span class="spectrum-row__name"><strong>${item.name}</strong><small>${item.title}</small></span>
      <span class="spectrum-row__track" aria-hidden="true"><span class="spectrum-row__fill"></span></span>
      <span class="spectrum-row__value">${item.percent}%</span>
    </li>`).join('');

  el.resultRoot.innerHTML = `
    <div class="result-top">
      <div class="container">${sharedBanner}
        <div class="result-hero">
          <section class="result-identity" style="--accent:${top.color};--soft:${top.soft}" data-roman="${top.roman}" aria-labelledby="result-heading">
            <p class="eyebrow eyebrow--gold"><span></span>本命宗门 · DESTINY SECT</p>
            <div class="result-seal" aria-hidden="true">${top.glyph}</div>
            <h1 class="result-title" id="result-heading" tabindex="-1">${top.name}</h1>
            <p class="result-roman">${top.roman} · ${top.school}</p>
            <p class="result-epithet">「${top.title}」</p>
            <p class="result-motto">${top.motto}</p>
            <ul class="result-tags" aria-label="道心关键词">${top.keywords.map((keyword) => `<li>${keyword}</li>`).join('')}</ul>
          </section>
          <section class="result-chart-panel" aria-label="九宗道心图谱">
            <div class="result-chart-panel__head"><strong>九宗道心图谱</strong><span>24 / 24 COMPLETE</span></div>
            ${radarSvg(result.items, top.id)}
            <p class="result-chart-panel__foot"><span>外圈为本命倾向的相对强弱</span><span>九宗合计 100%</span></p>
          </section>
        </div>
        <p class="result-down"><span aria-hidden="true">↓</span> 往下读你的道心长卷</p>
      </div>
    </div>
    <div class="result-paper">
      <div class="container">
        <div class="result-essence-grid">
          <section class="reading-card essence-card" style="--accent:${top.color};--soft:${top.soft}" data-glyph="${top.glyph}">
            <p class="card-kicker">道心底色 · YOUR INNER WAY</p>
            <h2>${top.title}</h2>
            <p>${top.essence}</p>
            <p class="mortal-note"><strong>若在人间</strong><span>${top.mortal}</span></p>
          </section>
          <section class="reading-card secondary-card" style="--secondary:${second.soft}">
            <p class="card-kicker">兼修之道 · SECONDARY CALLING</p>
            <div class="secondary-card__head"><span class="secondary-card__seal" aria-hidden="true">${second.glyph}</span><div><h3>${second.name}</h3><small>${second.roman} · ${second.school}</small></div></div>
            <p>你首先用「${top.keywords[0]}」回应世界；行至更深的岔路时，${second.short}式的「${second.keywords[0]}」会悄悄补上另一面。你主修${top.school}，却不必把自己活成一条单行道。</p>
            <div class="secondary-card__pair"><span>主修 · ${top.keywords[0]}</span><span>辅修 · ${second.keywords[0]}</span></div>
          </section>
        </div>

        <div class="traits-head"><div><p class="eyebrow"><span></span>山门里的你 · YOUR CULTIVATION</p><h2>一份天赋，<br class="mobile-break">也有要修的行。</h2></div><p>光亮不是偏爱，阴影也不是判决。</p></div>
        <div class="trait-grid" style="--accent:${top.color};--soft:${top.soft}">
          <article class="trait-card"><span class="trait-card__icon" aria-hidden="true">赋</span><h3>${top.talentTitle}</h3><p>${top.talent}</p></article>
          <article class="trait-card trait-card--shadow"><span class="trait-card__icon" aria-hidden="true">影</span><h3>${top.shadowTitle}</h3><p>${top.shadow}</p></article>
          <article class="trait-card trait-card--practice"><span class="trait-card__icon" aria-hidden="true">修</span><h3>${top.practiceTitle}</h3><p>${top.practice}</p></article>
        </div>

        <section class="spectrum" aria-labelledby="spectrum-title">
          <div class="spectrum-head"><div><p class="eyebrow"><span></span>九宗灵谱 · YOUR SPECTRUM</p><h2 id="spectrum-title">你的道心，<br class="mobile-break">并非只有一面。</h2></div><p>占比表示这 24 次选择里的相对倾向，九宗合计 100%；它不是能力排名，更不是命运预言。</p></div>
          <ol class="spectrum-list">${spectrumRows}</ol>
        </section>

        <section class="result-quote" aria-labelledby="quote-title"><p class="eyebrow eyebrow--gold"><span></span>留给你的一句道心签</p><h2 id="quote-title">${top.quote}</h2></section>

        <div class="result-actions">
          <button class="button button--cinnabar" id="save-poster" type="button" data-result-action="poster"><span class="action-label">保存命盘图</span><span aria-hidden="true">↓</span></button>
          <button class="button button--outline-dark" type="button" data-result-action="copy"><span class="action-label">复制结果链接</span><span aria-hidden="true">↗</span></button>
          <button class="button button--outline-dark" type="button" data-result-action="redo"><span class="action-label">${isShared ? '我也要测一次' : '重新测一次'}</span><span aria-hidden="true">↻</span></button>
          <p class="result-actions__note">命盘图在你的浏览器内生成 · 分享链接只包含 24 个选项的编码，不含身份信息</p>
        </div>
      </div>
    </div>`;
  window.scrollTo({ top: 0, behavior: 'auto' });
  window.requestAnimationFrame(() => document.getElementById('result-heading')?.focus({ preventScroll: true }));
}

async function savePoster(button) {
  if (!currentResult || button.disabled) return;
  const label = button.querySelector('.action-label');
  const previous = label.textContent;
  button.disabled = true;
  label.textContent = '命盘绘制中…';
  try {
    const blob = await createPosterBlob(currentResult);
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `问心入道-${currentResult.top.name}.png`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 3500);
    showToast('命盘图已生成，请查看浏览器下载。');
  } catch (error) {
    showToast('这张图暂时没画成，请再试一次。');
  } finally {
    button.disabled = false;
    label.textContent = previous;
  }
}

async function copyResultLink() {
  if (!currentResult) return;
  const url = new URL(window.location.href);
  url.search = '';
  url.hash = '';
  url.searchParams.set('r', encodeAnswers(currentResult.answers));
  const text = url.toString();
  try {
    await navigator.clipboard.writeText(text);
  } catch (error) {
    const input = document.createElement('textarea');
    input.value = text;
    input.style.position = 'fixed';
    input.style.opacity = '0';
    document.body.appendChild(input);
    input.select();
    document.execCommand('copy');
    input.remove();
  }
  showToast('结果链接已复制，可以发给朋友了。');
}

function startOwnFromShared() {
  if (isCompleteAnswers(stored.answers)) {
    restartQuiz();
    return;
  }
  const base = clearSharedQuery();
  window.history.replaceState(null, '', `${base}#quiz`);
  renderRoute();
}

function restartQuiz() {
  closeDialogs();
  stored = { answers: createEmptyAnswers(), current: 0 };
  saveState();
  updateStartCopy();
  const base = clearSharedQuery();
  window.history.replaceState(null, '', `${base}#quiz`);
  renderRoute();
}

/* ───────────────────────── 全局交互 ───────────────────────── */

function startOrResume(event) {
  if (event) event.preventDefault();
  closeDialogs();
  if (currentView === 'result' && !sharedAnswers) {
    restartQuiz();
    return;
  }
  if (sharedAnswers) {
    startOwnFromShared();
    return;
  }
  const complete = isCompleteAnswers(stored.answers);
  if (complete && currentView === 'home') {
    restartQuiz();
    return;
  }
  window.location.hash = complete ? 'result' : 'quiz';
}

function jumpHomeSection(sectionId) {
  closeDialogs();
  if (currentView !== 'home' || sharedAnswers) {
    if (sharedAnswers) {
      const base = clearSharedQuery();
      window.history.replaceState(null, '', `${base}#home`);
    } else {
      window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}#home`);
    }
    renderRoute({ preserveScroll: true });
  }
  window.setTimeout(() => document.getElementById(sectionId)?.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth', block: 'start' }), 30);
}

document.addEventListener('click', (event) => {
  const target = event.target instanceof Element ? event.target : null;
  if (!target) return;

  const start = target.closest('[data-start]');
  if (start) { startOrResume(event); return; }

  const viewResult = target.closest('[data-view-result]');
  if (viewResult) {
    closeDialogs();
    window.location.hash = 'result';
    return;
  }

  const preview = target.closest('[data-preview]');
  if (preview) { openSectDialog(preview.dataset.preview); return; }

  const closeButton = target.closest('[data-close-dialog]');
  if (closeButton) { document.getElementById(closeButton.dataset.closeDialog)?.close(); return; }

  const jump = target.closest('[data-jump]');
  if (jump) { jumpHomeSection(jump.dataset.jump); return; }

  if (target.closest('[data-dialog-start]')) { startOrResume(event); return; }

  const ownStart = target.closest('[data-own-start]');
  if (ownStart) { startOwnFromShared(); return; }

  const option = target.closest('[data-option]');
  if (option && currentView === 'quiz') { chooseOption(Number(option.dataset.option)); return; }

  const action = target.closest('[data-result-action]');
  if (action) {
    if (action.dataset.resultAction === 'poster') savePoster(action);
    if (action.dataset.resultAction === 'copy') copyResultLink();
    if (action.dataset.resultAction === 'redo') restartQuiz();
  }
});

el.quizPrev.addEventListener('click', previousQuestion);
el.quizNext.addEventListener('click', nextQuestion);
el.sectDialog.addEventListener('click', (event) => {
  if (event.target === el.sectDialog) el.sectDialog.close();
});

document.addEventListener('keydown', (event) => {
  if (currentView !== 'quiz' || el.sectDialog.open || event.metaKey || event.ctrlKey || event.altKey) return;
  const numberIndex = NUMBER_KEYS.indexOf(event.key);
  if (numberIndex !== -1) { event.preventDefault(); chooseOption(numberIndex); return; }
  if (event.key === 'ArrowLeft') { event.preventDefault(); previousQuestion(); return; }
  if (event.key === 'ArrowRight') { event.preventDefault(); nextQuestion(); }
});

window.addEventListener('hashchange', () => renderRoute());
window.addEventListener('scroll', () => el.header.classList.toggle('is-scrolled', window.scrollY > 24), { passive: true });

readSharedAnswers();
buildHome();
updateStartCopy();
el.header.classList.toggle('is-scrolled', window.scrollY > 24);
renderRoute({ preserveScroll: true });
