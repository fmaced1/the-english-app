import '@fontsource-variable/atkinson-hyperlegible-next';
import {
  ArrowLeft, ArrowRight, ArrowUp, ArrowUpRight, BookOpen, Check, ChevronRight,
  CircleCheck, Info, Pencil, RefreshCw, RotateCcw, TriangleAlert, Volume2, createIcons,
} from 'lucide';
import { loadContent, loadLesson, loadPhrasebook } from './content.js';
import { answerGuided, canSaveItPractice, compareItWriting, openItWriting, saveItDraft } from './it-practice.js';
import { itPracticeList, itPracticeView } from './it-practice-view.js';
import { progressView } from './progress-view.js';
import {
  advancePractice, canSaveProgress, currentActivity, getProgress, openExercise, revisitExplanation,
  lastStudiedLesson, rememberLesson, savePracticeDraft, saveResponse, startPractice,
} from './progress.js';
import {
  advanceReview, answerReview, canSaveReviews, configureReviewIntervals, createReviewLibrary, localDay,
  revealReviewHint, reviewLessonIds, reviewSnapshot, saveReviewDraft,
} from './review.js';
import { reviewView } from './review-view.js';
import {
  appFrame, errorPage, lessonUrl, lessonView, levelUrl, phrasebookView, practiceView, summaryView, trailView,
} from './views.js';
import './style.css';

const icons = {
  ArrowLeft, ArrowRight, ArrowUp, ArrowUpRight, BookOpen, Check, ChevronRight,
  CircleCheck, CircleInfo: Info, Pencil, RefreshCw, RotateCcw, TriangleAlert, Volume2,
};
const app = document.querySelector('#app');
let levels = [];
let entries = new Map();
const pendingLessons = new Map();
let contentError;
let phrasebook;
let pendingPhrasebook;
let reviewLibrary = new Map();
let unavailableReviews = new Set();
let renderedDay;
let loaded = false;
let navigating = false;
let navigationNumber = 0;

function getRoute() {
  const hash = location.hash.slice(1);
  const [name = '', id, stage] = hash.split('/');
  const lessonSection = name === 'licao' && ['explicacao', 'infografico', 'material', 'videos'].includes(stage);
  const phraseSection = /^ingles-ti\/frases\/(?:indice|[1-9]\d*)$/.test(hash);
  const section = lessonSection ? 'lesson-' + stage : phraseSection ? hash : '';
  return { name: name || 'trilha', id, stage, section };
}

function activeEntry() {
  const { name, id } = getRoute();
  return name === 'licao' ? entries.get(id) : undefined;
}

function activeItPractice() {
  const { name, id, section } = getRoute();
  if (name === 'ingles-ti' && !section && phrasebook?.status === 'fulfilled') {
    return phrasebook.value.practices?.find((practice) => practice.id === id);
  }
}

function goToLesson(id, stage) {
  location.hash = lessonUrl(id, stage);
}

function trailSelection(id) {
  const candidates = [...entries.values()].filter(({ summary }) => summary)
    .map((entry) => ({ ...entry, record: getProgress(entry.id) }));
  const studied = candidates.filter(({ record }) => record.attempt || record.result)
    .sort((first, second) => (second.record.updatedAt ?? 0) - (first.record.updatedAt ?? 0));
  const last = entries.get(lastStudiedLesson());
  const studyCode = last?.summary?.level ?? studied[0]?.summary.level;
  const study = levels.find(({ code }) => code === studyCode) ?? levels.find(({ lessons }) => lessons.some(({ summary }) => summary));
  const level = levels.find(({ code }) => code === id?.toUpperCase()) ?? study ?? levels[0];
  const suggested = studied.find(({ record }) => record.attempt)
    ?? candidates.find(({ summary, record }) => summary.level === study?.code && !record.result);

  return { levels, level, studyLevel: study?.code, suggested, practices: phrasebook?.value?.practices ?? [] };
}

function summaryActions(entry) {
  const index = levels.findIndex(({ code }) => code === entry.summary.level);
  const { lessons, challenge, code } = levels[index];
  const position = lessons.indexOf(entry);
  const next = position === -1 ? undefined : lessons.slice(position + 1).find(({ summary }) => summary);
  const toLesson = (item) => lessonUrl(item.id, getProgress(item.id).attempt ? 'pratica' : '');
  if (next) return [{ href: toLesson(next), label: 'Próxima lição' }];

  const actions = [];
  if (!entry.isChallenge && challenge) actions.push({ href: toLesson(challenge), label: 'Desafio de fechamento' });
  const nextLevel = levels[index + 1];
  if (nextLevel?.lessons.some(({ summary }) => summary)) {
    actions.push({ href: levelUrl(nextLevel.code), label: 'Explorar ' + nextLevel.code });
  }
  return actions.length ? actions : [{ href: levelUrl(code), label: 'Voltar ao nível ' + code }];
}

