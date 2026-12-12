// Funções puras do Caderno, compartilhadas entre o app e os testes.
(function (global) {
  'use strict';

  // Busca sem acento: "anotacao" encontra "anotação".
  function fold(text) {
    return String(text || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  }

  function slug(text) {
    return fold(text).replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'nota';
  }

  function countWords(text) {
    return String(text || '').trim().split(/\s+/).filter(Boolean).length;
  }

  // Normaliza entrada de etiquetas: aceita "#trabalho, ideias" e remove duplicadas.
  function normalizeTags(input) {
    const parts = Array.isArray(input) ? input : String(input || '').split(/[,\s]+/);
    const seen = new Set();
    const tags = [];
    for (const part of parts) {
      const tag = fold(String(part).replace(/^#+/, '').trim()).replace(/[^a-z0-9-_]/g, '');
      if (tag && !seen.has(tag)) { seen.add(tag); tags.push(tag); }
    }
    return tags;
  }

  function validTags(value) {
    return Array.isArray(value) ? normalizeTags(value.filter((t) => typeof t === 'string')) : [];
  }

  function validChecklist(value) {
    if (!Array.isArray(value)) return [];
    return value
      .filter((item) => item && typeof item === 'object' && typeof item.text === 'string')
      .map((item, index) => ({
        id: typeof item.id === 'string' && item.id ? item.id : 'item-' + index,
        text: item.text,
        done: item.done === true,
      }));
  }

  function validHistory(value) {
    if (!Array.isArray(value)) return [];
    return value
      .filter((v) => v && typeof v === 'object'
        && typeof v.title === 'string' && typeof v.body === 'string'
        && typeof v.updated === 'number')
      .slice(0, 10)
      .map((v) => ({ title: v.title, body: v.body, updated: v.updated }));
  }

  // Migração de notas antigas: completa campos novos. Retorna true se mudou algo.
  function migrateNote(note, now) {
    let changed = false;
    const set = (field, value) => { note[field] = value; changed = true; };
    if (typeof note.created !== 'number') set('created', note.updated || now || Date.now());
    if (!('deletedAt' in note)) set('deletedAt', null);
    if (typeof note.pinned !== 'boolean') set('pinned', false);
    if (typeof note.title !== 'string') set('title', '');
    if (typeof note.body !== 'string') set('body', '');
    const tags = validTags(note.tags);
    if (JSON.stringify(note.tags) !== JSON.stringify(tags)) set('tags', tags);
    const checklist = validChecklist(note.checklist);
    if (JSON.stringify(note.checklist) !== JSON.stringify(checklist)) set('checklist', checklist);
    const history = validHistory(note.history);
    if (JSON.stringify(note.history) !== JSON.stringify(history)) set('history', history);
    return changed;
  }

  function migrateNotes(notes, now) {
    let changed = false;
    const list = (Array.isArray(notes) ? notes : [])
      .filter((note) => note && typeof note.id === 'string');
    for (const note of list) if (migrateNote(note, now)) changed = true;
    return { notes: list, changed };
  }

  // Valida um backup importado. Aceita { notes: [...] } ou array direto.
  function validateBackup(parsed, existingIds) {
    const incoming = Array.isArray(parsed) ? parsed : parsed && parsed.notes;
    if (!Array.isArray(incoming)) return { valid: [], fresh: [], error: 'sem-lista' };
    const valid = [];
    for (const item of incoming) {
      if (!item || typeof item !== 'object') continue;
      if (typeof item.id !== 'string' || !item.id) continue;
      if (typeof item.title !== 'string' || typeof item.body !== 'string') continue;
      if (typeof item.updated !== 'number') continue;
      valid.push({
        id: item.id,
        title: item.title,
        body: item.body,
        pinned: item.pinned === true,
        created: typeof item.created === 'number' ? item.created : item.updated,
        updated: item.updated,
        deletedAt: typeof item.deletedAt === 'number' ? item.deletedAt : null,
        tags: validTags(item.tags),
        checklist: validChecklist(item.checklist),
        history: validHistory(item.history),
      });
    }
    if (!valid.length) return { valid, fresh: [], error: 'nenhuma-valida' };
    const existing = new Set(existingIds || []);
    const fresh = valid.filter((note) => !existing.has(note.id));
    return { valid, fresh, error: fresh.length ? null : 'duplicado' };
  }

  function checklistText(checklist) {
    return (checklist || [])
      .map((item) => '- [' + (item.done ? 'x' : ' ') + '] ' + item.text)
      .join('\n');
  }

  const api = {
    fold, slug, countWords, normalizeTags, validTags, validChecklist,
    validHistory, migrateNote, migrateNotes, validateBackup, checklistText,
  };
  global.CadernoHelpers = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
