import { getItPractice } from './it-practice.js';
import { answerFeedback, answerField, escape, icon, writingComparison, writingField } from './views.js';
import './it-practice.css';

export function itPracticeList(practices) {
  if (!practices?.length) return '';
  return `<section class="panel it-practice-section" aria-labelledby="it-practice-list">
    <h2 id="it-practice-list">Práticas escritas de TI</h2>
    <ul class="it-practice-list" role="list">
      ${practices.map(({ id, title, objective, level }) => {
        const record = getItPractice(id);
        const label = record.stage === 'complete' ? 'Ver resposta' : record.guided ? 'Retomar' : 'Praticar';
        const card = 'it-card-' + escape(id);
        return `<li>
          <a class="it-practice-link" href="#ingles-ti/${escape(id)}" aria-labelledby="${card}-action ${card}-title" aria-describedby="${card}-objective">
            <h3 id="${card}-title">${escape(title)}</h3>
            <p id="${card}-objective">${level ? `<span class="it-level">${escape(level)} · </span>` : ''}${escape(objective)}</p>
            <span class="it-practice-action" id="${card}-action">${label} ${icon('arrow-right')}</span>
          </a>
        </li>`;
      }).join('')}
    </ul>
  </section>`;
}

function guidedView(practice, response) {
  const { guided, id } = practice;
  return `<section class="panel exercise" aria-labelledby="it-step-heading">
    <span class="exercise-type">${icon('pencil')} Questão guiada</span>
    <h2 id="it-step-heading" tabindex="-1">${escape(guided.prompt)}</h2>
    <p class="exercise-sentence" lang="en">${escape(guided.sentence)}</p>
    ${response ? `
      ${answerFeedback({
        id: 'it-feedback', correct: response.correct, answer: response.answer,
        expected: guided.acceptedAnswers[0], explanation: guided.feedback,
      })}
      <div class="actions"><button type="button" class="button primary" data-action="it-open-writing" data-practice="${escape(id)}">Escrever resposta ${icon('arrow-right')}</button></div>` : `
      <form class="answer-form it-guided-form" data-practice="${escape(id)}">
        ${answerField('it-guided-answer')}
        <div class="actions"><button class="button primary" type="submit">Conferir resposta</button></div>
      </form>`}
  </section>`;
}

function writingView(practice, record) {
  const { writing, id } = practice;
  return `<section class="panel exercise" aria-labelledby="it-step-heading">
    <span class="exercise-type">${icon('pencil')} Resposta curta</span>
    <h2 id="it-step-heading" tabindex="-1">${escape(writing.prompt)}</h2>
    ${record.stage === 'complete' ? `
      ${writingComparison({ id: 'it-comparison', answer: record.writing, model: writing.model, criteria: writing.checklist })}
      <div class="actions"><button type="button" class="button secondary" data-action="it-open-writing" data-practice="${escape(id)}">Reescrever resposta</button></div>` : `
      <form class="answer-form it-writing-form" data-practice="${escape(id)}">
        ${writingField('it-written-answer', record.writing)}
        <div class="actions"><button class="button primary" type="submit">Comparar com o modelo</button></div>
      </form>`}
  </section>`;
}

export function itPracticeView(practice) {
  const record = getItPractice(practice.id);
  return `<div class="study-layout it-practice">
    <a class="back-link" href="#ingles-ti">${icon('arrow-left')} Voltar para Inglês para TI</a>
    <header class="panel study-heading">
      <h1 id="view-title" tabindex="-1">${escape(practice.title)}</h1>
      ${practice.level ? `<p class="it-level">Nível recomendado ${escape(practice.level)}</p>` : ''}
      <p>${escape(practice.scenario)}</p>
    </header>
    ${record.stage ? writingView(practice, record) : guidedView(practice, record.guided)}
  </div>`;
}