function focusSection(id) {
  const target = id && document.getElementById(id);
  if (!target) return false;
  const disclosure = target.closest('details');
  if (disclosure) disclosure.open = true;
  target.focus({ preventScroll: true });
  target.scrollIntoView();
  return true;
}

function render({ focus, toTop = false } = {}) {
  const { name, id, stage, section } = getRoute();
  const valid = [...entries.values()].filter(({ summary, isChallenge }) => summary && !isChallenge);
  const completed = valid.filter(({ id }) => getProgress(id).result).length;
  const reviews = loaded && !navigating && !contentError && ['trilha', 'revisao', 'progresso'].includes(name)
    ? reviewSnapshot(reviewLibrary, { start: name === 'revisao', unavailable: unavailableReviews }) : null;
  renderedDay = reviews?.today;
  let view;
  let title = 'Trilha de estudo';

  if (!loaded || navigating) {
    view = '<p class="panel empty" role="status">Carregando…</p>';
  } else if (name === 'ingles-ti') {
    title = 'Inglês para TI';
    const practice = activeItPractice();
    if (phrasebook.status === 'rejected') {
      view = errorPage('Não foi possível carregar o inglês para TI', phrasebook.reason);
    } else if (practice) {
      title = practice.title;
      view = itPracticeView(practice);
    } else if (id && !section) {
      view = '<section class="panel empty"><h1 id="view-title" tabindex="-1">Prática de TI indisponível</h1><a class="text-link" href="#ingles-ti">Voltar para Inglês para TI</a></section>';
    } else {
      view = phrasebookView(phrasebook.value, itPracticeList(phrasebook.value.practices));
    }
  } else if (contentError) {
    view = errorPage('Não foi possível carregar a trilha', contentError);
  } else if (name === 'trilha') {
    view = trailView(trailSelection(id), reviews);
  } else if (name === 'revisao') {
    title = 'Revisão de hoje';
    view = reviews.blocked ? errorPage('Não foi possível carregar a questão', entries.get(reviews.blocked).error) : reviewView(reviews);
  } else if (name === 'progresso') {
    title = 'Meu progresso';
    view = progressView(valid, completed, reviews, reviewLibrary, levels);
  } else if (name === 'licao') {
    const entry = activeEntry();
    if (entry?.error) {
      view = errorPage('Não foi possível abrir a lição', entry.error);
    } else if (!entry) {
      view = errorPage('Lição indisponível', { message: 'A lição solicitada não está no catálogo.', file: '/content/catalog.json', field: 'lessons' });
    } else {
      const record = getProgress(entry.id);
      title = entry.lesson.title;
      if (stage === 'pratica' && record.attempt) {
        view = practiceView(entry, record.attempt);
      } else if (record.result && (stage === 'resumo' || stage === 'pratica')) {
        view = summaryView(entry, record, summaryActions(entry));
      } else {
        view = lessonView(entry);
      }
    }
  } else {
    view = '<section class="panel empty"><h1 id="view-title" tabindex="-1">Página indisponível</h1><a class="text-link" href="#trilha">Voltar para a trilha</a></section>';
  }

  document.title = title + ' · The English App';
  app.querySelectorAll('audio').forEach((audio) => audio.pause());
  app.innerHTML = appFrame({ route: name, completed, total: valid.length, storageAvailable: canSaveProgress() && canSaveReviews() && canSaveItPractice(), view });
  createIcons({ icons, attrs: { 'aria-hidden': 'true', 'stroke-width': 1.8 } });
  if (focusSection(section)) return;
  if (toTop) window.scrollTo(0, 0);
  if (focus) document.getElementById(focus)?.focus({ preventScroll: toTop });
}

function fetchLesson(entry) {
  if (!entry?.summary || entry.lesson) return;
  if (!pendingLessons.has(entry.id)) {
    const pending = loadLesson(entry.id, { level: entry.summary.level }).then((lesson) => {
      entry.lesson = lesson;
      delete entry.error;
    }, (error) => { entry.error = error; }).finally(() => pendingLessons.delete(entry.id));
    pendingLessons.set(entry.id, pending);
  }
  return pendingLessons.get(entry.id);
}

function fetchPhrasebook() {
  pendingPhrasebook ??= loadPhrasebook().then((value) => { phrasebook = { value, status: 'fulfilled' }; },
    (reason) => { phrasebook = { reason, status: 'rejected' }; });
  return phrasebook ? undefined : pendingPhrasebook;
}

