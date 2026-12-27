import { displayReviewDate } from './review.js';
import { answerFeedback, answerField, countLabel, escape, icon, questionHeading, questionProgress } from './views.js';
import './review.css';

function localTime(day) {
  return `<time datetime="${escape(day)}">${displayReviewDate(day)}</time>`;
}

function reviewDescription(model) {
  if (model.current) return 'Continue de onde parou e escreva de memória.';
  if (model.unavailableDue) return 'Algumas questões estão temporariamente indisponíveis. Elas continuam na fila.';
  if (model.session) {
    return model.due.length
      ? 'Sessão concluída. As habilidades pendentes continuam na fila de revisão.'
      : 'Sessão concluída. Veja as próximas datas em Meu progresso.';
  }
  if (model.due.length) {
    return countLabel(model.due.length, 'habilidade disponível', 'habilidades disponíveis') + '. A sessão tem até cinco questões.';
  }
  if (model.planned.length) {
    return `Próxima revisão em ${localTime(model.planned[0].due)}.`;
  }
  return 'Responda a uma atividade da trilha para agendar a primeira revisão para o dia seguinte.';
}

function reviewQuestion(model) {
  const { session, current } = model;
  const { question, skill, variant, token } = current;
  const response = question.response;
  return `<div class="study-layout">
    <a class="back-link" href="#trilha">${icon('arrow-left')} Voltar para a trilha</a>
    ${questionProgress('Revisão de hoje', `Questão ${session.cursor + 1} de ${session.questions.length}`,
      session.cursor + Number(Boolean(response)), session.questions.length, 'Questões de revisão respondidas')}
    <section class="panel exercise question-panel" aria-labelledby="view-title">
      ${questionHeading(question.correction ? 'Questão de correção' : 'Escreva de memória', variant)}
      ${response ? `
        ${answerFeedback({
          id: 'review-feedback',
          correct: response.correct,
          answer: response.answer,
          expected: variant.acceptedAnswers[0],
          explanation: skill.feedback,
          note: `<p><strong lang="en">${escape(skill.example.en)}</strong> · ${escape(skill.example.pt)}</p>`,
        })}
        <p class="review-due">Próxima revisão desta habilidade em ${localTime(response.due)}.</p>
        <div class="actions question-actions">
          <button class="button primary" type="button" data-action="review-next" data-review-token="${escape(token)}">
            ${session.cursor + 1 < session.questions.length ? 'Próxima questão' : 'Concluir revisão'} ${icon('arrow-right')}
          </button>
        </div>` : `
        <form class="answer-form review-form" data-review-token="${escape(token)}">
          ${answerField('review-answer', question.draft)}
          <div class="actions question-actions">
            <button class="button primary" type="submit">Conferir resposta</button>
            <button class="button secondary" type="button" data-action="review-hint" data-review-token="${escape(token)}" aria-controls="review-hint" aria-expanded="${question.usedHint}" ${question.usedHint ? 'aria-disabled="true"' : ''}>Mostrar dica</button>
          </div>
          <div role="status">
            <p class="review-hint" id="review-hint" ${question.usedHint ? '' : 'hidden'}>${escape(skill.hint)}</p>
          </div>
        </form>`}
    </section>
  </div>`;
}

export function reviewView(model) {
  if (model.current) return reviewQuestion(model);
  const completed = model.session?.questions.filter(({ response, correction }) => response && !correction) ?? [];
  const recalled = completed.filter(({ response, usedHint }) => response.correct && !usedHint).length;
  return `<div class="study-layout">
    <section class="panel summary">
      <span class="icon-tile accent-tile">${icon(model.session ? 'circle-check' : 'rotate-ccw')}</span>
      <h1 id="view-title" tabindex="-1">${model.session && !model.unavailableDue ? 'Revisão de hoje concluída' : 'Revisão de hoje'}</h1>
      <p>${model.session && completed.length ? `Você acertou ${recalled} de ${countLabel(completed.length, 'questão', 'questões')} sem dica.` : reviewDescription(model)}</p>
      ${model.session && completed.length && model.unavailableDue ? `<p>${reviewDescription(model)}</p>` : ''}
      <div class="actions">
        <a class="button primary" href="#trilha">Continuar a trilha ${icon('arrow-right')}</a>
        <a class="button secondary" href="#progresso">Ver meu progresso</a>
        ${model.unavailableDue ? '<button type="button" class="button secondary" data-action="reload">Tentar novamente</button>' : ''}
      </div>
    </section>
  </div>`;
}

export function nextReviewView({ current, session, due, planned, blocked, unavailableDue }) {
  let value = 'Ainda sem data';
  let note = 'Responda a um exercício para agendar a primeira revisão.';
  let action;
  if (current) {
    value = 'Em andamento';
    note = `Questão ${session.cursor + 1} de ${session.questions.length}`;
    action = 'Retomar revisão';
  } else if (blocked) {
    value = 'Indisponível agora';
    note = 'As questões pendentes continuam na fila.';
    action = 'Ver revisão';
  } else if (due.length) {
    if (session) {
      value = 'Sessão de hoje concluída';
      note = countLabel(due.length, 'habilidade na fila', 'habilidades na fila');
    } else {
      value = 'Disponível hoje';
      note = countLabel(due.length, 'habilidade disponível', 'habilidades disponíveis');
      action = 'Começar revisão';
    }
  } else if (unavailableDue) {
    value = 'Indisponível agora';
    note = 'As questões pendentes continuam na fila.';
    action = 'Ver revisão';
  } else if (planned.length) {
    value = localTime(planned[0].due);
    note = escape(planned[0].skill.title);
  }
  return `<section class="panel overview-item" aria-labelledby="next-review-title">
    <h2 id="next-review-title">Próxima revisão</h2>
    <p class="overview-value">${value}</p>
    <p class="overview-note">${note}</p>
    ${action ? `<a class="text-link overview-action" href="#revisao">${action} ${icon('arrow-right')}</a>` : ''}
  </section>`;
}

function upcomingRows(cards, today) {
  return cards.map(({ skill, due }) => `<li>
    <div><strong>${escape(skill.title)}</strong><small>${escape(skill.lessonTitle)}</small></div>
    <div class="due-day">${localTime(due)}${due <= today ? `<small>${due < today ? 'Atrasada' : 'Hoje'}</small>` : ''}</div>
  </li>`).join('');
}

export function reviewScheduleView({ planned, today }) {
  if (!planned.length) return '';
  return `<details class="panel disclosure progress-disclosure">
    <summary>Próximas revisões</summary>
    <ul class="review-list" role="list">${upcomingRows(planned, today)}</ul>
  </details>`;
}

export function reviewScoresView(scores) {
  return `<details class="disclosure progress-disclosure">
    <summary>Acertos sem dica por dia</summary>
    ${scores.length ? `<ul class="review-list review-scores" role="list">
      ${scores.map(({ day, correct, total }) => `<li>
        ${localTime(day)}
        <progress value="${correct}" max="${total}" aria-label="Acertos sem dica em ${displayReviewDate(day)}"></progress>
        <span>${correct} de ${total}</span>
      </li>`).join('')}
    </ul>` : '<p class="indicator-note">O primeiro resultado aparece depois de responder uma revisão.</p>'}
  </details>`;
}
