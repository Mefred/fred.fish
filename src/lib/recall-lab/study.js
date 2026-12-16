import { defaultQuiz, quizzes } from "./quizzes.js";
import { formatDuration, formatAccuracy, formatAvgTime, resolveCategory } from "./format.js";
import { getSupabase, isSupabaseConfigured } from "./supabase-browser.js";

'use strict';

const _byId = id => document.getElementById(id);
const DOM_ALIASES = {
  'quiz-select': 'ra-quiz-select',
  'quiz-title-display': 'ra-quiz-title-display',
  'quiz-title': 'ra-quiz-title',
  'quiz-description': 'ra-quiz-description',
  'settings': 'ra-settings',
  'round-form': 'ra-round-form',
  'pool': 'ra-pool',
  'topic': 'ra-topic',
  'mode': 'ra-mode',
  'ranked-category-field': 'ra-ranked-category-section',
  'ranked-category': 'ra-ranked-category',
  'size-field': 'ra-size-section',
  'size': 'ra-size',
  'duration-field': 'ra-duration-section',
  'duration': 'ra-duration',
  'shuffle-questions': 'ra-shuffle-questions',
  'shuffle-answers': 'ra-shuffle-answers',
  'grid': 'ra-grid',
  'ranked-info': 'ra-ranked-info',
  'ranked-count': 'ra-ranked-count',
  'ranked-best': 'ra-ranked-best',
  'ranked-rank': 'ra-ranked-rank',
  'ranked-rules': 'ra-ranked-rules',
  'ranked-auth-note': 'ra-ranked-auth-note',
  'pool-count': 'ra-pool-count',
  'mode-hint': 'ra-mode-hint',
  'seen': 'ra-seen',
  'mastered': 'ra-mastered',
  'due': 'ra-due',
  'bookmarks': 'ra-bookmarks',
  'position': 'ra-position',
  'round-score': 'ra-round-score',
  'timer': 'ra-timer',
  'jump-open': 'ra-jump-open',
  'toggle-expanded': 'ra-toggle-expanded',
  'expanded-settings': 'ra-expanded-settings',
  'stop': 'ra-stop',
  'exam-abandon-top': 'ra-exam-abandon-top',
  'bookmark': 'ra-bookmark',
  'bookmark-icon': 'ra-bookmark-icon',
  'question-timing-notice': 'ra-question-timing-notice',
  'progress': 'ra-progress',
  'quiz-stage': 'ra-card',
  'quiz-content': 'ra-card',
  'card': 'ra-card',
  'results': 'ra-results',
  'source-number': 'ra-source-number',
  'source-topic': 'ra-source-topic',
  'prompt': 'ra-prompt',
  'instruction': 'ra-instruction',
  'question-body': 'ra-question-body',
  'question-context': 'ra-question-context',
  'exhibit': 'ra-exhibit',
  'zoom': 'ra-zoom',
  'exhibit-img': 'ra-exhibit-img',
  'exhibit-title': 'ra-exhibit-title',
  'exhibit-pending': 'ra-exhibit-pending',
  'exhibit-source': 'ra-exhibit-source',
  'packet-tracer': 'ra-packet-tracer',
  'lab-context': 'ra-lab-context',
  'question-response': 'ra-question-response',
  'answers': 'ra-answers',
  'ra-feedback': 'ra-feedback',
  'previous': 'ra-previous',
  'skip': 'ra-skip',
  'primary': 'ra-primary',
  'message': 'ra-message',
  'result-heading': 'ra-result-heading',
  'result-summary': 'ra-result-summary',
  'result-next': 'ra-result-next',
  'retry': 'ra-retry',
  'review': 'ra-review',
  'changelog-open': 'ra-changelog-open',
  'progress-open': 'ra-progress-open',
  'preferences-open': 'ra-preferences-open',
  'help-open': 'ra-help-open',
  'help-key': 'ra-help-key',
  'account-link': 'ra-account-btn',
  'account-pill': 'ra-account-label',
  'study': 'ra-workspace',
  'exam-submit': 'ra-exam-submit',
  'exam-abandon': 'ra-exam-abandon',
  'reset-colors': 'ra-reset-colors',
  'remove-image': 'ra-remove-image',
  'dim-control': 'ra-dim-control',
  'appearance-status': 'ra-appearance-status',
  'pref-image': 'ra-pref-image',
  'pref-dim': 'ra-pref-dim',
  'dim-value': 'ra-dim-value',
  'pref-theme': 'ra-pref-theme',
  'pref-accent': 'ra-pref-accent',
  'pref-page': 'ra-pref-page',
  'pref-paper': 'ra-pref-paper',
  'pref-explanation': 'ra-pref-explanation',
  'pref-time': 'ra-pref-time',
  'pref-speed': 'ra-pref-speed',
  'pref-time-precision': 'ra-pref-time-precision',
  'pref-expand': 'ra-pref-expand',
  'pref-fit': 'ra-pref-fit',
  'shortcut-form': 'ra-shortcut-form',
  'shortcut-status': 'ra-shortcut-status',
  'restore-keys': 'ra-restore-keys',
  'reset-scope': 'ra-reset-scope',
  'reset-review': 'ra-reset-review',
  'reset-status': 'ra-reset-status',
  'reset-apply': 'ra-reset-apply',
  'export-progress': 'ra-export-progress',
  'import-file': 'ra-import-file',
  'apply-import': 'ra-apply-import',
  'import-status': 'ra-import-status',
  'history-filter': 'ra-history-filter',
  'history-note': 'ra-history-note',
  'attempt-history': 'ra-attempt-history',
  'history-more': 'ra-history-more',
  'retention-summary': 'ra-retention-summary',
  'concept-progress': 'ra-concept-progress',
  'help-keys': 'ra-help-keys',
  'changelog-entries': 'ra-changelog-entries',
  'cloud-sync-status': 'ra-cloud-sync-status',
  'storage-status': 'ra-storage-status',
  'index-hint': 'ra-index-hint',
  'question-index': 'ra-question-index',
  'exam-dialog': 'ra-exam-dialog',
  'exam-summary': 'ra-exam-summary',
  'progress-title': 'ra-progress-title',
  'progress-dialog': 'ra-progress-dialog',
  'preferences-dialog': 'ra-preferences-dialog',
  'changelog-dialog': 'ra-changelog-dialog',
  'help-dialog': 'ra-help-dialog',
  'jump-dialog': 'ra-jump-dialog',
  'exhibit-dialog': 'ra-exhibit-dialog',
  'zoom-img': 'ra-zoom-img',
};
const byId = id => _byId(DOM_ALIASES[id] ?? id);
const lab = byId('recall-lab');
const practiceParams = new URLSearchParams(window.location.search);
const lastPracticeKey = 'ccna-recall-lab-last-practice-v1';
let lastPractice = {};
try { lastPractice = JSON.parse(localStorage.getItem(lastPracticeKey)) || {}; } catch {}
const quizId = practiceParams.get('quiz') ?? lastPractice.quiz;
function rememberPractice(category = lastPractice.category) {
  lastPractice = { quiz: quiz.id, category };
  try { localStorage.setItem(lastPracticeKey, JSON.stringify(lastPractice)); } catch {}
}
const quiz = quizzes.find(item => item.id === quizId) ?? defaultQuiz;
const { bank, concepts } = quiz;
const questions = new Map(bank.map(question => [question.id, question]));
const backupId = 'ccna-recall-lab-' + quiz.id;
const storageKey = backupId + '-v1';
const MINUTE = 60000;
const DAY = 1440 * MINUTE;
const intervals = [1, 3, 7, 14, 30, 60].map(days => days * DAY);
const modeNames = { adaptive: 'Adaptive study', quiz: 'Quiz', cram: 'Cram', exam: 'Exam', timed: 'Timed exam', ranked: 'Ranked exam' };
const defaultSettings = {
  pool: 'all', topic: 'all', mode: 'adaptive', size: '0', duration: '10',
  'shuffle-questions': true, 'shuffle-answers': true, grid: false,
};
const settingsFields = Object.keys(defaultSettings);
const conceptFor = new Map(concepts.flatMap(([name, ids]) => ids.map(id => [id, name])));
const modeHints = {
  adaptive: 'Prioritizes due or new questions, but all questions can be practiced at any time. Missed answers return after a few other questions, or next if none are available.',
  quiz: 'Check your choices to see immediate feedback.',
  cram: 'Review weak questions first, with fewer intervening questions before retries.',
  exam: 'One minute per question. Review answers after submitting.',
  timed: 'Set your own time limit. Review answers after submitting.',
  ranked: 'Standardized ranked exam. All questions in the category are required. No feedback until submission. Server timing and grading determine results.',
};

const countValue = (value, max = Number.MAX_SAFE_INTEGER) =>
  Number.isSafeInteger(value) && value >= 0 && value <= max ? value : 0;
const isObject = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const isId = id => questions.has(id);
const isResult = result => ['correct', 'wrong', 'skipped'].includes(result);
const isContinuous = mode => mode === 'adaptive' || mode === 'cram';
const isRankableCategory = id => id === 'all' || quizzes.some(q => q.id === id) || /^module-\d+$/.test(id);
const isGraded = card => card?.result === 'correct' || card?.result === 'wrong';

function normalizeSettings(settings = {}) {
  const normalized = { ...defaultSettings };
  for (const id of settingsFields) {
    const value = settings?.[id];
    const field = byId(id);
    if (field.type === 'checkbox' ? typeof value === 'boolean' : field.type === 'number' ? typeof value === 'string' && value.trim() !== '' && Number.isFinite(Number(value)) && Number(value) >= Number(field.min) && (id === 'size' ? Number.isSafeInteger(Number(value)) : Number(value) <= 1440) : Array.from(field.options).some(option => option.value === value)) {
      normalized[id] = value;
    }
  }
  return normalized;
}

function validOrder(order, length) {
  return Array.isArray(order) && order.length === length && new Set(order).size === length
    && order.every(index => Number.isInteger(index) && index >= 0 && index < length);
}

function normalizeSelection(selections, question) {
  const valid = index => Number.isInteger(index) && index >= 0 && index < question.options.length;
  const selection = Array.isArray(selections) ? selections : [];
  if (!question.rows) return [...new Set(selection.filter(valid))].slice(0, (question.correct?.length || localQuestionByKey(question.key || question.id)?.correct?.length || question.options.length));
  const reusable = allowsRepeatedMatches(question);
  const taken = new Set();
  return question.rows.map((_, row) => {
    const index = selection[row];
    if (!valid(index) || (!reusable && taken.has(index))) return null;
    taken.add(index);
    return index;
  });
}

function normalizeRecords(value, legacy) {
  const result = {};
  for (const question of bank) {
    const old = value?.[question.id];
    if (!isObject(old)) continue;
    result[question.id] = {
      attempts: countValue(old.attempts), bookmarked: old.bookmarked === true,
      last: isGraded({ result: old.last }) ? old.last : null,
      due: countValue(old.due),
      level: legacy ? Number(old.streak > 0 && old.last === 'correct') : countValue(old.level, intervals.length),
      lastExposure: legacy ? 0 : countValue(old.lastExposure),
      delayedRecalls: legacy ? 0 : countValue(old.delayedRecalls),
      longRecall: !legacy && old.longRecall === true,
      weak: legacy ? old.last === 'wrong' : old.weak === true,
    };
  }
  return result;
}

function normalizeSession(value) {
  if (!isObject(value) || !Object.hasOwn(modeNames, value.mode) || !Array.isArray(value.cards)) return null;
  if (value.cards.some(card => !isObject(card) || !isId(card.id))) return null;
  const mode = value.mode;
  const uniqueIds = [...new Set(value.cards.map(card => card.id))];
  const deck = Array.isArray(value.deck) && value.deck.every(isId) ? [...new Set(value.deck)] : uniqueIds;
  const session = {
    mode, deck, grid: value.grid === true, shuffleAnswers: value.shuffleAnswers !== false,
    cards: value.cards.map(card => {
      const question = qFor(card);
      const rowCount = question.rows?.length ?? 0;
      return {
        id: card.id, retry: card.retry === true,
        optionOrder: validOrder(card.optionOrder, question.options.length) ? card.optionOrder : question.options.map((_, i) => i),
        rowOrder: validOrder(card.rowOrder, rowCount) ? card.rowOrder : (question.rows ?? []).map((_, i) => i),
        selections: normalizeSelection(card.selections, question),
        result: isResult(card.result) ? card.result : null, confidence: countValue(card.confidence, 3) || null,
        openedAt: countValue(card.openedAt), elapsed: countValue(card.elapsed), previousElapsed: countValue(card.previousElapsed),
      };
    }),
    retries: {}, position: Math.min(countValue(value.position), Math.max(0, value.cards.length - 1)),
    closed: value.closed === true || value.finished === true,
    finished: value.finished === true,
    startedAtMs: countValue(value.startedAtMs), finishedAtMs: countValue(value.finishedAtMs), resultTiming: value.resultTiming && typeof value.resultTiming === 'object' ? { shortest: countValue(value.resultTiming.shortest), longest: countValue(value.resultTiming.longest) } : null,
    deadline: countValue(value.deadline), submitted: value.submitted === true, timedOut: value.timedOut === true,
  };
  for (const id of deck) {
    const retry = value.retries?.[id];
    if (isObject(retry) && session.cards[retry.from]?.id === id) {
      // Older saves used timestamps. Assign those queued retries a question gap on restore.
      const gap = countValue(retry.gap, 4) || randomRetryGap(mode);
      session.retries[id] = { from: retry.from, gap };
    }
  }
  if (['exam', 'timed'].includes(session.mode) && !session.deadline) return null;
  if (session.mode === 'ranked') {
    session.rankedSessionId = typeof value.rankedSessionId === 'string' ? value.rankedSessionId : null;
    session.rankedCategory = typeof value.rankedCategory === 'string' ? value.rankedCategory : '';
    session.rankedVersion = typeof value.rankedVersion === 'string' ? value.rankedVersion : '';
    session.startedAtMs = countValue(value.startedAtMs) || Date.now();
    if (!session.rankedSessionId) return null;
  }
  if (!session.deck.length && !session.cards.length) return null;
  return session;
}

function normalizeAttempts(value) {
  if (!Array.isArray(value)) return [];
  return value.filter(item => isObject(item) && isId(item.id) && countValue(item.at)
    && Object.hasOwn(modeNames, item.mode) && isResult(item.result)).map(item => ({
    id: item.id, at: item.at, mode: item.mode, result: item.result,
    confidence: countValue(item.confidence, 3) || null,
    selections: normalizeSelection(item.selections, questions.get(item.id) || {options:[]}),
    elapsed: item.result === 'correct' ? countValue(item.elapsed) : 0, gap: countValue(item.gap),
    delayed: item.delayed === true,
    credit: ['recognition', 'recall'].includes(item.credit) ? item.credit : null,
  }));
}

