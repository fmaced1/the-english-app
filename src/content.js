const version = 1;
const catalogFile = 'catalog.json';
const phrasebookFile = 'english-for-it.json';
const idPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const levelCodes = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];

class ContentError extends Error {
  constructor(file, field, message) {
    super(message);
    this.file = '/content/' + file;
    this.field = field;
  }
}

function isObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function isText(value) {
  return typeof value === 'string' && value.trim().length > 0;
}

function isId(value) {
  return isText(value) && idPattern.test(value);
}

function isNonEmptyList(value) {
  return Array.isArray(value) && value.length > 0;
}

function validator(file) {
  return (condition, field, message) => {
    if (!condition) throw new ContentError(file, field, message);
  };
}

function validateRoot(value, verify) {
  verify(isObject(value), '$', 'O conteúdo deve ser um objeto JSON.');
  verify(value.schemaVersion === version, 'schemaVersion', 'A versão de formato deve ser 1.');
}

async function fetchContent(file, options = {}) {
  try {
    return await fetch('/content/' + file, { cache: 'no-cache', ...options });
  } catch {
    throw new ContentError(file, '$', 'Não foi possível acessar o arquivo. Confira se o servidor local está rodando.');
  }
}

async function readJson(file) {
  const response = await fetchContent(file, { headers: { Accept: 'application/json' } });
  const type = response.headers.get('Content-Type') ?? '';
  if (!response.ok || type.includes('text/html')) {
    const reason = response.ok || response.status === 404 ? 'Arquivo não encontrado.' : 'Falha de leitura (HTTP ' + response.status + ').';
    throw new ContentError(file, '$', reason);
  }
  try {
    return await response.json();
  } catch (error) {
    throw new ContentError(file, '$', 'JSON inválido. ' + error.message);
  }
}

function validateCatalog(catalog) {
  const verify = validator(catalogFile);
  verify(isObject(catalog), '$', 'O conteúdo deve ser um objeto JSON.');
  verify([1, 2].includes(catalog.schemaVersion), 'schemaVersion', 'A versão de formato deve ser 1 ou 2.');
  if (catalog.reviewIntervals !== undefined) {
    const intervals = catalog.reviewIntervals;
    verify(Array.isArray(intervals) && intervals.length === 5 && intervals[0] === 1
      && intervals.every((days, index) => Number.isSafeInteger(days) && days > 0 && (!index || days > intervals[index - 1])),
      'reviewIntervals', 'Informe cinco intervalos inteiros e crescentes, começando em 1 dia.');
    const lastDate = new Date();
    lastDate.setDate(lastDate.getDate() + intervals.at(-1));
    verify(lastDate.getFullYear() <= 9999, 'reviewIntervals', 'Informe intervalos que caibam no calendário.');
  }
  const indexed = catalog.schemaVersion === 2;
  const moduleIds = new Set();
  const lessonIds = new Set();

  function registerLesson(id, field) {
    verify(isId(id) && !lessonIds.has(id), field, 'Use um ID único com letras minúsculas, números ou hífens.');
    lessonIds.add(id);
    if (indexed) verify(Object.hasOwn(catalog.lessons, id), field, 'Inclua os metadados desta lição em lessons.');
  }

  function validateModules(modules, path) {
    verify(Array.isArray(modules), path, 'Informe uma lista ordenada de módulos.');
    modules.forEach((module, index) => {
      const field = path + '[' + index + ']';
      verify(isObject(module), field, 'Cada módulo deve ser um objeto.');
      verify(isText(module.title), field + '.title', 'Informe o título do módulo.');
      if (indexed || module.id !== undefined) {
        verify(isId(module.id) && !moduleIds.has(module.id), field + '.id', 'Use um ID único com letras minúsculas, números ou hífens.');
        moduleIds.add(module.id);
      }
      if (module.description !== undefined) {
        verify(isText(module.description), field + '.description', 'Informe uma descrição em texto.');
      }
      if (module.practiceIds !== undefined) {
        verify(Array.isArray(module.practiceIds) && module.practiceIds.every(isId)
          && new Set(module.practiceIds).size === module.practiceIds.length, field + '.practiceIds', 'Informe IDs distintos de práticas de TI.');
      }
      verify(Array.isArray(module.lessonIds), field + '.lessonIds', 'Informe uma lista de IDs de lições.');
      module.lessonIds.forEach((id, position) => registerLesson(id, field + '.lessonIds[' + position + ']'));
    });
  }

  if (!indexed) {
    validateModules(catalog.modules, 'modules');
    return;
  }

  verify(isObject(catalog.lessons), 'lessons', 'Informe o índice de lições por ID.');
  verify(Array.isArray(catalog.levels) && catalog.levels.length === levelCodes.length, 'levels', 'Informe os seis níveis de A1 a C2.');
  catalog.levels.forEach((level, index) => {
    const field = 'levels[' + index + ']';
    verify(isObject(level) && level.code === levelCodes[index], field + '.code', 'Os níveis devem seguir a ordem de A1 a C2.');
    verify(isText(level.objective), field + '.objective', 'Informe o objetivo do nível.');
    validateModules(level.modules, field + '.modules');
    if (level.challengeId !== undefined) registerLesson(level.challengeId, field + '.challengeId');
  });

  for (const [id, summary] of Object.entries(catalog.lessons)) {
    const field = 'lessons.' + id;
    verify(lessonIds.has(id), field, 'Inclua esta lição em um nível do catálogo.');
    verify(isObject(summary), field, 'Informe os metadados da lição.');
    for (const key of ['title', 'objective']) {
      verify(isText(summary[key]), field + '.' + key, 'Informe um texto não vazio.');
    }
  }
}