async function navigate({ focus, toTop = true } = {}) {
  if (!loaded) return;
  const navigation = ++navigationNumber;
  const { name, id } = getRoute();
  const entry = activeEntry();
  const updatesReviews = !contentError && ['trilha', 'revisao', 'progresso'].includes(name);
  const savedIds = updatesReviews ? reviewLessonIds(name === 'progresso') : new Set();
  const reviewEntries = updatesReviews ? [...entries.values()].filter(({ id, summary }) => {
    if (!summary) return false;
    const record = getProgress(id);
    return savedIds.has(id) || record.attempt || record.result;
  }) : [];
  const needsPhrasebook = name === 'ingles-ti' || (name === 'trilha' && !contentError
    && trailSelection(id).level.modules.some(({ practiceIds }) => practiceIds?.length));
  const requests = [fetchLesson(entry), ...reviewEntries.map(fetchLesson), needsPhrasebook && fetchPhrasebook()].filter(Boolean);

  if (requests.length) {
    navigating = true;
    render();
    await Promise.all(requests);
    if (navigation !== navigationNumber) return;
  }
  navigating = false;
  if (updatesReviews) {
    unavailableReviews = new Set(reviewEntries.filter(({ error }) => error).map(({ id }) => id));
    reviewLibrary = createReviewLibrary(reviewEntries);
  }
  if (entry?.lesson) rememberLesson(entry.id);
  render({ focus: focus && name === 'trilha' && id ? 'level-heading' : focus, toTop });
}

function renderFeedback() {
  render({ focus: 'activity-feedback' });
}

function enterExercise(lesson, activityId) {
  const attempt = getProgress(lesson.id).attempt;
  if (!attempt) return;
  const activity = currentActivity(lesson, attempt);
  if (activity.id !== activityId) return;
  const returning = attempt.exerciseId === activityId && attempt.revisitingExplanation;
  openExercise(lesson, activityId);
  if (!returning) {
    render({ toTop: true, focus: 'view-title' });
    return;
  }
  if (activity.type === 'choice') {
    const index = Math.max(0, activity.options.indexOf(attempt.draft));
    render({ focus: 'choice-' + index });
  } else if (activity.type === 'speaking') {
    render({ focus: 'reveal-model' });
  } else {
    render({ focus: 'answer' });
    const field = document.getElementById('answer');
    if (field) field.setSelectionRange(field.value.length, field.value.length);
  }
}

function toggleAudio(button) {
  const control = button.closest('.listen');
  const audio = control.querySelector('audio');
  if (!audio.paused) {
    audio.pause();
    return;
  }
  app.querySelectorAll('audio').forEach((other) => {
    if (other !== audio) other.pause();
  });
  control.querySelector('.audio-error').textContent = '';
  audio.play().catch((error) => {
    if (error.name !== 'AbortError') {
      control.querySelector('.audio-error').textContent = 'Não foi possível reproduzir ' + new URL(audio.src).pathname + '.';
    }
  });
}

for (const event of ['play', 'pause', 'ended']) {
  app.addEventListener(event, ({ target }) => {
    if (!(target instanceof HTMLAudioElement)) return;
    const button = target.closest('.listen').querySelector('button');
    const action = target.paused || target.ended ? 'Ouvir' : 'Pausar';
    button.querySelector('span').textContent = action;
    button.setAttribute('aria-label', button.getAttribute('aria-label').replace(/^(Ouvir|Pausar)/, action));
  }, true);
}

app.addEventListener('click', (event) => {
  if (event.target.closest('[data-skip]')) {
    event.preventDefault();
    document.getElementById('main-content').focus();
    return;
  }

  const sectionLink = event.target.closest('.lesson-index a');
  if (sectionLink?.hash === location.hash && focusSection(getRoute().section)) {
    event.preventDefault();
    return;
  }

  const button = event.target.closest('button[data-action]');
  if (!button) return;
  const { action, activity, reviewToken } = button.dataset;
  if (action === 'reload') {
    location.reload();
    return;
  }
  if (action === 'listen') {
    toggleAudio(button);
    return;
  }
  if (action === 'review-next') {
    advanceReview(reviewLibrary, reviewToken, undefined, unavailableReviews);
    render({ toTop: true, focus: 'view-title' });
    return;
  }
  if (action === 'review-hint') {
    if (button.getAttribute('aria-disabled') === 'true') return;
    if (revealReviewHint(reviewLibrary, reviewToken, undefined, unavailableReviews)) {
      document.getElementById('review-hint').hidden = false;
      button.setAttribute('aria-expanded', 'true');
      button.setAttribute('aria-disabled', 'true');
    } else {
      render({ toTop: true, focus: 'view-title' });
    }
    return;
  }
  if (action === 'it-open-writing') {
    const practice = activeItPractice();
    if (practice && practice.id === button.dataset.practice) {
      if (openItWriting(practice.id)) render({ focus: 'it-step-heading' });
    }
    return;
  }

  const lesson = activeEntry()?.lesson;
  if (!lesson) return;
  if (action === 'start') {
    startPractice(lesson);
    if (getRoute().stage === 'pratica') {
      render({ toTop: true, focus: 'view-title' });
    } else {
      goToLesson(lesson.id, 'pratica');
    }
  } else if (action === 'reveal') {
    saveResponse(lesson, activity);
    renderFeedback();
  } else if (action === 'open-exercise') {
    enterExercise(lesson, activity);
  } else if (action === 'revisit-explanation') {
    revisitExplanation(lesson, activity);
    render({ toTop: true, focus: 'view-title' });
  } else if (action === 'advance' || action === 'skip-speaking') {
    if (advancePractice(lesson, activity, action === 'skip-speaking')) {
      goToLesson(lesson.id, 'resumo');
    } else {
      render({ toTop: true, focus: 'view-title' });
    }
  }
});

