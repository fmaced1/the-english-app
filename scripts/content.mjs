import { readFile, stat, writeFile } from 'node:fs/promises';
import { loadContent, loadLesson, loadPhrasebook } from '../src/content.js';

const root = new URL('../public/content/', import.meta.url);
const catalogPath = new URL('catalog.json', root);
const updateIndex = process.argv.includes('--update');
const readJson = async (path) => JSON.parse(await readFile(new URL(path, root), 'utf8'));

async function rebuildIndex(catalog) {
  if (catalog.schemaVersion !== 2 || !Array.isArray(catalog.levels)) {
    throw new Error('O índice requer um catálogo de versão 2 com níveis.');
  }
  const ids = catalog.levels.flatMap(({ modules, challengeId }) => [
    ...modules.flatMap(({ lessonIds }) => lessonIds), ...(challengeId ? [challengeId] : []),
  ]);
  const summaries = await Promise.all(ids.map(async (id) => {
    if (typeof id !== 'string' || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id)) throw new Error('ID de lição inválido no catálogo.');
    const { title, objective } = await readJson('lessons/' + id + '.json');
    return [id, { title, objective }];
  }));
  catalog.lessons = Object.fromEntries(summaries);
}

async function check() {
  const catalog = await readJson('catalog.json');
  if (updateIndex) await rebuildIndex(catalog);

  globalThis.fetch = async (path, { method } = {}) => {
    const relative = path.replace(/^\/content\//, '');
    if (relative === 'catalog.json') return Response.json(catalog);
    const file = new URL(relative, root);
    if (!file.href.startsWith(root.href)) return new Response(null, { status: 404 });
    try {
      if (method === 'HEAD') {
        const info = await stat(file);
        if (!info.isFile() || !info.size) return new Response(null, { status: 404 });
        return new Response(null, { headers: { 'Content-Type': 'application/octet-stream' } });
      }
      return new Response(await readFile(file), { headers: { 'Content-Type': 'application/json' } });
    } catch (error) {
      if (error.code === 'ENOENT') return new Response(null, { status: 404 });
      throw error;
    }
  };

  const [{ levels }, { practices = [] }] = await Promise.all([loadContent(), loadPhrasebook()]);
  const practicesById = new Map(practices.map((practice) => [practice.id, practice]));
  const entries = [];
  for (const { code, modules, challenge } of levels) {
    for (const module of modules) {
      entries.push(...module.entries);
      for (const id of module.practiceIds ?? []) {
        if (practicesById.get(id)?.level !== code) {
          throw new Error(`/content/catalog.json · ${module.id}.practiceIds · ${id} precisa indicar o nível ${code} em english-for-it.json.`);
        }
      }
    }
    if (challenge) entries.push(challenge);
  }

  await Promise.all(entries.map(async ({ id, summary, error }) => {
    if (error) throw error;
    const lesson = await loadLesson(id, { level: summary.level, checkAudio: true });
    for (const field of ['title', 'objective']) {
      if (lesson[field] !== summary[field]) {
        throw new Error(`/content/catalog.json · lessons.${id}.${field} diverge da lição. Execute npm run content:index.`);
      }
    }
  }));

  if (updateIndex) await writeFile(catalogPath, JSON.stringify(catalog, null, 2) + '\n');
  const challenges = entries.filter(({ isChallenge }) => isChallenge).length;
  console.log(`${entries.length - challenges} lições, ${challenges} desafios e ${practices.length} práticas de TI verificados.`);
}

try {
  await check();
} catch (error) {
  console.error([error.file, error.field, error.message].filter(Boolean).join(' · '));
  process.exitCode = 1;
}
