const icons = {
  moon: '<path d="M20.9 13.35A9 9 0 0 1 10.65 3.1 9 9 0 1 0 20.9 13.35Z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>',
  book: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 3v18m3-13h4m-4 4h4"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  back: '<path d="m14 6-6 6 6 6"/>',
  pin: '<path d="m15 3 6 6-3 1-2 4v3l-2 2-9-9 2-2h3l4-2zM9 15l-6 6"/>',
  trash: '<path d="M4 7h16M9 7V4h6v3m3 0-1 13H7L6 7m4 4v5m4-5v5"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
  copy: '<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
  share: '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4"/>',
  download: '<path d="M12 3v12m0 0 4-4m-4 4-4-4M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2"/>',
  upload: '<path d="M12 15V3m0 0 4 4m-4-4L8 7M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2"/>',
  restore: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/>',
  layers: '<path d="m12 3 9 5-9 5-9-5z"/><path d="m3 13 9 5 9-5"/>'
};
document.querySelectorAll('[data-icon]').forEach((element) => {
  element.innerHTML = [
    '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor"',
    ' stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">',
    icons[element.dataset.icon],
    '</svg>',
  ].join('');
});

const $ = (id) => document.getElementById(id);

const themeKey = 'caderno.theme';
const systemTheme = window.matchMedia('(prefers-color-scheme: dark)');
let preferredTheme;
try {
  preferredTheme = localStorage.getItem(themeKey);
} catch {
  // The system theme remains available when storage is blocked.
}

function applyTheme() {
  const dark = preferredTheme === 'dark' || (preferredTheme !== 'light' && systemTheme.matches);
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  const action = dark ? 'Ativar modo claro' : 'Ativar modo escuro';
  $('theme').setAttribute('aria-label', action);
  $('theme').title = action;
}

$('theme').onclick = () => {
  preferredTheme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  applyTheme();
  try {
    localStorage.setItem(themeKey, preferredTheme);
  } catch {
    // The chosen theme remains active for this session.
  }
};
systemTheme.addEventListener('change', applyTheme);
applyTheme();

const viewport = window.visualViewport;
if (viewport) {
  function updateViewport() {
    const style = document.body.style;
    if (viewport.scale === 1) {
      const bottomOffset = Math.max(
        0, document.documentElement.clientHeight - viewport.height - viewport.offsetTop,
      );
      style.setProperty('--visible-height', viewport.height + 'px');
      style.setProperty('--viewport-bottom-offset', bottomOffset + 'px');
    } else {
      style.removeProperty('--visible-height');
      style.removeProperty('--viewport-bottom-offset');
    }
  }
  viewport.addEventListener('resize', updateViewport);
  viewport.addEventListener('scroll', updateViewport);
  window.addEventListener('resize', updateViewport);
  updateViewport();
}

const key = 'caderno.notes.v1';
let notes = [];
let saveError = false;
try {
  const saved = localStorage.getItem(key);
  if (saved) {
    try {
      notes = JSON.parse(saved);
    } catch {
      // Preserva o dado corrompido antes de qualquer gravação sobrescrevê-lo.
      try { localStorage.setItem(key + '.corrupt', saved); } catch { /* sem espaço */ }
      saveError = true;
      $('save').textContent = 'Notas salvas estavam corrompidas e foram preservadas para resgate';
    }
  }
} catch {
  saveError = true;
  $('save').textContent = 'Não foi possível ler as notas salvas';
}
if (!Array.isArray(notes)) notes = [];

// Migração: notas antigas ganham created e deletedAt quando ausentes.
let migrated = false;
notes = notes.filter((note) => note && typeof note.id === 'string');
for (const note of notes) {
  if (typeof note.created !== 'number') { note.created = note.updated || Date.now(); migrated = true; }
  if (!('deletedAt' in note)) { note.deletedAt = null; migrated = true; }
  if (typeof note.pinned !== 'boolean') { note.pinned = false; migrated = true; }
  if (typeof note.title !== 'string') { note.title = ''; migrated = true; }
  if (typeof note.body !== 'string') { note.body = ''; migrated = true; }
}

