import bank from "./questions.json";

'use strict';

const byId = id => document.getElementById(id);
const lab = byId('recall-lab');
const questions = new Map(bank.map(question => [question.id, question]));
const storageKey = 'ccna-recall-lab-modules-5-6-v1';
const backupId = 'ccna-recall-lab-modules-5-6';
const MINUTE = 60000;
const DAY = 1440 * MINUTE;
const intervals = [1, 3, 7, 14, 30, 60].map(days => days * DAY);
const modeNames = { adaptive: 'Adaptive study', quiz: 'Quiz', recall: 'Recall', cram: 'Cram', exam: 'Exam' };
const defaultSettings = {
  pool: 'all', topic: 'all', mode: 'adaptive', size: '0',
  'shuffle-questions': true, 'shuffle-answers': true, grid: false,
};
const settingsFields = Object.keys(defaultSettings);
const concepts = [
  ['Layer 2 loops and redundancy', [11, 14, 17, 54, 55]],
  ['Bridge ID and root election', [1, 2, 5, 8, 16, 18, 37, 42, 43, 44]],
  ['STP roles and port states', [3, 7, 10, 15, 31, 33, 38, 39, 40]],
  ['STP variants and PortFast', [4, 6, 9, 12, 13, 53]],
  ['EtherChannel and link failures', [19, 26, 32, 34, 47, 52, 56]],
  ['PAgP, LACP and static modes', [20, 23, 24, 25, 27, 28, 30, 35, 48, 49, 51]],
  ['Bundle and trunk configuration', [21, 29, 45, 50]],
  ['Verification and troubleshooting', [22, 36, 46]],
];
const conceptFor = new Map(concepts.flatMap(([name, ids]) => ids.map(id => [id, name])));
const modeHints = {
  adaptive: 'Starts with due or new questions. Misses and uncertain answers return after a gap.',
  quiz: 'Use choices and get immediate feedback after rating confidence.',
  recall: 'Answer from memory, then compare with the key and rate recall.',
  cram: 'Review weak questions first, with shorter gaps between retries.',
  exam: 'One minute per question. Review answers after submitting.',
};

const countValue = (value, max = Number.MAX_SAFE_INTEGER) =>
  Number.isSafeInteger(value) && value >= 0 && value <= max ? value : 0;
const isObject = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const isId = id => questions.has(id);
const isResult = result => ['correct', 'wrong', 'skipped'].includes(result);
const isContinuous = mode => mode === 'adaptive' || mode === 'cram';
const isGraded = card => card?.result === 'correct' || card?.result === 'wrong';

