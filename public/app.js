import { SECTIONS, PLAYERS, ALL_CATS, MAX_PICKS, POINTS, avatar, parseMapLink, mapCard, mapUrl } from './awards.js';

const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const DRAFT_KEY = 'pa-awards-2026-draft';
const SKIP_KEY = 'pa-awards-2026-skipped';
const CAT = Object.fromEntries(ALL_CATS.map(c => [c.id, c]));
const OPTIONAL = new Set(SECTIONS.filter(s => s.optional).flatMap(s => s.groups.flatMap(g => g.cats.map(c => c.id))));
const isDone = id => !!state.picks[id]?.length || state.skipped.has(id);

const state = {
  me: null, isAdmin: false, open: true, onlyPanama: false, apiOk: true,
  picks: {}, skipped: new Set(), saved: null, // saved = JSON del último envío
  section: SECTIONS[0].id, group: null,
  modalCat: null,
};

// ---------- utilidades ----------
const keyOf = p => (p.map ? `m${p.map}` : p.id ? `u${p.id}` : `n:${p.name.toLowerCase()}`);
// quita categorías que ya no existen y, en las de mapa, lo que no sea un mapa (votos viejos)
function cleanPicks(picks) {
  for (const k of Object.keys(picks)) {
    if (!CAT[k] || !Array.isArray(picks[k])) { delete picks[k]; continue; }
    if (CAT[k].kind === 'map') picks[k] = picks[k].filter(p => Number.isInteger(p.map));
    if (!picks[k].length) delete picks[k];
  }
  return picks;
}
const pickJSON = () => JSON.stringify(Object.fromEntries(Object.entries(state.picks).filter(([, v]) => v.length).sort()));
const isDirty = () => state.saved !== null && pickJSON() !== state.saved;
const initials = n => esc(n.replace(/[^\p{L}\p{N}]/gu, '').slice(0, 2).toUpperCase() || '?');
const face = (p, cls = 'av') => p.id
  ? `<img class="${cls}" src="${avatar(p.id)}" alt="" loading="lazy">`
  : `<span class="${cls} initials">${initials(p.name)}</span>`;

function toast(msg) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toast.t);
  toast.t = setTimeout(() => t.classList.remove('show'), 2600);
}

function saveDraft() {
  localStorage.setItem(DRAFT_KEY, JSON.stringify(state.picks));
  localStorage.setItem(SKIP_KEY, JSON.stringify([...state.skipped]));
}