function validateAudio(audio, field, verify, audioReferences) {
  if (audio === undefined) return;
  const parts = typeof audio === 'string' ? audio.split('/') : [];
  verify(
    parts.length > 1 && parts[0] === 'media' && parts.slice(1).every((part) => isText(part) && !/^[.]|[\\?#:%]/.test(part)),
    field,
    'Informe um caminho relativo dentro de media/, como media/exemplo.wav.',
  );
  audioReferences.push({ field, path: parts.map(encodeURIComponent).join('/') });
}

function isHttpsUrl(value) {
  if (!isText(value)) return false;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !url.username && !url.password;
  } catch {
    return false;
  }
}

function validateStudyVideos(videos, verify) {
  const ids = new Set();
  if (videos === undefined) return ids;
  verify(Array.isArray(videos), 'studyVideos', 'Informe uma lista de vídeos.');
  videos.forEach((video, index) => {
    const field = 'studyVideos[' + index + ']';
    verify(isObject(video), field, 'Cada vídeo deve ser um objeto.');
    verify(isId(video.id) && !ids.has(video.id), field + '.id', 'Use um ID único com letras minúsculas, números ou hífens.');
    ids.add(video.id);
    for (const name of ['title', 'source', 'language']) {
      verify(isText(video[name]), field + '.' + name, 'Informe um texto não vazio.');
    }
    verify(isHttpsUrl(video.url), field + '.url', 'Informe um endereço HTTPS válido.');
    if (video.focus !== undefined) {
      verify(isText(video.focus), field + '.focus', 'Informe em texto o que observar no vídeo.');
    }
  });
  return ids;
}

function validateStudy(study, field, verify, videoIds) {
  if (study === undefined) return;
  verify(isObject(study), field, 'O material de estudo deve ser um objeto.');
  verify(isText(study.title), field + '.title', 'Informe um título para o material.');
  verify(isText(study.explanation), field + '.explanation', 'Informe a explicação em português.');
  verify(isObject(study.example), field + '.example', 'Informe um exemplo visual.');
  verify(isText(study.example.pt), field + '.example.pt', 'Informe a tradução do exemplo.');
  verify(isNonEmptyList(study.example.parts), field + '.example.parts', 'Informe ao menos uma parte do exemplo.');
  study.example.parts.forEach((part, index) => {
    const partField = field + '.example.parts[' + index + ']';
    verify(isObject(part), partField, 'Cada parte do exemplo deve ser um objeto.');
    verify(isText(part.label), partField + '.label', 'Informe o papel dessa parte da frase.');
    verify(isText(part.en), partField + '.en', 'Informe o trecho em inglês.');
  });
  if (study.videoId !== undefined) {
    verify(videoIds.has(study.videoId), field + '.videoId', 'Use um dos IDs informados em studyVideos.');
  }
  if (study.videoIds !== undefined) {
    verify(Array.isArray(study.videoIds), field + '.videoIds', 'Informe uma lista ordenada de IDs de vídeos.');
    const seen = new Set();
    study.videoIds.forEach((id, index) => {
      const idField = field + '.videoIds[' + index + ']';
      verify(videoIds.has(id), idField, 'Use um dos IDs informados em studyVideos.');
      verify(!seen.has(id), idField, 'Informe cada vídeo uma vez.');
      seen.add(id);
    });
  }
}

function validateInfographic(infographic, verify) {
  if (infographic === undefined) return;
  verify(isObject(infographic), 'infographic', 'O infográfico deve ser um objeto.');
  verify(isText(infographic.title), 'infographic.title', 'Informe um título para o infográfico.');
  verify(isText(infographic.description), 'infographic.description', 'Informe a descrição do infográfico.');
  verify(['sequence', 'choices'].includes(infographic.layout), 'infographic.layout', 'Use sequence ou choices.');
  verify(isNonEmptyList(infographic.steps), 'infographic.steps', 'Informe pelo menos uma parte do infográfico.');
  infographic.steps.forEach((step, index) => {
    const field = 'infographic.steps[' + index + ']';
    verify(isObject(step), field, 'Cada parte deve ser um objeto.');
    verify(isText(step.label), field + '.label', 'Informe o nome da parte.');
    if (step.labelLanguage !== undefined) {
      verify(['en', 'pt-BR'].includes(step.labelLanguage), field + '.labelLanguage', 'Use en ou pt-BR.');
    }
    verify(isText(step.rule), field + '.rule', 'Informe a regra em português.');
    verify(isNonEmptyList(step.examples), field + '.examples', 'Informe ao menos um exemplo.');
    step.examples.forEach((example, exampleIndex) => {
      const exampleField = field + '.examples[' + exampleIndex + ']';
      verify(isObject(example), exampleField, 'Cada exemplo deve ser um objeto.');
      verify(isText(example.en), exampleField + '.en', 'Informe a expressão em inglês.');
      verify(isText(example.pt), exampleField + '.pt', 'Informe a tradução em português.');
    });
  });
  if (infographic.reminder !== undefined) {
    verify(isObject(infographic.reminder), 'infographic.reminder', 'A dica deve ser um objeto.');
    verify(isText(infographic.reminder.title), 'infographic.reminder.title', 'Informe o título da dica.');
    verify(isText(infographic.reminder.text), 'infographic.reminder.text', 'Informe o texto da dica.');
  }
  if (infographic.recall !== undefined) {
    verify(isObject(infographic.recall), 'infographic.recall', 'A pergunta de revisão deve ser um objeto.');
    verify(isText(infographic.recall.question), 'infographic.recall.question', 'Informe a pergunta de revisão.');
    verify(isText(infographic.recall.answer), 'infographic.recall.answer', 'Informe a resposta de revisão.');
  }
}

function validateReviewSkills(skills, verify) {
  const skillIds = new Set();
  if (skills === undefined) return skillIds;
  verify(Array.isArray(skills), 'reviewSkills', 'Informe uma lista de habilidades.');
  skills.forEach((skill, index) => {
    const field = 'reviewSkills[' + index + ']';
    verify(isObject(skill), field, 'Cada habilidade deve ser um objeto.');
    verify(isId(skill.id) && !skillIds.has(skill.id), field + '.id', 'Informe um ID único para a habilidade.');
    skillIds.add(skill.id);
    for (const name of ['title', 'hint', 'feedback']) {
      verify(isText(skill[name]), field + '.' + name, 'Informe um texto não vazio.');
    }
    verify(isObject(skill.example), field + '.example', 'Informe um exemplo de correção.');
    verify(isText(skill.example.en), field + '.example.en', 'Informe a frase em inglês.');
    verify(isText(skill.example.pt), field + '.example.pt', 'Informe a tradução em português.');
    verify(Array.isArray(skill.variants) && skill.variants.length >= 2, field + '.variants', 'Informe pelo menos duas questões escritas de revisão.');
    const variantIds = new Set();
    skill.variants.forEach((variant, variantIndex) => {
      const path = field + '.variants[' + variantIndex + ']';
      verify(isObject(variant), path, 'Cada questão de revisão deve ser um objeto.');
      verify(isId(variant.id) && !variantIds.has(variant.id), path + '.id', 'Informe um ID único para a questão.');
      variantIds.add(variant.id);
      verify(isText(variant.prompt), path + '.prompt', 'Informe o enunciado.');
      if (variant.sentence !== undefined) {
        verify(isText(variant.sentence), path + '.sentence', 'Informe a frase em inglês.');
      }
      verify(isNonEmptyList(variant.acceptedAnswers), path + '.acceptedAnswers', 'Informe pelo menos uma resposta aceita.');
      variant.acceptedAnswers.forEach((answer, answerIndex) => {
        verify(isText(answer), path + '.acceptedAnswers[' + answerIndex + ']', 'Informe uma resposta em texto.');
      });
    });
  });
  return skillIds;
}

function validateMaterials(materials, verify, audioReferences) {
  const ids = new Set();
  if (materials === undefined) return ids;
  verify(isNonEmptyList(materials), 'materials', 'Informe ao menos um material.');
  materials.forEach((material, index) => {
    const field = 'materials[' + index + ']';
    verify(isObject(material), field, 'Informe um material de estudo.');
    verify(isId(material.id) && !ids.has(material.id), field + '.id', 'Informe um ID único para o material.');
    ids.add(material.id);
    verify(isText(material.title), field + '.title', 'Informe o título do material.');
    if (material.titleLanguage !== undefined) {
      verify(['en', 'pt-BR'].includes(material.titleLanguage), field + '.titleLanguage', 'Use en ou pt-BR.');
    }
    verify(['reading', 'listening'].includes(material.kind), field + '.kind', 'Use reading ou listening.');
    const content = material.kind === 'reading' ? 'paragraphs' : 'transcript';
    verify(isNonEmptyList(material[content]) && material[content].every(isText), field + '.' + content, 'Informe os parágrafos em inglês.');
    if (material.kind === 'listening') {
      verify(isText(material.audio), field + '.audio', 'Informe o arquivo de áudio da transcrição.');
      validateAudio(material.audio, field + '.audio', verify, audioReferences);
    }
    if (material.translation !== undefined) {
      verify(isNonEmptyList(material.translation) && material.translation.every(isText), field + '.translation', 'Informe os parágrafos traduzidos.');
    }
    if (material.glossary !== undefined) {
      verify(isNonEmptyList(material.glossary) && material.glossary.every((term) => isObject(term) && isText(term.en) && isText(term.pt)),
        field + '.glossary', 'Informe termos em inglês e suas traduções.');
    }
  });
  return ids;
}

async function validateLesson(lesson, id, file, { level, checkAudio }) {
  const verify = validator(file);
  const audioReferences = [];
  validateRoot(lesson, verify);
  verify(lesson.id === id, 'id', 'O ID deve coincidir com o nome do arquivo e a referência no catálogo.');
  for (const name of ['title', 'level', 'objective', 'explanation']) {
    verify(isText(lesson[name]), name, 'Informe um texto não vazio.');
  }
  verify(levelCodes.includes(lesson.level) && (!level || lesson.level === level), 'level', 'Informe o nível de A1 a C2 indicado no catálogo.');
  const videoIds = validateStudyVideos(lesson.studyVideos, verify);
  validateInfographic(lesson.infographic, verify);
  const skillIds = validateReviewSkills(lesson.reviewSkills, verify);
  const materialIds = validateMaterials(lesson.materials, verify, audioReferences);

  verify(Array.isArray(lesson.vocabulary), 'vocabulary', 'Informe uma lista de vocabulário.');
  lesson.vocabulary.forEach((word, index) => {
    const field = 'vocabulary[' + index + ']';
    verify(isObject(word), field, 'Cada item deve ser um objeto.');
    for (const name of ['en', 'pt', 'category']) {
      verify(isText(word[name]), field + '.' + name, 'Informe um texto não vazio.');
    }
    if (word.example !== undefined) {
      verify(isText(word.example), field + '.example', 'Informe uma frase em inglês para mostrar o uso.');
    }
  });

  verify(isNonEmptyList(lesson.examples), 'examples', 'Informe pelo menos um exemplo.');
  lesson.examples.forEach((example, index) => {
    const field = 'examples[' + index + ']';
    verify(isObject(example), field, 'Cada exemplo deve ser um objeto.');
    verify(isText(example.en), field + '.en', 'Informe a frase em inglês.');
    verify(isText(example.pt), field + '.pt', 'Informe a tradução em português.');
    if (example.context !== undefined) {
      verify(isText(example.context), field + '.context', 'Informe em português quando usar a frase.');
    }
    validateAudio(example.audio, field + '.audio', verify, audioReferences);
  });

  verify(isNonEmptyList(lesson.activities), 'activities', 'Informe pelo menos uma atividade.');
  const activityIds = new Set();
  lesson.activities.forEach((activity, index) => {
    const field = 'activities[' + index + ']';
    verify(isObject(activity), field, 'Cada atividade deve ser um objeto.');
    verify(isId(activity.id) && !activityIds.has(activity.id), field + '.id', 'Use um ID único com letras minúsculas, números ou hífens.');
    activityIds.add(activity.id);
    verify(isText(activity.prompt), field + '.prompt', 'Informe o enunciado.');
    if (activity.skillId !== undefined) {
      verify(skillIds.has(activity.skillId), field + '.skillId', 'Use um dos IDs informados em reviewSkills.');
    }
    if (activity.materialIds !== undefined) {
      verify(isNonEmptyList(activity.materialIds) && activity.materialIds.every((id) => materialIds.has(id))
        && new Set(activity.materialIds).size === activity.materialIds.length, field + '.materialIds', 'Use IDs distintos informados em materials.');
    }
    if (activity.sentence !== undefined) {
      verify(isText(activity.sentence), field + '.sentence', 'Informe a frase em inglês.');
    }
    validateStudy(activity.study, field + '.study', verify, videoIds);

    switch (activity.type) {
      case 'choice':
        if (activity.optionsLanguage !== undefined) {
          verify(['en', 'pt-BR'].includes(activity.optionsLanguage), field + '.optionsLanguage', 'Use en ou pt-BR.');
        }
        verify(Array.isArray(activity.options) && activity.options.length > 1, field + '.options', 'Informe duas ou mais alternativas.');
        activity.options.forEach((option, optionIndex) => {
          verify(isText(option) && activity.options.indexOf(option) === optionIndex, field + '.options[' + optionIndex + ']', 'Informe uma alternativa de texto sem repetição.');
        });
        verify(activity.options.includes(activity.correctAnswer), field + '.correctAnswer', 'A resposta correta deve ser uma das alternativas.');
        break;
      case 'text':
        verify(isNonEmptyList(activity.acceptedAnswers), field + '.acceptedAnswers', 'Informe pelo menos uma resposta aceita.');
        activity.acceptedAnswers.forEach((answer, answerIndex) => {
          verify(isText(answer), field + '.acceptedAnswers[' + answerIndex + ']', 'Informe uma resposta em texto.');
        });
        break;
      case 'speaking':
      case 'writing':
        verify(isText(activity.modelAnswer), field + '.modelAnswer', 'Informe a frase-modelo em inglês.');
        if (activity.type === 'writing' || activity.criteria !== undefined) {
          verify(isNonEmptyList(activity.criteria) && activity.criteria.every(isText), field + '.criteria', 'Informe os critérios de autoavaliação.');
        }
        if (activity.type === 'speaking') validateAudio(activity.audio, field + '.audio', verify, audioReferences);
        return;
      default:
        verify(false, field + '.type', 'Use choice, text, writing ou speaking.');
    }

    verify(isText(activity.feedback), field + '.feedback', 'Informe a explicação da resposta.');
  });

  if (!checkAudio) return;
  const availability = new Map();
  await Promise.all(audioReferences.map(async ({ field, path }) => {
    if (!availability.has(path)) {
      availability.set(path, fetchContent(path, { method: 'HEAD' }).catch(() => null));
    }
    const response = await availability.get(path);
    const type = response?.headers.get('Content-Type') ?? '';
    verify(response?.ok && /^(audio\/|application\/octet-stream)/i.test(type), field, 'Áudio indisponível em /content/' + path + '.');
  }));
}

export async function loadLesson(id, { level, checkAudio = false } = {}) {
  const file = 'lessons/' + id + '.json';
  const lesson = await readJson(file);
  await validateLesson(lesson, id, file, { level, checkAudio });
  return lesson;
}

export async function loadContent() {
  const catalog = await readJson(catalogFile);
  validateCatalog(catalog);

  if (catalog.schemaVersion === 2) {
    const levels = catalog.levels.map(({ code, objective, modules, challengeId }) => {
      const entry = (id) => ({ id, summary: { ...catalog.lessons[id], level: code } });
      return {
        code, objective,
        modules: modules.map((module) => ({ ...module, entries: module.lessonIds.map(entry) })),
        challenge: challengeId ? { ...entry(challengeId), isChallenge: true } : undefined,
      };
    });
    return { levels, reviewIntervals: catalog.reviewIntervals };
  }

  const modules = await Promise.all(catalog.modules.map(async (module) => ({
    ...module,
    entries: await Promise.all(module.lessonIds.map(async (id) => {
      try {
        const lesson = await loadLesson(id);
        return { id, lesson, summary: { title: lesson.title, objective: lesson.objective, level: lesson.level } };
      } catch (error) {
        return { id, error };
      }
    })),
  })));
  const levels = levelCodes.map((code, index) => ({
    code,
    modules: modules.map((module) => ({
      ...module, entries: module.entries.filter((entry) => entry.summary?.level === code || (index === 0 && entry.error)),
    })).filter((module) => module.entries.length),
    upcoming: index === 0 ? modules.filter(({ lessonIds }) => !lessonIds.length) : [],
  }));
  return { levels, reviewIntervals: catalog.reviewIntervals };
}

export async function loadPhrasebook() {
  const phrasebook = await readJson(phrasebookFile);
  const verify = validator(phrasebookFile);
  validateRoot(phrasebook, verify);
  verify(isNonEmptyList(phrasebook.groups), 'groups', 'Informe ao menos um grupo de frases.');
  phrasebook.groups.forEach((group, index) => {
    const field = 'groups[' + index + ']';
    verify(isObject(group), field, 'Cada grupo deve ser um objeto.');
    verify(isText(group.title), field + '.title', 'Informe o título do grupo.');
    verify(isNonEmptyList(group.phrases), field + '.phrases', 'Informe ao menos uma frase.');
    group.phrases.forEach((phrase, phraseIndex) => {
      const phraseField = field + '.phrases[' + phraseIndex + ']';
      verify(isObject(phrase), phraseField, 'Cada frase deve ser um objeto.');
      for (const name of ['en', 'pt', 'context']) {
        verify(isText(phrase[name]), phraseField + '.' + name, 'Informe um texto não vazio.');
      }
    });
  });
  if (phrasebook.practices !== undefined) {
    verify(Array.isArray(phrasebook.practices), 'practices', 'Informe uma lista de práticas.');
    const ids = new Set();
    phrasebook.practices.forEach((practice, index) => {
      const field = 'practices[' + index + ']';
      verify(isObject(practice), field, 'Cada prática deve ser um objeto.');
      verify(isId(practice.id) && !ids.has(practice.id), field + '.id', 'Informe um ID único para a prática.');
      ids.add(practice.id);
      for (const name of ['title', 'objective', 'scenario']) {
        verify(isText(practice[name]), field + '.' + name, 'Informe um texto não vazio.');
      }
      if (practice.level !== undefined) {
        verify(levelCodes.includes(practice.level), field + '.level', 'Informe um nível de A1 a C2.');
      }
      verify(isObject(practice.guided), field + '.guided', 'Informe uma questão guiada.');
      for (const name of ['prompt', 'sentence', 'feedback']) {
        verify(isText(practice.guided[name]), field + '.guided.' + name, 'Informe um texto não vazio.');
      }
      verify(isNonEmptyList(practice.guided.acceptedAnswers) && practice.guided.acceptedAnswers.every(isText),
        field + '.guided.acceptedAnswers', 'Informe as respostas aceitas em texto.');
      verify(isObject(practice.writing), field + '.writing', 'Informe a prática de escrita.');
      for (const name of ['prompt', 'model']) {
        verify(isText(practice.writing[name]), field + '.writing.' + name, 'Informe um texto não vazio.');
      }
      verify(isNonEmptyList(practice.writing.checklist) && practice.writing.checklist.every(isText),
        field + '.writing.checklist', 'Informe os pontos de comparação em texto.');
    });
  }
  return phrasebook;
}

export function audioUrl(path) {
  return '/content/' + path.split('/').map(encodeURIComponent).join('/');
}
