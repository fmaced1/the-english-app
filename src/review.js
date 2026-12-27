import { checkAnswer, getProgress, getResponse, isScoredActivity } from './progress.js';

const storageKey = 'the-english-app:reviews:v1';
const defaultIntervals = [1, 3, 7, 14, 30];
let intervals = defaultIntervals;
const dailyLimit = 5;
const dateFormat = new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' });
const emptyState = () => ({ cards: {}, history: [], session: null });
let memory = emptyState();
let storageAvailable = true;

export function localDay(date = new Date()) {
  return [
    String(date.getFullYear()).padStart(4, '0'),
    String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0'),
  ].join('-');
}

function calendarDate(day, offset = 0) {
  const [year, month, date] = day.split('-').map(Number);
  return new Date(year, month - 1, date + offset, 12);
}

function daysAfter(day, interval) {
  return localDay(calendarDate(day, interval));
}

export function displayReviewDate(day) {
  return dateFormat.format(calendarDate(day));
}

export function calendarDayGap(earlier, later) {
  return (Date.parse(later + 'T00:00:00Z') - Date.parse(earlier + 'T00:00:00Z')) / 86_400_000;
}

export function configureReviewIntervals(configured = defaultIntervals) {
  intervals = configured;
}

export function canSaveReviews() {
  return storageAvailable;
}

function read() {
  if (!storageAvailable) return memory;
  try {
    const value = JSON.parse(localStorage.getItem(storageKey) ?? 'null');
    memory = value?.cards && Array.isArray(value.history) ? value : emptyState();
  } catch (error) {
    if (error instanceof SyntaxError) memory = emptyState();
    else storageAvailable = false;
  }
  return memory;
}

function persist(state) {
  memory = state;
  if (!storageAvailable) return;
  try {
    localStorage.setItem(storageKey, JSON.stringify(state));
  } catch {
    storageAvailable = false;
  }
}

export function createReviewLibrary(entries) {
  const library = new Map();
  for (const { lesson, module } of entries) {
    if (!lesson?.reviewSkills?.length) continue;
    for (const skill of lesson.reviewSkills) {
      const written = lesson.activities.filter((activity) => activity.skillId === skill.id && isScoredActivity(activity));
      if (!written.length) continue;
      const key = lesson.id + '/' + skill.id;
      library.set(key, { ...skill, key, lessonId: lesson.id, lessonTitle: lesson.title, topic: module.id ?? module.title, written });
    }
  }
  return library;
}

export function reviewLessonIds(includeHistory = false) {
  const state = read();
  return new Set([
    ...Object.keys(state.cards),
    ...(includeHistory ? state.history.map(({ key }) => key) : []),
    ...(state.session?.questions ?? []).map(({ key }) => key),
  ].map((key) => key.split('/')[0]));
}

function enrollSkills(state, library, today) {
  const records = new Map();
  let changed = false;

  for (const skill of library.values()) {
    if (Object.hasOwn(state.cards, skill.key)) continue;
    if (!records.has(skill.lessonId)) records.set(skill.lessonId, getProgress(skill.lessonId));
    const record = records.get(skill.lessonId);
    const practicedAt = record.studiedSkills?.[skill.id];
    const hasLegacyResult = record.result && !record.studiedSkills;
    const hasLegacyAnswer = skill.written.some((activity) => getResponse(record.attempt, activity));
    if (!Number.isFinite(practicedAt) && !hasLegacyResult && !hasLegacyAnswer) continue;

    const timestamp = practicedAt ?? record.updatedAt;
    const practiceDay = Number.isFinite(timestamp) ? localDay(new Date(timestamp)) : today;
    state.cards[skill.key] = { stage: 0, practiceDay, due: daysAfter(practiceDay, intervals[0]) };
    changed = true;
  }
  return changed;
}

function findVariant(library, question) {
  return library.get(question.key)?.variants.find(({ id }) => id === question.variantId);
}

function unavailableLesson(unavailable, { key }) {
  const id = key.split('/')[0];
  return unavailable.has(id) ? id : undefined;
}

function reviewState(library, today, unavailable) {
  const state = read();
  let changed = enrollSkills(state, library, today);
  const session = state.session;
  if (session?.day === today) {
    const active = session.questions[session.cursor];
    if (active?.response && !findVariant(library, active) && !unavailableLesson(unavailable, active)) {
      session.cursor++;
      changed = true;
    }
    const pending = session.questions.slice(session.cursor);
    const existing = pending.filter((question) => findVariant(library, question) || unavailableLesson(unavailable, question));
    if (existing.length !== pending.length) {
      session.questions.splice(session.cursor, pending.length, ...existing);
      changed = true;
    }
  }
  if (changed) persist(state);
  return state;
}

function plannedCards(state, library) {
  return [...library.values()]
    .filter((skill) => Object.hasOwn(state.cards, skill.key))
    .map((skill) => ({ skill, due: state.cards[skill.key].due }))
    .sort((first, second) => first.due.localeCompare(second.due));
}

function questionFor(skill, previousId, correction = false) {
  const previous = skill.variants.findIndex(({ id }) => id === previousId);
  const variant = skill.variants[(previous + 1) % skill.variants.length];
  return { key: skill.key, variantId: variant.id, correction, usedHint: false };
}

function createSession(state, due, today) {
  const remaining = [...due];
  const questions = [];
  let previousTopic;

  while (remaining.length && questions.length < dailyLimit) {
    // Entre habilidades com o mesmo vencimento, alterne o assunto quando possível.
    const index = remaining.findIndex(({ skill, due }) => due === remaining[0].due && skill.topic !== previousTopic);
    const [{ skill }] = remaining.splice(Math.max(0, index), 1);
    questions.push(questionFor(skill, state.cards[skill.key].lastVariantId));
    previousTopic = skill.topic;
  }
  state.session = { day: today, cursor: 0, questions };
  persist(state);
}