function normalizeState(data = {}) {
  return {
    records: normalizeRecords(data?.records, data?.version !== 2),
    attempts: normalizeAttempts(data?.attempts),
    session: normalizeSession(data?.session),
    settings: normalizeSettings(data?.settings),
  };
}

let storageAvailable = true;
let savedText;
let savedData;

byId('quiz-select').value = quiz.id;
rememberPractice();
if (/^(https?:\/\/|\/(?!\/))/i.test(quiz.source || '')) byId('exhibit-source').href = quiz.source;
else byId('exhibit-source').removeAttribute('href');
byId('quiz-title-display').textContent = quiz.title;
const topicSel = byId('topic');
topicSel.replaceChildren(new Option('All topics', 'all'), ...quiz.topics.map(([value, name]) => new Option(value + ' · ' + name, value)));

try {
  savedText = localStorage.getItem(storageKey);
  savedData = JSON.parse(savedText);
} catch {
  savedData = null;
}
const restored = normalizeState(savedData);
let { records, attempts, session } = restored;
let picked = null;
let dragging = null;
let matchObserver;
let redrawMatch;
let historyLimit = 25;
let pendingImport = null;
let lastStatsUpdate = 0;
let supabaseClient = null;
let authUser = null;
let rankedMeta = { categories: [], bests: [], leaderboard: [] };
let rankedSessionId = null;
let rankedVersion = '';
let rankedCategory = '';
let rankedStartMs = 0;
const rankedStoreKey = 'ccna-recall-lab-ranked-session-v1';

function readSettings() {
  return Object.fromEntries(settingsFields.map(id => {
    const field = byId(id);
    return [id, field.type === 'checkbox' ? field.checked : field.value];
  }));
}

function restoreSettings(settings) {
  for (const id of settingsFields) {
    const field = byId(id);
    if (field.type === 'checkbox') field.checked = settings[id];
    else field.value = settings[id];
  }
}

function snapshot() {
  const sess = (session && session.mode !== 'ranked') ? { ...session, cards: session.cards.map(card => card.result === 'wrong' || card.result === 'skipped' && session.submitted ? { ...card, elapsed: 0, previousElapsed: 0 } : card) } : null;
  return { app: backupId, version: 2, records, attempts, session: sess, settings: readSettings() };
}

function save({ replace = false } = {}) {
  if (session?.mode === 'ranked' && !replace) { persistRankedLocal(); return; }
  if (!storageAvailable && !replace) return;
  try {
    if (!replace && localStorage.getItem(storageKey) !== savedText) {
      storageAvailable = false;
      byId('storage-status').textContent = 'Progress changed in another tab. Export this tab’s progress before reloading.';
      return;
    }
    const next = JSON.stringify(snapshot());
    localStorage.setItem(storageKey, next);
    savedText = next;
    storageAvailable = true;
    byId('storage-status').textContent = 'Progress is saved in this browser.';
  } catch {
    storageAvailable = false;
    byId('storage-status').textContent = 'Browser storage is unavailable. Export progress before closing this tab.';
  }
}

function current() {
  return session?.cards[session.position];
}
function qFor(card) {
  if (!card) return null;
  let q = null;
  if (session?.questionMap && session.questionMap.has(card.id)) q = session.questionMap.get(card.id);
  else q = questions.get(card.id);
  if (!q) return null;
  // Attach public bank metadata stripped from ranked answer payloads. The bank is
  // public, so this is safe; server grading remains authoritative.
  if (q.correct === undefined || q.explanation === undefined) {
    const local = localQuestionByKey(q.key || q.id);
    if (local) {
      const merged = { ...local };
      for (const [key, value] of Object.entries(q)) if (value !== undefined) merged[key] = value;
      q = merged;
    }
    if (q.correct === undefined) q.correct = [];
    if (q.explanation === undefined) q.explanation = '';
  }
  return q;
}

function isExamMode(mode = session?.mode) {
  return ['exam', 'timed', 'ranked'].includes(mode);
}

function isRankedMode(mode = session?.mode) {
  return mode === 'ranked';
}

function rankedCategoryOptions() {
  const opts = [{ value: 'all', label: 'Complete exam (all modules)' }];
  for (const q of quizzes) opts.push({ value: q.id, label: q.range + ' · ' + q.title });
  const seen = new Set();
  for (const q of quizzes) {
    for (const [id, name] of q.topics) {
      const value = 'module-' + id;
      if (seen.has(value)) continue;
      seen.add(value);
      opts.push({ value, label: 'Module ' + id + ' · ' + name });
    }
  }
  return opts;
}

function getRankedCategory() {
  const select = byId('ranked-category');
  const value = select?.value || 'all';
  return isRankableCategory(value) ? value : 'all';
}

function rankedBoardLabel(board) {
  return rankedCategoryOptions().find(o => o.value === board)?.label || board;
}

function loadRankedLocal() {
  try {
    const raw = localStorage.getItem(rankedStoreKey);
    if (!raw) return null;
    const data = JSON.parse(raw);
    if (!data || typeof data !== 'object') return null;
    if (typeof data.sessionId !== 'string' || typeof data.category !== 'string') return null;
    if (!Array.isArray(data.questions) || !data.questions.length) return null;
    return data;
  } catch { return null; }
}

function saveRankedLocal(data) {
  try {
    if (data) localStorage.setItem(rankedStoreKey, JSON.stringify(data));
    else localStorage.removeItem(rankedStoreKey);
  } catch {}
}

function isExamOpen() {
  return isExamMode() && !session.submitted;
}

async function initAuth() {
  if (!isSupabaseConfigured()) return;
  supabaseClient = getSupabase();
  try {
    const { data } = await supabaseClient.auth.getSession();
    authUser = data?.session?.user ?? null;
    supabaseClient.auth.onAuthStateChange((_event, sessionAuth) => {
      authUser = sessionAuth?.user ?? null;
      setTimeout(() => { updateAccountUi(); refreshRankedInfo(); }, 0);
    });
  } catch (error) { console.warn('Authentication unavailable', error); }
  await updateAccountUi();
}

async function updateAccountUi() {
  const label = byId('account-pill');
  const avatar = _byId('ra-account-avatar');
  const profileLink = _byId('ra-menu-profile');
  const signout = _byId('ra-menu-signout');
  const user = authUser;
  if (!label) return;
  label.textContent = user ? 'Account' : 'Sign in';
  if (signout) signout.hidden = !user;
  if (profileLink) profileLink.href = '/account/?next=' + encodeURIComponent(location.pathname + location.search);
  if (avatar) avatar.replaceChildren();
  if (!user) return;
  try {
    const {data:p,error} = await supabaseClient.from('profiles').select('username,accent,avatar_image').eq('id',user.id).maybeSingle();
    if (error || authUser?.id !== user.id || !p) return;
    label.textContent = p.username;
    if (profileLink) profileLink.href = '/profile/?user=' + encodeURIComponent(p.username);
    if (avatar) {
      avatar.style.borderColor = p.accent;
      if (p.avatar_image) {
        const img = document.createElement('img');
        img.alt = '';
        img.src = supabaseClient.storage.from('profile-images').getPublicUrl(user.id + '/avatar.webp').data.publicUrl;
        img.style.cssText = 'width:100%;height:100%;object-fit:cover;border-radius:50%';
        avatar.append(img);
      } else avatar.textContent = p.username.slice(0,1).toUpperCase();
    }
  } catch (error) { console.warn('Profile unavailable', error); }
}

const accountButton = _byId('ra-account-btn');
const accountMenu = _byId('ra-account-menu');
function closeAccountMenu() {
  if (accountMenu) accountMenu.hidden = true;
  accountButton?.setAttribute('aria-expanded','false');
}
accountButton?.addEventListener('click', () => {
  if (!authUser) { location.href = '/account/?next=' + encodeURIComponent(location.pathname + location.search); return; }
  if (!accountMenu) return;
  accountMenu.hidden = !accountMenu.hidden;
  accountButton.setAttribute('aria-expanded', String(!accountMenu.hidden));
});
document.addEventListener('click', event => { if (!_byId('ra-account')?.contains(event.target)) closeAccountMenu(); });
document.addEventListener('keydown', event => { if (event.key === 'Escape') closeAccountMenu(); });
_byId('ra-menu-signout')?.addEventListener('click', async () => {
  try { await supabaseClient?.auth.signOut(); closeAccountMenu(); } catch (error) { console.warn('Sign out failed', error); }
});

async function refreshRankedInfo() {
  const info = byId('ranked-info');
  if (!info) return;
  const category = getRankedCategory();
  const local = loadRankedLocal();
  const note = byId('ranked-auth-note');
  if (note) note.hidden = Boolean(authUser);
  // Count questions for category from known banks.
  const count = rankedQuestionCount(category);
  const countEl = byId('ranked-count');
  if (countEl) countEl.textContent = count ? String(count) : '–';
  const bestEl = byId('ranked-best');
  const rankEl = byId('ranked-rank');
  if (bestEl) bestEl.textContent = '–';
  if (rankEl) rankEl.textContent = '–';
  const rules = byId('ranked-rules');
  if (rules) rules.textContent = 'All questions required. No feedback until submission. Accuracy ranks first, faster completion breaks ties. Timing is measured on the server.';

  if (!supabaseClient || !authUser) return;
  try {
    const [{ data: bests }, { data: cats }] = await Promise.all([
      supabaseClient.rpc('player_bests', { player: authUser.id }),
      supabaseClient.rpc('leaderboard_categories'),
    ]);
    const best = (bests || []).find(b => b.category === category);
    if (best && bestEl) bestEl.textContent = best.correct + '/' + best.total + ' · ' + (best.elapsed_ms/1000).toFixed(1) + 's';
    // fetch leaderboard position for this category if a version exists
    const versionRow = (cats || []).find(c => c.category === category);
    if (versionRow) {
      const { data: lb } = await supabaseClient.rpc('ranked_leaderboard', { board: category, version: versionRow.bank_version, period: 'all' });
      // find by username - we don't know username here easily; skip exact rank if no match, but show total
      // try to get profile
      const { data: profile } = await supabaseClient.from('profiles').select('username').eq('id', authUser.id).maybeSingle();
      const me = (lb || []).find(r => r.username === profile?.username);
      if (rankEl) rankEl.textContent = me ? '#' + me.rank + ' of ' + (lb||[]).length : ((lb||[]).length ? 'Unranked (' + (lb||[]).length + ')' : 'No entries yet');
    } else {
      if (rankEl) rankEl.textContent = 'No entries yet';
    }
  } catch {}
}

function rankedQuestionCount(category) {
  if (category === 'all') return quizzes.reduce((n,q)=>n+q.bank.length,0);
  const quizMatch = quizzes.find(q => q.id === category);
  if (quizMatch) return quizMatch.bank.length;
  const m = /^module-(\d+)$/.exec(category);
  if (m) {
    const mod = m[1];
    let n = 0;
    for (const q of quizzes) for (const item of q.bank) if (String(item.topic).split('.')[0] === mod) n++;
    return n;
  }
  return 0;
}

function isLocked(card) {
  return isGraded(card) || (card.result === 'skipped' && (isContinuous(session.mode) || session.submitted));
}

function dueAt(record) {
  if (!record?.due) return Infinity;
  const gap = record.level && !record.weak && record.lastExposure ? record.lastExposure + DAY : 0;
  return Math.max(record.due, gap);
}

function isMastered(record, now) {
  return record?.delayedRecalls >= 2 && record.longRecall && !record.weak && now < record.due;
}

function poolFor(settings, now = Date.now()) {
  return bank.filter(question => {
    if (settings.topic !== 'all' && !question.topic.startsWith(settings.topic + '.')) return false;
    const record = records[question.id];
    if (settings.pool === 'due') return Boolean(record?.attempts);
    if (settings.pool === 'missed') return record?.last === 'wrong';
    if (settings.pool === 'bookmarked') return record?.bookmarked === true;
    return true;
  });
}

function updateStats(now = Date.now()) {
  lastStatsUpdate = now;
  const all = Object.values(records);
  byId('seen').textContent = all.filter(record => record.attempts).length + ' / ' + bank.length;
  byId('mastered').textContent = all.filter(record => isMastered(record, now)).length;
  byId('due').textContent = all.filter(record => dueAt(record) <= now).length;
  byId('bookmarks').textContent = all.filter(record => record.bookmarked).length;
  const settings = readSettings();
  const ranked = settings.mode === 'ranked';
  const pool = ranked ? [] : poolFor(settings, now);
  const available = pool.length;
  byId('duration-field').hidden = settings.mode !== 'timed';
  const sizeField = byId('size-field');
  if (sizeField) sizeField.hidden = ranked || settings.mode === 'exam';
  byId('size').max = String(available);
  const rankedCatField = byId('ranked-category-field');
  if (rankedCatField) rankedCatField.hidden = !ranked;
  const rankedInfo = byId('ranked-info');
  if (rankedInfo) rankedInfo.hidden = !ranked;
  // disable incompatible controls in ranked
  const poolSel = byId('pool');
  const topicSel = byId('topic');
  const size = byId('size');
  const dur = byId('duration');
  for (const el of [poolSel, topicSel, size, dur]) if (el) el.disabled = ranked;
  byId('shuffle-questions').disabled = ranked;
  byId('shuffle-answers').disabled = ranked;
  byId('pool-count').textContent = ranked ? '' : (available + (available === 1 ? ' question' : ' questions') + ' available');
  byId('mode-hint').textContent = modeHints[settings.mode] || '';
  const submit = byId('round-form').querySelector('[type=submit]');
  if (ranked) {
    submit.disabled = false;
    submit.textContent = loadRankedLocal() ? 'Resume ranked exam' : 'Start ranked exam';
  } else {
    submit.disabled = pool.length === 0 || Number(settings.size) > available;
    submit.textContent = 'Start new round';
  }
}

