import { audioUrl } from './content.js';
import { infographicView } from './infographic.js';
import { checkAnswer, currentActivity, getProgress, getResponse, practiceActivities } from './progress.js';
import { displayReviewDate } from './review.js';

export function escape(value) {
  const entities = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  return String(value).replace(/[&<>"']/g, (character) => entities[character]);
}

export function icon(name) {
  return '<i data-lucide="' + name + '" aria-hidden="true"></i>';
}

export function lessonUrl(id, stage = '') {
  return '#licao/' + escape(id) + (stage ? '/' + stage : '');
}

export function levelUrl(code) {
  return code ? '#trilha/' + code.toLowerCase() : '#trilha';
}

export function countLabel(count, singular, plural) {
  return count + ' ' + (count === 1 ? singular : plural);
}

export function lessonStatus(record) {
  if (record.attempt) return '<span class="lesson-status">Em andamento</span>';
  if (record.result) return '<span class="lesson-status is-complete">Concluída</span>';
  return '';
}

export function appFrame({ route, completed, total, storageAvailable, view }) {
  const onProgress = route === 'progresso';
  const onTrail = route === 'trilha';
  const onReview = route === 'revisao';
  const onPhrasebook = route === 'ingles-ti';
  return `
    <a class="skip-link" href="#main-content" data-skip>Ir para o conteúdo</a>
    <header class="site-header">
      <div class="site-header-inner">
        <a class="brand" href="#trilha" lang="en">
          <span class="brand-icon">${icon('book-open')}</span>
          <span>The English App</span>
        </a>
        <nav class="navigation" aria-label="Navegação principal">
          <a class="nav-link ${onTrail || onReview || route === 'licao' ? 'is-active' : ''}" href="#trilha" ${onTrail ? 'aria-current="page"' : ''}>
            Trilha de estudo
          </a>
          <a class="nav-link ${onProgress ? 'is-active' : ''}" href="#progresso" ${onProgress ? 'aria-current="page"' : ''}>
            Meu progresso
          </a>
          <a class="nav-link ${onPhrasebook ? 'is-active' : ''}" href="#ingles-ti" ${onPhrasebook ? 'aria-current="page"' : ''}>
            Inglês para TI
          </a>
        </nav>
        ${onProgress ? '' : `<div class="header-progress">
          <p>${completed} de ${countLabel(total, 'lição concluída', 'lições concluídas')}</p>
          <progress value="${completed}" max="${Math.max(total, 1)}" aria-label="Lições concluídas"></progress>
        </div>`}
      </div>
    </header>
    <main id="main-content" class="main-content" tabindex="-1">
      ${storageAvailable ? '' : '<p class="storage-notice" role="status">O navegador bloqueou o armazenamento local. O progresso desta sessão será perdido ao fechar ou atualizar a página.</p>'}
      ${view}
    </main>`;
}

export function contentError(error) {
  return `<div class="error-detail">
    <p><strong>${escape(error.message)}</strong></p>
    <p><code>${escape(error.file ?? '/content/')}</code> <span>·</span> <code>${escape(error.field ?? '$')}</code></p>
  </div>`;
}

export function errorPage(title, error) {
  return `<section class="panel error-panel">
    <div class="icon-tile peach">${icon('triangle-alert')}</div>
    <h1 id="view-title" tabindex="-1">${escape(title)}</h1>
    ${contentError(error)}
    <div class="actions">
      <button type="button" class="button primary" data-action="reload">${icon('refresh-cw')} Atualizar</button>
      <a class="button secondary" href="#trilha">Voltar para a trilha</a>
    </div>
  </section>`;
}

function lessonRow({ id, summary, error }) {
  if (error) {
    return `<li class="trail-lesson">
      <div class="lesson-row lesson-row-error">
        <div class="lesson-row-copy"><h4>${escape(summary?.title ?? id)}</h4>${contentError(error)}</div>
        <span class="lesson-row-meta"><span class="lesson-status is-unavailable">Indisponível</span></span>
      </div>
    </li>`;
  }
  const name = 'trail-lesson-' + escape(id);
  return `<li class="trail-lesson">
    <a class="lesson-row" href="${lessonUrl(id)}" aria-labelledby="${name}" aria-describedby="${name}-objective ${name}-meta">
      <div class="lesson-row-copy">
        <h4 id="${name}">${escape(summary.title)}</h4>
        <p id="${name}-objective">${escape(summary.objective)}</p>
      </div>
      <span class="lesson-row-meta" id="${name}-meta">${lessonStatus(getProgress(id))}</span>
      ${icon('chevron-right')}
    </a>
  </li>`;
}

function nextReviewNote(reviews) {
  if (reviews.blocked || reviews.unavailableDue) return 'Algumas questões de revisão estão temporariamente indisponíveis.';
  if (reviews.session && reviews.due.length) return 'Revisão de hoje concluída. As habilidades pendentes continuam na fila.';
  const next = reviews.planned[0];
  if (!next) return '';
  return `Próxima revisão em <time datetime="${escape(next.due)}">${displayReviewDate(next.due)}</time>.`;
}

function todayView(next, reviews, studyLevel) {
  const reviewAction = reviews.current ? 'Retomar revisão' : !reviews.session && reviews.due.length ? 'Começar revisão' : '';
  if (!reviewAction && !next && !studyLevel) return '';

  const attempt = next?.record.attempt;
  const lessonHref = next ? lessonUrl(next.id, attempt ? 'pratica' : '') : '';
  const item = next?.isChallenge ? 'desafio' : 'lição';
  const lessonAction = (attempt ? 'Retomar ' : 'Começar ') + item;
  let title;
  let detail = '';
  let href;
  let action;

  if (reviewAction) {
    title = 'Revisão de hoje';
    detail = reviews.current
      ? `Questão ${reviews.session.cursor + 1} de ${reviews.session.questions.length}`
      : countLabel(reviews.due.length, 'habilidade disponível para revisar', 'habilidades disponíveis para revisar');
    href = '#revisao';
    action = reviewAction;
  } else if (next) {
    title = next.summary.title;
    if (attempt && next.lesson) {
      const activities = practiceActivities(next.lesson);
      const current = currentActivity(next.lesson, attempt);
      detail = `Atividade ${activities.indexOf(current) + 1} de ${activities.length}`;
    }
    href = lessonHref;
    action = lessonAction;
  } else {
    title = 'Nível ' + studyLevel + ' concluído';
    href = '#progresso';
    action = 'Ver meu progresso';
  }

  const note = reviewAction ? '' : nextReviewNote(reviews);
  return `<section class="today" aria-labelledby="today-heading">
    <div class="today-copy">
      <h2 id="today-heading">Hoje</h2>
      <h3>${escape(title)}</h3>
      ${detail ? `<p>${escape(detail)}</p>` : ''}
      ${note ? `<p>${note}</p>` : ''}
    </div>
    <div class="today-actions">
      <a class="button primary" href="${href}">${action} ${icon('arrow-right')}</a>
      ${reviewAction && next ? `<a class="text-link today-alternative" href="${lessonHref}">${lessonAction}<span class="sr-only"> ${escape(next.summary.title)}</span></a>` : ''}
      ${!reviewAction && (reviews.blocked || reviews.unavailableDue) ? '<a class="text-link today-alternative" href="#revisao">Ver revisão</a>' : ''}
    </div>
  </section>`;
}

export function trailView({ levels, level, studyLevel, suggested, practices }, reviews) {
  const { code, objective, modules, challenge, upcoming } = level;
  const readyModules = modules.filter(({ entries, practiceIds }) => entries.length || practiceIds?.length);
  const available = readyModules.flatMap(({ entries }) => entries).filter(({ summary }) => summary);
  const completed = available.filter(({ id }) => getProgress(id).result).length;
  const practiceLinks = new Map(practices.map((practice) => [practice.id, practice]));

  return `<div class="trail">
    <header class="trail-heading">
      <h1 id="view-title" tabindex="-1">Trilha de estudo</h1>
    </header>
    ${todayView(suggested, reviews, studyLevel)}
    <section class="trail-level" aria-labelledby="level-heading">
      <nav class="level-navigation" aria-label="Níveis da trilha">
        ${levels.map(({ code: option }) => `<a href="${levelUrl(option)}" aria-label="Nível ${option}" ${option === code ? 'aria-current="page"' : ''}>${option}</a>`).join('')}
      </nav>
      <header class="level-heading">
        <h2 id="level-heading" tabindex="-1">Nível ${code}</h2>
        ${objective ? `<p>${escape(objective)}</p>` : ''}
        ${available.length ? `<p class="level-count">${completed} de ${countLabel(available.length, 'lição concluída', 'lições concluídas')}</p>` : ''}
      </header>
      ${readyModules.length || challenge ? `<div class="trail-catalog">
        ${readyModules.map((module, index) => {
          const practice = (module.practiceIds ?? []).map((id) => practiceLinks.get(id)).filter(Boolean);
          return `<section class="panel trail-module" aria-labelledby="trail-module-${index}">
            <header class="trail-module-heading"><h3 id="trail-module-${index}">${escape(module.title)}</h3></header>
            <ul class="trail-lessons" role="list">${module.entries.map(lessonRow).join('')}</ul>
            ${practice.length ? `<div class="module-practices">${practice.map(({ id, title }) =>
              `<a class="text-link" href="#ingles-ti/${escape(id)}">Inglês para TI · ${escape(title)} ${icon('arrow-up-right')}</a>`).join('')}</div>` : ''}
          </section>`;
        }).join('')}
        ${challenge ? `<section class="panel trail-module" aria-labelledby="challenge-heading">
          <header class="trail-module-heading"><h3 id="challenge-heading">Fechamento do nível</h3></header>
          <ul class="trail-lessons" role="list">${lessonRow(challenge)}</ul>
        </section>` : ''}
      </div>` : `<p class="panel empty">Em preparação.</p>`}
      ${upcoming?.length ? `<section class="panel" aria-labelledby="upcoming-heading">
        <h3 id="upcoming-heading">Próximos tópicos</h3>
        <ul>${upcoming.map(({ title }) => `<li>${escape(title)}</li>`).join('')}</ul>
      </section>` : ''}
    </section>
  </div>`;
}

function listenButton(path, label) {
  if (!path) return '';
  return `<div class="listen">
    <audio preload="none" src="${escape(audioUrl(path))}"></audio>
    <button class="listen-button" type="button" data-action="listen" aria-label="Ouvir ${escape(label)}">
      ${icon('volume-2')} <span>Ouvir</span>
    </button>
    <span class="audio-error" role="status"></span>
  </div>`;
}

function paragraphs(lines, language) {
  return `<div class="reading-prose" lang="${language}">${lines.map((line) => `<p>${escape(line)}</p>`).join('')}</div>`;
}

function lessonMaterials(lesson, ids, heading = 'h2') {
  const materials = lesson.materials?.filter(({ id }) => !ids || ids.includes(id));
  if (!materials?.length) return '';
  const beginner = lesson.level === 'A1' || lesson.level === 'A2';

  return `<div class="reading-materials">${materials.map(({ title, titleLanguage = 'en', kind, paragraphs: lines, transcript, audio, translation, glossary }) => {
    const listening = kind === 'listening';
    const translated = translation ? paragraphs(translation, 'pt-BR') : '';
    return `<section class="reading-material">
      <${heading} lang="${escape(titleLanguage)}">${escape(title)}</${heading}>
      ${listening ? `<div class="listening-actions">${listenButton(audio, title)}
          <details class="disclosure material-disclosure"><summary>Ver transcrição</summary>${paragraphs(transcript, 'en')}</details></div>`
        : paragraphs(lines, 'en')}
      ${translated ? (beginner && !listening ? `<div class="reading-translation">${translated}</div>`
        : `<details class="disclosure material-disclosure"><summary>Ver tradução</summary>${translated}</details>`) : ''}
      ${glossary ? `<details class="disclosure material-disclosure"><summary>Glossário</summary>
        <dl class="reading-glossary">${glossary.map(({ en, pt }) => `<div><dt lang="en">${escape(en)}</dt><dd>${escape(pt)}</dd></div>`).join('')}</dl>
      </details>` : ''}
    </section>`;
  }).join('')}</div>`;
}

function studyExplanation(explanation) {
  return `<div class="explanation">${explanation.trim().split(/\n\s*\n/).map((paragraph) => `<p>${escape(paragraph)}</p>`).join('')}</div>`;
}

const categories = {
  adjective: 'adjetivo',
  adverb: 'advérbio',
  conjunction: 'conjunção',
  expression: 'expressão',
  noun: 'substantivo',
  preposition: 'preposição',
  verb: 'verbo',
};

export function lessonView({ lesson, module }) {
  const record = getProgress(lesson.id);
  const beginner = lesson.level === 'A1' || lesson.level === 'A2';
  const materialKinds = new Set(lesson.materials?.map(({ kind }) => kind));
  const materialLabel = materialKinds.size === 2 ? 'Leitura e escuta' : materialKinds.has('reading') ? 'Leitura' : 'Escuta';
  const sections = [
    ['explicacao', 'Explicação'],
    ...(lesson.infographic ? [['infografico', 'Infográfico']] : []),
    ...(materialKinds.size ? [['material', materialLabel]] : []),
    ...(lesson.studyVideos?.length ? [['videos', 'Vídeos de apoio']] : []),
  ];
  return `<div class="study-layout lesson-overview">
    <a class="back-link" href="${levelUrl(lesson.level)}">${icon('arrow-left')} Voltar ao nível ${lesson.level}</a>
    <article class="lesson-page" aria-labelledby="view-title">
    <header class="panel study-heading lesson-intro">
      <div class="lesson-meta">
        <span>${escape(module.title)}</span>
        <span>Nível ${escape(lesson.level)}</span>
        ${lessonStatus(record)}
      </div>
      <h1 id="view-title" tabindex="-1">${escape(lesson.title)}</h1>
      <p>${escape(lesson.objective)}</p>
      <div class="actions">
        ${record.attempt
          ? `<a class="button primary" href="${lessonUrl(lesson.id, 'pratica')}">Retomar prática ${icon('arrow-right')}</a>`
          : `<button type="button" class="button primary" data-action="start">${record.result ? 'Refazer prática' : 'Começar prática'} ${icon('arrow-right')}</button>`}
        ${record.result ? `<a class="button secondary" href="${lessonUrl(lesson.id, 'resumo')}">Ver resultado</a>` : ''}
      </div>
      ${sections.length > 1 ? `<nav class="lesson-index" aria-label="Nesta lição">
        ${sections.map(([section, label]) => `<a class="text-link" href="${lessonUrl(lesson.id, section)}">${label}</a>`).join('')}
      </nav>` : ''}
    </header>
    <section class="panel lesson-section" aria-labelledby="lesson-explicacao">
      <h2 id="lesson-explicacao" tabindex="-1">Explicação</h2>
      ${studyExplanation(lesson.explanation)}
    </section>
    ${lesson.infographic ? infographicView(lesson.infographic) : ''}
    ${materialKinds.size ? `<section class="panel lesson-section" aria-labelledby="lesson-material">
      <h2 id="lesson-material" tabindex="-1">${materialLabel}</h2>
      ${lessonMaterials(lesson, undefined, 'h3')}
    </section>` : ''}
    <section class="panel lesson-section" aria-labelledby="lesson-examples">
      <h2 id="lesson-examples">Exemplos</h2>
      <ul class="examples" role="list">${lesson.examples.map((example) => `<li>
        <div class="example-copy">
          <p class="example-en" lang="en">${escape(example.en)}</p>
          ${beginner ? `<p class="example-translation">${escape(example.pt)}</p>` : `<details class="disclosure material-disclosure">
            <summary>Ver tradução</summary><p class="example-translation">${escape(example.pt)}</p></details>`}
          ${example.context ? `<p class="example-context">${escape(example.context)}</p>` : ''}
        </div>
        ${listenButton(example.audio, example.en)}
      </li>`).join('')}</ul>
    </section>
    ${studyVideoDisclosure(lesson.studyVideos, true)}
    ${lesson.vocabulary.length ? `<details class="panel disclosure lesson-vocabulary">
      <summary>Vocabulário</summary>
      <dl class="vocabulary">${lesson.vocabulary.map((word) => `<div>
        <dt lang="en">${escape(word.en)}</dt>
        <dd>
          ${escape(word.pt)} <small>${escape(Object.hasOwn(categories, word.category) ? categories[word.category] : word.category)}</small>
          ${word.example ? `<p class="vocabulary-example" lang="en">${escape(word.example)}</p>` : ''}
        </dd>
      </div>`).join('')}</dl>
    </details>` : ''}
    </article>
  </div>`;
}

const activityLabels = {
  choice: 'Escolha uma alternativa',
  text: 'Resposta escrita',
  writing: 'Escrita livre',
  speaking: 'Prática em voz alta',
};

export function questionProgress(title, position, completed, total, label) {
  return `<div class="panel practice-progress">
    <div><strong>${escape(title)}</strong> <span>${escape(position)}</span></div>
    <progress value="${completed}" max="${total}" aria-label="${escape(label)}"></progress>
  </div>`;
}

export function questionHeading(label, { prompt, sentence }) {
  return `<header class="question-heading">
    <p>${escape(label)}</p>
    <h1 id="view-title" tabindex="-1">${escape(prompt)}</h1>
    ${sentence ? `<p class="exercise-sentence" lang="en">${escape(sentence)}</p>` : ''}
  </header>`;
}

export function answerField(id, draft) {
  return `<label class="answer-label" for="${id}">Sua resposta</label>
    <input type="text" id="${id}" lang="en" name="answer" value="${escape(draft ?? '')}" required
      autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="send" />`;
}

export function writingField(id, draft) {
  return `<label class="answer-label" for="${id}">Sua resposta</label>
    <textarea id="${id}" name="answer" lang="en" rows="5" required>${escape(draft ?? '')}</textarea>`;
}

function comparisonCriteria(criteria) {
  if (!criteria?.length) return '';
  return `<div class="comparison-guide"><h3>O que comparar</h3>
    <ul>${criteria.map((point) => `<li>${escape(point)}</li>`).join('')}</ul></div>`;
}

export function writingComparison({ id, answer, model, criteria }) {
  return `<div class="writing-feedback" id="${id}" tabindex="-1" role="group" aria-label="Comparação com o modelo">
    <div class="writing-comparison">
      <section><h3>Sua resposta</h3><p lang="en">${escape(answer)}</p></section>
      <section><h3>Modelo de resposta</h3><p lang="en">${escape(model)}</p></section>
    </div>
    ${comparisonCriteria(criteria)}
  </div>`;
}

export function answerFeedback({ id, correct, answer, expected, explanation, note = '', language = 'en' }) {
  return `<div class="feedback answer-feedback ${correct ? 'feedback-correct' : 'feedback-incorrect'}" id="${id}" tabindex="-1"
    role="group" aria-labelledby="${id}-heading" aria-describedby="${id}-answers ${id}-explanation">
    <h2 id="${id}-heading">${icon(correct ? 'circle-check' : 'circle-info')} ${correct ? 'Resposta correta' : 'Resposta incorreta'}</h2>
    <dl class="feedback-answers" id="${id}-answers">
      <div><dt>Sua resposta</dt><dd lang="${escape(language)}">${escape(answer)}</dd></div>
      ${correct ? '' : `<div><dt>Resposta esperada</dt><dd lang="${escape(language)}">${escape(expected)}</dd></div>`}
    </dl>
    <p id="${id}-explanation">${escape(explanation)}</p>
    ${note}
  </div>`;
}

function skipSpeakingButton(activity) {
  return `<button class="button secondary" type="button" data-action="skip-speaking" data-activity="${escape(activity.id)}">Pular atividade oral</button>`;
}

function revisitExplanationButton(activity) {
  return `<button class="button secondary" type="button" data-action="revisit-explanation" data-activity="${escape(activity.id)}">Rever explicação</button>`;
}

function studyVideoLink(video) {
  return `<a class="study-video" href="${escape(new URL(video.url).href)}" target="_blank" rel="noopener noreferrer">
    <span>
      <strong>${escape(video.title)}</strong>
      <small>${escape(video.language)} · ${escape(video.source)}<span class="sr-only"> · Abre em nova aba</span></small>
      ${video.focus ? `<span class="study-video-focus">${escape(video.focus)}</span>` : ''}
    </span>
    ${icon('arrow-up-right')}
  </a>`;
}

function studyVideoDisclosure(videos, boxed = false) {
  if (!videos?.length) return '';
  return `<details class="${boxed ? 'panel ' : ''}disclosure study-video-options">
    <summary${boxed ? ' id="lesson-videos"' : ''}>Vídeos de apoio</summary>
    <ul class="study-video-list" role="list">
      ${videos.map((video) => `<li>${studyVideoLink(video)}</li>`).join('')}
    </ul>
  </details>`;
}

function studyMaterials(lesson, activity, revisiting) {
  const study = activity.study;
  const videoIds = study?.videoIds ?? (study?.videoId ? [study.videoId] : undefined);
  const videos = videoIds ? videoIds.map((id) => lesson.studyVideos.find((video) => video.id === id)) : lesson.studyVideos;
  const example = study?.example ?? lesson.examples[0];
  return `<section class="panel exercise material" aria-labelledby="view-title">
    <span class="material-label">Material de estudo</span>
    <h1 id="view-title" tabindex="-1">${escape(study?.title ?? 'Revise a lição')}</h1>
    ${studyExplanation(study?.explanation ?? lesson.explanation)}

    <figure class="study-example" aria-labelledby="example-caption">
      <figcaption id="example-caption">${example.parts || example.context ? 'Exemplo comentado' : 'Exemplo'}</figcaption>
      ${example.parts ? `<ol class="study-parts" role="list">
        ${example.parts.map((part) => `<li>
          <strong lang="en">${escape(part.en)}</strong>
          <span>${escape(part.label)}</span>
        </li>`).join('')}
      </ol>` : `<strong class="example-en" lang="en">${escape(example.en)}</strong>`}
      <p>${escape(example.pt)}</p>
      ${example.context ? `<p>${escape(example.context)}</p>` : ''}
    </figure>

    <div class="actions material-actions">
      <button class="button primary" type="button" data-action="open-exercise" data-activity="${escape(activity.id)}">${revisiting ? 'Voltar à resposta' : 'Ir para o exercício'} ${icon('arrow-right')}</button>
      ${activity.type === 'speaking' ? skipSpeakingButton(activity) : ''}
    </div>
    ${lesson.infographic ? `<details class="disclosure study-support">
      <summary>Infográfico explicativo</summary>
      ${infographicView(lesson.infographic, { embedded: true })}
    </details>` : ''}
    ${studyVideoDisclosure(videos)}
  </section>`;
}

function choiceFields(activity, draft) {
  return `<fieldset class="choices">
    <legend class="sr-only">Alternativas</legend>
    ${activity.options.map((option, index) => `<label class="option">
        <input type="radio" name="answer" id="choice-${index}" value="${escape(option)}" ${draft === option ? 'checked' : ''} required />
        <span lang="${escape(activity.optionsLanguage ?? 'en')}">${escape(option)}</span>
        <span class="option-selection" aria-hidden="true">Selecionada</span>
      </label>`).join('')}
  </fieldset>`;
}

function writtenActivity(activity, response, draft) {
  const openWriting = activity.type === 'writing';
  if (response) {
    if (openWriting) return writingComparison({ id: 'activity-feedback', answer: response.answer, model: activity.modelAnswer, criteria: activity.criteria });
    return answerFeedback({
      id: 'activity-feedback',
      correct: checkAnswer(activity, response.answer),
      answer: response.answer,
      expected: activity.correctAnswer ?? activity.acceptedAnswers?.[0],
      explanation: activity.feedback,
      language: activity.optionsLanguage,
    });
  }
  const field = openWriting ? writingField('answer', draft)
    : activity.type === 'choice' ? choiceFields(activity, draft) : answerField('answer', draft);
  return `<form class="answer-form practice-form" data-activity="${escape(activity.id)}">
    ${field}
    <div class="actions question-actions">
      <button class="button primary" type="submit">${openWriting ? 'Comparar com o modelo' : 'Conferir resposta'}</button>
      ${revisitExplanationButton(activity)}
    </div>
  </form>`;
}

function exerciseView(lesson, activity, response, last, draft) {
  const speaking = activity.type === 'speaking';
  return `<section class="panel exercise question-panel" aria-labelledby="view-title">
      ${questionHeading(activityLabels[activity.type], activity)}
      ${activity.materialIds ? `<details class="disclosure question-material"><summary>Consultar material</summary>${lessonMaterials(lesson, activity.materialIds)}</details>` : ''}
      ${speaking ? `
        ${response?.skipped ? '<p class="speaking-tip">Atividade oral pulada.</p>' : response ? `<div class="feedback speaking-feedback" id="activity-feedback" tabindex="-1">
          <h2>Frase-modelo</h2>
          <p class="model-answer" lang="en">${escape(activity.modelAnswer)}</p>
          ${listenButton(activity.audio, activity.modelAnswer)}
          ${comparisonCriteria(activity.criteria)}
        </div>` : `<p class="speaking-tip">Tente dizer a frase antes de revelar a resposta e comparar.</p>
          <div class="actions question-actions">
            <button class="button primary" id="reveal-model" type="button" data-action="reveal" data-activity="${escape(activity.id)}">Revelar frase-modelo</button>
            ${revisitExplanationButton(activity)}
            ${skipSpeakingButton(activity)}
          </div>`}
      ` : writtenActivity(activity, response, draft)}
      ${response ? `<div class="actions question-actions">
        <button class="button primary" type="button" data-action="advance" data-activity="${escape(activity.id)}">${last ? 'Ver resultado' : 'Próxima questão'} ${icon('arrow-right')}</button>
      </div>` : ''}
    </section>`;
}

export function practiceView({ lesson }, attempt) {
  const activities = practiceActivities(lesson);
  const activity = currentActivity(lesson, attempt);
  const position = activities.indexOf(activity) + 1;
  const response = getResponse(attempt, activity);
  const last = activities.every((item) => item.id === activity.id || getResponse(attempt, item));
  const opened = attempt.exerciseId === activity.id;
  const revisiting = opened && attempt.revisitingExplanation;
  const done = activities.filter((item) => getResponse(attempt, item)).length;

  return `<div class="study-layout">
    <a class="back-link" href="${lessonUrl(lesson.id)}">${icon('arrow-left')} Voltar para a lição</a>
    ${questionProgress(lesson.title, `Atividade ${position} de ${activities.length}`, done, activities.length, 'Atividades finalizadas')}
    ${response || (opened && !revisiting)
      ? exerciseView(lesson, activity, response, last, attempt.draft)
      : studyMaterials(lesson, activity, revisiting)}
  </div>`;
}

export function summaryView({ lesson, isChallenge }, record, actions) {
  const { correct, total, speaking, writing } = record.result;
  const oralCounts = [];
  if (speaking?.completed) oralCounts.push(countLabel(speaking.completed, 'atividade oral feita', 'atividades orais feitas'));
  if (speaking?.skipped) oralCounts.push(countLabel(speaking.skipped, 'atividade oral pulada', 'atividades orais puladas'));

  return `<div class="study-layout">
    <a class="back-link" href="${levelUrl(lesson.level)}">${icon('arrow-left')} Voltar ao nível ${lesson.level}</a>
    <section class="panel summary">
      <div class="icon-tile green">${icon('circle-check')}</div>
      <h1 id="view-title" tabindex="-1">${isChallenge ? 'Desafio concluído' : 'Lição concluída'}</h1>
      <p>${escape(lesson.title)}</p>
      ${total ? `<div class="score"><strong>${correct} <span>/ ${total}</span></strong><p>${writing ? 'Acertos nas questões com correção' : 'Acertos na prática escrita'}</p></div>` : ''}
      ${writing ? `<p class="oral-result">${countLabel(writing, 'atividade de escrita livre feita', 'atividades de escrita livre feitas')}</p>` : ''}
      ${oralCounts.length ? `<p class="oral-result">${oralCounts.join(' · ')}</p>` : ''}
      <div class="actions">
        ${actions.map(({ href, label }, index) => `<a class="button ${index ? 'secondary' : 'primary'}" href="${escape(href)}">${escape(label)} ${icon('arrow-right')}</a>`).join('')}
        ${record.attempt
          ? `<a class="button secondary" href="${lessonUrl(lesson.id, 'pratica')}">Retomar prática</a>`
          : `<button class="button secondary" type="button" data-action="start">${icon('rotate-ccw')} Refazer prática</button>`}
      </div>
    </section>
  </div>`;
}

export function phrasebookView({ groups }, practices) {
  const indexId = 'ingles-ti/frases/indice';
  return `<div class="study-layout phrasebook">
    <header class="study-heading">
      <h1 id="view-title" tabindex="-1">Inglês para TI</h1>
    </header>
    ${practices}
    <nav class="panel phrase-index" aria-labelledby="${indexId}">
      <h2 id="${indexId}" tabindex="-1">Frases por situação</h2>
      <ul role="list">${groups.map(({ title }, index) => `<li><a class="text-link" href="#ingles-ti/frases/${index + 1}">${escape(title)} ${icon('chevron-right')}</a></li>`).join('')}</ul>
    </nav>
    ${groups.map(({ title, phrases }, index) => `<section class="panel phrase-group" aria-labelledby="ingles-ti/frases/${index + 1}">
      <h2 id="ingles-ti/frases/${index + 1}" tabindex="-1">${escape(title)}</h2>
      <ul class="phrase-list" role="list">
        ${phrases.map(({ en, pt, context }) => `<li>
          <p class="phrase-en" lang="en">${escape(en)}</p>
          <p class="phrase-pt">${escape(pt)}</p>
          <p class="phrase-context">${escape(context)}</p>
        </li>`).join('')}
      </ul>
      <a class="text-link phrase-index-return" href="#${indexId}">${icon('arrow-up')} Voltar ao índice de frases</a>
    </section>`).join('')}
  </div>`;
}