function questionToken(session, question) {
  return [session.day, session.cursor, question.key, question.variantId].join('/');
}

function currentQuestion(state, library, today) {
  const session = state.session;
  if (session?.day !== today) return null;
  const question = session.questions[session.cursor];
  if (!question) return null;
  const skill = library.get(question.key);
  const variant = findVariant(library, question);
  if (!variant) return null;
  return { question, skill, variant, token: questionToken(session, question) };
}

export function firstReviewAttempts(history) {
  const seen = new Set();
  return history.filter((attempt) => {
    const key = attempt.day + '/' + attempt.key;
    if (attempt.correction || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function dailyScores(history) {
  const scores = new Map();
  for (const attempt of firstReviewAttempts(history)) {
    if (!scores.has(attempt.day)) scores.set(attempt.day, { day: attempt.day, correct: 0, total: 0 });
    const score = scores.get(attempt.day);
    score.total++;
    if (attempt.correct && !attempt.usedHint) score.correct++;
  }
  return [...scores.values()].sort((first, second) => first.day.localeCompare(second.day)).slice(-7);
}

export function reviewSnapshot(library, { start = false, unavailable = new Set(), now = new Date() } = {}) {
  const today = localDay(now);
  const state = reviewState(library, today, unavailable);
  const planned = plannedCards(state, library);
  const due = planned.filter((card) => card.due <= today);
  if (start && due.length && state.session?.day !== today) createSession(state, due, today);
  const session = state.session?.day === today ? state.session : null;
  const active = session?.questions[session.cursor];
  const blocked = active && unavailableLesson(unavailable, active);
  const unavailableDue = Object.entries(state.cards).filter(([key, { due }]) => due <= today && unavailableLesson(unavailable, { key })).length;
  return { today, planned, due, session, blocked, unavailableDue, current: currentQuestion(state, library, today), scores: dailyScores(state.history), history: state.history };
}

function pendingQuestion(library, token, now, unavailable) {
  const today = localDay(now);
  const state = reviewState(library, today, unavailable);
  const current = currentQuestion(state, library, today);
  if (current && current.token === token && !current.question.response) return { state, current, today };
}

export function saveReviewDraft(library, token, value, now = new Date(), unavailable = new Set()) {
  const pending = pendingQuestion(library, token, now, unavailable);
  if (!pending) return;
  pending.current.question.draft = value;
  persist(pending.state);
}

export function revealReviewHint(library, token, now = new Date(), unavailable = new Set()) {
  const pending = pendingQuestion(library, token, now, unavailable);
  if (!pending || pending.current.question.usedHint) return false;
  pending.current.question.usedHint = true;
  persist(pending.state);
  return true;
}

function addCorrection(session, skill, variantId) {
  const insertAt = session.cursor + 2;
  if (insertAt > session.questions.length || insertAt >= dailyLimit) return;
  if (session.questions.length === dailyLimit) {
    // Deixe o último item pendente para outra sessão, sem remover uma correção já agendada.
    const defer = session.questions.findLastIndex((question, index) => index >= insertAt && !question.correction);
    if (defer === -1) return;
    session.questions.splice(defer, 1);
  }
  session.questions.splice(insertAt, 0, questionFor(skill, variantId, true));
}

function timeSinceExposure(state, skill, card, today) {
  const progress = getProgress(skill.lessonId);
  const practicedAt = progress.lastPracticedSkills?.[skill.id] ?? progress.studiedSkills?.[skill.id];
  const practiceDay = Number.isFinite(practicedAt) ? localDay(new Date(practicedAt)) : card.practiceDay;
  const lastReview = card.lastReviewDay ?? state.history.findLast(({ key, day, correction }) => key === skill.key && day <= today && !correction)?.day;
  const lastExposure = [practiceDay, lastReview].filter((day) => day && day <= today).sort().at(-1);
  return lastExposure ? calendarDayGap(lastExposure, today) : undefined;
}

export function answerReview(library, token, answer, now = new Date(), unavailable = new Set()) {
  const pending = pendingQuestion(library, token, now, unavailable);
  if (!pending || !answer.trim()) return false;
  const { state, current, today } = pending;

  const { question, skill, variant } = current;
  const card = state.cards[question.key];
  const correct = checkAnswer(variant, answer);
  const recalled = correct && !question.usedHint;
  let spacingDays;
  if (!question.correction) {
    spacingDays = timeSinceExposure(state, skill, card, today);
    if (recalled) card.stage = Math.min(card.stage + 1, intervals.length - 1);
    if (!correct) card.stage = 0;
    card.due = daysAfter(today, recalled ? intervals[card.stage] : intervals[0]);
    card.lastReviewDay = today;
    if (!correct) addCorrection(state.session, skill, variant.id);
  }
  card.lastVariantId = variant.id;
  question.response = { correct, answer, due: card.due };
  delete question.draft;
  state.history.push({
    key: question.key, variantId: variant.id, day: today, correct, usedHint: question.usedHint, correction: question.correction,
    ...(spacingDays === undefined ? {} : { spacingDays }),
  });
  persist(state);
  return true;
}

export function advanceReview(library, token, now = new Date(), unavailable = new Set()) {
  const today = localDay(now);
  const state = reviewState(library, today, unavailable);
  const current = currentQuestion(state, library, today);
  if (!current || current.token !== token || !current.question.response) return false;
  state.session.cursor++;
  persist(state);
  return true;
}
