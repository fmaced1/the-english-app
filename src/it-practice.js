import { checkAnswer } from './progress.js';

const storageKey = 'the-english-app:it-practice:v1';
let memory = {};
let storageAvailable = true;

function read() {
  if (storageAvailable) {
    try {
      const value = JSON.parse(localStorage.getItem(storageKey) ?? '{}');
      memory = value && typeof value === 'object' && !Array.isArray(value) ? value : {};
    } catch (error) {
      if (error instanceof SyntaxError) memory = {};
      else storageAvailable = false;
    }
  }
  return memory;
}

function update(id, change) {
  const state = read();
  const record = Object.hasOwn(state, id) ? state[id] : {};
  if (!change(record)) return false;
  state[id] = record;
  if (storageAvailable) {
    try {
      localStorage.setItem(storageKey, JSON.stringify(state));
    } catch {
      storageAvailable = false;
    }
  }
  return true;
}

export function getItPractice(id) {
  const state = read();
  return Object.hasOwn(state, id) ? state[id] : {};
}

export function canSaveItPractice() {
  return storageAvailable;
}

export function answerGuided(practice, answer) {
  return update(practice.id, (record) => {
    if (record.guided || !answer.trim()) return false;
    record.guided = { answer, correct: checkAnswer(practice.guided, answer) };
    return true;
  });
}

export function openItWriting(id) {
  return update(id, (record) => {
    if (!record.guided || record.stage === 'writing') return false;
    record.stage = 'writing';
    return true;
  });
}

export function saveItDraft(id, draft) {
  return update(id, (record) => {
    if (record.stage !== 'writing') return false;
    record.writing = draft;
    return true;
  });
}

export function compareItWriting(id, writing) {
  return update(id, (record) => {
    if (record.stage !== 'writing' || !writing.trim()) return false;
    record.writing = writing.trim();
    record.stage = 'complete';
    return true;
  });
}