function shuffle(values) {
  const result = [...values];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

function shuffledIndices(items, shouldShuffle) {
  const indices = items.map((_, index) => index);
  return shouldShuffle ? shuffle(indices) : indices;
}

function newCard(id, retry = false) {
  const question = qFor({id}) || questions.get(id);
  return {
    id, retry,
    optionOrder: shuffledIndices(question.options, session.shuffleAnswers),
    rowOrder: shuffledIndices(question.rows ?? [], session.shuffleAnswers && !question.ordered),
    selections: question.rows ? question.rows.map(() => null) : [],
    result: null, openedAt: 0,
  };
}

function priority(id, mode, now) {
  const record = records[id];
  const due = dueAt(record) <= now;
  if (mode === 'cram') {
    if (record?.weak || record?.last === 'wrong') return 0;
    if (due) return 1;
    if (!record?.attempts) return 2;
    return isMastered(record, now) ? 5 : record.level > 0 ? 4 : 3;
  }
  if (due) return record.weak ? 0 : 1;
  if (!record?.attempts) return 2;
  return 3;
}

async function startRankedRound() {
  if (!supabaseClient) { byId('message').textContent = 'Ranked exams are unavailable right now.'; return; }
  if (!authUser) {
    byId('message').textContent = '';
    const note = byId('ranked-auth-note');
    if (note) { note.hidden = false; note.innerHTML = 'Sign in to start a ranked exam. <a href="/account/?next=' + encodeURIComponent(location.pathname + location.search) + '">Sign in / Register</a>'; }
    return;
  }
  const category = getRankedCategory();
  const local = loadRankedLocal();
  if (local && local.category === category && !local.submitted) {
    // resume existing local session for same category
    restoreRankedLocal(local);
    return;
  }
  if (local && !local.submitted) {
    if (!confirm('You have an unfinished ranked exam in another category. Abandon it and start a new one?')) return;
    try { await supabaseClient.rpc('abandon_ranked', { session_id: local.sessionId }); } catch {}
    saveRankedLocal(null);
  }
  const submit = byId('round-form').querySelector('[type=submit]');
  submit.disabled = true; submit.textContent = 'Starting…';
  try {
    const { data, error } = await supabaseClient.rpc('start_ranked', { board: category });
    if (error) throw error;
    const questionsPayload = data.questions || [];
    const sess = {
      sessionId: data.session,
      version: data.version,
      category,
      questions: questionsPayload,
      answers: {},
      position: 0,
      startedAtMs: Date.now(), // local display only; server is authoritative
      submitted: false,
      result: null,
    };
    saveRankedLocal(sess);
    restoreRankedLocal(sess);
  } catch (e) {
    byId('message').textContent = (e?.message || 'Could not start ranked exam.') + (String(e?.message||'').toLowerCase().includes('profile') ? ' Open Account to create your profile.' : '');
  } finally {
    submit.disabled = false;
    updateStats();
  }
}

function restoreRankedLocal(local) {
  rankedSessionId = local.sessionId;
  rankedVersion = local.version || '';
  rankedCategory = local.category || 'all';
  rankedStartMs = local.startedAtMs || Date.now();
  const submitted = local.submitted === true || Boolean(local.result);
  // Build question map keyed by server key (string) but we also support numeric ids.
  const qMap = new Map();
  const cards = [];
  for (const q of (local.questions || [])) {
    // normalize to renderer shape
    const normalized = {
      id: q.key || q.id, key: q.key || q.id, prompt: q.prompt, options: q.options || [], rows: q.rows || undefined,
      ordered: q.ordered === true, exhibit: q.exhibit || '', image: q.image || null,
      activity: q.activity || null, topic: q.topic || '', group: q.group || '', correct: q.correct || localQuestionByKey(q.key || q.id)?.correct || undefined,
    };
    qMap.set(normalized.key, normalized);
    const saved = local.answers?.[normalized.key];
    const card = {
      id: normalized.key,
      optionOrder: (q.options || []).map((_, i) => i),
      rowOrder: (q.rows || []).map((_, i) => i),
      selections: saved ? normalizeSelection(saved, normalized) : (normalized.rows ? normalized.rows.map(() => null) : []),
      result: null, openedAt: submitted ? 0 : countValue(local.questionTiming?.[normalized.key]?.openedAt), elapsed: countValue(local.questionTiming?.[normalized.key]?.elapsed), previousElapsed: 0,
    };
    if (submitted && normalized.correct) card.result = normalized.correct.length === card.selections.length && normalized.correct.every((index, row) => normalized.rows ? card.selections[row] === index : card.selections.includes(index)) ? 'correct' : 'wrong';
    cards.push(card);
  }
  session = {
    mode: 'ranked', deck: cards.map(c => c.id), grid: false, shuffleAnswers: false,
    cards, position: Math.min(local.position || 0, Math.max(0, cards.length - 1)), retries: {}, finished: submitted, closed: false,
    deadline: 0, submitted, timedOut: false,
    rankedSessionId: local.sessionId, rankedCategory: local.category, rankedVersion: local.version || '', startedAtMs: local.startedAtMs || Date.now(),
    rankedResult: local.result || null,
    questionMap: qMap,
  };
  layoutOverride = null;
  renderRound(true);
}

function persistRankedLocal() {
  if (!session || session.mode !== 'ranked') return;
  const answers = {};
  for (const card of session.cards) {
    answers[card.id] = [...card.selections];
  }
  saveRankedLocal({
    sessionId: session.rankedSessionId,
    version: session.rankedVersion,
    category: session.rankedCategory,
    questions: (session.deck || []).map(id => {
      const q = session.questionMap.get(id);
      // store without correct
      const { correct, ...rest } = q || {};
      return rest;
    }),
    answers,
    questionTiming: Object.fromEntries(session.cards.map(card => [card.id, { elapsed: card.elapsed, openedAt: card.openedAt }])),
    position: session.position,
    startedAtMs: session.startedAtMs,
    submitted: session.submitted,
    result: session.rankedResult || null,
  });
}

function startRound(settings, retryIds) {
  if (settings.mode === 'ranked') { startRankedRound(); return; }
  // leaving ranked mode clears nothing server-side; local ranked session remains resumable
  const now = Date.now();
  let ids = retryIds ? [...new Set(retryIds)] : poolFor(settings, now).map(question => question.id);
  if (!ids.length) return;
  if (settings['shuffle-questions']) ids = shuffle(ids);
  if (isContinuous(settings.mode)) ids.sort((a, b) => priority(a, settings.mode, now) - priority(b, settings.mode, now));
  else if (settings.pool === 'due' && settings.mode !== 'exam' && !retryIds) ids.sort((a, b) => dueAt(records[a]) - dueAt(records[b]));
  if (Number(settings.size) && !retryIds) ids = ids.slice(0, Number(settings.size));
  layoutOverride = null;
  session = {
    mode: settings.mode, deck: ids, grid: settings.grid, shuffleAnswers: settings['shuffle-answers'],
    cards: [], position: 0, retries: {}, finished: false, closed: false,
    startedAtMs: now,
    deadline: settings.mode === 'timed' ? now + Number(settings.duration) * MINUTE : settings.mode === 'exam' ? now + ids.length * MINUTE : 0, submitted: false, timedOut: false,
  };
  if (isContinuous(settings.mode)) advanceAdaptive(now);
  else {
    session.cards = ids.map(id => newCard(id));
    renderRound(true);
  }
}

function randomRetryGap(mode) {
  return (mode === 'cram' ? 1 : 2) + Math.floor(Math.random() * 3);
}

function queueRetry(card) {
  if (!isContinuous(session.mode)) return;
  session.retries[card.id] = { from: session.position, gap: randomRetryGap(session.mode) };
}

function nextAdaptive(now) {
  const retries = Object.entries(session.retries)
    .map(([id, retry]) => ({ id: Number(id), ...retry }))
    .sort((a, b) => a.from - b.from);
  const ready = retries.find(({ id, from, gap }) => {
    const intervening = new Set(session.cards.slice(from + 1)
      .filter(card => card.id !== id && card.result).map(card => card.id));
    return intervening.size >= gap;
  });
  if (ready) return { id: ready.id, retry: true };

  const previousIds = new Set(session.cards.map(card => card.id));
  const previousConcept = conceptFor.get(session.cards.at(-1)?.id);
  const candidates = session.deck.filter(id => !previousIds.has(id));
  candidates.sort((a, b) => priority(a, session.mode, now) - priority(b, session.mode, now)
    || Number(conceptFor.get(a) === previousConcept) - Number(conceptFor.get(b) === previousConcept)
    || (dueAt(records[a]) === dueAt(records[b]) ? 0 : dueAt(records[a]) - dueAt(records[b])));
  if (candidates.length) return { id: candidates[0], retry: false };
  return retries.length ? { id: retries[0].id, retry: true } : null;
}

function advanceAdaptive(now = Date.now()) {
  const next = nextAdaptive(now);
  if (next) {
    delete session.retries[next.id];
    session.position = session.cards.push(newCard(next.id, next.retry)) - 1;
    renderRound(true);
  } else {
    finishRound();
  }
}

function goTo(position) {
  if (!session || position < 0 || position >= session.cards.length) return;
  pauseQuestionClock();
  session.position = position;
  session.finished = false;
  renderRound(true);
}

function pauseQuestionClock() {
  const card = current();
  if (card?.openedAt && !isGraded(card)) {
    card.elapsed = (card.elapsed || 0) + Math.max(0, Date.now() - card.openedAt);
    card.openedAt = 0;
  }
}

function finishRound() {
  if (!session) return;
  session.finished = session.closed = true;
  renderRound(true);
}

function next() {
  if (session.position + 1 < session.cards.length) goTo(session.position + 1);
  else if (isExamOpen()) offerExamSubmission();
  else if (isContinuous(session.mode) && !session.closed) advanceAdaptive();
  else finishRound();
}

function make(tag, className, label) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (label !== undefined) element.textContent = label;
  return element;
}

function makeButton(className, label, handler) {
  const button = make('button', className, label);
  button.type = 'button';
  button.addEventListener('click', handler);
  return button;
}
function timeLabel(at) {
  return new Date(at).toLocaleString();
}

function remainingLabel(ms) {
  const seconds = Math.max(0, Math.ceil(ms / 1000));
  return Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0');
}

function completeSelection(card) {
  const question = qFor(card);
  return Boolean(question && (question.rows ? card.selections.length === question.rows.length && card.selections.every(index => index !== null) : question.correct?.length > 0 && card.selections.length === question.correct.length));
}

function correctSelection(card) {
  const question = qFor(card);
  if (!completeSelection(card)) return false;
  return question.rows ? question.correct.every((index, row) => card.selections[row] === index)
    : question.correct.every(index => card.selections.includes(index)) && card.selections.length === (question.correct || []).length;
}

function resultRetryIds() {
  const weak = new Map();
  for (const card of session.cards) {
    weak.set(card.id, card.result !== 'correct');
  }
  return [...weak].filter(([, retry]) => retry).map(([id]) => id);
}

function updateRoundCounts() {
  const { cards, deck, mode } = session;
  const graded = cards.filter(isGraded).length;
  const planned = deck.length;
  byId('progress').max = planned || 1;
  byId('progress').setAttribute('aria-label', isExamOpen() ? 'Exam questions answered'
    : isContinuous(mode) ? 'Distinct questions reviewed' : 'Questions checked in this round');
  if (isExamOpen()) {
    const answered = cards.filter(completeSelection).length;
    byId('round-score').textContent = '· ' + answered + ' answered';
    byId('progress').value = answered;
  } else if (isContinuous(mode)) {
    byId('round-score').textContent = '· ' + graded + (graded === 1 ? ' attempt' : ' attempts');
    const seen = new Set(cards.filter(card => card.result).map(card => card.id));
    byId('progress').value = seen.size;
  } else {
    byId('round-score').textContent = '· ' + graded + ' graded';
    byId('progress').value = graded;
  }
  document.getElementById('ra-progress-label-left').textContent = String(byId('progress').value);
  document.getElementById('ra-progress-label-right').textContent = '/ ' + planned;
}

function questionTimingSummary(cards) {
  const times = cards.filter(card => completeSelection(card) && Number.isFinite(card.elapsed) && card.elapsed > 0).map(card => card.elapsed);
  return times.length ? { shortest: Math.min(...times), longest: Math.max(...times) } : null;
}

function timingParts(timing) {
  return timing?.shortest > 0 && timing?.longest > 0
    ? ['Shortest: ' + formatDuration(timing.shortest), 'Longest: ' + formatDuration(timing.longest)]
    : [];
}

function showResults() {
  const { cards, deck, mode, timedOut } = session;
  const correct = cards.filter(card => card.result === 'correct').length;
  const wrong = cards.filter(card => card.result === 'wrong').length;
  const unfinished = cards.length - correct - wrong;
  const isExam = isExamMode(mode);
  if (mode === 'ranked') {
    renderRankedResults();
    return;
  }
  byId('result-heading').textContent = isExam ? (timedOut ? 'Time is up' : 'Exam results') : 'Round complete';
  byId('result-summary').textContent = isExam
    ? correct + ' / ' + cards.length + ' correct (' + Math.round(correct / cards.length * 100) + '%) · '
      + wrong + ' missed · ' + unfinished + ' unanswered'
    : cards.length
      ? correct + ' correct · ' + wrong + ' missed · ' + unfinished + ' skipped or unanswered'
      : 'No questions in this pool.';
  if (mode === 'timed') {
    const parts = [];
    if (session.startedAtMs && session.finishedAtMs >= session.startedAtMs) {
      const elapsed = session.finishedAtMs - session.startedAtMs;
      parts.push(formatDuration(elapsed) + ' total');
      if (correct + wrong) parts.push(formatAvgTime(elapsed, correct + wrong));
    }
    parts.push(...timingParts(session.resultTiming));
    if (parts.length) byId('result-summary').textContent += ' · ' + parts.join(' · ');
  }
  const upcoming = Math.min(...deck.map(id => dueAt(records[id])).filter(time => time > Date.now()));
  const nextMessage = byId('result-next');
  nextMessage.hidden = isExam || !Number.isFinite(upcoming);
  if (!nextMessage.hidden) nextMessage.textContent = 'Recommended review (practice anytime) ' + timeLabel(upcoming);
  byId('retry').hidden = !resultRetryIds().length;
  byId('retry').textContent = 'Retry missed questions';
  byId('review').hidden = cards.length === 0;
}

function localQuestionByKey(key) {
  // key format: "<quiz-id>:<question-id>"
  const m = /^(.+):(\d+)$/.exec(String(key));
  if (!m) return null;
  const quizObj = quizzes.find(q => q.id === m[1]);
  if (!quizObj) return null;
  const id = m[2];
  return quizObj.bank.find(q => String(q.id) === id) || null;
}

function rankedCorrectForCard(card) {
  const local = localQuestionByKey(card.id);
  const question = local || session.questionMap?.get(card.id);
  if (!question) return false;
  // use local correct if available
  const correct = local?.correct ?? question.correct;
  if (!correct) return false;
  if (question.rows || local?.rows) {
    return correct.every((index, row) => card.selections[row] === index);
  }
  return correct.every(index => card.selections.includes(index)) && card.selections.length === correct.length;
}

function rankedAchievements(snapshot) {
  const attempts = Number(snapshot?.stats?.attempts) || 0;
  const bests = Array.isArray(snapshot?.bests) ? snapshot.bests : [];
  const result = [];
  if (attempts >= 1) result.push('First ranked exam');
  if (attempts >= 10) result.push('Ten ranked exams');
  if (attempts >= 50) result.push('Fifty ranked exams');
  if (bests.some(best => best.correct === best.total)) result.push('Perfect score');
  if (bests.some(best => best.category === 'all' && best.correct === best.total)) result.push('Complete exam mastery');
  return result;
}

