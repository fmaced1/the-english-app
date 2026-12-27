import { getProgress, practiceStats } from './progress.js';
import { calendarDayGap, firstReviewAttempts, localDay } from './review.js';

export function learningMetrics(entries, library, history) {
  const records = new Map(entries.map(({ id }) => [id, getProgress(id)]));
  const lessons = entries.map(({ id, summary }) => ({
    id, title: summary.title, ...practiceStats(records.get(id)),
  })).filter(({ started }) => started > 0);
  const completion = {
    started: lessons.reduce((total, lesson) => total + lesson.started, 0),
    completed: lessons.reduce((total, lesson) => total + lesson.completed, 0),
  };
  const retention = { total: 0, correct: 0 };
  const bySkill = new Map();
  const lastReview = new Map();

  for (const attempt of firstReviewAttempts(history).sort((first, second) => first.day.localeCompare(second.day))) {
    const skill = library.get(attempt.key);
    if (!skill) continue;
    const firstPractice = (records.get(skill.lessonId) ?? getProgress(skill.lessonId)).studiedSkills?.[skill.id];
    // Para registros anteriores à medição de intervalos, use as datas registradas.
    const previous = lastReview.get(skill.key) ?? (Number.isFinite(firstPractice) ? localDay(new Date(firstPractice)) : null);
    const gap = attempt.spacingDays ?? (previous ? calendarDayGap(previous, attempt.day) : null);
    lastReview.set(skill.key, attempt.day);
    if (gap >= 7 && gap <= 14) {
      retention.total++;
      if (attempt.correct && !attempt.usedHint) retention.correct++;
    }

    if (!bySkill.has(skill.key)) bySkill.set(skill.key, { skill, total: 0, errors: 0, variants: new Map() });
    const item = bySkill.get(skill.key);
    item.total++;
    item.errors += Number(!attempt.correct);
    if (!item.variants.has(attempt.variantId)) item.variants.set(attempt.variantId, { total: 0, errors: 0 });
    const variant = item.variants.get(attempt.variantId);
    variant.total++;
    variant.errors += Number(!attempt.correct);
  }

  const errors = [...bySkill.values()].filter((row) => row.errors > 0)
    .sort((first, second) => second.errors - first.errors || second.errors / second.total - first.errors / first.total);
  const reviewAttempts = [...bySkill.values()].reduce((total, row) => total + row.total, 0);
  return { lessons, completion, retention, errors, reviewAttempts };
}