let selected;
let query = '';
const activeNotes = () => notes.filter((note) => !note.deletedAt);
const trashedNotes = () => notes.filter((note) => note.deletedAt);
const current = () => notes.find((note) => note.id === selected);
const shortDate = new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: 'short' });
const longDate = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'long', timeStyle: 'short' });

function save() {
  try {
    localStorage.setItem(key, JSON.stringify(notes));
    saveError = false;
    $('save').textContent = 'Salvo neste navegador';
  } catch {
    saveError = true;
    $('save').textContent = 'Falha ao salvar neste navegador — exporte um backup';
  }
}
if (migrated) save();

// Mensagem temporária no indicador de salvamento (ex.: "Copiado!").
let statusTimer;
function flashStatus(message) {
  if (saveError) return;
  $('save').textContent = message;
  clearTimeout(statusTimer);
  statusTimer = setTimeout(() => {
    if (!saveError) $('save').textContent = 'Salvo neste navegador';
  }, 2000);
}

function saveDebounced() {
  clearTimeout(saveDebounced.timer);
  saveDebounced.timer = setTimeout(save, 300);
}

// Busca sem acento: "anotacao" encontra "anotação".
const fold = (text) => text.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

const backupKey = 'caderno.lastBackup';
function updateBackupReminder() {
  let last = 0;
  try { last = Number(localStorage.getItem(backupKey)) || 0; } catch { /* ignora */ }
  const week = 7 * 24 * 60 * 60 * 1000;
  $('backup-reminder').hidden = !activeNotes().length || (last && Date.now() - last < week);
}

function renderList() {
  updateBackupReminder();
  const all = activeNotes();
  const pinnedCount = all.filter((note) => note.pinned).length;
  $('subtitle').textContent = !all.length
    ? 'Nenhuma nota ainda'
    : all.length + (all.length === 1 ? ' nota' : ' notas')
      + (pinnedCount ? ' · ' + pinnedCount + (pinnedCount === 1 ? ' fixada' : ' fixadas') : '');
  const needle = fold(query.trim());
  const ordered = all
    .filter((note) => !needle
      || fold(note.title).includes(needle)
      || fold(note.body).includes(needle))
    .sort((a, b) => b.updated - a.updated);
  const list = $('list');
  list.replaceChildren();

  for (const pinned of [true, false]) {
    const group = ordered.filter((note) => note.pinned === pinned);
    if (!group.length) continue;
    const heading = document.createElement('h2');
    heading.textContent = (pinned ? 'Fixadas' : 'Recentes') + ' · ' + group.length;
    list.append(heading);

    for (const note of group) {
      const button = document.createElement('button');
      button.className = 'note' + (note.pinned ? ' pinned' : '');
      button.setAttribute('aria-current', note.id === selected);
      const top = document.createElement('span');
      top.className = 'note-top';
      const title = document.createElement('strong');
      title.textContent = note.title.trim() || 'Sem título';
      top.append(title);
      if (note.pinned) {
        const badge = document.createElement('span');
        badge.className = 'badge';
        badge.textContent = 'Fixada';
        top.append(badge);
      }
      const excerpt = document.createElement('span');
      excerpt.className = 'note-preview';
      excerpt.textContent = note.body.trim().replace(/\s+/g, ' ') || 'Nota vazia';
      const words = note.body.trim().split(/\s+/).filter(Boolean).length;
      const meta = document.createElement('span');
      meta.className = 'note-meta';
      meta.textContent = shortDate.format(note.updated) + ' · '
        + words + (words === 1 ? ' palavra' : ' palavras');
      button.append(top, excerpt, meta);
      button.onclick = () => openNote(note.id);
      list.append(button);
    }
  }

  if (!ordered.length) {
    const empty = document.createElement('p');
    empty.className = 'empty-list';
    empty.textContent = needle
      ? 'Nenhuma nota encontrada para essa busca.'
      : 'Nenhuma nota ainda. Toque em Nova nota para escrever a primeira.';
    list.append(empty);
  }

  const trashed = trashedNotes().length;
  $('trash-count').textContent = trashed ? `Lixeira (${trashed})` : 'Lixeira';
}

