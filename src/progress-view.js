import { learningMetrics } from './learning-metrics.js';
import { learningMetricsView } from './metrics-view.js';
import { getProgress, practiceStats } from './progress.js';
import { nextReviewView, reviewScheduleView, reviewScoresView } from './review-view.js';
import { countLabel, escape, icon, lessonStatus, lessonUrl, levelUrl } from './views.js';

function lessonResult(result) {
  if (result.total) return result.correct + ' de ' + countLabel(result.total, 'questão escrita correta', 'questões escritas corretas');
  if (result.writing) return 'Escrita livre concluída';
  return result.speaking?.completed === 0 ? 'Prática em voz alta pulada' : 'Prática em voz alta concluída';
}

function lessonRows(entries) {
  return entries.map(({ id, summary }) => {
    const record = getProgress(id);
    const { attempt, result } = record;
    const { started, completed } = practiceStats(record);
    const stage = attempt ? 'pratica' : result ? 'resumo' : '';
    const action = attempt ? 'Retomar prática' : result ? 'Ver resultado' : 'Abrir lição';
    const rowId = 'progress-lesson-' + escape(id);
    return `<li>
      <a class="progress-row" href="${lessonUrl(id, stage)}" aria-labelledby="${rowId} ${rowId}-action" aria-describedby="${rowId}-summary">
        <div class="progress-copy">
          <strong id="${rowId}">${escape(summary.title)}</strong>
          <div id="${rowId}-summary">
            <p>${lessonStatus(record) || 'A começar'}</p>
            ${result ? `<p>${escape(lessonResult(result))}</p>` : ''}
            ${started ? `<p>${completed} de ${started} tentativas concluídas</p>` : ''}
          </div>
        </div>
        <span class="progress-row-action" id="${rowId}-action">${action} ${icon('chevron-right')}</span>
      </a>
    </li>`;
  }).join('');
}

export function progressView(entries, completed, reviews, library, levels) {
  const total = entries.length;
  const metrics = learningMetrics(entries, library, reviews.history);
  return `<div class="study-layout progress-page">
    <header class="study-heading"><h1 id="view-title" tabindex="-1">Meu progresso</h1></header>
    <div class="progress-overview">
      <section class="panel overview-item" aria-labelledby="trail-completion-title">
        <h2 id="trail-completion-title">Conclusão da trilha</h2>
        ${total ? `<p class="overview-value">${completed} de ${total}</p>
          <p class="overview-note">${total === 1 ? 'Lição concluída' : 'Lições concluídas'}</p>
          <progress value="${completed}" max="${total}" aria-label="Lições concluídas"></progress>`
          : '<p class="overview-note">Nenhuma lição está disponível.</p>'}
      </section>
      ${nextReviewView(reviews)}
    </div>
    ${total ? `<section class="panel progress-levels" aria-labelledby="level-progress-title">
      <h2 id="level-progress-title">Por nível</h2>
      <ul role="list">${levels.map(({ code, challenge }) => {
        const lessons = entries.filter(({ summary }) => summary.level === code);
        if (!lessons.length) return '';
        const finished = lessons.filter(({ id }) => getProgress(id).result).length;
        const challengeDone = challenge && getProgress(challenge.id).result;
        return `<li>
          <a class="progress-level-row" href="${levelUrl(code)}">
            <strong>${code}</strong>
            <span>${finished} de ${countLabel(lessons.length, 'lição concluída', 'lições concluídas')}${challengeDone ? ' · Desafio concluído' : ''}</span>
            ${icon('chevron-right')}
          </a>
        </li>`;
      }).join('')}</ul>
    </section>` : ''}
    ${learningMetricsView(metrics, reviewScoresView(reviews.scores))}
    ${total || reviews.planned.length ? `<div class="progress-details">
      ${total ? `<details class="panel disclosure progress-disclosure">
        <summary>Progresso por lição</summary>
        ${levels.map(({ code }) => {
          const lessons = entries.filter(({ summary }) => summary.level === code);
          return lessons.length ? `<section class="progress-level-lessons"><h3>Nível ${code}</h3>
            <ul class="progress-list" role="list">${lessonRows(lessons)}</ul></section>` : '';
        }).join('')}
      </details>` : ''}
      ${reviewScheduleView(reviews)}
    </div>` : ''}
  </div>`;
}
