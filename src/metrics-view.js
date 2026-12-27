import { countLabel, escape, lessonUrl } from './views.js';
import './metrics.css';

const percent = new Intl.NumberFormat('pt-BR', { style: 'percent', maximumFractionDigits: 0 });

function indicator(title, count, total, note) {
  return `<div class="indicator">
    <h3>${title}</h3>
    ${total ? `<p class="indicator-value"><strong>${count} de ${total}</strong> <span>${percent.format(count / total)}</span></p>` : ''}
    ${note ? `<p class="indicator-note">${note}</p>` : ''}
  </div>`;
}

function skillErrors(rows) {
  return rows.map(({ skill, errors, total, variants }) => `<li>
    <details class="disclosure metric-skill">
      <summary>${escape(skill.title)} <span>${errors} de ${total} com erro</span></summary>
      <a class="text-link" href="${lessonUrl(skill.lessonId)}">${escape(skill.lessonTitle)}</a>
      <ul class="metric-variants" aria-label="Resultados por questão" role="list">
        ${skill.variants.filter(({ id }) => variants.has(id)).map(({ id, prompt, sentence }) => {
          const stats = variants.get(id);
          return `<li>
            <p>${escape(prompt)}</p>
            ${sentence ? `<p class="variant-sentence" lang="en">${escape(sentence)}</p>` : ''}
            <small>${stats.errors} de ${stats.total} com erro</small>
          </li>`;
        }).join('')}
      </ul>
    </details>
  </li>`).join('');
}

export function learningMetricsView({ completion, retention, errors, reviewAttempts }, scores) {
  const errorNote = reviewAttempts
    ? `${countLabel(reviewAttempts, 'primeira resposta analisada', 'primeiras respostas analisadas')} nas revisões.`
    : 'O primeiro resultado aparece depois de responder uma revisão.';
  return `<section class="panel learning-metrics" aria-labelledby="learning-metrics-title">
    <h2 id="learning-metrics-title">Indicadores de aprendizagem</h2>
    <div class="metric-grid">
      ${indicator('Tentativas concluídas', completion.completed, completion.started,
        completion.started ? '' : 'O primeiro dado aparece ao iniciar uma prática.')}
      ${indicator('Acertos sem dica após 7 a 14 dias', retention.correct, retention.total, retention.total
        ? 'Primeiras respostas em revisões nesse intervalo desde a última prática ou revisão.'
        : 'O primeiro resultado aparece ao responder uma revisão nesse intervalo desde a última prática ou revisão.')}
    </div>
    ${scores}
    <details class="disclosure progress-disclosure">
      <summary>Habilidades com mais erros</summary>
      <p class="indicator-note">${errorNote}</p>
      ${errors.length ? `<ul class="metric-errors" role="list">${skillErrors(errors)}</ul>` : ''}
      ${reviewAttempts && !errors.length ? '<p class="indicator-note">Nenhum erro nas primeiras respostas.</p>' : ''}
    </details>
  </section>`;
}
