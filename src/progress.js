const key = 'the-english-app:progress:v1';
const lastLessonKey = 'the-english-app:last-lesson';
let memory = {};
let lastLesson;
let storageAvailable = true;

function read() {
  if (storageAvailable) {
    try {
      const value = JSON.parse(localStorage.getItem(key) ?? '{}');
      memory = value && typeof value === 'object' && !Array.isArray(value) ? value : {};
    } catch (error) {
      if (!(error instanceof SyntaxError)) storageAvailable = false;
      memory = {};
    }
  }
  return memory;
}

function update(id, change) {
  const progress = read();
  if (!Object.hasOwn(progress, id)) progress[id] = {};
  const record = progress[id];
  change(record);
  record.updatedAt = Date.now();
  if (storageAvailable) {
    try {
      localStorage.setItem(key, JSON.stringify(progress));
    } catch {
      storageAvailable = false;
    }
  }
}

export function getProgress(id) {
  const progress = read();
  return Object.hasOwn(progress, id) ? progress[id] : {};
}

export function canSaveProgress() {
  return storageAvailable;
}

export function lastStudiedLesson() {
  if (storageAvailable) {
    try {
      lastLesson = localStorage.getItem(lastLessonKey);
    } catch {
      storageAvailable = false;
    }
  }
  return lastLesson;
}

export function rememberLesson(id) {
  lastLesson = id;
  if (storageAvailable) {
    try {
      localStorage.setItem(lastLessonKey, id);
    } catch {
      storageAvailable = false;
    }
  }
}

export function practiceStats(record) {
  if (record.practiceStats) return record.practiceStats;
  const completed = Number(Boolean(record.result));
  return { started: completed + Number(Boolean(record.attempt)), completed };
}

export function startPractice(lesson, repeat = false) {
  update(lesson.id, (record) => {
    if (record.attempt && !repeat) return;
    record.practiceStats ??= practiceStats(record);
    record.practiceStats.started++;
    record.attempt = { activityId: practiceActivities(lesson)[0].id, responses: {} };
  });
}

export function getResponse(attempt, activity) {
  const value = attempt?.responses[activity.id];
  return value?.type === activity.type ? value : undefined;
}

export function practiceActivities(lesson) {
  const written = lesson.activities.filter((activity) => activity.type !== 'speaking');
  const oral = lesson.activities.filter((activity) => activity.type === 'speaking');
  return [...written, ...oral];
}

export function currentActivity(lesson, attempt) {
  const activities = practiceActivities(lesson);
  const saved = activities.find((activity) => activity.id === attempt?.activityId);
  const pending = activities.find((activity) => !getResponse(attempt, activity));
  if (saved?.type === 'speaking' && pending && pending.type !== 'speaking') return pending;
  return saved ?? pending ?? activities.at(-1);
}

export function openExercise(lesson, activityId) {
  update(lesson.id, (record) => {
    const attempt = record.attempt;
    if (!attempt || currentActivity(lesson, attempt).id !== activityId) return;
    if (attempt.exerciseId !== activityId) delete attempt.draft;
    attempt.activityId = activityId;
    attempt.exerciseId = activityId;
    delete attempt.revisitingExplanation;
  });
}

function unansweredExercise(lesson, attempt, activityId) {
  if (!attempt || attempt.exerciseId !== activityId || attempt.revisitingExplanation) return;
  const activity = currentActivity(lesson, attempt);
  if (activity.id === activityId && !getResponse(attempt, activity)) return activity;
}

export function revisitExplanation(lesson, activityId) {
  update(lesson.id, ({ attempt }) => {
    if (unansweredExercise(lesson, attempt, activityId)) attempt.revisitingExplanation = true;
  });
}

export function savePracticeDraft(lesson, activityId, value) {
  update(lesson.id, ({ attempt }) => {
    const activity = unansweredExercise(lesson, attempt, activityId);
    if (!activity || activity.type === 'speaking') return;
    attempt.draft = value;
  });
}

export function checkAnswer(activity, answer) {
  if (activity.type === 'choice') return activity.correctAnswer === answer;
  const normalize = (value) => value.trim().toLowerCase();
  return activity.acceptedAnswers.some((accepted) => normalize(accepted) === normalize(answer));
}

export function isScoredActivity({ type }) {
  return type === 'choice' || type === 'text';
}

export function saveResponse(lesson, activityId, answer) {
  update(lesson.id, (record) => {
    const attempt = record.attempt;
    const activity = unansweredExercise(lesson, attempt, activityId);
    if (!activity) return;
    attempt.responses[activity.id] = { type: activity.type, answer };
    delete attempt.draft;
    if (activity.skillId && isScoredActivity(activity)) {
      const practicedAt = Date.now();
      record.studiedSkills ??= {};
      record.lastPracticedSkills ??= {};
      record.lastPracticedSkills[activity.skillId] = practicedAt;
      if (!Object.hasOwn(record.studiedSkills, activity.skillId)) {
        record.studiedSkills[activity.skillId] = practicedAt;
      }
    }
  });
}

export function advancePractice(lesson, activityId, skipSpeaking = false) {
  let finished = false;
  update(lesson.id, (record) => {
    const attempt = record.attempt;
    if (!attempt) return;
    const activity = currentActivity(lesson, attempt);
    if (activity.id !== activityId) return;
    const response = getResponse(attempt, activity);
    if (skipSpeaking && activity.type === 'speaking' && !response) {
      attempt.responses[activity.id] = { type: 'speaking', skipped: true };
    } else if (!response) {
      return;
    }

    const next = practiceActivities(lesson).find((item) => !getResponse(attempt, item));
    if (next) {
      attempt.activityId = next.id;
      delete attempt.exerciseId;
      delete attempt.revisitingExplanation;
      delete attempt.draft;
      return;
    }
    const scored = lesson.activities.filter(isScoredActivity);
    const oral = lesson.activities.filter((item) => item.type === 'speaking');
    const writing = lesson.activities.filter((item) => item.type === 'writing').length;
    record.practiceStats ??= practiceStats(record);
    record.practiceStats.completed++;
    record.result = {
      correct: scored.filter((item) => checkAnswer(item, getResponse(attempt, item).answer)).length,
      total: scored.length,
    };
    if (writing) record.result.writing = writing;
    if (oral.length) {
      const skipped = oral.filter((item) => getResponse(attempt, item).skipped).length;
      record.result.speaking = { completed: oral.length - skipped, skipped };
    }
    delete record.attempt;
    finished = true;
  });
  return finished;
}