function renderRankedResults() {
  const r = session.rankedResult || {};
  const cards = session.cards;
  // All headline numbers come from the validated server result.
  const correctCount = Number(r.correct) || 0;
  const total = Number(r.total) || cards.length;
  const elapsedMs = Number(r.elapsed_ms) || 0;
  byId('result-heading').textContent = 'Ranked exam complete';
  const parts = [];
  parts.push(correctCount + ' / ' + total + ' correct (' + formatAccuracy(correctCount, total) + ')');
  if (elapsedMs) {
    parts.push(formatDuration(elapsedMs) + ' total');
    parts.push(formatAvgTime(elapsedMs, total));
  }
  parts.push(...timingParts(r.questionTiming));
  byId('result-summary').textContent = parts.join(' · ');

  const next = byId('result-next');
  next.hidden = false;
  const lines = [];
  if (r?.before?.best) {
    const b = r.before.best;
    lines.push('Previous best: ' + b.correct + '/' + b.total + ' in ' + formatDuration(b.elapsed_ms) + '.');
  } else {
    lines.push('This is your first recorded result for this category/version.');
  }
  if (r?.after?.rank) {
    lines.push('Leaderboard: #' + r.after.rank + ' of ' + r.after.totalPlayers + (r.before?.rank ? ' (was #' + r.before.rank + ')' : '') + '.');
  }
  if (r?.after?.best) {
    const b = r.after.best;
    const isPb = !r.before?.best || b.correct > r.before.best.correct || (b.correct === r.before.best.correct && b.elapsed_ms <= r.before.best.elapsed_ms);
    if (isPb) lines.push('Personal best updated.');
  }
  const beforeAchievements = rankedAchievements(r?.before);
  const afterAchievements = rankedAchievements(r?.after);
  const unlocked = afterAchievements.filter(name => !beforeAchievements.includes(name));
  if (unlocked.length) lines.push('Newly unlocked: ' + unlocked.join(', ') + '.');
  lines.push('Category: ' + rankedBoardLabel(session.rankedCategory || 'all') + '.');
  next.textContent = lines.join(' ');

  // render breakdown + review into results area
  const results = byId('results');
  // clean previous ranked extras
  results.querySelectorAll('.ranked-breakdown, .ranked-actions-extra').forEach(n=>n.remove());
  const breakdown = document.createElement('div');
  breakdown.className = 'ranked-breakdown';
  breakdown.append(Object.assign(document.createElement('h3'), { textContent: 'Module breakdown' }));
  const list = document.createElement('div'); list.className = 'ranked-breakdown-list';
  const modules = Array.isArray(r.modules) ? r.modules : [];
  if (!modules.length) {
    list.append(Object.assign(document.createElement('p'), { className: 'muted', textContent: 'Breakdown is unavailable for this result.' }));
  }
  for (const m of modules) {
    const row = document.createElement('div'); row.className = 'ranked-breakdown-row';
    const cat = resolveCategory('module-' + m.module);
    const label = Object.assign(document.createElement('span'), { textContent: cat.label + (cat.title ? ' · ' + cat.title : '') });
    const val = Object.assign(document.createElement('span'), { textContent: m.correct + '/' + m.total + ' (' + formatAccuracy(m.correct, m.total) + ')' });
    const bar = document.createElement('div'); bar.className = 'ranked-bar';
    const fill = document.createElement('span'); fill.style.width = (m.correct/m.total*100)+'%'; bar.append(fill);
    row.append(label, bar, val); list.append(row);
  }
  breakdown.append(list);
  results.append(breakdown);

  const actions = document.createElement('div');
  actions.className = 'action-group ranked-actions-extra';
  const retry = document.createElement('button'); retry.type='button'; retry.className='primary'; retry.textContent='Retry ranked exam';
  retry.onclick = async () => { saveRankedLocal(null); session=null; byId('mode').value='ranked'; updateStats(); await startRankedRound(); };
  const lb = document.createElement('a'); lb.className='button-link'; lb.href='/cisco/leaderboard/?category=' + encodeURIComponent(session.rankedCategory||'all'); lb.textContent='View leaderboard';
  const practice = document.createElement('a'); practice.className='button-link'; practice.href='/cisco/study/'; practice.textContent='Back to practice';
  actions.append(retry, lb, practice);
  results.append(actions);

  byId('retry').hidden = true;
  byId('review').hidden = cards.length === 0;
}

function renderRound(focus = false) {
  const showCard = Boolean(current() && !session.finished);
  byId('card').hidden = !showCard;
  byId('results').hidden = showCard;
  byId('bookmark').hidden = !showCard || session?.mode === 'ranked';
  byId('jump-open').disabled = !session?.cards.length;
  byId('timer').hidden = !isExamOpen();
  const ranked = session?.mode === 'ranked';
  byId('stop').hidden = !(isExamOpen() || (isContinuous(session?.mode) && !session.closed && !session.finished));
  byId('stop').textContent = isExamOpen() ? (ranked ? 'Submit ranked exam' : 'Submit exam') : 'End study';
  const topAbandon = byId('exam-abandon-top');
  if (topAbandon) topAbandon.hidden = !(ranked && isExamOpen());
  const abandonDialog = byId('exam-abandon');
  if (abandonDialog) abandonDialog.hidden = !ranked;
  picked = null;
  dragging = null;
  byId('message').textContent = '';

  if (!session) {
    byId('position').textContent = '';
    byId('round-score').textContent = '';
    byId('progress').value = 0;
    document.getElementById('ra-progress-label-left').textContent = '0';
    document.getElementById('ra-progress-label-right').textContent = '/ 0';
    byId('result-heading').textContent = 'Choose a question pool';
    byId('result-summary').textContent = 'Start a round when questions are available.';
    byId('result-next').hidden = byId('retry').hidden = byId('review').hidden = true;
  } else {
    const label = modeNames[session.mode];
    const questionNumber = session.position + 1;
    byId('position').textContent = !showCard ? label
      : isContinuous(session.mode) ? label + ' · Card ' + questionNumber
      : label + ' · Question ' + questionNumber + ' of ' + session.cards.length;
    updateRoundCounts();
    if (isExamOpen()) updateExamClock();
    if (!showCard) {
      showResults();
    } else {
      const card = current();
      const question = qFor(card);
      if (!isGraded(card) && !session.submitted) card.openedAt ||= Date.now();
      const sourceLabel = session.mode === 'ranked' ? 'Question' : ('Source #' + question.id);
      byId('source-number').textContent = sourceLabel;
      const concept = session.mode === 'ranked' ? rankedBoardLabel(session.rankedCategory || 'all') : (conceptFor.get(question.id) || '');
      byId('source-topic').textContent = (concept ? concept + ' · ' : '') + (question.topic || '') + (card.retry ? ' · Retry' : '');
      byId('prompt').textContent = question.prompt;
      byId('exhibit').hidden = !question.image;
      byId('exhibit-pending').hidden = !question.exhibit || !!question.image;
      const activity = question.activity;
      const packetTracer = byId('packet-tracer');
      packetTracer.hidden = !activity?.href || isExamOpen();
      const activityLink = packetTracer.querySelector('a');
      if (activity?.href && /^(https?:\/\/|\/(?!\/))/i.test(activity.href)) activityLink.href = activity.href;
      else activityLink.removeAttribute('href');
      const labContext = byId('lab-context');
      labContext.hidden = !activity?.output;
      labContext.open = false;
      labContext.querySelector('pre').textContent = activity?.output ?? '';
      byId('question-context').hidden = !question.image && !question.exhibit && packetTracer.hidden && labContext.hidden;
      byId('question-body').classList.toggle('with-context', !byId('question-context').hidden);
      const img = byId('exhibit-img');
      if (question.image && /^(https?:\/\/|\/(?!\/)|data:image\/)/i.test(question.image)) {
        img.src = question.image;
        img.alt = question.exhibit || '';
      } else {
        img.removeAttribute('src');
        img.alt = '';
      }
      updateBookmark();
      renderAnswerArea();
    }
  }
  applyQuizLayout(focus);
  if (focus) byId('quiz-stage').scrollTop = 0;
  if (focus) byId(showCard ? 'prompt' : 'result-heading').focus({ preventScroll: showCard && preferences.fit });
  updateStats();
  save();
}

function updateBookmark() {
  const bookmarked = records[current().id]?.bookmarked === true;
  byId('bookmark').setAttribute('aria-pressed', String(bookmarked));
  byId('bookmark-icon').textContent = bookmarked ? '★' : '☆';
}

function renderAnswerArea(focusKey) {
  const card = current();
  const question = qFor(card);
  const exam = isExamOpen();
  const showKey = isGraded(card) || session.submitted;
  const locked = isLocked(card);
  const area = byId('answers');
  matchObserver?.disconnect();
  redrawMatch = null;
  area.replaceChildren();
  area.className = 'ra-answers';
  if (question.rows) {
    byId('instruction').textContent = showKey ? 'Review the pairs below.'
      : allowsRepeatedMatches(question) ? 'Choices can be reused. Drag a choice to a prompt, or select a choice and then its prompt.' : 'Drag a choice to a prompt, or select a choice and then its prompt.';
    renderMatching(area, question, card, showKey, locked);
  } else {
    const count = question.correct.length || question.options.length;
    byId('instruction').textContent = count === 1 ? 'Select one answer.' : 'Select ' + count + ' answers.';
    area.classList.toggle('grid-cols-2', session.grid);
    card.optionOrder.forEach((index, position) => {
      const option = makeButton('ra-answer', undefined, () => {
        if (!locked && !checkExamExpired()) chooseOption(index, 'option-' + position);
      });
      option.dataset.focus = 'option-' + position;
      option.setAttribute('aria-pressed', String(card.selections.includes(index)));
      option.setAttribute('aria-disabled', String(locked));
      appendShortcut(option, 'option-' + position, !locked);
      option.append(make('span', '', question.options[index]));
      if (showKey && question.correct.includes(index)) {
        option.classList.add('good');
        option.append(make('span', 'ra-verdict', 'Correct answer'));
      } else if (showKey && card.selections.includes(index)) {
        option.classList.add('bad');
        option.append(make('span', 'ra-verdict', 'Selected'));
      }
      area.append(option);
    });
  }

  if (showKey) renderFeedback(question, card);
  else byId('ra-feedback').hidden = true;
  byId('previous').disabled = session.position === 0;
  byId('skip').hidden = locked;
  byId('skip').textContent = exam ? 'Leave unanswered' : 'Skip';
  const primary = byId('primary');
  const last = session.position === session.cards.length - 1;
  primary.textContent = exam ? (last ? 'Review submission' : 'Save and next')
    : locked ? (last && (!isContinuous(session.mode) || session.closed) ? 'See results' : 'Next question →')
    : 'Check answer';
  updateFitScale();
  if (focusKey) area.querySelector('[data-focus="' + focusKey + '"]')?.focus({ preventScroll: preferences.fit });
}

function chooseOption(index, focusKey) {
  const card = current();
  const question = qFor(card);
  byId('message').textContent = '';
  if (card.selections.includes(index)) card.selections = card.selections.filter(value => value !== index);
  else if (question.correct.length === 1) card.selections = [index];
  else if (card.selections.length < (question.correct.length || question.options.length)) card.selections.push(index);
  else {
    byId('message').textContent = 'Clear one of your selections before choosing another.';
    return;
  }
  if (isExamOpen()) card.result = null;
  renderAnswerArea(focusKey);
  if (isExamOpen()) updateRoundCounts();
  if (session?.mode === 'ranked') persistRankedLocal(); else save();
}

function selectMatch(index, focusKey) {
  picked = picked === index ? null : index;
  byId('message').textContent = '';
  renderAnswerArea(focusKey);
}

function allowsRepeatedMatches(question) {
  return Boolean(question?.rows && question.rows.length > question.options.length);
}

function setMatch(row, index, focusKey) {
  const card = current();
  if (index !== null && !allowsRepeatedMatches(qFor(card))) {
    const previousRow = card.selections.indexOf(index);
    if (previousRow >= 0) card.selections[previousRow] = null;
  }
  card.selections[row] = index;
  if (isExamOpen()) card.result = null;
  picked = null;
  byId('message').textContent = '';
  renderAnswerArea(focusKey);
  if (isExamOpen()) updateRoundCounts();
  if (session?.mode === 'ranked') persistRankedLocal(); else save();
}
function renderMatching(area, question, card, showKey, locked) {
  const match = make('div', 'ra-match');
  const rows = make('div', 'ra-match-column');
  const options = make('div', 'ra-match-column');
  const rowButtons = [];
  const choiceButtons = [];
  rows.append(make('h3', '', 'Prompts'));
  options.append(make('h3', '', 'Choices'));
  card.rowOrder.forEach((row, position) => {
    const key = 'row-' + position;
    const slot = makeButton('ra-match-slot', undefined, () => {
      if (!locked && !checkExamExpired()) setMatch(row, picked, key);
    });
    slot.dataset.focus = key;
    slot.setAttribute('aria-disabled', String(locked));
    appendShortcut(slot, key, !locked);
    const label = make('span');
    const selection = card.selections[row];
    label.append(make('strong', '', question.rows[row]));
    const selectedText = selection === null ? 'Drop or place a choice' : question.options[selection];
    label.append(make('small', '', selectedText));
    slot.append(label);
    if (showKey) {
      const correct = selection === question.correct[row];
      slot.classList.add(correct ? 'good' : 'bad');
      label.append(make('small', '', correct ? 'Correct' : 'Correct answer · ' + question.options[question.correct[row]]));
    } else if (!locked) {
      slot.addEventListener('dragover', event => {
        if (dragging === null) return;
        event.preventDefault();
        slot.classList.add('drag-over');
        event.dataTransfer.dropEffect = 'move';
      });
      slot.addEventListener('dragleave', () => slot.classList.remove('drag-over'));
      slot.addEventListener('drop', event => {
        if (dragging === null || checkExamExpired()) return;
        event.preventDefault();
        setMatch(row, dragging, key);
        dragging = null;
      });
    }
    rowButtons[row] = slot;
    rows.append(slot);
  });
  card.optionOrder.forEach((index, position) => {
    const key = 'option-' + position;
    const choice = makeButton('ra-match-option', undefined, () => {
      if (!locked && !checkExamExpired()) selectMatch(index, key);
    });
    choice.dataset.focus = key;
    choice.setAttribute('aria-pressed', String(index === picked));
    choice.setAttribute('aria-disabled', String(locked));
    const placements = card.rowOrder.flatMap((row, position) => card.selections[row] === index ? [position] : []);
    appendShortcut(choice, key, !locked);
    choice.append(make('span', '', question.options[index]));
    if (placements.length) {
      const labels = placements.map(position => shortcutText('row-' + position) || String(position + 1));
      choice.append(make('span', 'ra-verdict', 'In ' + labels.join(', ')));
    }
    choice.draggable = !locked;
    if (!locked) {
      choice.addEventListener('dragstart', event => {
        dragging = index;
        event.dataTransfer.setData('text/plain', String(index));
        event.dataTransfer.effectAllowed = 'move';
      });
      choice.addEventListener('dragend', () => {
        dragging = null;
        rows.querySelectorAll('.drag-over').forEach(row => row.classList.remove('drag-over'));
      });
    }
    choiceButtons[index] = choice;
    options.append(choice);
  });
  match.append(rows, options);
  area.append(match);
  const pairs = card.rowOrder.flatMap((row, position) => {
    const selection = card.selections[row];
    if (selection === null) return [];
    const color = showKey ? (selection === question.correct[row] ? '--ra-pass' : '--ra-fail') : '--ra-accent';
    return [{ row: rowButtons[row], choice: choiceButtons[selection], position, color }];
  });
  if (pairs.length) drawMatchingConnections(match, pairs);
}