function normalizeSettings(settings = {}) {
  const normalized = { ...defaultSettings };
  for (const id of settingsFields) {
    const value = settings?.[id];
    const field = byId(id);
    if (field.type === 'checkbox' ? typeof value === 'boolean' : Array.from(field.options).some(option => option.value === value)) {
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
  if (!question.rows) return [...new Set(selection.filter(valid))].slice(0, question.correct.length);
  const taken = new Set();
  return question.rows.map((_, row) => {
    const index = selection[row];
    if (!valid(index) || taken.has(index)) return null;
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
      const question = questions.get(card.id);
      const rowCount = question.rows?.length ?? 0;
      return {
        id: card.id, format: card.format === 'recall' || (card.format === undefined && mode === 'recall') ? 'recall' : 'choice',
        optionOrder: validOrder(card.optionOrder, question.options.length) ? card.optionOrder : question.options.map((_, i) => i),
        rowOrder: validOrder(card.rowOrder, rowCount) ? card.rowOrder : (question.rows ?? []).map((_, i) => i),
        selections: normalizeSelection(card.selections, question),
        notes: typeof card.notes === 'string' ? card.notes.slice(0, 2000) : '',
        revealed: card.revealed === true, pending: card.pending === true, assisted: card.assisted === true,
        result: isResult(card.result) ? card.result : null, confidence: countValue(card.confidence, 3) || null,
        openedAt: countValue(card.openedAt), exposedAt: countValue(card.exposedAt),
        previousExposure: countValue(card.previousExposure), retry: card.retry === true,
      };
    }),
    retries: {}, position: Math.min(countValue(value.position), Math.max(0, value.cards.length - 1)),
    closed: value.closed === true || value.finished === true,
    finished: value.finished === true, waiting: value.waiting === true && isContinuous(mode) && value.finished !== true,
    deadline: countValue(value.deadline), submitted: value.submitted === true, timedOut: value.timedOut === true,
  };
  for (const id of deck) {
    const retry = value.retries?.[id];
    if (isObject(retry) && countValue(retry.fallback) && countValue(retry.readyAt) && session.cards[retry.from]?.id === id) {
      session.retries[id] = { from: retry.from, readyAt: retry.readyAt, fallback: retry.fallback };
    }
  }
  if (session.mode === 'exam' && !session.deadline) return null;
  if (!session.deck.length && !session.cards.length) return null;
  return session;
}

function normalizeAttempts(value) {
  if (!Array.isArray(value)) return [];
  return value.filter(item => isObject(item) && isId(item.id) && countValue(item.at)
    && Object.hasOwn(modeNames, item.mode) && isResult(item.result)).map(item => ({
    id: item.id, at: item.at, mode: item.mode, result: item.result,
    format: item.format === 'recall' ? 'recall' : 'choice',
    confidence: countValue(item.confidence, 3) || null,
    selections: normalizeSelection(item.selections, questions.get(item.id)),
    notes: typeof item.notes === 'string' ? item.notes.slice(0, 2000) : '',
    elapsed: countValue(item.elapsed), gap: countValue(item.gap),
    delayed: item.delayed === true, assisted: item.assisted === true,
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
  return { app: backupId, version: 2, records, attempts, session, settings: readSettings() };
}

function save({ replace = false } = {}) {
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

function isExamOpen() {
  return session?.mode === 'exam' && !session.submitted;
}

function isLocked(card) {
  return isGraded(card) || (card.result === 'skipped' && (isContinuous(session.mode) || session.submitted));
}

function dueAt(record) {
  if (!record?.due) return Infinity;
  const gap = record.level && !record.weak && record.lastExposure ? record.lastExposure + DAY : 0;
  return Math.max(record.due, gap);
}

function readyForStudy(id, now) {
  const record = records[id];
  return !record?.due || dueAt(record) <= now;
}

function isMastered(record, now) {
  return record?.delayedRecalls >= 2 && record.longRecall && !record.weak && now < record.due;
}

function poolFor(settings, now = Date.now()) {
  return bank.filter(question => {
    if (settings.topic !== 'all' && !question.topic.startsWith(settings.topic + '.')) return false;
    const record = records[question.id];
    if (settings.pool === 'due') return dueAt(record) <= now;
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
  const pool = poolFor(settings, now);
  const available = settings.mode === 'adaptive'
    ? pool.filter(question => readyForStudy(question.id, now)).length : pool.length;
  byId('pool-count').textContent = available + (available === 1 ? ' question' : ' questions')
    + (settings.mode === 'adaptive' ? ' ready' : ' available');
  byId('mode-hint').textContent = modeHints[settings.mode];
  byId('round-form').querySelector('[type=submit]').disabled = pool.length === 0;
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
  const question = questions.get(id);
  const recall = session.mode === 'recall' || (isContinuous(session.mode) && records[id]?.level > 0);
  return {
    id, format: recall ? 'recall' : 'choice', retry,
    optionOrder: shuffledIndices(question.options, session.shuffleAnswers),
    rowOrder: shuffledIndices(question.rows ?? [], session.shuffleAnswers),
    selections: question.rows ? question.rows.map(() => null) : [],
    notes: '', result: null, confidence: null, openedAt: 0,
    revealed: false, pending: false, assisted: false, exposedAt: 0, previousExposure: 0,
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

function startRound(settings, retryIds) {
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
    cards: [], position: 0, retries: {}, finished: false, waiting: false, closed: false,
    deadline: settings.mode === 'exam' ? now + ids.length * MINUTE : 0, submitted: false, timedOut: false,
  };
  if (isContinuous(settings.mode)) advanceAdaptive(now);
  else {
    session.cards = ids.map(id => newCard(id));
    renderRound(true);
  }
}

function queueRetry(card, now) {
  if (!isContinuous(session.mode)) return;
  const cram = session.mode === 'cram';
  session.retries[card.id] = {
    from: session.position,
    readyAt: now + (cram ? 5000 : 15000),
    fallback: now + (cram ? 25000 : 90000),
  };
}

function retryAt(id, retry) {
  const distinct = new Set(session.cards.slice(retry.from + 1)
    .filter(card => card.id !== id && card.result).map(card => card.id)).size;
  return distinct >= (session.mode === 'cram' ? 2 : 3) ? retry.readyAt : retry.fallback;
}

function nextAdaptive(now) {
  const ready = Object.entries(session.retries)
    .map(([id, retry]) => ({ id: Number(id), ready: retryAt(Number(id), retry) }))
    .filter(item => item.ready <= now).sort((a, b) => a.ready - b.ready);
  if (ready.length) return { id: ready[0].id, retry: true };

  const previousIds = new Set(session.cards.map(card => card.id));
  const previousConcept = conceptFor.get(session.cards.at(-1)?.id);
  const candidates = session.deck.filter(id => !previousIds.has(id)
    && (session.mode === 'cram' || readyForStudy(id, now)));
  candidates.sort((a, b) => priority(a, session.mode, now) - priority(b, session.mode, now)
    || Number(conceptFor.get(a) === previousConcept) - Number(conceptFor.get(b) === previousConcept)
    || (dueAt(records[a]) === dueAt(records[b]) ? 0 : dueAt(records[a]) - dueAt(records[b])));
  return candidates.length ? { id: candidates[0], retry: false } : null;
}

function advanceAdaptive(now = Date.now()) {
  const next = nextAdaptive(now);
  if (next) {
    delete session.retries[next.id];
    session.position = session.cards.push(newCard(next.id, next.retry)) - 1;
    session.waiting = false;
    renderRound(true);
  } else if (Object.keys(session.retries).length) {
    session.waiting = true;
    renderRound(true);
  } else {
    finishRound();
  }
}

function goTo(position) {
  if (!session || position < 0 || position >= session.cards.length) return;
  session.position = position;
  session.finished = false;
  session.waiting = false;
  renderRound(true);
}

function finishRound() {
  if (!session) return;
  session.finished = session.closed = true;
  session.waiting = false;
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
  const question = questions.get(card.id);
  return question.rows ? card.selections.every(index => index !== null) : card.selections.length === question.correct.length;
}

function correctSelection(card) {
  const question = questions.get(card.id);
  if (!completeSelection(card)) return false;
  return question.rows ? question.correct.every((index, row) => card.selections[row] === index)
    : question.correct.every(index => card.selections.includes(index));
}

function resultRetryIds() {
  const weak = new Map();
  for (const card of session.cards) {
    weak.set(card.id, card.result !== 'correct' || card.assisted || (card.confidence !== null && card.confidence < 3));
  }
  return [...weak].filter(([, retry]) => retry).map(([id]) => id);
}

function updateRoundCounts() {
  const { cards, deck, mode } = session;
  const graded = cards.filter(isGraded).length;
  const rendered = new Set(cards.map(card => card.id));
  const now = Date.now();
  const planned = mode === 'adaptive'
    ? deck.filter(id => rendered.has(id) || readyForStudy(id, now)).length : deck.length;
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
}

function showResults() {
  const { cards, deck, waiting, mode, timedOut } = session;
  const correct = cards.filter(card => card.result === 'correct').length;
  const wrong = cards.filter(card => card.result === 'wrong').length;
  const unfinished = cards.length - correct - wrong;
  const unsure = cards.filter(card => card.result === 'correct' && card.confidence > 0 && card.confidence < 3).length;
  const isExam = mode === 'exam';
  byId('result-heading').textContent = waiting ? 'Next review is queued'
    : isExam ? (timedOut ? 'Time is up' : 'Exam results') : 'Round complete';
  byId('result-summary').textContent = isExam
    ? correct + ' / ' + cards.length + ' correct (' + Math.round(correct / cards.length * 100) + '%) · '
      + wrong + ' missed · ' + unfinished + ' unanswered'
    : cards.length
      ? correct + ' correct · ' + wrong + ' missed · ' + unsure + ' correct but uncertain · ' + unfinished + ' skipped or unanswered'
      : 'No questions are ready in this pool.';
  const upcoming = Math.min(...deck.map(id => dueAt(records[id])).filter(time => time > Date.now()));
  const nextMessage = byId('result-next');
  nextMessage.hidden = !waiting && (isExam || !Number.isFinite(upcoming));
  if (waiting) updateWaitMessage();
  else if (!nextMessage.hidden) nextMessage.textContent = 'Next scheduled review ' + timeLabel(upcoming);
  byId('retry').hidden = waiting || !resultRetryIds().length;
  byId('retry').textContent = 'Retry missed and uncertain';
  byId('review').hidden = waiting || cards.length === 0;
}

function renderRound(focus = false) {
  const showCard = Boolean(current() && !session.finished && !session.waiting);
  byId('card').hidden = !showCard;
  byId('results').hidden = showCard;
  byId('bookmark').hidden = !showCard;
  byId('jump-open').disabled = !session?.cards.length;
  byId('timer').hidden = !isExamOpen();
  byId('stop').hidden = !(isExamOpen() || (isContinuous(session?.mode) && !session.closed && !session.finished));
  byId('stop').textContent = isExamOpen() ? 'Submit exam' : 'End study';
  picked = null;
  dragging = null;
  byId('message').textContent = '';

  if (!session) {
    byId('position').textContent = '';
    byId('round-score').textContent = '';
    byId('progress').value = 0;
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
      const question = questions.get(card.id);
      card.openedAt ||= Date.now();
      byId('source-number').textContent = 'Source #' + question.id;
      byId('source-topic').textContent = conceptFor.get(question.id) + ' · ' + question.topic
        + (card.retry ? ' · Retry' : '');
      byId('prompt').textContent = question.prompt;
      byId('exhibit').hidden = !question.image;
      byId('exhibit-pending').hidden = !question.exhibit || !!question.image;
      byId('packet-tracer').hidden = question.id !== 36 || isExamOpen();
      byId('lab-context').hidden = question.id !== 36;
      byId('question-context').hidden = !question.exhibit && question.id !== 36;
      byId('question-body').classList.toggle('with-context', !byId('question-context').hidden);
      byId('lab-context').open = false;
      const img = byId('exhibit-img');
      if (question.image) {
        img.src = question.image;
        img.alt = question.exhibit;
      } else {
        img.removeAttribute('src');
        img.alt = '';
      }
      updateBookmark();
      renderAnswerArea();
    }
  }
  applyQuizLayout(focus);
  if (focus) byId(showCard ? 'prompt' : 'result-heading').focus({ preventScroll: showCard && preferences.fit });
  updateStats();
  save();
}

function updateBookmark() {
  const bookmarked = records[current().id]?.bookmarked === true;
  byId('bookmark').setAttribute('aria-pressed', String(bookmarked));
  byId('bookmark-icon').textContent = bookmarked ? '★' : '☆';
}

function needsRating(card) {
  return !isLocked(card) && (card.pending || card.revealed);
}

function renderAnswerArea(focusKey) {
  const card = current();
  const question = questions.get(card.id);
  const exam = isExamOpen();
  const recall = card.format === 'recall';
  const showKey = isGraded(card) || session.submitted;
  const locked = isLocked(card) || card.pending;
  const rating = needsRating(card);
  const area = byId('answers');
  matchObserver?.disconnect();
  redrawMatch = null;
  area.replaceChildren();
  area.className = 'answers';
  if (recall) {
    byId('instruction').textContent = showKey || card.revealed ? 'Compare the answer with what you recalled before revealing.'
      : 'Recall the full answer. Say it aloud or write it below.';
    if (question.rows && !card.revealed) {
      const prompts = make('ol');
      card.rowOrder.forEach(row => prompts.append(make('li', '', question.rows[row])));
      area.append(prompts);
    }
    if ((!card.revealed && !locked) || card.notes.trim()) {
      const notes = make('textarea');
      notes.setAttribute('aria-label', 'Recall notes');
      notes.placeholder = 'Optional recall notes';
      notes.maxLength = 2000;
      notes.value = card.notes;
      notes.readOnly = card.revealed || locked;
      notes.addEventListener('input', () => {
        card.notes = notes.value;
        save();
      });
      area.append(notes);
    }
  } else if (question.rows) {
    byId('instruction').textContent = showKey ? 'Review the pairs below.'
      : 'Drag a choice to a prompt, or select a choice and then its prompt.';
    renderMatching(area, question, card, showKey, locked);
  } else {
    const count = question.correct.length;
    byId('instruction').textContent = count === 1 ? 'Select one answer.' : 'Select ' + count + ' answers.';
    area.classList.toggle('grid', session.grid);
    card.optionOrder.forEach((index, position) => {
      const option = makeButton('answer', undefined, () => {
        if (!locked && !checkExamExpired()) chooseOption(index, 'option-' + position);
      });
      option.dataset.focus = 'option-' + position;
      option.setAttribute('aria-pressed', String(card.selections.includes(index)));
      option.setAttribute('aria-disabled', String(locked));
      appendShortcut(option, 'option-' + position, !locked);
      option.append(make('span', '', question.options[index]));
      if (showKey && question.correct.includes(index)) {
        option.classList.add('good');
        option.append(make('span', 'verdict', 'Correct answer'));
      } else if (showKey && card.selections.includes(index)) {
        option.classList.add('bad');
        option.append(make('span', 'verdict', 'Selected'));
      }
      area.append(option);
    });
  }

  if (showKey || card.revealed) renderFeedback(question, card);
  else byId('feedback').hidden = true;
  byId('ratings').hidden = !rating;
  if (rating) {
    byId('rating-label').textContent = recall ? 'How much did you recall before seeing the answer?' : 'How sure are you about your selection?';
    const labels = recall ? ['Missed or partial', 'Correct but unsure', 'Correct and sure'] : ['Guess', 'Somewhat sure', 'Sure'];
    labels.forEach((label, index) => {
      const button = byId('rate-' + (index + 1));
      button.replaceChildren();
      appendShortcut(button, 'rating-' + (index + 1));
      button.append(' ' + label);
    });
  }
  byId('previous').disabled = session.position === 0;
  byId('skip').hidden = locked || card.revealed;
  byId('skip').textContent = exam ? 'Leave unanswered' : 'Skip';
  byId('show-choices').hidden = !(recall && !card.revealed && !locked && isContinuous(session.mode));
  const primary = byId('primary');
  primary.hidden = rating;
  const last = session.position === session.cards.length - 1;
  primary.textContent = exam ? (last ? 'Review submission' : 'Save and next')
    : locked ? (last && (!isContinuous(session.mode) || session.closed) ? 'See results' : 'Next question →')
    : recall ? 'Reveal answer' : 'Lock answer';
  updateFitScale();
  if (focusKey) area.querySelector('[data-focus="' + focusKey + '"]')?.focus({ preventScroll: preferences.fit });
}

function chooseOption(index, focusKey) {
  const card = current();
  const question = questions.get(card.id);
  byId('message').textContent = '';
  if (card.selections.includes(index)) card.selections = card.selections.filter(value => value !== index);
  else if (question.correct.length === 1) card.selections = [index];
  else if (card.selections.length < question.correct.length) card.selections.push(index);
  else {
    byId('message').textContent = 'Clear one of your selections before choosing another.';
    return;
  }
  if (isExamOpen()) card.result = null;
  renderAnswerArea(focusKey);
  if (isExamOpen()) updateRoundCounts();
  save();
}

function selectMatch(index, focusKey) {
  picked = picked === index ? null : index;
  byId('message').textContent = '';
  renderAnswerArea(focusKey);
}

function setMatch(row, index, focusKey) {
  const card = current();
  if (index !== null) {
    const previousRow = card.selections.indexOf(index);
    if (previousRow >= 0) card.selections[previousRow] = null;
  }
  card.selections[row] = index;
  if (isExamOpen()) card.result = null;
  picked = null;
  byId('message').textContent = '';
  renderAnswerArea(focusKey);
  if (isExamOpen()) updateRoundCounts();
  save();
}
function renderMatching(area, question, card, showKey, locked) {
  const match = make('div', 'match');
  const rows = make('div', 'match-column');
  const options = make('div', 'match-column');
  const rowButtons = [];
  const choiceButtons = [];
  rows.append(make('h3', '', 'Prompts'));
  options.append(make('h3', '', 'Choices'));
  card.rowOrder.forEach((row, position) => {
    const key = 'row-' + position;
    const slot = makeButton('match-slot', undefined, () => {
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
    const choice = makeButton('match-option', undefined, () => {
      if (!locked && !checkExamExpired()) selectMatch(index, key);
    });
    choice.dataset.focus = key;
    choice.setAttribute('aria-pressed', String(index === picked));
    choice.setAttribute('aria-disabled', String(locked));
    const placement = card.rowOrder.indexOf(card.selections.indexOf(index));
    appendShortcut(choice, key, !locked);
    choice.append(make('span', '', question.options[index]));
    if (placement >= 0) {
      const placementKey = shortcutText('row-' + placement);
      choice.append(make('span', 'verdict', placementKey ? 'In ' + placementKey : 'Prompt ' + (placement + 1)));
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
    const color = showKey ? (selection === question.correct[row] ? '--pass' : '--fail') : '--accent';
    return [{ row: rowButtons[row], choice: choiceButtons[selection], position, color }];
  });
  if (pairs.length) drawMatchingConnections(match, pairs);
}

function drawMatchingConnections(match, pairs) {
  const canvas = make('canvas', 'match-connections');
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
  const feedback = byId('feedback');
  const grade = isGraded(card);
  const title = grade ? (card.result === 'correct'
    ? (card.confidence > 0 && card.confidence < 3 ? 'Correct · review again' : 'Correct')
    : 'Review this question') : 'Answer';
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
    if (question.id === 6) {
      const source = make('a', '', ' Matching reference');
      source.href = 'https://www.answrit.net/questions/stp-protocol-with-the-correct-description-not-all-options-are-used/';
      source.target = '_blank';
      source.rel = 'noopener noreferrer';
      note.append(source);
    }
    if (question.id === 9) {
      const source = make('a', '', ' Cisco spanning-tree configuration guide');
      source.href = 'https://www.cisco.com/c/en/us/td/docs/switches/lan/catalyst2960/software/release/15-2_3_e/consolidated_guide/b_1523e_2960p_2960c_cg/b_1522e_2960_2960c_2960s_2960sf_2960p_cg_chapter_010000.html';
      source.target = '_blank';
      source.rel = 'noopener noreferrer';
      note.append(source);
    }
    feedback.append(note);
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
function logAttempt(card, result, confidence, now = Date.now()) {
  const record = records[card.id] ??= {};
  const previousExposure = card.exposedAt ? card.previousExposure : record.lastExposure;
  const practicedAt = card.exposedAt || now;
  const gap = previousExposure ? Math.max(0, practicedAt - previousExposure) : 0;
  const study = session.mode !== 'cram' && session.mode !== 'exam';
  const delayed = study && card.format === 'recall' && !card.assisted && record.level > 0
    && gap >= DAY && practicedAt >= record.due;
  let credit = null;
  if (result !== 'skipped') {
    record.attempts = (record.attempts ?? 0) + 1;
    record.last = result;
    record.lastExposure = Math.max(record.lastExposure ?? 0, practicedAt);
    if (result === 'wrong') {
      record.level = record.delayedRecalls = 0;
      record.longRecall = false;
      record.weak = true;
      record.due = now + 10 * MINUTE;
    } else if ((confidence && confidence < 3) || card.assisted) {
      record.weak = true;
      const retryDelay = confidence === 2 && !card.assisted ? 4 * 60 * MINUTE : 10 * MINUTE;
      record.due = Math.min(record.due > now ? record.due : Infinity, now + retryDelay);
    } else if (study && confidence === 3 && (!record.level || delayed)) {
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
  attempts.push({
    id: card.id, at: now, mode: session.mode, result, confidence, format: card.format,
    selections: [...card.selections], notes: card.notes, elapsed: card.openedAt ? Math.max(0, practicedAt - card.openedAt) : 0,
    gap, delayed: Boolean(delayed), assisted: card.assisted, credit,
  });
  card.result = result;
  card.confidence = confidence;
}

function gradeCurrent(confidence) {
  const card = current();
  if (!card || !needsRating(card) || isExamOpen()) return;
  const now = Date.now();
  const correct = card.format === 'recall' ? confidence > 1 : correctSelection(card);
  if (!correct || confidence < 3 || card.assisted) queueRetry(card, now);
  logAttempt(card, correct ? 'correct' : 'wrong', confidence, now);
  card.pending = false;
  renderAnswerArea();
  byId('message').textContent = !correct ? 'Review the answer above.'
    : confidence < 3 ? 'Correct. This question needs another check.' : 'Correct.';
  if (session.retries[card.id]) byId('message').textContent += ' A retry is queued.';
  updateRoundCounts();
  byId('primary').focus({ preventScroll: preferences.fit });
  updateStats(now);
  save();
}

function primaryAction() {
  const card = current();
  if (!card || checkExamExpired()) return;
  if (isLocked(card)) return next();
  if (needsRating(card)) return;
  if (card.format === 'recall') {
    const record = records[card.id] ??= {};
    card.revealed = true;
    card.previousExposure = record.lastExposure ?? 0;
    card.exposedAt = Date.now();
    record.lastExposure = Math.max(record.lastExposure ?? 0, card.exposedAt);
  } else {
    const question = questions.get(card.id);
    if (!completeSelection(card)) {
      byId('message').textContent = question.rows ? 'Fill every matching row.'
        : 'Select ' + (question.correct.length === 1 ? 'one answer' : question.correct.length + ' answers') + '.';
      return;
    }
    if (isExamOpen()) return next();
    card.pending = true;
  }
  byId('message').textContent = '';
  renderAnswerArea();
  byId('rating-label').focus({ preventScroll: preferences.fit });
  save();
}

function showChoices() {
  const card = current();
  if (!card || card.format !== 'recall' || card.revealed || isLocked(card) || !isContinuous(session.mode)) return;
  card.format = 'choice';
  card.assisted = true;
  renderAnswerArea('option-0');
  save();
}

function skip() {
  const card = current();
  if (!card || checkExamExpired() || isLocked(card) || card.revealed || card.pending) return;
  if (isExamOpen()) {
    card.selections = normalizeSelection([], questions.get(card.id));
    card.result = 'skipped';
  } else {
    logAttempt(card, 'skipped', null);
    queueRetry(card, Date.now());
  }
  next();
}

function toggleBookmark() {
  const card = current();
  if (!card) return;
  const record = records[card.id] ??= {};
  record.bookmarked = !record.bookmarked;
  updateBookmark();
  updateStats();
  save();
}

function offerExamSubmission() {
  if (!isExamOpen() || checkExamExpired()) return;
  const unanswered = session.cards.filter(card => !completeSelection(card)).length;
  byId('exam-summary').textContent = unanswered
    ? unanswered + (unanswered === 1 ? ' question is' : ' questions are') + ' unanswered. Submit to see your score.'
    : 'All questions are answered. Submit to see your score.';
  byId('exam-dialog').showModal();
}

function submitExam(timedOut = false) {
  if (!isExamOpen()) return;
  const now = Date.now();
  session.timedOut = timedOut || now >= session.deadline;
  session.submitted = true;
  for (const card of session.cards) {
    const result = completeSelection(card) ? (correctSelection(card) ? 'correct' : 'wrong') : 'skipped';
    logAttempt(card, result, null, now);
  }
  if (byId('exam-dialog').open) byId('exam-dialog').close();
  finishRound();
}

function checkExamExpired(now = Date.now()) {
  if (!isExamOpen() || now < session.deadline) return false;
  submitExam(true);
  return true;
}

function updateExamClock(now = Date.now()) {
  byId('timer').textContent = '· ' + remainingLabel(session.deadline - now) + ' left';
}

function updateWaitMessage(now = Date.now()) {
  const nextTime = Math.min(...Object.entries(session.retries).map(([id, retry]) => retryAt(Number(id), retry)));
  if (Number.isFinite(nextTime)) byId('result-next').textContent = 'Retry ready in ' + remainingLabel(nextTime - now);
}

function tick() {
  const now = Date.now();
  if (checkExamExpired(now)) return;
  if (isExamOpen()) updateExamClock(now);
  if (session?.waiting) {
    if (nextAdaptive(now)) advanceAdaptive(now);
    else updateWaitMessage(now);
  }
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
    if (!session.finished && !session.waiting && position === session.position) button.setAttribute('aria-current', 'step');
    index.append(button);
  });
  byId('jump-dialog').showModal();
  index.querySelector('[aria-current]')?.focus();
}

function onKey(event) {
  if (event.defaultPrevented || event.isComposing || document.querySelector('dialog[open]') || checkExamExpired()) return;
  const { key, target } = event;
  if (event.repeat && key === 'Enter' && target.closest('#primary, #rate-1, #rate-2, #rate-3')) {
    event.preventDefault();
    return;
  }
  const combo = bindingFromEvent(event);
  if (combo === null) return;
  if (target instanceof HTMLTextAreaElement && !target.readOnly && byId('answers').contains(target)) {
    if (combos(preferences.bindings.notes).includes(combo)) {
      event.preventDefault();
      if (!event.repeat) primaryAction();
    }
    return;
  }
  if (target.closest('input, select, textarea, [contenteditable]')) return;

  const card = current();
  const active = card && !session.finished && !session.waiting;
  const question = active ? questions.get(card.id) : null;
  const rating = active && needsRating(card);
  const choice = active && !rating && !isLocked(card) && card.format === 'choice';
  const scopes = new Set(['any']);
  if (active) scopes.add('quiz');
  if (rating) scopes.add('rating');
  if (choice) scopes.add('choice');
  if (choice && question.rows && picked !== null) scopes.add('match');

  const match = [...shortcuts].find(([id, binding]) =>
    scopes.has(binding.scope) && combos(preferences.bindings[id]).includes(combo));
  if (!match) return;
  const [id] = match;
  if (id === 'primary' && key === 'Enter' && target.closest('a, summary, button:not([data-focus])')) return;
  if (id === 'exitExpanded' && !lab.classList.contains('quiz-expanded')) return;
  if (id === 'zoom' && !question?.image) return;
  event.preventDefault();
  if (event.repeat) return;

  if (id.startsWith('rating-')) return gradeCurrent(Number(id.slice(-1)));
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
    case 'choices': showChoices(); break;
    case 'expand': toggleExpanded(); break;
    case 'exitExpanded': toggleExpanded(true); break;
    case 'zoom': byId('zoom').click(); break;
    case 'preferences': openPreferences(); break;
    case 'progress': openProgress(); break;
    case 'help': openKeyboardHelp(); break;
    case 'exitRound': if (isExamOpen()) offerExamSubmission(); else finishRound(); break;
  }
}
const preferenceKey = backupId + '-preferences-v1';
const colorFields = ['accent', 'page', 'paper'];
const shortcutGroups = [
  ['Navigation', [
    ['primary', 'Check, reveal or advance', 'Enter', 'quiz'],
    ['previous', 'Previous question', 'ArrowLeft', 'quiz'],
    ['next', 'Next question', 'ArrowRight', 'quiz'],
    ['skip', 'Skip question', 's', 'quiz'],
    ['jump', 'Question list', 'j', 'any'],
    ['bookmark', 'Bookmark question', 'b', 'quiz'],
    ['choices', 'Show choices during recall', 'h', 'quiz'],
    ['notes', 'Reveal while typing recall notes', 'Mod+Enter', 'notes'],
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
    'row-' + i, 'Matching prompt ' + (i + 1), key, 'match',
  ])],
  ['Confidence rating', [
    ['rating-1', 'Guess or missed recall', '1', 'rating'],
    ['rating-2', 'Somewhat sure or uncertain recall', '2', 'rating'],
    ['rating-3', 'Sure or confident recall', '3', 'rating'],
  ]],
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
  if (left === 'notes' || right === 'notes') return left === right;
  return left === right || left === 'any' || right === 'any' || left === 'quiz' || right === 'quiz'
    || (left === 'choice' && right === 'match') || (left === 'match' && right === 'choice');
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
  const customTokens = [
    '--accent', '--accent-fill', '--accent-ink', '--page', '--paper', '--ink', '--muted', '--line',
    '--wash', '--pass', '--fail', '--fail-bg', '--page-ink', '--page-muted', '--page-link',
  ];
  customTokens.forEach(name => root.style.removeProperty(name));
  const css = getComputedStyle(root);
  const base = name => {
    const value = css.getPropertyValue('--' + name).trim();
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
  Object.entries(tokens).forEach(([name, value]) => root.style.setProperty('--' + name, value));
  lab.classList.toggle('has-background', Boolean(preferences.image));
  if (preferences.image) root.style.setProperty('--background-image', 'url("' + preferences.image + '")');
  else root.style.removeProperty('--background-image');
  root.style.setProperty('--image-dim', preferences.dim + '%');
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
  const needed = content.offsetHeight;
  if (available > 1 && needed > 0) content.style.setProperty('--fit-scale', String(Math.min(1, (available - 1) / needed)));
}

function applyQuizLayout(keepVisible = false) {
  const active = Boolean(current() && !session.finished && !session.waiting);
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
    const top = study.getBoundingClientRect().top;
    const viewport = window.visualViewport?.height || window.innerHeight;
    const inset = expanded ? 0 : Math.min(Math.max(0, top) + 12, viewport * .24);
    study.style.setProperty('--fit-height', (viewport - inset) + 'px');
    if (!expanded && (keepVisible || wasExpanded !== expanded) && !document.querySelector('dialog[open]')) {
      study.scrollIntoView({ block: 'nearest' });
    }
    updateFitScale();
  } else {
    study.style.removeProperty('--fit-height');
    byId('quiz-content').style.removeProperty('--fit-scale');
  }
}

function toggleExpanded(exit = false) {
  if (!current() || session.finished || session.waiting) return;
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
  element.append(make('span', 'shortcut', key));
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
  if (current() && !session.finished && !session.waiting) renderAnswerArea();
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
    settings: 'Restore the default appearance, shortcuts and round settings. Study progress stays saved.',
    data: 'Delete attempt history, bookmarks, mastery and the current round. Settings stay saved.',
    all: 'Restore the defaults and delete all study progress, including the current round.',
  };
  byId('reset-status').textContent = descriptions[resetScope];
  byId('reset-apply').hidden = !descriptions[resetScope];
  if (!byId('reset-apply').hidden) byId('reset-apply').focus();
}

function applyReset() {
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
  const delayed = attempts.filter(attempt => attempt.delayed && isGraded(attempt));
  const correct = delayed.filter(attempt => attempt.result === 'correct').length;
  const confident = delayed.filter(attempt => attempt.credit === 'recall').length;
  const accuracy = delayed.length ? Math.round(correct / delayed.length * 100) + '% (' + correct + '/' + delayed.length + ')' : 'No checks yet';
  byId('retention-summary').textContent = 'Delayed recall accuracy · ' + accuracy + (delayed.length ? ' · ' + confident + ' confident passes' : '');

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
  if (attempt.format === 'recall') return attempt.notes.trim() || 'Recalled aloud or mentally.';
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
    const question = questions.get(attempt.id);
    const entry = make('details', 'history-entry');
    const outcome = { correct: 'Correct', wrong: 'Missed', skipped: 'Skipped or unanswered' }[attempt.result];
    const confidence = attempt.confidence ? ' · ' + (attempt.format === 'recall'
      ? ['Missed or partial', 'Uncertain', 'Sure'][attempt.confidence - 1]
      : ['Guess', 'Somewhat sure', 'Sure'][attempt.confidence - 1]) : '';
    entry.append(make('summary', '', '#' + attempt.id + ' · ' + outcome + confidence + ' · ' + timeLabel(attempt.at)));
    const format = attempt.format === 'recall' ? 'Recall' : attempt.assisted ? 'Choices revealed' : 'Choices';
    const credit = attempt.credit === 'recall' ? ' · Mastery credit'
      : attempt.credit === 'recognition' ? ' · First recall scheduled' : '';
    const gap = attempt.gap >= DAY ? ' · ' + Math.floor(attempt.gap / DAY) + 'd since previous exposure' : '';
    const elapsed = attempt.elapsed ? ' · ' + remainingLabel(attempt.elapsed) + ' since opening' : '';
    entry.append(make('p', 'muted', modeNames[attempt.mode] + ' · ' + format + credit + gap + elapsed));
    entry.append(make('p', '', question.prompt));
    entry.append(make('p', '', describeSelection(attempt, question)));
    if (attempt.result === 'wrong' || (attempt.result === 'correct' && attempt.confidence > 0 && attempt.confidence < 3)) {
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
  download.download = 'ccna-recall-progress-' + new Date().toISOString().slice(0, 10) + '.json';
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
    if (input.files[0] === file) status.textContent = 'Choose a valid Modules 5–6 progress backup.';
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
for (const rating of [1, 2, 3]) {
  byId('rate-' + rating).addEventListener('click', () => gradeCurrent(rating));
}
byId('show-choices').addEventListener('click', showChoices);
byId('stop').addEventListener('click', () => {
  if (isExamOpen()) offerExamSubmission();
  else finishRound();
});
byId('exam-submit').addEventListener('click', () => submitExam());
byId('retry').addEventListener('click', () => {
  const mode = session.mode === 'exam' ? 'quiz' : session.mode;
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
byId('zoom').addEventListener('click', () => {
  const exhibit = byId('exhibit-img');
  byId('zoom-img').src = exhibit.src;
  byId('zoom-img').alt = exhibit.alt;
  byId('exhibit-dialog').showModal();
});
document.querySelectorAll('[data-close]').forEach(button => {
  button.addEventListener('click', () => button.closest('dialog').close());
});
document.addEventListener('keydown', onKey);

const mobile = window.matchMedia('(max-width: 750px)');
byId('settings').open = !mobile.matches;
mobile.addEventListener('change', event => { byId('settings').open = !event.matches; });
restoreSettings(restored.settings);
setupPreferences();
if (session) {
  if (!checkExamExpired()) renderRound();
} else if (poolFor(readSettings()).length) {
  startRound(readSettings());
} else {
  renderRound();
}
setInterval(tick, 1000);

