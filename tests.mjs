// Testes das funções puras do Caderno. Rode com: node tests.mjs
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';

const require = createRequire(import.meta.url);
const {
  fold, slug, countWords, normalizeTags, migrateNotes, validateBackup, checklistText,
} = require('./helpers.js');

let passed = 0;
function test(name, fn) {
  fn();
  passed += 1;
  console.log('ok -', name);
}

test('busca sem acento', () => {
  assert.equal(fold('Anotação'), 'anotacao');
  assert.ok(fold('Reunião de amanhã').includes(fold('reuniao')));
  assert.ok(!fold('Compras').includes(fold('trabalho')));
});

test('slug de exportação', () => {
  assert.equal(slug('Receita de Bolo de Cenoura!'), 'receita-de-bolo-de-cenoura');
  assert.equal(slug('  Olá, Mundo  '), 'ola-mundo');
  assert.equal(slug(''), 'nota');
  assert.equal(slug('!!!'), 'nota');
});

test('contagem de palavras', () => {
  assert.equal(countWords(''), 0);
  assert.equal(countWords('   '), 0);
  assert.equal(countWords('uma'), 1);
  assert.equal(countWords('uma duas\ntrês  quatro'), 4);
});

test('normalização de etiquetas', () => {
  assert.deepEqual(normalizeTags('#Trabalho, ideias #trabalho'), ['trabalho', 'ideias']);
  assert.deepEqual(normalizeTags(['#Casa', 'casa', '']), ['casa']);
});

test('backup válido importa notas novas com campos novos', () => {
  const backup = {
    notes: [{
      id: 'a', title: 'Oi', body: 'texto', updated: 10,
      tags: ['#Casa'], checklist: [{ id: '1', text: 'leite', done: true }],
      history: [{ title: 'antes', body: 'velho', updated: 5 }],
    }],
  };
  const result = validateBackup(backup, []);
  assert.equal(result.error, null);
  assert.equal(result.fresh.length, 1);
  assert.deepEqual(result.fresh[0].tags, ['casa']);
  assert.equal(result.fresh[0].checklist[0].done, true);
  assert.equal(result.fresh[0].history.length, 1);
});

test('backup inválido é rejeitado', () => {
  assert.equal(validateBackup({ foo: 1 }, []).error, 'sem-lista');
  assert.equal(validateBackup([{ id: 1 }], []).error, 'nenhuma-valida');
  assert.equal(validateBackup('texto', []).error, 'sem-lista');
});

test('backup duplicado não importa de novo', () => {
  const note = { id: 'a', title: 'Oi', body: '', updated: 1 };
  const result = validateBackup([note], ['a']);
  assert.equal(result.error, 'duplicado');
  assert.equal(result.fresh.length, 0);
});

test('migração completa campos de notas antigas', () => {
  const old = [{ id: 'x', title: 'Antiga', body: 'oi', updated: 42 }];
  const { notes, changed } = migrateNotes(old, 100);
  assert.equal(changed, true);
  assert.equal(notes[0].created, 42);
  assert.equal(notes[0].deletedAt, null);
  assert.equal(notes[0].pinned, false);
  assert.deepEqual(notes[0].tags, []);
  assert.deepEqual(notes[0].checklist, []);
  assert.deepEqual(notes[0].history, []);
});

test('migração limita histórico a 10 versões', () => {
  const history = Array.from({ length: 15 }, (_, i) => ({ title: 't' + i, body: '', updated: i }));
  const { notes } = migrateNotes([{ id: 'x', title: '', body: '', updated: 1, history }], 100);
  assert.equal(notes[0].history.length, 10);
});

test('checklist em texto exportável', () => {
  const text = checklistText([
    { id: '1', text: 'leite', done: true },
    { id: '2', text: 'pão', done: false },
  ]);
  assert.equal(text, '- [x] leite\n- [ ] pão');
});

console.log('\n' + passed + ' testes passaram.');