function drawMatchingConnections(match, pairs) {
  const canvas = make('canvas', 'ra-match-connections');
  canvas.setAttribute('aria-hidden', 'true');
  match.append(canvas);
  const context = canvas.getContext('2d');
  if (!context) return;

  function redraw() {
    const board = match.getBoundingClientRect();
    if (!board.width || !board.height) return;
    const scale = window.devicePixelRatio || 1;
    canvas.width = Math.round(board.width * scale);
    canvas.height = Math.round(board.height * scale);
    context.setTransform(canvas.width / board.width, 0, 0, canvas.height / board.height, 0, 0);
    context.lineWidth = 2;
    const colors = getComputedStyle(match);

    for (const { row, choice, position, color } of pairs) {
      const promptBox = row.getBoundingClientRect();
      const choiceBox = choice.getBoundingClientRect();
      const sideBySide = choiceBox.left > promptBox.right;
      const x1 = promptBox.right - board.left + 3;
      const x2 = (sideBySide ? choiceBox.left - 3 : choiceBox.right + 3) - board.left;
      const y1 = promptBox.top + promptBox.height / 2 - board.top;
      const y2 = choiceBox.top + choiceBox.height / 2 - board.top;
      const bend = sideBySide ? (x1 + x2) / 2 : x1 + 9 + position * 4;
      context.strokeStyle = context.fillStyle = colors.getPropertyValue(color).trim();
      context.beginPath();
      context.moveTo(x1, y1);
      if (sideBySide) {
        context.bezierCurveTo(bend, y1, bend, y2, x2, y2);
      } else {
        context.lineTo(bend, y1);
        context.lineTo(bend, y2);
        context.lineTo(x2, y2);
      }
      context.stroke();
      for (const [x, y] of [[x1, y1], [x2, y2]]) {
        context.beginPath();
        context.arc(x, y, 2.5, 0, Math.PI * 2);
        context.fill();
      }
    }
  }

  redrawMatch = redraw;
  redraw();
  matchObserver = new ResizeObserver(redraw);
  matchObserver.observe(match);
}

function renderFeedback(question, card) {
  const feedback = byId('ra-feedback');
  const grade = isGraded(card);
  const title = grade ? (card.result === 'correct' ? 'Correct' : 'Review this question') : 'Answer';
  feedback.replaceChildren(make('h3', '', title));
  feedback.dataset.result = card.result ?? '';
  const list = make('ul');
  question.correct.forEach((index, row) => {
    const answer = question.options[index];
    list.append(make('li', '', question.rows ? question.rows[row] + ' → ' + answer : answer));
  });
  feedback.append(list);
  const showExplanation = preferences.explanation === 'always'
    || (preferences.explanation === 'wrong' && card.result === 'wrong');
  if (showExplanation) feedback.append(make('p', '', question.explanation));
  if (showExplanation && question.note) {
    const note = make('p', 'muted', question.note);
    if (question.noteSource) {
      const source = make('a', '', question.noteSource.label);
      if (/^(https?:\/\/|\/(?!\/))/i.test(question.noteSource.href || '')) source.href = question.noteSource.href;
      source.target = '_blank';
      source.rel = 'noopener noreferrer';
      note.append(' ', source);
    }
    feedback.append(note);
  }
  if (question.solution) {
    const { image, alt } = question.solution;
    feedback.append(makeButton('ra-answer-exhibit', 'View answer exhibit', () => openExhibit(image, alt, 'Answer exhibit')));
  }
  if (grade && !session.submitted) {
    const record = records[card.id];
    const due = dueAt(record);
    if (Number.isFinite(due) && !session.retries[card.id]) {
      feedback.append(make('p', 'muted', 'Next scheduled review ' + timeLabel(due)));
    }
  }
  feedback.hidden = false;
}
function logAttempt(card, result, now = Date.now()) {
  if (session?.mode === 'ranked') {
    card.elapsed = (card.elapsed || 0) + (card.openedAt ? Math.max(0, now - card.openedAt) : 0);
    card.openedAt = 0;
    card.result = result;
    return;
  }
  const record = records[card.id] ??= {};
  const gap = record.lastExposure ? Math.max(0, now - record.lastExposure) : 0;
  const study = session.mode !== 'cram' && !isExamMode(session.mode);
  const delayed = study && record.level > 0 && gap >= DAY && now >= record.due;
  let credit = null;
  if (result !== 'skipped') {
    record.attempts = (record.attempts ?? 0) + 1;
    record.last = result;
    record.lastExposure = Math.max(record.lastExposure ?? 0, now);
    if (result === 'wrong') {
      record.level = record.delayedRecalls = 0;
      record.longRecall = false;
      record.weak = true;
      record.due = now + 10 * MINUTE;
    } else if (study && (!record.level || delayed)) {
      credit = delayed ? 'recall' : 'recognition';
      record.level = Math.min((record.level ?? 0) + 1, intervals.length);
      record.weak = false;
      record.due = now + intervals[record.level - 1];
      if (delayed) {
        record.delayedRecalls = (record.delayedRecalls ?? 0) + 1;
        record.longRecall = record.longRecall || gap >= 7 * DAY;
      }
    } else if (study && record.level > 0 && record.weak) {
      // The retry succeeded. A fresh, delayed attempt still has to confirm it.
      record.due = Math.max(record.due, now + DAY);
    } else if (!record.due) {
      // An exam or cram success gets a review date without advancing retention.
      record.due = now + 10 * MINUTE;
    }
  }
  card.elapsed = (card.elapsed || 0) + (card.openedAt ? Math.max(0, now - card.openedAt) : 0);
  card.openedAt = 0;
  card.previousElapsed = attempts.findLast(item => item.id === card.id && item.result === 'correct' && item.elapsed > 0)?.elapsed ?? 0;
  attempts.push({
    id: card.id, at: now, mode: session.mode, result,
    selections: [...card.selections], elapsed: result === 'correct' ? card.elapsed : 0,
    gap, delayed: Boolean(delayed), credit,
  });
  card.result = result;
}

let timingNoticeTimeout;
function showQuestionTiming(card) {
  const notice = byId('question-timing-notice');
  clearTimeout(timingNoticeTimeout);
  notice.textContent = '';
  delete notice.dataset.speed;
  if (!card.elapsed) return;
  const precision = preferences.timePrecision;
  const unit = 10 ** (3 - precision);
  const ticks = Math.round(card.elapsed / unit);
  const format = value => (value / 10 ** precision).toFixed(precision);
  const parts = [];
  if (preferences.showTime) parts.push(format(ticks) + ' s');
  if (preferences.showSpeed && card.previousElapsed) {
    const delta = ticks - Math.round(card.previousElapsed / unit);
    parts.push(delta < 0 ? format(Math.abs(delta)) + ' s faster' : delta > 0 ? format(delta) + ' s slower' : 'Same time');
    notice.dataset.speed = delta < 0 ? 'faster' : delta > 0 ? 'slower' : 'same';
  }
  notice.textContent = parts.join(' · ');
  timingNoticeTimeout = setTimeout(() => { notice.textContent = ''; delete notice.dataset.speed; }, 3000);
}

function recordAnswer(correct) {
  const card = current();
  if (!card || isLocked(card) || isExamOpen()) return;
  const now = Date.now();
  if (!correct) queueRetry(card);
  logAttempt(card, correct ? 'correct' : 'wrong', now);
  showQuestionTiming(card);
  renderAnswerArea();
  byId('message').textContent = session.retries[card.id] ? 'A retry is queued.' : '';
  updateRoundCounts();
  byId('ra-feedback').focus();
  updateStats(now);
  save();
}

function primaryAction() {
  const card = current();
  if (!card || checkExamExpired()) return;
  if (isLocked(card)) return next();
  const question = qFor(card);
  if (!completeSelection(card)) {
    byId('message').textContent = question.rows ? 'Fill every matching row.'
      : 'Select ' + (question.correct.length === 1 ? 'one answer' : question.correct.length + ' answers') + '.';
    return;
  }
  if (isExamOpen()) {
    pauseQuestionClock();
    card.previousElapsed = attempts.findLast(item => item.id === card.id && item.result === 'correct' && item.elapsed > 0)?.elapsed ?? 0;
    showQuestionTiming(card);
    return next();
  }
  recordAnswer(correctSelection(card));
}

function skip() {
  const card = current();
  if (!card || checkExamExpired() || isLocked(card)) return;
  if (isExamOpen()) {
    card.selections = normalizeSelection([], qFor(card) || questions.get(card.id) || {options:[]});
    card.result = 'skipped';
  } else {
    logAttempt(card, 'skipped');
    queueRetry(card);
  }
  next();
}

function toggleBookmark() {
  const card = current();
  if (!card) return;
  if (session?.mode === 'ranked') { byId('message').textContent = 'Bookmarks are not used in ranked exams.'; return; }
  const record = records[card.id] ??= {};
  record.bookmarked = !record.bookmarked;
  updateBookmark();
  updateStats();
  save();
}

function offerExamSubmission() {
  if (!isExamOpen() || checkExamExpired()) return;
  const unanswered = session.cards.filter(card => !completeSelection(card)).length;
  if (session.mode === 'ranked') {
    if (unanswered) {
      // go to first unanswered
      const idx = session.cards.findIndex(card => !completeSelection(card));
      if (idx >= 0) goTo(idx);
      byId('message').textContent = 'Answer every question before submitting (' + unanswered + ' remaining).';
      return;
    }
    byId('exam-summary').textContent = 'Submit this ranked exam? Your time and score will be recorded on the server.';
  } else {
    byId('exam-summary').textContent = unanswered
      ? unanswered + (unanswered === 1 ? ' question is' : ' questions are') + ' unanswered. Submit to see your score.'
      : 'All questions are answered. Submit to see your score.';
  }
  byId('exam-dialog').showModal();
}

async function submitExam(timedOut = false) {
  if (!isExamOpen()) return;
  if (session.mode === 'ranked') { await submitRankedExam(); return; }
  const now = Date.now();
  session.timedOut = timedOut || now >= session.deadline;
  pauseQuestionClock();
  session.finishedAtMs = Math.min(now, session.deadline);
  session.resultTiming = questionTimingSummary(session.cards);
  session.submitted = true;
  for (const card of session.cards) {
    const result = completeSelection(card) ? (correctSelection(card) ? 'correct' : 'wrong') : 'skipped';
    logAttempt(card, result, now);
  }
  if (byId('exam-dialog').open) byId('exam-dialog').close();
  finishRound();
}

async function submitRankedExam() {
  if (!session || session.mode !== 'ranked' || session.submitted) return;
  if (!supabaseClient || !authUser) { byId('message').textContent = 'Sign in to submit ranked results.'; return; }
  const unanswered = session.cards.filter(card => !completeSelection(card)).length;
  if (unanswered) { byId('message').textContent = 'Answer every question before submitting (' + unanswered + ' remaining).'; return; }
  pauseQuestionClock();
  const questionTiming = questionTimingSummary(session.cards);
  persistRankedLocal();
  const btn = byId('exam-submit');
  const oldText = btn.textContent;
  btn.disabled = true; btn.textContent = 'Submitting…';
  byId('message').textContent = 'Submitting ranked exam…';
  const answers = {};
  for (const card of session.cards) answers[card.id] = [...card.selections];
  try {
    const before = await rankedPositionSnapshot(session.rankedCategory);
    let { data, error } = await supabaseClient.rpc('finish_ranked_with_breakdown', { session_id: session.rankedSessionId, answers });
    if (error && /function|does not exist|not found/i.test(error.message || '')) {
      // Backward compatibility until the optional 2.3.0 migration is applied.
      ({ data, error } = await supabaseClient.rpc('finish_ranked', { session_id: session.rankedSessionId, answers }));
    }
    if (error) throw error;
    const after = await rankedPositionSnapshot(session.rankedCategory, data.bank_version);
    let modules = [];
    if (data?.id) {
      try {
        const { data: detail } = await supabaseClient.rpc('ranked_result_modules', { result_id: data.id });
        modules = detail || [];
      } catch {}
    }
    data.modules = modules;
    session.submitted = true;
    // mark cards for review using local public answers
    for (const card of session.cards) {
      card.result = rankedCorrectForCard(card) ? 'correct' : 'wrong';
    }
    session.rankedResult = { ...data, before, after, questionTiming };
    saveRankedLocal({ sessionId: session.rankedSessionId, version: session.rankedVersion, category: session.rankedCategory,
      questions: (session.deck||[]).map(id=>{const {correct,...rest}=session.questionMap.get(id)||{}; return rest;}),
      answers, position: session.position, startedAtMs: session.startedAtMs, submitted: true, result: session.rankedResult });
    if (byId('exam-dialog').open) byId('exam-dialog').close();
    finishRound();
  } catch (e) {
    byId('message').textContent = (e?.message || 'Submission failed.') + ' Your answers are saved locally; you can retry submission.';
  } finally {
    if (!session.submitted && current()) current().openedAt ||= Date.now();
    btn.disabled = false; btn.textContent = oldText;
  }
}

async function rankedPositionSnapshot(category, version) {
  try {
    if (!supabaseClient || !authUser) return null;
    let ver = version;
    if (!ver) {
      const { data: cats } = await supabaseClient.rpc('leaderboard_categories');
      ver = (cats||[]).find(c=>c.category===category)?.bank_version;
    }
    const [{ data: lb }, { data: profile }, { data: bests }, { data: stats }] = await Promise.all([
      ver ? supabaseClient.rpc('ranked_leaderboard', { board: category, version: ver, period: 'all' }) : Promise.resolve({ data: [] }),
      supabaseClient.from('profiles').select('username').eq('id', authUser.id).maybeSingle(),
      supabaseClient.rpc('player_bests', { player: authUser.id }),
      supabaseClient.rpc('player_ranked_stats', { player: authUser.id }),
    ]);
    const me = (lb||[]).find(r => r.username === profile?.username);
    const best = (bests||[]).find(b => b.category === category && b.bank_version === ver);
    return { version: ver || null, rank: me?.rank ?? null, totalPlayers: (lb||[]).length, best, bests: bests || [], me, stats: stats?.[0] || null };
  } catch { return null; }
}