// Acepta links sin https:// y los completa; devuelve '' si no parece un link.
function normClip(v) {
  let s = v.trim();
  if (!s) return '';
  if (!/^https?:\/\//i.test(s)) s = 'https://' + s;
  s = s.replace(/^http:\/\//i, 'https://');
  try { const u = new URL(s); return u.hostname.includes('.') && !/[\s<>"'`]/.test(s) && s.length <= 300 ? s : ''; } catch { return ''; }
}

// ---------- render ----------
function renderAuth() {
  const el = $('#auth');
  if (!state.apiOk) { el.innerHTML = ''; return; }
  if (!state.me) {
    el.innerHTML = `<a class="btn primary" href="/api/auth/login">Entrar con osu!</a>`;
    return;
  }
  el.innerHTML = `
    ${state.isAdmin ? `<a class="btn" href="/admin.html">Panel admin</a>` : ''}
    <span class="user-chip"><img src="${esc(state.me.avatar || avatar(state.me.id))}" alt=""><span>${esc(state.me.username)}</span></span>
    <a class="btn" href="/api/auth/logout" title="Salir">Salir</a>`;
  el.style.display = 'flex'; el.style.gap = '8px'; el.style.alignItems = 'center';
}

function renderNotice() {
  const err = new URLSearchParams(location.search).get('error');
  let html = '';
  if (err) html += `<div class="notice err"><p><b>Error:</b> ${esc(err)}</p></div>`;
  if (!state.apiOk) html += `<div class="notice warn"><p><b>Modo vista previa.</b> El servidor no responde, así que tus votos se guardan solo en este navegador.</p></div>`;
  else if (!state.open) html += `<div class="notice warn"><p><b>La votación está cerrada.</b> Gracias a todos los que votaron. Los resultados se presentan en vivo.</p></div>`;
  else if (!state.me) html += `<div class="notice"><p><b>Entra con tu cuenta de osu!</b> para enviar tus votos. Puedes ir eligiendo antes; tu selección se guarda en este navegador.</p><a class="btn primary" href="/api/auth/login">Entrar con osu!</a></div>`;
  else if (state.onlyPanama && state.me.country !== 'PA') html += `<div class="notice warn"><p><b>Esta votación es solo para cuentas de Panamá.</b> Tu cuenta aparece como ${esc(state.me.country)}.</p></div>`;
  else if (state.saved && state.saved !== '{}') html += `<div class="notice"><p><b>✓ Ya votaste.</b> Puedes editar tu voto cuantas veces quieras hasta que cierre la votación: cambia lo que quieras y dale a <b>Guardar cambios</b>.</p><button class="btn primary" type="button" id="edit-vote">✏️ Editar mi voto</button></div>`;
  $('#notice').innerHTML = html;
}

function sectionCount(sec) {
  const cats = sec.groups.flatMap(g => g.cats);
  return [cats.filter(c => isDone(c.id)).length, cats.length];
}

function renderTabs() {
  $('#tabs').innerHTML = SECTIONS.map(s => {
    const [n, t] = sectionCount(s);
    return `<button class="tab" role="tab" data-sec="${s.id}" aria-selected="${s.id === state.section}">${esc(s.name)}${s.optional ? ' <em class="opt">opcional</em>' : ''} <small>${n}/${t}</small></button>`;
  }).join('');
}

function catCard(cat) {
  const list = state.picks[cat.id] || [];
  const full = list.length >= MAX_PICKS;
  const skipped = state.skipped.has(cat.id) && !list.length;
  const optional = OPTIONAL.has(cat.id);
  if (skipped) return `<article class="cat skipped" data-cat="${cat.id}">
    <div class="cat-head"><b>${esc(cat.name)}</b><small>Saltada</small></div>
    <p>${esc(cat.desc)}</p>
    <button class="add" type="button" data-unskip="${cat.id}">Deshacer</button>
  </article>`;
  if (cat.kind === 'map') return `<article class="cat ${list.length ? 'done' : ''}" data-cat="${cat.id}">
    <div class="cat-head"><b>${esc(cat.name)}</b><small>${list.length ? `✓ ${list.length}/${MAX_PICKS}` : `0/${MAX_PICKS}`}</small></div>
    <p>${esc(cat.desc)}</p>
    <div class="picks">${list.map((p, i) => `
      <div class="pick map-pick" style="--cover:url('${mapCard(p.map)}')">
        <span class="pos p${i + 1}" title="${POINTS[i]} pts">${i + 1}</span>
        <a class="name" href="${mapUrl(p.map)}" target="_blank" rel="noopener noreferrer">${esc(p.name)}${p.mapper ? `<small>mapeado por ${esc(p.mapper)}</small>` : ''}</a>
        ${i > 0 ? `<button type="button" data-up="${i}" aria-label="Subir ${esc(p.name)}" title="Subir">↑</button>` : ''}
        <button type="button" data-rm="${i}" aria-label="Quitar ${esc(p.name)}" title="Quitar">×</button>
      </div>`).join('')}
    </div>
    ${full ? '' : `<form class="map-add" data-mapadd="${cat.id}">
      <input class="clip-in" type="text" inputmode="url" placeholder="${list.length ? 'Otro mapa (opcional): ' : ''}osu.ppy.sh/beatmapsets/…" aria-label="${esc(cat.name)}: link del mapa">
      <button class="add" type="submit">${list.length ? '+ Agregar' : '+ Agregar mapa'}</button>
    </form>`}
  </article>`;
  return `<article class="cat ${list.length ? 'done' : ''}" data-cat="${cat.id}">
    <div class="cat-head"><b>${esc(cat.name)}</b><small>${list.length ? `✓ ${list.length}/${MAX_PICKS}` : `0/${MAX_PICKS}`}</small></div>
    <p>${esc(cat.desc)}</p>
    <div class="picks">${list.map((p, i) => `
      <div class="pick-wrap">
        <div class="pick">
          <span class="pos p${i + 1}" title="${POINTS[i]} pts">${i + 1}</span>
          ${face(p)}<span class="name">${esc(p.name)}</span>
          ${i > 0 ? `<button type="button" data-up="${i}" aria-label="Subir ${esc(p.name)}" title="Subir">↑</button>` : ''}
          <button type="button" data-rm="${i}" aria-label="Quitar ${esc(p.name)}" title="Quitar">×</button>
        </div>
        ${cat.clips ? `<input class="clip-in" type="url" inputmode="url" data-clip="${i}" value="${esc(p.clip || '')}" placeholder="${esc(cat.linkLabel || 'Link')} · opcional" aria-label="${esc(cat.linkLabel || 'Link')} de ${esc(p.name)}">` : ''}
        ${cat.notes ? `<input class="clip-in" type="text" maxlength="200" data-note="${i}" value="${esc(p.note || '')}" placeholder="¿Cuál fue el momento? (si no hay clip) · opcional" aria-label="Comentario sobre el momento de ${esc(p.name)}">` : ''}
      </div>`).join('')}
    </div>
    ${full ? '' : `<div class="cat-actions">
      <button class="add" type="button" data-open="${cat.id}" aria-label="${esc(cat.name)}: agregar jugador">${list.length ? '+ Agregar otro (opcional)' : '+ Elegir jugador'}</button>
      ${optional && !list.length ? `<button class="add skip" type="button" data-skip="${cat.id}" aria-label="Saltar ${esc(cat.name)}">Saltar</button>` : ''}
    </div>`}
  </article>`;
}

function renderBoard() {
  const sec = SECTIONS.find(s => s.id === state.section);
  const groups = state.group ? sec.groups.filter(g => g.name === state.group) : sec.groups;
  $('#board').innerHTML = `
    <div class="section-head">
      <div><h2>${esc(sec.name)}</h2><p>${esc(sec.sub)}</p>
        ${sec.optional ? `<button class="btn" type="button" data-skipall="${sec.id}" style="margin-top:12px">Saltar las que no llené</button>` : ''}</div>
      ${sec.groups.length > 1 ? `<div class="subtabs">
        <button class="subtab" data-group="" aria-pressed="${!state.group}">Todos</button>
        ${sec.groups.map(g => `<button class="subtab" data-group="${esc(g.name)}" aria-pressed="${state.group === g.name}">${esc(g.name)}</button>`).join('')}
      </div>` : ''}
    </div>
    ${groups.map(g => `
      <section class="group">
        ${sec.groups.length > 1 ? `<div class="group-title"><h3>${esc(g.name)}</h3><span>${g.cats.filter(c => isDone(c.id)).length} / ${g.cats.length}</span></div>` : ''}
        <div class="cats">${g.cats.map(catCard).join('')}</div>
      </section>`).join('')}`;
}

function renderDock() {
  const done = ALL_CATS.filter(c => isDone(c.id)).length;
  const picked = ALL_CATS.filter(c => state.picks[c.id]?.length).length;
  $('#progress-text').textContent = `${done} de ${ALL_CATS.length} categorías`;
  $('#progress-bar').style.width = `${(done / ALL_CATS.length) * 100}%`;
  const st = $('#status');
  const blocked = state.apiOk && (!state.open || (state.me && state.onlyPanama && state.me.country !== 'PA'));
  if (!state.apiOk) { st.className = 'status'; st.textContent = 'Guardado en este navegador'; }
  else if (!state.me) { st.className = 'status'; st.textContent = 'Sin iniciar sesión'; }
  else if (state.saved === null || state.saved === '{}') { st.className = 'status'; st.textContent = 'Todavía no has enviado'; }
  else if (isDirty()) { st.className = 'status dirty'; st.textContent = 'Cambios sin enviar'; }
  else { st.className = 'status ok'; st.textContent = '✓ Votos enviados'; }
  const btn = $('#submit');
  btn.disabled = !state.apiOk || blocked || picked === 0;
  btn.textContent = !state.me && state.apiOk ? 'Entrar y enviar' : (state.saved && state.saved !== '{}' ? 'Guardar cambios' : 'Enviar votos');
}

function render() { renderAuth(); renderNotice(); renderTabs(); renderBoard(); renderDock(); }

// ---------- modal de jugadores ----------
function renderList() {
  const cat = CAT[state.modalCat];
  const q = $('#m-search').value.trim();
  const ql = q.toLowerCase();
  const taken = new Set((state.picks[cat.id] || []).map(keyOf));
  const rows = PLAYERS.filter(p => !ql || p.name.toLowerCase().includes(ql));
  const exact = PLAYERS.some(p => p.name.toLowerCase() === ql);
  $('#m-list').innerHTML = rows.map(p => `
    <button class="prow" type="button" data-pid="${p.id}" ${taken.has(keyOf(p)) ? 'disabled' : ''}>
      <img src="${avatar(p.id)}" alt="" loading="lazy">
      <span class="meta"><b>${esc(p.name)}</b><small>${p.pp}pp · ${p.acc}</small></span>
      <span class="rk">#${p.rank} PA</span>
    </button>`).join('')
    + (q && !exact ? `<button class="prow custom" type="button" data-custom="${esc(q.slice(0, 32))}">
        <span class="initials" style="width:36px;height:36px;border-radius:50%">+</span>
        <span class="meta"><b>Agregar “${esc(q.slice(0, 32))}”</b><small>Jugador fuera del top 50</small></span>
      </button>` : '')
    + (!rows.length && !q ? '' : '')
    + (!q ? `<p style="color:var(--muted);font-size:13px;padding:8px 10px">¿No está en el top 50? Escribe su nombre arriba para agregarlo.</p>` : '');
}

const modalHint = (cat, n) => n === 0
  ? `${cat.desc} · Con 1 jugador basta; puedes agregar hasta ${MAX_PICKS}.`
  : `Elegiste ${n}. ¿Agregar otro? Opción ${n + 1} de ${MAX_PICKS} (${POINTS[n]} pts) · opcional`;

function openModal(catId) {
  state.modalCat = catId;
  const cat = CAT[catId];
  $('#m-title').textContent = cat.name;
  const n = (state.picks[catId] || []).length;
  $('#m-desc').textContent = modalHint(cat, n);
  $('#m-search').value = '';
  $('#m-done').hidden = n === 0;
  renderList();
  $('#modal').classList.add('open');
  $('#modal').setAttribute('aria-hidden', 'false');
  $('#m-search').focus();
}

function closeModal() {
  $('#modal').classList.remove('open');
  $('#modal').setAttribute('aria-hidden', 'true');
  const btn = document.querySelector(`[data-cat="${state.modalCat}"] .add`);
  state.modalCat = null;
  btn?.focus();
}

function addPick(entry) {
  const id = state.modalCat;
  const list = state.picks[id] || (state.picks[id] = []);
  if (list.length >= MAX_PICKS || list.some(p => keyOf(p) === keyOf(entry))) return;
  list.push(entry);
  state.skipped.delete(id);
  saveDraft();
  if (list.length >= MAX_PICKS) closeModal();
  else {
    $('#m-desc').textContent = modalHint(CAT[id], list.length);
    $('#m-done').hidden = false;
    $('#m-search').value = '';
    renderList();
    $('#m-search').focus();
  }
  renderTabs(); renderBoard(); renderDock();
}

// ---------- eventos ----------
$('#notice').addEventListener('click', e => {
  if (!e.target.closest('#edit-vote')) return;
  window.scrollTo({ top: $('#tabs').offsetTop - 4, behavior: 'smooth' });
  toast('Cambia lo que quieras y al final dale a “Guardar cambios”');
});

$('#tabs').addEventListener('click', e => {
  const b = e.target.closest('[data-sec]');
  if (!b) return;
  state.section = b.dataset.sec; state.group = null;
  renderTabs(); renderBoard();
  window.scrollTo({ top: $('#tabs').offsetTop - 4, behavior: 'smooth' });
});

$('#board').addEventListener('click', e => {
  const g = e.target.closest('[data-group]');
  if (g) { state.group = g.dataset.group || null; renderBoard(); return; }
  const open = e.target.closest('[data-open]');
  if (open) { openModal(open.dataset.open); return; }
  const skip = e.target.closest('[data-skip]');
  const unskip = e.target.closest('[data-unskip]');
  const skipAll = e.target.closest('[data-skipall]');
  if (skip || unskip || skipAll) {
    if (skip) state.skipped.add(skip.dataset.skip);
    if (unskip) state.skipped.delete(unskip.dataset.unskip);
    if (skipAll) SECTIONS.find(s => s.id === skipAll.dataset.skipall).groups.flatMap(g => g.cats)
      .forEach(c => { if (!state.picks[c.id]?.length) state.skipped.add(c.id); });
    saveDraft(); renderTabs(); renderBoard(); renderDock();
    return;
  }
  const card = e.target.closest('[data-cat]');
  if (!card) return;
  const list = state.picks[card.dataset.cat] || [];
  const rm = e.target.closest('[data-rm]');
  const up = e.target.closest('[data-up]');
  if (rm) list.splice(+rm.dataset.rm, 1);
  else if (up) { const i = +up.dataset.up; [list[i - 1], list[i]] = [list[i], list[i - 1]]; }
  else return;
  saveDraft(); renderTabs(); renderBoard(); renderDock();
});

$('#board').addEventListener('submit', async e => {
  const form = e.target.closest('[data-mapadd]');
  if (!form) return;
  e.preventDefault();
  const catId = form.dataset.mapadd;
  const inp = form.querySelector('input'), btn = form.querySelector('button');
  const url = inp.value.trim();
  if (!url) { inp.focus(); return; }
  if (!parseMapLink(url)) { inp.classList.add('bad'); toast('Pega el link del mapa: osu.ppy.sh/beatmapsets/…'); return; }
  if (!state.me) { toast('Entra con tu cuenta de osu! para agregar el mapa'); return; }
  btn.disabled = true; btn.textContent = 'Buscando…';
  try {
    const res = await fetch('/api/map?url=' + encodeURIComponent(url), { headers: { accept: 'application/json' } });
    const d = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(d.error || 'No se pudo agregar el mapa');
    const list = state.picks[catId] || (state.picks[catId] = []);
    if (list.some(p => p.map === d.map)) { toast('Ese mapa ya está en tu lista'); return; }
    if (list.length >= MAX_PICKS) return;
    list.push({ map: d.map, name: d.name, title: d.title, artist: d.artist, mapper: d.mapper });
    state.skipped.delete(catId);
    saveDraft(); renderTabs(); renderBoard(); renderDock();
    toast(`Agregado: ${d.name}`);
  } catch (err) {
    toast(err.message);
  } finally {
    if (btn.isConnected) { btn.disabled = false; btn.textContent = (state.picks[catId] || []).length ? '+ Agregar' : '+ Agregar mapa'; }
  }
});

// links de clip: se guardan al escribir, sin volver a pintar (para no perder el foco)
$('#board').addEventListener('input', e => {
  const note = e.target.closest('[data-note]');
  if (note) {
    const p = state.picks[note.closest('[data-cat]').dataset.cat]?.[+note.dataset.note];
    if (!p) return;
    const v = note.value.replace(/[<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 200);
    if (v) p.note = v; else delete p.note;
    saveDraft(); renderDock();
    return;
  }
  if (e.target.closest('[data-mapadd]')) { e.target.classList.remove('bad'); return; }
  const inp = e.target.closest('[data-clip]');
  if (!inp) return;
  const p = state.picks[inp.closest('[data-cat]').dataset.cat]?.[+inp.dataset.clip];
  if (!p) return;
  const v = normClip(inp.value);
  if (v) p.clip = v; else delete p.clip;
  inp.classList.toggle('bad', !!inp.value.trim() && !v);
  saveDraft(); renderDock();
});

$('#m-list').addEventListener('click', e => {
  const b = e.target.closest('.prow');
  if (!b || b.disabled) return;
  if (b.dataset.pid) { const p = PLAYERS.find(x => x.id === +b.dataset.pid); addPick({ id: p.id, name: p.name }); }
  else if (b.dataset.custom) addPick({ name: b.dataset.custom });
});
$('#m-search').addEventListener('input', renderList);
$('#m-search').addEventListener('keydown', e => {
  if (e.key === 'Enter') { e.preventDefault(); $('#m-list .prow:not([disabled])')?.click(); }
});
$('#m-close').addEventListener('click', closeModal);
$('#m-done').addEventListener('click', closeModal);
$('#modal').addEventListener('click', e => { if (e.target.id === 'modal') closeModal(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && state.modalCat) closeModal(); });

$('#reset').addEventListener('click', () => {
  if (!confirm('¿Borrar todas tus elecciones de este navegador? (Lo que ya enviaste sigue guardado hasta que vuelvas a enviar.)')) return;
  state.picks = {}; state.skipped = new Set(); saveDraft(); render();
});

$('#submit').addEventListener('click', async () => {
  if (!state.me) { saveDraft(); location.href = '/api/auth/login'; return; }
  const btn = $('#submit');
  const wasSaved = !!state.saved && state.saved !== '{}';
  btn.disabled = true; btn.textContent = 'Guardando…';
  try {
    const res = await fetch('/api/vote', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ picks: state.picks }) });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Error al enviar');
    state.picks = structuredClone(data.ballot.picks);
    state.saved = pickJSON();
    saveDraft();
    toast(wasSaved ? '¡Cambios guardados! 🇵🇦' : '¡Votos enviados! Gracias 🇵🇦');
  } catch (err) {
    toast(err.message);
  }
  render();
});

// la barra de pestañas solo se oscurece cuando queda pegada arriba
const tabsEl = $('#tabs');
const onScroll = () => tabsEl.classList.toggle('stuck', tabsEl.getBoundingClientRect().top <= 1);
window.addEventListener('scroll', onScroll, { passive: true });
onScroll();

window.addEventListener('beforeunload', e => { if (isDirty()) { e.preventDefault(); } });

// ---------- inicio ----------
async function init() {
  try { state.picks = JSON.parse(localStorage.getItem(DRAFT_KEY)) || {}; } catch { state.picks = {}; }
  // limpia categorías que ya no existen
  cleanPicks(state.picks);
  try { state.skipped = new Set((JSON.parse(localStorage.getItem(SKIP_KEY)) || []).filter(k => OPTIONAL.has(k))); } catch { state.skipped = new Set(); }
  render();
  try {
    const res = await fetch('/api/me', { headers: { accept: 'application/json' } });
    if (!res.ok || !(res.headers.get('content-type') || '').includes('json')) throw new Error();
    const me = await res.json();
    Object.assign(state, { me: me.user, isAdmin: me.isAdmin, open: me.open, onlyPanama: me.onlyPanama });
    if (state.me) {
      const v = await fetch('/api/vote').then(r => r.json());
      if (v.ballot) {
        cleanPicks(v.ballot.picks);
        const local = pickJSON();
        state.picks = Object.keys(state.picks).length && local !== '{}' ? state.picks : structuredClone(v.ballot.picks);
        const tmp = state.picks; state.picks = v.ballot.picks; state.saved = pickJSON(); state.picks = tmp;
      } else state.saved = '{}';
    }
  } catch {
    state.apiOk = false;
  }
  render();
}
init();