function renderTrash() {
  const list = $('trash-list');
  list.replaceChildren();
  const trashed = trashedNotes().sort((a, b) => b.deletedAt - a.deletedAt);

  for (const note of trashed) {
    const row = document.createElement('div');
    row.className = 'trash-row';
    const info = document.createElement('div');
    info.className = 'trash-info';
    const title = document.createElement('strong');
    title.textContent = note.title.trim() || 'Sem título';
    const excerpt = document.createElement('span');
    const preview = note.body.trim().replace(/\s+/g, ' ') || 'Nota vazia';
    excerpt.textContent = shortDate.format(note.deletedAt) + ' · ' + preview;
    info.append(title, excerpt);
    const actions = document.createElement('div');
    actions.className = 'trash-actions';

    const restore = document.createElement('button');
    restore.className = 'icon';
    restore.type = 'button';
    restore.title = 'Restaurar nota';
    restore.setAttribute('aria-label', 'Restaurar nota: ' + (note.title.trim() || 'Sem título'));
    restore.dataset.icon = 'restore';
    restore.innerHTML = trashIcon('restore');
    restore.onclick = () => {
      note.deletedAt = null;
      save();
      renderTrash();
      renderList();
      flashStatus('Nota restaurada');
    };

    const destroy = document.createElement('button');
    destroy.className = 'icon';
    destroy.type = 'button';
    destroy.title = 'Excluir para sempre';
    destroy.setAttribute('aria-label', 'Excluir para sempre: ' + (note.title.trim() || 'Sem título'));
    destroy.dataset.icon = 'trash';
    destroy.innerHTML = trashIcon('trash');
    destroy.onclick = () => askDestructive(
      'Excluir para sempre?',
      'A nota "' + (note.title.trim() || 'Sem título') + '" será apagada para sempre.',
      () => {
        notes = notes.filter((item) => item.id !== note.id);
        save();
        renderTrash();
        renderList();
      },
    );

    actions.append(restore, destroy);
    row.append(info, actions);
    list.append(row);
  }

  if (!trashed.length) {
    const empty = document.createElement('p');
    empty.className = 'empty-list';
    empty.textContent = 'A lixeira está vazia.';
    list.append(empty);
  }

  $('empty-trash').disabled = !trashed.length;
  const count = trashed.length;
  $('trash-count').textContent = count ? `Lixeira (${count})` : 'Lixeira';
}

// Ícones dos botões da lixeira (criados via JS, fora do innerHTML inicial).
function trashIcon(name) {
  return [
    '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor"',
    ' stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">',
    icons[name],
    '</svg>',
  ].join('');
}

function openTrash() {
  $('trash-view').hidden = false;
  document.querySelector('.notes-view').hidden = true;
  $('app').classList.add('trash');
  renderTrash();
  $('trash-back').focus();
}

function closeTrash() {
  $('trash-view').hidden = true;
  document.querySelector('.notes-view').hidden = false;
  $('app').classList.remove('trash');
  renderList();
  $('trash-open').focus();
}

function metadata(note) {
  const words = note.body.trim().split(/\s+/).filter(Boolean).length;
  const chars = note.body.length + note.title.length;
  $('date').textContent = longDate.format(note.updated);
  $('counts').textContent = words + (words === 1 ? ' palavra' : ' palavras')
    + ' · ' + chars + (chars === 1 ? ' caractere' : ' caracteres');
  $('created').textContent = 'Criada em ' + longDate.format(note.created);
  const label = note.pinned ? 'Desafixar nota' : 'Fixar nota';
  $('pin').title = label;
  $('pin').setAttribute('aria-label', label);
  $('pin').setAttribute('aria-pressed', note.pinned);
}

function renderEditor() {
  const note = current();
  for (const id of ['toolbar', 'tools', 'editor', 'footer']) {
    $(id).hidden = !note;
  }
  $('blank').hidden = !!note;
  if (!note) return;
  $('title').value = note.title;
  $('body').value = note.body;
  metadata(note);
}

function openNote(id) {
  selected = id;
  $('app').dataset.navigated = '';
  $('app').classList.add('open');
  renderEditor();
  renderList();
  $('back').focus();
}