function checkExamExpired(now = Date.now()) {
  if (!isExamOpen()) return false;
  if (session.mode === 'ranked') return false; // server times; no client deadline
  if (now < session.deadline) return false;
  submitExam(true);
  return true;
}

function updateExamClock(now = Date.now()) {
  if (session?.mode === 'ranked') {
    const ms = Math.max(0, now - (session.startedAtMs || now));
    byId('timer').textContent = '· ' + remainingLabel(ms) + ' elapsed';
    return;
  }
  byId('timer').textContent = '· ' + remainingLabel(session.deadline - now) + ' left';
}

function tick() {
  const now = Date.now();
  if (checkExamExpired(now)) return;
  if (isExamOpen()) updateExamClock(now);
  if (now - lastStatsUpdate >= 15000) updateStats(now);
}

function openIndex() {
  if (!session?.cards.length) return;
  const index = byId('question-index');
  index.replaceChildren();
  const exam = isExamOpen();
  const symbols = { correct: ' ✓', wrong: ' ×', skipped: ' –', answered: ' •' };
  byId('index-hint').textContent = exam ? '• Answered · – Skipped' : '✓ Correct · × Missed · – Skipped';
  session.cards.forEach((card, position) => {
    const result = exam ? (completeSelection(card) ? 'answered' : card.result) : card.result;
    const button = makeButton('', card.id + (symbols[result] ?? ''), () => {
      byId('jump-dialog').close();
      if (!checkExamExpired()) goTo(position);
    });
    button.dataset.result = result ?? '';
    button.setAttribute('aria-label', 'Source question ' + card.id + ', ' + (result ?? 'unanswered') + (card.retry ? ', retry' : ''));
    if (!session.finished && position === session.position) button.setAttribute('aria-current', 'step');
    index.append(button);
  });
  byId('jump-dialog').showModal();
  index.querySelector('[aria-current]')?.focus();
}

function onKey(event) {
  if (event.defaultPrevented || event.isComposing || document.querySelector('dialog[open]') || checkExamExpired()) return;
  const { key, target } = event;
  if (event.repeat && key === 'Enter' && target.closest('#primary')) {
    event.preventDefault();
    return;
  }
  const combo = bindingFromEvent(event);
  if (combo === null) return;
  if (target.closest('input, select, textarea, [contenteditable]')) return;

  const card = current();
  const active = card && !session.finished;
  const question = active ? qFor(card) : null;
  const choice = active && !isLocked(card);
  const scopes = new Set(['any']);
  if (active) scopes.add('quiz');
  if (choice) scopes.add('choice');
  if (choice && question.rows && picked !== null) scopes.add('ra-match');

  const match = [...shortcuts].find(([id, binding]) =>
    scopes.has(binding.scope) && combos(preferences.bindings[id]).includes(combo));
  if (!match) return;
  const [id] = match;
  if (id === 'primary' && key === 'Enter' && target.closest('a, summary, button:not([data-focus])')) return;
  if (id === 'exitExpanded' && !lab.classList.contains('quiz-expanded')) return;
  if (id === 'zoom' && !question?.image) return;
  event.preventDefault();
  if (event.repeat) return;

  if (id.startsWith('option-')) {
    const option = card.optionOrder[Number(id.slice(7))];
    if (option === undefined) return;
    if (question.rows) selectMatch(option, id);
    else chooseOption(option, id);
    return;
  }
  if (id.startsWith('row-')) {
    const row = card.rowOrder[Number(id.slice(4))];
    if (row !== undefined) setMatch(row, picked, id);
    return;
  }

  switch (id) {
    case 'primary': primaryAction(); break;
    case 'previous': goTo(session.position - 1); break;
    case 'next': if (isLocked(card) || isExamOpen()) next(); break;
    case 'skip': skip(); break;
    case 'jump': openIndex(); break;
    case 'bookmark': toggleBookmark(); break;
    case 'expand': toggleExpanded(); break;
    case 'exitExpanded': toggleExpanded(true); break;
    case 'zoom': byId('zoom').click(); break;
    case 'preferences': openPreferences(); break;
    case 'progress': openProgress(); break;
    case 'help': openKeyboardHelp(); break;
    case 'exitRound': if (isExamOpen()) offerExamSubmission(); else finishRound(); break;
  }
}
const preferenceKey = 'ccna-recall-lab-modules-5-6-preferences-v1';
const colorFields = ['accent', 'page', 'paper'];
const shortcutGroups = [
  ['Navigation', [
    ['primary', 'Check, reveal or advance', 'Enter', 'quiz'],
    ['previous', 'Previous question', 'ArrowLeft', 'quiz'],
    ['next', 'Next question', 'ArrowRight', 'quiz'],
    ['skip', 'Skip question', 's', 'quiz'],
    ['jump', 'Question list', 'j', 'any'],
    ['bookmark', 'Bookmark question', 'b', 'quiz'],
    ['exitRound', 'End round or review exam submission', '', 'quiz'],
  ]],
  ['Display', [
    ['expand', 'Toggle full quiz', 'f', 'quiz'],
    ['exitExpanded', 'Exit full quiz', 'Escape', 'quiz'],
    ['zoom', 'Enlarge exhibit', 'z', 'quiz'],
    ['preferences', 'Open settings', ',', 'any'],
    ['progress', 'Open progress', 'p', 'any'],
    ['help', 'Keyboard help', '?', 'any'],
  ]],
  ['Answer choices', Array.from({ length: 9 }, (_, i) => [
    'option-' + i, 'Choice ' + (i + 1), String(i + 1), 'choice',
  ])],
  ['Matching prompts', Array.from('qwerty', (key, i) => [
    'row-' + i, 'Matching prompt ' + (i + 1), key, 'ra-match',
  ])],
];
const shortcuts = new Map(shortcutGroups.flatMap(([, items]) =>
  items.map(([id, label, key, scope]) => [id, { label, key, scope }])));
const virtualKeys = new Set([
  'Escape', 'Enter', 'Space', 'Plus', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight',
  'Home', 'End', 'PageUp', 'PageDown', 'Backspace', 'Delete', 'Insert',
  ...Array.from({ length: 12 }, (_, i) => 'F' + (i + 1)),
]);
const modifierOrder = ['Ctrl', 'Alt', 'Shift', 'Meta', 'Mod'];
const keyLabels = { Mod: 'Ctrl/⌘', Meta: '⌘', ArrowLeft: '←', ArrowRight: '→', ArrowUp: '↑', ArrowDown: '↓' };

function normalizeBinding(value) {
  if (value === '') return '';
  if (typeof value !== 'string' || value.length > 60) return null;
  const modifiers = value.split('+');
  const base = modifiers.pop();
  const validKey = virtualKeys.has(base) || (/^[^\s\p{C}]$/u.test(base) && base !== '+');
  const validModifiers = new Set(modifiers).size === modifiers.length && modifiers.every(part => modifierOrder.includes(part))
    && !(modifiers.includes('Mod') && (modifiers.includes('Ctrl') || modifiers.includes('Meta')));
  if (!validKey || !validModifiers) return null;
  return [...modifierOrder.filter(part => modifiers.includes(part)), virtualKeys.has(base) ? base : base.toLowerCase()].join('+');
}

function combos(binding) {
  if (!binding) return [];
  if (!binding.includes('Mod+')) return [binding];
  return ['Ctrl', 'Meta'].map(modifier => normalizeBinding(binding.replace('Mod+', modifier + '+')));
}

function scopesOverlap(left, right) {
  return left === right || left === 'any' || right === 'any' || left === 'quiz' || right === 'quiz'
    || (left === 'choice' && right === 'ra-match') || (left === 'ra-match' && right === 'choice');
}

function findShortcutConflict(bindings, id, key) {
  const keys = combos(key);
  const scope = shortcuts.get(id).scope;
  return [...shortcuts].find(([other, item]) => other !== id && scopesOverlap(scope, item.scope)
    && combos(bindings[other]).some(value => keys.includes(value)))?.[1].label;
}

function normalizePreferences(raw) {
  const bindings = {};
  for (const [id, definition] of shortcuts) {
    const value = raw?.bindings && Object.hasOwn(raw.bindings, id) ? normalizeBinding(raw.bindings[id]) : definition.key;
    bindings[id] = value !== null && !findShortcutConflict(bindings, id, value) ? value : '';
  }
  const colors = Object.fromEntries(colorFields.map(name => [
    name, /^#[\da-f]{6}$/i.test(raw?.colors?.[name]) ? raw.colors[name].toLowerCase() : '',
  ]));
  const image = raw?.image;
  return {
    theme: ['auto', 'light', 'dark'].includes(raw?.theme) ? raw.theme : 'auto',
    colors, image: typeof image === 'string' && image.length <= 650000
      && /^data:image\/(?:webp|jpeg|png);base64,[a-z0-9+/=]+$/i.test(image) ? image : '',
    dim: Number.isInteger(raw?.dim) && raw.dim >= 0 && raw.dim <= 95 ? raw.dim : 50,
    expand: raw?.expand === true,
    fit: raw?.fit === true,
    showTime: raw?.showTime === true, showSpeed: raw?.showSpeed === true,
    timePrecision: [0, 1, 2, 3].includes(raw?.timePrecision) ? raw.timePrecision : 2,
    explanation: ['always', 'wrong', 'never'].includes(raw?.explanation) ? raw.explanation : 'always',
    bindings,
  };
}

let savedPreferencesText = null;
let preferences;
try {
  savedPreferencesText = localStorage.getItem(preferenceKey);
  preferences = normalizePreferences(JSON.parse(savedPreferencesText));
} catch {
  preferences = normalizePreferences();
}
let layoutOverride = null;
let resetScope = '';
let imageUpload = 0;
let appliedPalette;
const darkPreference = window.matchMedia('(prefers-color-scheme: dark)');

function savePreferences(replace = false) {
  const status = byId('appearance-status');
  try {
    if (!replace && localStorage.getItem(preferenceKey) !== savedPreferencesText) {
      status.textContent = 'Settings changed in another tab. Reload before saving more changes.';
      return false;
    }
    const next = JSON.stringify(preferences);
    localStorage.setItem(preferenceKey, next);
    savedPreferencesText = next;
    status.textContent = '';
    return true;
  } catch {
    status.textContent = 'Settings are active in this tab. Browser storage could not save them.';
    return false;
  }
}

function toRgb(hex) {
  return [1, 3, 5].map(index => parseInt(hex.slice(index, index + 2), 16));
}

function mixColors(left, right, amount) {
  const a = toRgb(left);
  const b = toRgb(right);
  return '#' + a.map((value, index) => Math.round(value + (b[index] - value) * amount).toString(16).padStart(2, '0')).join('');
}

function contrast(left, right) {
  const luminance = hex => toRgb(hex).map(value => {
    const channel = value / 255;
    return channel <= .04045 ? channel / 12.92 : ((channel + .055) / 1.055) ** 2.4;
  }).reduce((sum, value, index) => sum + value * [.2126, .7152, .0722][index], .05);
  const a = luminance(left), b = luminance(right);
  return Math.max(a, b) / Math.min(a, b);
}

function readable(color, background, ink, ratio = 4.5) {
  if (contrast(color, background) >= ratio) return color;
  for (let step = 1; step < 10; step++) {
    const candidate = mixColors(color, ink, step / 10);
    if (contrast(candidate, background) >= ratio) return candidate;
  }
  return ink;
}

function applyAppearance() {
  const root = lab;
  const theme = preferences.theme === 'auto' ? (darkPreference.matches ? 'dark' : 'light') : preferences.theme;
  root.dataset.theme = theme;
  const tokenMap = {accent:'accent', 'accent-fill':'accent', 'accent-ink':'accent-ink', page:'page', paper:'surface', ink:'ink', muted:'muted', line:'border', wash:'wash', pass:'pass', fail:'fail', 'fail-bg':'fail-surface', 'page-ink':'ink', 'page-muted':'muted', 'page-link':'accent'};
  const customTokens = [
    '--accent', '--accent-fill', '--accent-ink', '--page', '--paper', '--ink', '--muted', '--line',
    '--wash', '--pass', '--fail', '--fail-bg', '--page-ink', '--page-muted', '--page-link',
  ];
  customTokens.forEach(name => root.style.removeProperty('--ra-' + tokenMap[name.slice(2)]));
  for (const name of ['surface-2','panel','accent-surface','border-soft','ink-soft','pass-surface']) root.style.removeProperty('--ra-' + name);
  const css = getComputedStyle(root);
  const base = name => {
    const value = css.getPropertyValue('--ra-' + (tokenMap[name] || name)).trim();
    return /^#[\da-f]{3}$/i.test(value) ? '#' + [...value.slice(1)].map(channel => channel.repeat(2)).join('') : value;
  };
  appliedPalette = Object.fromEntries(colorFields.map(name => [name, preferences.colors[name] || base(name)]));
  const { accent, page, paper } = appliedPalette;
  const inkFor = background => contrast('#000000', background) > contrast('#ffffff', background) ? '#000000' : '#ffffff';
  const panelInk = inkFor(paper);
  const pageInk = inkFor(page);
  const tokens = {};
  if (preferences.colors.accent || preferences.colors.paper) {
    tokens.accent = readable(accent, paper, panelInk);
    tokens['accent-fill'] = accent;
    tokens['accent-ink'] = inkFor(accent);
    tokens.wash = mixColors(paper, accent, .12);
  }
  if (preferences.colors.paper) {
    tokens.paper = paper;
    tokens.ink = readable(base('ink'), paper, panelInk);
    tokens.muted = readable(base('muted'), paper, panelInk);
    tokens.line = mixColors(paper, panelInk, .23);
    tokens.pass = readable(base('pass'), paper, panelInk);
    tokens.fail = readable(base('fail'), paper, panelInk);
    tokens['fail-bg'] = mixColors(paper, tokens.fail, .09);
  }
  if (preferences.colors.page || preferences.colors.accent || preferences.colors.paper) {
    tokens.page = page;
    tokens['page-ink'] = readable(base('ink'), page, pageInk);
    tokens['page-muted'] = readable(base('muted'), page, pageInk);
    tokens['page-link'] = readable(accent, page, pageInk);
  }
  Object.entries(tokens).forEach(([name, value]) => { if (!name.startsWith('page-') && name !== 'accent-fill') root.style.setProperty('--ra-' + tokenMap[name], value); });
  if (preferences.colors.paper) {
    root.style.setProperty('--ra-panel', paper);
    root.style.setProperty('--ra-surface-2', mixColors(paper, panelInk, .05));
    root.style.setProperty('--ra-ink-soft', tokens.ink);
    root.style.setProperty('--ra-border-soft', tokens.line);
    root.style.setProperty('--ra-pass-surface', mixColors(paper, tokens.pass, .12));
  }
  if (tokens.wash) root.style.setProperty('--ra-accent-surface', tokens.wash);
  lab.classList.toggle('has-background', Boolean(preferences.image));
  if (preferences.image) root.style.setProperty('--ra-background-image', 'url("' + preferences.image + '")');
  else root.style.removeProperty('--ra-background-image');
  root.style.setProperty('--ra-image-dim', preferences.dim + '%');
  redrawMatch?.();
}

