import './infographic.css';

function escapeText(value) {
  return value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
}

export function infographicView(infographic, { embedded = false } = {}) {
  if (!infographic) return '';

  const { title, description, steps, reminder, recall } = infographic;
  const isSequence = infographic.layout === 'sequence';
  const listTag = isSequence ? 'ol' : 'ul';
  const layout = isSequence ? 'infographic-sequence' : 'infographic-choices';

  return `<figure class="${embedded ? '' : 'panel lesson-section '}lesson-infographic">
    <figcaption class="infographic-heading">
      <h2${embedded ? '' : ' id="lesson-infografico" tabindex="-1"'}>${escapeText(title)}</h2>
      <p>${escapeText(description)}</p>
    </figcaption>
    <${listTag} class="infographic-steps ${layout}" role="list">
      ${steps.map(({ label, labelLanguage = isSequence ? 'pt-BR' : 'en', rule, examples }) => `<li class="infographic-step">
        <h3 lang="${escapeText(labelLanguage)}">${escapeText(label)}</h3>
        <p>${escapeText(rule)}</p>
        <ul class="infographic-examples" role="list">
          ${examples.map(({ en, pt }) => `<li>
            <strong lang="en">${escapeText(en)}</strong>
            <span>${escapeText(pt)}</span>
          </li>`).join('')}
        </ul>
      </li>`).join('')}
    </${listTag}>
    ${reminder ? `<div class="infographic-reminder">
      <h3>${escapeText(reminder.title)}</h3>
      <p>${escapeText(reminder.text)}</p>
    </div>` : ''}
    ${recall ? `<div class="infographic-recall">
      <h3>Teste de memória</h3>
      <p>${escapeText(recall.question)}</p>
      <details>
        <summary>Conferir resposta</summary>
        <p>${escapeText(recall.answer)}</p>
      </details>
    </div>` : ''}
  </figure>`;
}