$('new').onclick = () => {
  const id = globalThis.crypto?.randomUUID?.() ?? String(Date.now()) + Math.random();
  const now = Date.now();
  notes.push({ id, title: '', body: '', pinned: false, created: now, updated: now, deletedAt: null });
  save();
  openNote(id);
  $('title').focus();
};

$('back').onclick = () => {
  // Nota totalmente vazia e não fixada some sozinha ao voltar.
  const note = current();
  if (note && !note.pinned && !note.title.trim() && !note.body.trim()) {
    notes = notes.filter((item) => item.id !== note.id);
    selected = undefined;
    save();
    renderList();
    renderEditor();
  }
  $('app').classList.remove('open');
  ($('list').querySelector('[aria-current=true]') ?? $('new')).focus();
};

// Enter no título pula direto para o corpo da nota.
$('title').addEventListener('keydown', (event) => {
  if (event.key !== 'Enter') return;
  event.preventDefault();
  $('body').focus();
});

// Busca instantânea na lista (título + corpo).
$('search').oninput = () => {
  query = $('search').value;
  renderList();
};

// Atalho "/" foca a busca; Esc limpa e sai dela.
document.addEventListener('keydown', (event) => {
  const typing = /INPUT|TEXTAREA/.test(document.activeElement?.tagName || '');
  if (event.key === '/' && !typing && !$('app').classList.contains('open')) {
    event.preventDefault();
    $('search').focus();
  }
  if (event.key === 'Escape' && document.activeElement === $('search')) {
    $('search').value = '';
    query = '';
    renderList();
    $('search').blur();
  }
});

$('trash-open').onclick = openTrash;
$('trash-back').onclick = closeTrash;

$('empty-trash').onclick = () => {
  const count = trashedNotes().length;
  if (!count) return;
  askDestructive(
    'Esvaziar lixeira?',
    count + (count === 1 ? ' nota será apagada' : ' notas serão apagadas') + ' para sempre.',
    () => {
      notes = activeNotes();
      save();
      renderTrash();
      renderList();
      flashStatus('Lixeira esvaziada');
    },
  );
};

// Diálogo genérico de exclusão definitiva (um item ou a lixeira inteira).
let destructiveAction = null;
function askDestructive(title, text, action) {
  $('destructive-title').textContent = title;
  $('destructive-text').textContent = text;
  destructiveAction = action;
  $('confirm-destructive').returnValue = '';
  $('confirm-destructive').showModal();
}
$('confirm-destructive').onclose = () => {
  if ($('confirm-destructive').returnValue !== 'delete' || !destructiveAction) return;
  const action = destructiveAction;
  destructiveAction = null;
  action();
};

function renderListDebounced() {
  clearTimeout(renderListDebounced.timer);
  renderListDebounced.timer = setTimeout(renderList, 300);
}

for (const field of ['title', 'body']) {
  $(field).oninput = () => {
    const note = current();
    if (!note) return;
    note[field] = $(field).value;
    note.updated = Date.now();
    metadata(note);
    saveDebounced();
    renderListDebounced();
  };
  $(field).onblur = () => { save(); renderList(); };
}
window.addEventListener('pagehide', save);

$('pin').onclick = () => {
  const note = current();
  note.pinned = !note.pinned;
  save();
  metadata(note);
  renderList();
};

$('remove').onclick = () => {
  $('confirm').returnValue = '';
  $('confirm').showModal();
};

$('confirm').onclose = () => {
  if ($('confirm').returnValue !== 'delete') return;
  const note = current();
  if (!note) return;
  // Excluir move para a lixeira (não apaga direto).
  note.deletedAt = Date.now();
  selected = activeNotes().sort(
    (a, b) => Number(b.pinned) - Number(a.pinned) || b.updated - a.updated,
  )[0]?.id;
  save();
  $('app').classList.remove('open');
  renderList();
  renderEditor();
  ($('list').querySelector('[aria-current=true]') ?? $('new')).focus();
  showUndo(note.id);
};