async function setBackgroundImage() {
  const input = byId('pref-image');
  const file = input.files[0];
  const request = ++imageUpload;
  if (!file) return;
  byId('appearance-status').textContent = 'Preparing background image…';
  let bitmap;
  try {
    if (!/^image\/(png|jpeg|webp|gif|avif)$/.test(file.type)) throw new Error('Unsupported image type');
    bitmap = await createImageBitmap(file);
    if (request !== imageUpload) return;
    const canvas = make('canvas');
    const context = canvas.getContext('2d');
    let ratio = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
    let image;
    do {
      canvas.width = Math.max(1, Math.round(bitmap.width * ratio));
      canvas.height = Math.max(1, Math.round(bitmap.height * ratio));
      context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      image = canvas.toDataURL('image/webp', .8);
      if (!image.startsWith('data:image/webp;')) image = canvas.toDataURL('image/jpeg', .8);
      ratio *= .7;
    } while (image.length > 650000);
    if (!image.startsWith('data:image/')) throw new Error('Could not encode image');
    preferences.image = image;
    applyAppearance();
    syncAppearanceControls();
    if (savePreferences()) byId('appearance-status').textContent = 'Background image saved for offline use.';
  } catch {
    if (request === imageUpload) byId('appearance-status').textContent = 'Choose a readable PNG, JPEG, WebP, GIF, or AVIF image.';
  } finally {
    bitmap?.close();
    if (request === imageUpload) input.value = '';
  }
}

function syncAppearanceControls() {
  byId('pref-theme').value = preferences.theme;
  colorFields.forEach(name => { byId('pref-' + name).value = appliedPalette[name]; });
  byId('pref-dim').value = String(preferences.dim);
  byId('dim-value').textContent = preferences.dim + '%';
  byId('remove-image').hidden = byId('dim-control').hidden = !preferences.image;
}

function updateFitScale() {
  if (!lab.classList.contains('quiz-fitted')) return;
  const content = byId('quiz-content');
  const available = byId('quiz-stage').clientHeight;
  if (available < 2) return;
  content.style.removeProperty('--fit-scale');
  const needed = content.offsetHeight;
  if (needed > available) {
    // Keep controls readable. The stage scrolls when a long exhibit or explanation still needs more room.
    content.style.setProperty('--fit-scale', String(Math.max(0.88, (available - 2) / needed)));
  }
}

function applyQuizLayout(keepVisible = false) {
  const active = Boolean(current() && !session.finished);
  const expanded = active && (layoutOverride ?? preferences.expand);
  const fitted = active && preferences.fit;
  const button = byId('toggle-expanded');
  const wasExpanded = lab.classList.contains('quiz-expanded');
  lab.classList.toggle('quiz-expanded', expanded);
  lab.classList.toggle('quiz-fitted', fitted);
  button.hidden = !active;
  button.setAttribute('aria-pressed', String(expanded));
  button.textContent = expanded ? 'Exit full quiz' : 'Full quiz';
  byId('expanded-settings').hidden = !expanded;
  const study = byId('study');
  if (fitted) {
    if (!expanded && (keepVisible || wasExpanded !== expanded) && !document.querySelector('dialog[open]')) {
      study.scrollIntoView({ block: 'start' });
    }
    updateFitScale();
  } else {
    byId('quiz-content').style.removeProperty('--fit-scale');
  }
}

function toggleExpanded(exit = false) {
  if (!current() || session.finished) return;
  const active = lab.classList.contains('quiz-expanded');
  if (exit && !active) return;
  layoutOverride = !exit && !active;
  applyQuizLayout(true);
  if (!byId('study').contains(document.activeElement)) byId('prompt').focus({ preventScroll: true });
}

function shortcutText(id) {
  return (preferences.bindings[id] || '').split('+')
    .map(key => keyLabels[key] || (key.length === 1 ? key.toUpperCase() : key)).join('+');
}

function appendShortcut(element, id, active = true) {
  const key = shortcutText(id);
  if (!key) return;
  element.append(make('span', 'ra-shortcut', key));
  if (active) {
    element.setAttribute('aria-keyshortcuts', combos(preferences.bindings[id])
      .map(binding => binding.replace('Ctrl+', 'Control+')).join(' '));
  }
}

function bindingFromEvent(event) {
  const aliases = { ' ': 'Space', '+': 'Plus' };
  const base = aliases[event.key] ?? event.key;
  if (!base) return null;
  const showShift = event.shiftKey && (virtualKeys.has(base) || /^[\p{L}]$/u.test(base));
  const parts = [
    event.ctrlKey && 'Ctrl', event.altKey && 'Alt', showShift && 'Shift', event.metaKey && 'Meta', base,
  ].filter(Boolean);
  return normalizeBinding(parts.join('+'));
}

function updateShortcut(id, key) {
  const conflict = findShortcutConflict(preferences.bindings, id, key);
  if (conflict) {
    byId('shortcut-status').textContent = 'That shortcut is already assigned to ' + conflict.toLowerCase() + '.';
    return;
  }
  preferences.bindings[id] = key;
  byId('key-' + id).value = shortcutText(id);
  byId('clear-' + id).disabled = !key;
  byId('shortcut-status').textContent = savePreferences() ? '' : byId('appearance-status').textContent;
  refreshQuizShortcuts();
}

function refreshQuizShortcuts() {
  byId('help-key').textContent = shortcutText('help');
  byId('help-key').hidden = !preferences.bindings.help;
  if (current() && !session.finished) renderAnswerArea();
}

function renderShortcutFields() {
  const form = byId('shortcut-form');
  form.replaceChildren();
  for (const [title, items] of shortcutGroups) {
    form.append(make('h3', '', title));
    for (const [id, label] of items) {
      const name = make('label', '', label);
      name.htmlFor = 'key-' + id;
      const field = make('input');
      field.id = name.htmlFor;
      field.type = 'text';
      field.readOnly = true;
      field.value = shortcutText(id);
      field.placeholder = 'Unbound';
      field.addEventListener('keydown', event => {
        if (event.key === 'Tab' || event.isComposing || event.repeat) return;
        const key = bindingFromEvent(event);
        event.preventDefault();
        if (key !== null) updateShortcut(id, key);
      });
      const clear = makeButton('', 'Clear', () => updateShortcut(id, ''));
      clear.id = 'clear-' + id;
      clear.setAttribute('aria-label', 'Clear ' + label.toLowerCase());
      clear.disabled = !preferences.bindings[id];
      form.append(name, field, clear);
    }
  }
}

function openKeyboardHelp() {
  const help = byId('help-keys');
  help.replaceChildren();
  for (const [, items] of shortcutGroups.slice(0, 2)) {
    for (const [id, label] of items) {
      const key = shortcutText(id);
      if (key) {
        const dt = make('dt');
        dt.append(make('kbd', '', key));
        help.append(dt, make('dd', '', label));
      }
    }
  }
  for (const [name, items] of shortcutGroups.slice(2)) {
    const keys = items.map(([id]) => shortcutText(id)).filter(Boolean);
    if (!keys.length) continue;
    const dt = make('dt');
    keys.forEach((key, index) => dt.append(index ? ' ' : '', make('kbd', '', key)));
    help.append(dt, make('dd', '', name));
  }
  if (!help.children.length) help.append(make('dt', '', 'No shortcuts are assigned.'));
  byId('help-dialog').showModal();
}

function openPreferences() {
  byId('pref-explanation').value = preferences.explanation;
  byId('pref-expand').checked = preferences.expand;
  byId('pref-fit').checked = preferences.fit;
  byId('pref-time').checked = preferences.showTime;
  byId('pref-speed').checked = preferences.showSpeed;
  byId('pref-time-precision').value = String(preferences.timePrecision);
  syncAppearanceControls();
  renderShortcutFields();
  byId('shortcut-status').textContent = '';
  cancelReset();
  byId('preferences-dialog').showModal();
}

function cancelReset() {
  resetScope = '';
  byId('reset-apply').hidden = true;
  byId('reset-status').textContent = '';
}

function reviewReset() {
  resetScope = byId('reset-scope').value;
  const descriptions = {
    settings: 'Restore the shared appearance and shortcuts and this quiz’s round settings.',
    timing: 'Clear saved question times for this quiz without deleting study progress.',
    data: 'Delete this quiz’s attempt history, bookmarks, mastery and current round.',
    all: 'Restore shared preferences and reset this quiz’s settings and progress.',
  };
  byId('reset-status').textContent = descriptions[resetScope];
  byId('reset-apply').hidden = !descriptions[resetScope];
  if (!byId('reset-apply').hidden) byId('reset-apply').focus();
}

function applyReset() {
  if (resetScope === 'timing') {
    for (const attempt of attempts) attempt.elapsed = 0;
    for (const card of session?.cards ?? []) {
      card.elapsed = card.previousElapsed = 0;
      card.openedAt = card.openedAt && !session.submitted && !isGraded(card) ? Date.now() : 0;
    }
    clearTimeout(timingNoticeTimeout);
    const notice = byId('question-timing-notice');
    notice.textContent = '';
    delete notice.dataset.speed;
    cancelReset();
    byId('preferences-dialog').close();
    save();
    return;
  }
  if (!['settings', 'data', 'all'].includes(resetScope)) return;
  if (resetScope !== 'data') {
    imageUpload++;
    preferences = normalizePreferences();
    restoreSettings(defaultSettings);
    layoutOverride = null;
    applyAppearance();
    if (session) session.grid = defaultSettings.grid;
    savePreferences(true);
  }
  if (resetScope !== 'settings') {
    records = {};
    attempts = [];
    session = null;
    layoutOverride = null;
  }
  cancelReset();
  byId('preferences-dialog').close();
  save({ replace: true });
  renderRound(true);
  refreshQuizShortcuts();
}

function setupPreferences() {
  byId('pref-time-precision').addEventListener('change', event => {
    preferences.timePrecision = Number(event.target.value);
    savePreferences();
  });
  for (const [id, key] of [['pref-time', 'showTime'], ['pref-speed', 'showSpeed']]) {
    byId(id).addEventListener('change', event => {
      preferences[key] = event.target.checked;
      savePreferences();
      if (current() && isGraded(current())) renderFeedback(qFor(current()) || questions.get(current().id), current());
    });
  }
  const refreshAppearance = () => {
    applyAppearance();
    syncAppearanceControls();
  };
  refreshAppearance();
  refreshQuizShortcuts();
  byId('preferences-open').addEventListener('click', openPreferences);
  byId('expanded-settings').addEventListener('click', openPreferences);
  byId('toggle-expanded').addEventListener('click', () => toggleExpanded());
  byId('preferences-dialog').addEventListener('close', () => applyQuizLayout(true));
  byId('pref-theme').addEventListener('change', event => {
    preferences.theme = event.target.value;
    refreshAppearance();
    savePreferences();
  });
  for (const name of colorFields) {
    byId('pref-' + name).addEventListener('input', event => {
      preferences.colors[name] = event.target.value;
      applyAppearance();
    });
    byId('pref-' + name).addEventListener('change', () => savePreferences());
  }
  byId('reset-colors').addEventListener('click', () => {
    preferences.colors = normalizePreferences().colors;
    refreshAppearance();
    savePreferences();
  });
  byId('pref-image').addEventListener('change', setBackgroundImage);
  byId('remove-image').addEventListener('click', () => {
    imageUpload++;
    preferences.image = '';
    refreshAppearance();
    savePreferences();
  });
  byId('pref-dim').addEventListener('input', event => {
    preferences.dim = Number(event.target.value);
    applyAppearance();
    byId('dim-value').textContent = preferences.dim + '%';
  });
  byId('pref-dim').addEventListener('change', () => savePreferences());
  byId('pref-explanation').addEventListener('change', event => {
    preferences.explanation = event.target.value;
    refreshQuizShortcuts();
    savePreferences();
  });
  byId('pref-expand').addEventListener('change', event => {
    preferences.expand = event.target.checked;
    layoutOverride = null;
    applyQuizLayout();
    savePreferences();
  });
  byId('pref-fit').addEventListener('change', event => {
    preferences.fit = event.target.checked;
    applyQuizLayout();
    savePreferences();
  });
  byId('restore-keys').addEventListener('click', () => {
    preferences.bindings = normalizePreferences().bindings;
    renderShortcutFields();
    byId('shortcut-status').textContent = savePreferences() ? '' : byId('appearance-status').textContent;
    refreshQuizShortcuts();
  });
  byId('reset-scope').addEventListener('change', cancelReset);
  byId('reset-review').addEventListener('click', reviewReset);
  byId('reset-apply').addEventListener('click', applyReset);
  darkPreference.addEventListener('change', refreshAppearance);
  window.addEventListener('resize', () => applyQuizLayout());
  window.visualViewport?.addEventListener('resize', () => applyQuizLayout());
  const fitObserver = new ResizeObserver(updateFitScale);
  fitObserver.observe(byId('quiz-content'));
  fitObserver.observe(byId('quiz-stage'));
}
function openProgress() {
  const now = Date.now();
  byId('progress-title').textContent = quiz.range + ' progress';
  const delayed = attempts.filter(attempt => attempt.delayed && isGraded(attempt));
  const correct = delayed.filter(attempt => attempt.result === 'correct').length;
  const credited = delayed.filter(attempt => attempt.credit === 'recall').length;
  const accuracy = delayed.length ? Math.round(correct / delayed.length * 100) + '% (' + correct + '/' + delayed.length + ')' : 'No checks yet';
  byId('retention-summary').textContent = 'Review accuracy · ' + accuracy + (delayed.length ? ' · ' + credited + ' mastery credits' : '');

  byId('concept-progress').replaceChildren(...concepts.map(([concept, ids]) => {
    const row = make('tr');
    const name = make('th', '', concept);
    name.scope = 'row';
    row.append(name,
      make('td', '', ids.filter(id => records[id]?.attempts).length + '/' + ids.length),
      make('td', '', ids.filter(id => isMastered(records[id], now)).length + '/' + ids.length),
      make('td', '', String(ids.filter(id => dueAt(records[id]) <= now).length)));
    return row;
  }));
  historyLimit = 25;
  renderHistory();
  byId('progress-dialog').showModal();
}