app.addEventListener('submit', (event) => {
  const form = event.target;
  if (!form.matches('.answer-form')) return;
  event.preventDefault();

  const input = new FormData(form).get('answer');
  if (input === null) return;
  const textInput = form.querySelector('input[type="text"], textarea');
  if (textInput && !input.trim()) {
    textInput.setCustomValidity('Digite uma resposta.');
    textInput.reportValidity();
    return;
  }
  if (form.matches('.review-form')) {
    const saved = answerReview(reviewLibrary, form.dataset.reviewToken, input.trim(), undefined, unavailableReviews);
    render({ focus: saved ? 'review-feedback' : 'view-title' });
    return;
  }
  if (form.matches('.it-guided-form, .it-writing-form')) {
    const practice = activeItPractice();
    if (!practice || practice.id !== form.dataset.practice) return;
    if (form.matches('.it-guided-form')) {
      const saved = answerGuided(practice, input.trim());
      render({ focus: saved ? 'it-feedback' : 'view-title' });
    } else {
      const saved = compareItWriting(practice.id, input);
      render({ focus: saved ? 'it-comparison' : 'view-title' });
    }
    return;
  }

  const lesson = activeEntry()?.lesson;
  if (!lesson) return;
  const attempt = getProgress(lesson.id).attempt;
  if (!attempt) return;
  const activity = currentActivity(lesson, attempt);
  if (activity.id !== form.dataset.activity) {
    render({ focus: 'view-title' });
    return;
  }
  const answer = activity.type === 'choice' ? input : input.trim();
  if (!answer || (activity.type === 'choice' && !activity.options.includes(answer))) return;
  saveResponse(lesson, activity.id, answer);
  renderFeedback();
});

app.addEventListener('input', (event) => {
  const field = event.target;
  const form = field.form;
  if (!form?.matches('.answer-form') || field.name !== 'answer') return;
  if (field.matches('input[type="text"], textarea')) field.setCustomValidity('');
  if (form.matches('.practice-form')) {
    const lesson = activeEntry()?.lesson;
    if (lesson) savePracticeDraft(lesson, form.dataset.activity, field.value);
  } else if (form.matches('.review-form')) {
    saveReviewDraft(reviewLibrary, form.dataset.reviewToken, field.value, undefined, unavailableReviews);
  } else if (form.matches('.it-writing-form')) {
    const practice = activeItPractice();
    if (practice && practice.id === form.dataset.practice) saveItDraft(practice.id, field.value);
  }
});

window.addEventListener('hashchange', () => navigate({ focus: 'view-title' }));
document.addEventListener('visibilitychange', () => {
  const { name } = getRoute();
  if (!document.hidden && renderedDay && localDay() !== renderedDay && ['trilha', 'progresso', 'revisao'].includes(name)) navigate({ toTop: false });
});
history.scrollRestoration = 'manual';
render();
try {
  const catalog = await loadContent();
  configureReviewIntervals(catalog.reviewIntervals);
  levels = catalog.levels.map((level) => {
    const lessons = level.modules.flatMap((module) => module.entries.map((entry) => Object.assign(entry, { module })));
    if (level.challenge) level.challenge.module = { title: 'Fechamento do nível' };
    return { ...level, lessons };
  });
  entries = new Map(levels.flatMap(({ lessons, challenge }) => [...lessons, ...(challenge ? [challenge] : [])]).map((entry) => [entry.id, entry]));
} catch (error) {
  contentError = error;
}
loaded = true;
await navigate();