// Desfazer exclusão por alguns segundos, sem precisar abrir a lixeira.
let undoTimer;
function showUndo(noteId) {
  $('undo').hidden = false;
  clearTimeout(undoTimer);
  undoTimer = setTimeout(() => { $('undo').hidden = true; }, 6000);
  $('undo-delete').onclick = () => {
    const note = notes.find((item) => item.id === noteId);
    if (note) {
      note.deletedAt = null;
      save();
      renderList();
      flashStatus('Nota restaurada');
    }
    $('undo').hidden = true;
    clearTimeout(undoTimer);
  };
}

$('duplicate').onclick = () => {
  const note = current();
  if (!note) return;
  const id = globalThis.crypto?.randomUUID?.() ?? String(Date.now()) + Math.random();
  const now = Date.now();
  const copy = {
    id,
    title: note.title ? note.title + ' (cópia)' : 'Cópia',
    body: note.body,
    pinned: false,
    created: now,
    updated: now,
    deletedAt: null,
  };
  notes.push(copy);
  save();
  openNote(id);
  $('title').focus();
  flashStatus('Nota duplicada');
};

function noteText(note) {
  return (note.title ? note.title + '\n\n' : '') + note.body;
}

async function copyText(text, message) {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const area = document.createElement('textarea');
    area.value = text;
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.append(area);
    area.select();
    try { document.execCommand('copy'); } catch { /* clipboard indisponível */ }
    area.remove();
  }
  flashStatus(message);
}

$('copy').onclick = () => {
  const note = current();
  if (!note) return;
  copyText(noteText(note), 'Texto copiado');
};

$('share').onclick = async () => {
  const note = current();
  if (!note) return;
  const text = noteText(note);
  if (navigator.share) {
    try {
      await navigator.share({ title: note.title || 'Caderno', text });
      return;
    } catch (error) {
      if (error && error.name === 'AbortError') return;
      // Compartilhamento falhou: cai para copiar o texto.
    }
  }
  copyText(text, 'Texto copiado para compartilhar');
};

function download(filename, content, type) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function slug(text) {
  return text.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'nota';
}

$('export').onclick = () => {
  const note = current();
  if (!note) return;
  download(slug(note.title) + '.txt', noteText(note), 'text/plain;charset=utf-8');
  flashStatus('Nota exportada (.txt)');
};

$('export-all').onclick = () => {
  const backup = {
    app: 'caderno',
    version: 1,
    exportedAt: new Date().toISOString(),
    notes,
  };
  download('caderno-backup.json', JSON.stringify(backup, null, 2), 'application/json');
  try { localStorage.setItem(backupKey, String(Date.now())); } catch { /* ignora */ }
  updateBackupReminder();
  flashStatus('Backup exportado (.json)');
};

$('backup-now').onclick = () => $('export-all').click();

$('import-all').onclick = () => $('import-file').click();

$('import-file').onchange = async (event) => {
  const file = event.target.files[0];
  event.target.value = '';
  if (!file) return;
  let parsed;
  try {
    parsed = JSON.parse(await file.text());
  } catch {
    flashStatus('Backup inválido: arquivo JSON inválido');
    return;
  }
  // Aceita { notes: [...] } ou um array direto de notas.
  const incoming = Array.isArray(parsed) ? parsed : parsed?.notes;
  if (!Array.isArray(incoming)) {
    flashStatus('Backup inválido: sem lista de notas');
    return;
  }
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
    });
  }
  if (!valid.length) {
    flashStatus('Backup inválido: nenhuma nota válida');
    return;
  }
  const existing = new Set(notes.map((note) => note.id));
  const fresh = valid.filter((note) => !existing.has(note.id));
  if (!fresh.length) {
    flashStatus('Backup já importado: nenhuma nota nova');
    return;
  }
  notes.push(...fresh);
  save();
  renderList();
  renderTrash();
  flashStatus(fresh.length + (fresh.length === 1 ? ' nota importada' : ' notas importadas'));
};

// PWA: cache offline dos arquivos locais.
if ('serviceWorker' in navigator) {
  // Nova versão assumiu o controle: recarrega uma única vez para usá-la.
  let reloading = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (reloading) return;
    reloading = true;
    window.location.reload();
  });
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {
      // Sem service worker, o app continua funcionando online.
    });
  });
}

renderList();
renderEditor();