function describeSelection(attempt, question) {
  if (question.rows) {
    return attempt.selections.map((choice, row) =>
      question.rows[row] + ' → ' + (choice === null ? 'Unanswered' : question.options[choice])).join('\n');
  }
  return attempt.selections.map(choice => question.options[choice]).join('\n') || 'Unanswered.';
}

function renderHistory() {
  const filter = byId('history-filter').value;
  const matches = attempts.filter(item => filter === 'all' || String(item.id) === filter);
  const filtered = matches.slice(-historyLimit).reverse();
  const output = byId('attempt-history');
  output.replaceChildren(...filtered.map(attempt => {
    const question = questions.get(attempt.id) || localQuestionByKey(attempt.id) || session?.questionMap?.get(attempt.id);
    const entry = make('details', 'history-entry');
    const outcome = { correct: 'Correct', wrong: 'Missed', skipped: 'Skipped or unanswered' }[attempt.result];
    entry.append(make('summary', '', '#' + attempt.id + ' · ' + outcome + ' · ' + timeLabel(attempt.at)));
    const credit = attempt.credit === 'recall' ? ' · Mastery credit'
      : attempt.credit === 'recognition' ? ' · Scheduled for review' : '';
    const gap = attempt.gap >= DAY ? ' · ' + Math.floor(attempt.gap / DAY) + 'd since previous exposure' : '';
    const elapsed = attempt.elapsed ? ' · ' + remainingLabel(attempt.elapsed) + ' since opening' : '';
    entry.append(make('p', 'muted', modeNames[attempt.mode] + credit + gap + elapsed));
    entry.append(make('p', '', question.prompt));
    entry.append(make('p', '', describeSelection(attempt, question)));
    if (attempt.result === 'wrong') {
      const expected = question.correct.map((index, row) =>
        question.rows ? question.rows[row] + ' → ' + question.options[index] : question.options[index]);
      entry.append(make('p', 'muted', 'Expected answer\n' + expected.join('\n')));
    }
    return entry;
  }));
  const legacy = filter === 'all' ? Object.values(records).reduce((sum, record) => sum + (record.attempts ?? 0), 0)
    - attempts.filter(isGraded).length : 0;
  byId('history-note').textContent = filtered.length + ' of ' + matches.length + ' logged entries'
    + (legacy > 0 ? ' · ' + legacy + ' earlier attempts carried over as totals' : '');
  byId('history-more').hidden = matches.length <= historyLimit;
}

function exportProgress() {
  const contents = JSON.stringify({ ...snapshot(), preferences, exportedAt: new Date().toISOString() }, null, 2);
  const url = URL.createObjectURL(new Blob([contents], { type: 'application/json' }));
  const download = make('a');
  download.href = url;
  download.download = 'ccna-recall-' + quiz.id + '-progress-' + new Date().toISOString().slice(0, 10) + '.json';
  download.click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

async function readBackup() {
  const input = byId('import-file');
  const file = input.files[0];
  const status = byId('import-status');
  pendingImport = null;
  byId('apply-import').hidden = true;
  status.textContent = '';
  if (!file) return;
  try {
    const data = JSON.parse(await file.text());
    if (input.files[0] !== file) return;
    if (data?.app !== backupId || data.version !== 2 || !isObject(data.records)
      || !Array.isArray(data.attempts) || !isObject(data.settings)) {
      throw new Error('Wrong backup format');
    }
    const normalized = normalizeState(data);
    if (Object.keys(data.records).length !== Object.keys(normalized.records).length
      || normalized.attempts.length !== data.attempts.length || (data.session !== null && !normalized.session)) {
      throw new Error('Invalid progress data');
    }
    normalized.preferences = isObject(data.preferences) ? normalizePreferences(data.preferences) : null;
    pendingImport = normalized;
    status.textContent = 'Backup contains ' + normalized.attempts.length + ' logged entries. Export current progress before replacing it if you want to keep a copy.';
    byId('apply-import').hidden = false;
  } catch {
    if (input.files[0] === file) status.textContent = 'Choose a valid ' + quiz.range + ' progress backup.';
  }
}

function applyBackup() {
  if (!pendingImport) return;
  ({ records, attempts, session } = pendingImport);
  restoreSettings(pendingImport.settings);
  layoutOverride = null;
  if (pendingImport.preferences) {
    imageUpload++;
    preferences = pendingImport.preferences;
    applyAppearance();
    savePreferences(true);
  }
  pendingImport = null;
  byId('import-file').value = '';
  byId('apply-import').hidden = true;
  byId('progress-dialog').close();
  save({ replace: true });
  if (!checkExamExpired()) renderRound(true);
  refreshQuizShortcuts();
  byId('message').textContent = storageAvailable ? 'Progress imported.' : 'Progress imported for this tab.';
}

byId('round-form').addEventListener('submit', event => {
  event.preventDefault();
  if (window.matchMedia('(max-width: 750px)').matches) byId('settings').open = false;
  startRound(readSettings());
});
byId('round-form').addEventListener('change', () => {
  updateStats();
  save();
});
byId('primary').addEventListener('click', primaryAction);
byId('previous').addEventListener('click', () => {
  if (!checkExamExpired()) goTo(session.position - 1);
});
byId('skip').addEventListener('click', skip);
byId('bookmark').addEventListener('click', toggleBookmark);
byId('stop').addEventListener('click', async () => {
  if (session?.mode === 'ranked' && isExamOpen()) { offerExamSubmission(); return; }
  if (isExamOpen()) offerExamSubmission();
  else finishRound();
});
byId('exam-submit').addEventListener('click', () => submitExam());
async function abandonRankedExam() {
  if (!session || session.mode !== 'ranked') return;
  if (!confirm('Abandon this ranked attempt? Your answers will be discarded and no result will be recorded.')) return;
  try { if (supabaseClient && session.rankedSessionId) await supabaseClient.rpc('abandon_ranked', { session_id: session.rankedSessionId }); } catch {}
  saveRankedLocal(null);
  session = null;
  if (byId('exam-dialog').open) byId('exam-dialog').close();
  renderRound();
  byId('mode').value='ranked';
  updateStats();
  byId('message').textContent = 'Ranked attempt abandoned.';
}
const abandonBtn = byId('exam-abandon');
if (abandonBtn) abandonBtn.addEventListener('click', abandonRankedExam);
const abandonTop = byId('exam-abandon-top');
if (abandonTop) abandonTop.addEventListener('click', abandonRankedExam);

byId('retry').addEventListener('click', () => {
  const mode = ['exam', 'timed'].includes(session.mode) ? 'quiz' : session.mode;
  startRound({ ...readSettings(), mode }, resultRetryIds());
});
byId('review').addEventListener('click', () => goTo(0));
byId('jump-open').addEventListener('click', openIndex);
byId('help-open').addEventListener('click', openKeyboardHelp);
byId('progress-open').addEventListener('click', openProgress);
byId('history-filter').append(...bank.map(question => {
  const item = make('option', '', 'Source #' + question.id);
  item.value = String(question.id);
  return item;
}));
byId('history-filter').addEventListener('change', () => {
  historyLimit = 25;
  renderHistory();
});
byId('history-more').addEventListener('click', () => {
  historyLimit += 25;
  renderHistory();
});
byId('export-progress').addEventListener('click', exportProgress);
byId('import-file').addEventListener('change', readBackup);
byId('apply-import').addEventListener('click', applyBackup);
function openExhibit(src, alt, title) {
  const img = byId('zoom-img');
  img.src = src;
  img.alt = alt;
  byId('exhibit-title').textContent = title;
  byId('exhibit-dialog').showModal();
  img.parentElement.scrollTo(0, 0);
}

byId('zoom').addEventListener('click', () => {
  const exhibit = byId('exhibit-img');
  openExhibit(exhibit.src, exhibit.alt, 'Exhibit');
});
document.querySelectorAll('[data-close]').forEach(button => {
  button.addEventListener('click', () => button.closest('dialog').close());
});
document.addEventListener('keydown', onKey);
window.addEventListener('pageshow', event => {
  if (!event.persisted || !storageAvailable) return;
  try {
    if (localStorage.getItem(storageKey) !== savedText || localStorage.getItem(preferenceKey) !== savedPreferencesText) {
      window.location.reload();
    }
  } catch {
    // Keep the restored quiz usable if browser storage is inaccessible.
  }
});

const mobile = window.matchMedia('(max-width: 750px)');
byId('settings').open = !mobile.matches;
mobile.addEventListener('change', event => { byId('settings').open = !event.matches; });
restoreSettings(restored.settings);
setupPreferences();
// ranked category select
const rankedSelect = byId('ranked-category');
if (rankedSelect) {
  rankedSelect.replaceChildren(...rankedCategoryOptions().map(o => new Option(o.label, o.value)));
  if (isRankableCategory(lastPractice.category)) rankedSelect.value = lastPractice.category;
  rankedSelect.addEventListener('change', () => { rememberPractice(rankedSelect.value); updateStats(); refreshRankedInfo(); });
}
// URL param ?mode=ranked&category=...
const params = new URLSearchParams(location.search);
if (params.get('mode') === 'ranked') {
  byId('mode').value = 'ranked';
  const cat = params.get('category');
  if (cat && rankedSelect && isRankableCategory(cat)) rankedSelect.value = cat;
  if (rankedSelect) rememberPractice(rankedSelect.value);
}
byId('mode').addEventListener('change', () => { updateStats(); if (byId('mode').value === 'ranked') refreshRankedInfo(); });
initAuth().then(() => { if (byId('mode').value === 'ranked') refreshRankedInfo(); });

const pendingRanked = loadRankedLocal();
if (pendingRanked) {
  byId('mode').value = 'ranked';
  if (rankedSelect && pendingRanked.category) {
    rankedSelect.value = pendingRanked.category;
    rememberPractice(rankedSelect.value);
  }
  updateStats();
  try { restoreRankedLocal(pendingRanked); } catch (error) {
    console.warn('Ranked session could not be restored', error);
    session = null;
    renderRound();
    byId('message').textContent = 'Could not restore ranked exam. Your saved attempt has been retained.';
  }
} else if (session) {
  if (!checkExamExpired()) renderRound();
} else if (readSettings().mode !== 'ranked' && poolFor(readSettings()).length) {
  startRound(readSettings());
} else {
  renderRound();
}
setInterval(tick, 1000);

// Add new releases at the top; the version is the dismissal key.
const releases = [
  { version: '2.7.3', date: '2026-12-16', changes: ['Custom timed results now show total and average time; timed and ranked results show shortest and longest answered-question times.'] },
  { version: '2.7.2', date: '2026-12-16', changes: ['Practice remembers your last quiz and ranked category, restoring saved round settings and progress when you return.'] },
  { version: '2.7.1', date: '2026-12-16', changes: [
    'More room for questions in fullscreen and fitted quiz layouts, with compact controls and bottom-anchored navigation.',
    'Progress counters now reflect the current round.'
  ] },
  { version: '2.7.0', date: '2026-12-16', changes: [
    'Added Modules 7–9: Available and Reliable Networks, with new practice questions and ranked exams.',
    'New module content includes DHCPv4, SLAAC and DHCPv6, and first-hop redundancy concepts.',
    'Reduced the quiz progress bar to a thin, compact indicator to leave more room for questions and answers.'
  ] },
  { version: '2.5.1', date: '2026-12-15', changes: ['Fixed ranked session restoration, custom theme colors, and study toolbar controls.'] },
  { version: '2.5.0', date: '2026-12-15', changes: [
    'Leaderboard redesign: player avatars, display names with @username, styled rank icons (gold/silver/bronze), and the current user highlighted.',
    'Accuracy shown as a percentage with correct/total underneath; completion time as minutes:seconds; average time per question in its own column.',
    'Category and period selectors show full descriptive names and question counts; your position and personal best are displayed beside the board.',
    'Start a ranked attempt for the selected category directly from the leaderboard.',
    'Public profile personal bests grouped into complete exam, module groups and individual modules, with leaderboard placement and date achieved.',
    'Shared formatting utilities (category names, durations, accuracy, rank indicators) used consistently across leaderboard, profile and ranked results.'
  ] },
  { version: '2.4.0', date: '2026-12-15', changes: [
    'Polished account settings with profile, appearance, security, privacy, sync and account-management sections.',
    'Interactive avatar and banner cropping: drag, reposition, zoom, apply, cancel, reset, replace and remove.',
    'Client-side image compression before upload; live profile preview; images update site-wide on save.',
    'Public profile redesign: banner, overlapping avatar, accent color, personal records, activity and streaks.',
    'Account button now shows the signed-in user’s name and avatar with a My Profile / Account / Sign out menu.',
    'Profile navigation opens your own profile; public profiles stay private to others unless visibility is enabled.'
  ] },
  { version: '2.3.0', date: '2026-12-15', changes: [
    'Ranked exams now run inside the practice lab with one shared question renderer.',
    'Ranked setup shows category, question count, personal best, leaderboard position and rules before starting.',
    'Ranked attempts can be resumed after a refresh, retried after a failed submission, or explicitly abandoned.',
    'Leaderboards, profiles and account pages now share consistent fred.fish cisco study navigation.',
    'Ranked results include server-validated module breakdowns and clearer next steps.'
  ] },
  { version: '2.2.0', date: '2026-12-14', changes: [
    'Optional accounts and customizable player profiles.',
    'Ranked full-bank, module-group and individual-module exams with server grading.',
    'Leaderboards, personal bests, ranked achievements and activity statistics.',
    'Private cloud progress snapshots and cross-device restoration.'
  ] },
  { version: '2.1.0', date: '2026-12-14', changes: [
    'Custom timed exams and exact question counts.',
    'Optional question timing and speed comparisons in practice.',
    'Practice and review questions without waiting.',
    'A reusable update history.'
  ] }
];
const changelog = byId('changelog-dialog');
for (const release of releases) {
  const section = make('section', 'dialog-section');
  section.append(make('h3', '', release.version + ' · ' + release.date));
  const list = make('ul');
  for (const change of release.changes) list.append(make('li', '', change));
  section.append(list);
  byId('changelog-entries').append(section);
}
const changelogKey = 'ccna-recall-lab-seen-release';
byId('changelog-open').addEventListener('click', () => changelog.showModal());
changelog.addEventListener('close', () => {
  try { localStorage.setItem(changelogKey, releases[0].version); } catch {}
});
try {
  if (localStorage.getItem(changelogKey) !== releases[0].version) changelog.showModal();
} catch { changelog.showModal(); }

