import { SECTIONS, ALL_CATS, avatar } from './awards.js';

const $ = s => document.querySelector(s);
const safeUrl = u => /^https:\/\//.test(u) ? u : '#';
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
let data = null;
let playRows = null; // filas en edición

// las que pasó Osakari; se guardan cuando le da a Guardar
const DEFAULT_PLAYS = [
  { mod: 'NM', url: 'https://osu.ppy.sh/scores/6965069290' },
  { mod: 'DT', url: 'https://osu.ppy.sh/scores/7594843660' },
  { mod: 'HR', url: 'https://osu.ppy.sh/scores/7965290519' },
  { mod: 'HD', url: 'https://osu.ppy.sh/scores/7594332779' },
  { mod: 'EZ', url: 'https://osu.ppy.sh/scores/7091163285' },
];

function playsPanel() {
  const saved = data.plays || [];
  if (!playRows) playRows = saved.length ? saved.map(p => ({ mod: p.mod, url: `https://osu.ppy.sh/scores/${p.id}`, video: p.video || '' })) : DEFAULT_PLAYS.map(p => ({ ...p, video: '' }));
  const info = new Map(saved.map(p => [p.id, p]));
  const idOf = u => +(String(u).match(/(\d{6,13})\/?$/) || [])[1] || null;
  return `<div class="panel" id="plays-panel">
    <h2>PP plays por mod</h2>
    <p style="color:var(--muted);margin:-6px 0 12px;font-size:13px">Salen al final de la presentación con el PP, el mapa y el video de la replay. Pega el link del score (osu.ppy.sh/scores/…) y, cuando lo tengas, el link del video (o!rdr, YouTube, Streamable…). Puedes cambiarlos cuando quieras. ${saved.length ? '' : '<b style="color:var(--gold)">Todavía no están guardadas: revisa y dale a Guardar.</b>'}</p>
    <div class="plays">${playRows.map((r, i) => {
      const p = info.get(idOf(r.url)), sc = p?.score;
      return `<div class="play-row" data-row="${i}">
        <input class="in mod" data-f="mod" value="${esc(r.mod)}" maxlength="16" placeholder="Mod" aria-label="Mod">
        <input class="in url" data-f="url" value="${esc(r.url)}" placeholder="https://osu.ppy.sh/scores/…" aria-label="Link del score">
        <button class="btn" type="button" data-rmplay="${i}" title="Quitar">×</button>
        <input class="in video" data-f="video" value="${esc(r.video || '')}" placeholder="Link del video de la replay (o!rdr, YouTube, Streamable…) · opcional" aria-label="Link del video">
        ${sc ? `<div class="play-info">
          <img src="${avatar(sc.user.id)}" alt=""><b>${esc(sc.user.username)}</b>
          <span class="pp">${sc.pp != null ? Math.round(sc.pp) + 'pp' : '—'}</span>
          <span>${esc(sc.artist)} - ${esc(sc.title)} [${esc(sc.version)}]</span>
          <span class="muted">${sc.mods.length ? '+' + sc.mods.map(esc).join('') : 'NM'} · ${sc.acc != null ? (sc.acc * 100).toFixed(2) + '%' : ''} · ${sc.combo ?? '?'}x · ${sc.miss} miss · ${r.video ? '🎬 con video' : 'sin video todavía'}</span>
        </div>` : p?.error ? `<div class="play-info muted">${esc(p.error)}</div>` : ''}
      </div>`;
    }).join('')}</div>
    <div class="controls" style="margin:12px 0 0">
      <button class="btn" type="button" id="addplay">+ Agregar play</button>
      <button class="btn primary" type="button" id="saveplays">Guardar plays</button>
    </div>
  </div>`;
}

async function savePlays() {
  const btn = $('#saveplays');
  btn.disabled = true; btn.textContent = 'Guardando… (consultando osu!)';
  try {
    const d = await post({ action: 'plays', plays: playRows });
    data.plays = d.plays; playRows = null; render(); toast('Plays guardadas');
  } catch (e) { toast(e.message); btn.disabled = false; btn.textContent = 'Guardar plays'; }
}

function toast(msg) {
  const t = $('#toast'); t.textContent = msg; t.classList.add('show');
  clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('show'), 2400);
}

async function load() {
  const res = await fetch('/api/admin').catch(() => null);
  if (!res || !res.ok) {
    const me = res ? null : undefined;
    $('#app').innerHTML = `<div class="gate">
      <h1 style="font-size:48px">Solo para <em>Osakari</em>.</h1>
      <p class="lead" style="margin:0 auto 20px">Esta página muestra los resultados. Entra con la cuenta de osu! de Osakari para verla.</p>
      ${me === undefined ? '<p class="lead" style="margin:0 auto">El servidor no responde. Para probar la presentación con datos de ejemplo abre <a href="/presentacion.html?demo=1">la demo</a>.</p>' : '<a class="btn primary" href="/api/auth/login">Entrar con osu!</a>'}
    </div>`;
    return;
  }
  data = await res.json();
  render();
}

function render() {
  const { ballots, results, config } = data;
  const withVotes = ALL_CATS.filter(c => results[c.id]?.length).length;
  const totalPicks = ballots.reduce((n, b) => n + Object.values(b.picks).reduce((m, l) => m + l.length, 0), 0);
  $('#app').innerHTML = `
    <section class="hero" style="padding-top:20px">
      <div class="eyebrow">RESULTADOS EN VIVO</div>
      <h1 style="font-size:clamp(40px,6vw,70px)">Hola, <em>Osakari.</em></h1>
    </section>
    <div class="stats">
      <div class="stat"><b>${ballots.length}</b><span>votantes</span></div>
      <div class="stat"><b>${withVotes}/${ALL_CATS.length}</b><span>categorías con votos</span></div>
      <div class="stat"><b>${totalPicks}</b><span>elecciones en total</span></div>
      <div class="stat"><b style="color:${config.open ? 'var(--ok)' : 'var(--gold)'}">${config.open ? 'Abierta' : 'Cerrada'}</b><span>votación</span></div>
    </div>
    <div class="controls">
      <a class="btn primary" href="/presentacion.html">▶ Iniciar presentación</a>
      <label class="toggle"><input type="checkbox" id="open" ${config.open ? 'checked' : ''}> Votación abierta</label>
      <label class="toggle"><input type="checkbox" id="pa" ${config.onlyPanama ? 'checked' : ''}> Solo cuentas de Panamá</label>
      <button class="btn" id="refresh">↻ Actualizar</button>
      <button class="btn" id="csv">Descargar CSV</button>
      <button class="btn" id="json">Descargar JSON</button>
    </div>

    ${playsPanel()}

    <div class="panel">
      <h2>Resultados por categoría</h2>
      <p style="color:var(--muted);margin:-6px 0 12px;font-size:13px">Puntos: 1ª opción 3 · 2ª 2 · 3ª 1. Empates: gana quien tenga más 1ª opciones, luego más votos.</p>
      ${SECTIONS.map(s => `
        <div class="sec-label">${esc(s.name.toUpperCase())}</div>
        <div class="res-grid">
          ${s.groups.flatMap(g => g.cats).map(c => {
            const r = results[c.id] || [];
            return `<div class="res"><h4>${esc(c.name)} <small>${r.reduce((n, x) => n + x.votes, 0)} votos</small></h4>
              ${r.length ? `<ol>${r.slice(0, 5).map((x, i) => `<li><span style="width:16px;color:var(--muted)">${i + 1}</span>
                ${x.map ? `<img class="av" style="border-radius:6px;object-fit:cover" src="https://assets.ppy.sh/beatmaps/${+x.map}/covers/list.jpg" alt="">` : x.id ? `<img class="av" src="${avatar(x.id)}" alt="">` : '<span class="av initials">?</span>'}
                <span class="n">${x.map ? `<a href="https://osu.ppy.sh/beatmapsets/${+x.map}" target="_blank" rel="noopener noreferrer" style="color:inherit">${esc(x.name)}</a>${x.mapper ? ` <small style="color:var(--muted)">· ${esc(x.mapper)}</small>` : ''}` : esc(x.name)}</span><span class="pts">${x.points} pts · ${x.firsts}×1º</span></li>
                ${(x.notes || []).slice(0, 5).map(n => `<li style="padding-left:24px;font-size:12px;color:var(--muted)">💬 ${esc(n)}</li>`).join('')}
                ${(x.clips || []).map(cl => `<li style="padding-left:24px;font-size:12px"><a href="${esc(safeUrl(cl.url))}" target="_blank" rel="noopener noreferrer" style="color:var(--pink);overflow:hidden;text-overflow:ellipsis;white-space:nowrap">🔗 ${esc(cl.url)}</a>${cl.count > 1 ? ` <span class="pts">×${cl.count}</span>` : ''}</li>`).join('')}`).join('')}</ol>`
                : '<div class="empty">Sin votos todavía</div>'}
            </div>`;
          }).join('')}
        </div>`).join('')}
    </div>

    <div class="panel">
      <h2>Votantes (${ballots.length})</h2>
      <div class="table-wrap"><table>
        <thead><tr><th>Jugador</th><th>País</th><th>Categorías</th><th>Última actualización</th><th>Votos</th><th></th></tr></thead>
        <tbody>${ballots.map(b => `<tr>
          <td><img src="${esc(b.voter.avatar || avatar(b.voter.id))}" alt=""><a href="https://osu.ppy.sh/users/${b.voter.id}" target="_blank" rel="noopener">${esc(b.voter.username)}</a></td>
          <td>${esc(b.voter.country || '')}</td>
          <td>${Object.keys(b.picks).length}</td>
          <td>${new Date(b.updatedAt).toLocaleString('es-PA')}</td>
          <td><details><summary>ver</summary><div style="font-size:12px;color:var(--muted);max-width:420px">${Object.entries(b.picks).map(([k, l]) => `<div><b style="color:var(--text)">${esc(ALL_CATS.find(c => c.id === k)?.name || k)}:</b> ${l.map(p => esc(p.name) + (p.clip ? ` <a href="${esc(safeUrl(p.clip))}" target="_blank" rel="noopener noreferrer" style="color:var(--pink)">🔗</a>` : '') + (p.note ? ` <i>“${esc(p.note)}”</i>` : '')).join(', ')}</div>`).join('')}</div></details></td>
          <td><button class="btn danger" data-del="${b.voter.id}" data-name="${esc(b.voter.username)}" title="Borra todo su voto para que vuelva a votar desde cero">Resetear voto</button></td>
        </tr>`).join('') || '<tr><td colspan="6" style="color:var(--muted)">Nadie ha votado todavía.</td></tr>'}</tbody>
      </table></div>
    </div>`;

  $('#open').onchange = e => setConfig({ open: e.target.checked });
  $('#pa').onchange = e => setConfig({ onlyPanama: e.target.checked });
  $('#refresh').onclick = () => load().then(() => toast('Actualizado'));
  const pp = $('#plays-panel');
  pp.addEventListener('input', e => { const row = e.target.closest('[data-row]'); if (row && e.target.dataset.f) playRows[+row.dataset.row][e.target.dataset.f] = e.target.value; });
  pp.addEventListener('click', e => {
    const rm = e.target.closest('[data-rmplay]');
    if (rm) { playRows.splice(+rm.dataset.rmplay, 1); render(); }
  });
  $('#addplay').onclick = () => { if (playRows.length < 12) { playRows.push({ mod: '', url: '', video: '' }); render(); } };
  $('#saveplays').onclick = savePlays;
  $('#csv').onclick = downloadCSV;
  $('#json').onclick = () => download('votos-pa-awards-2026.json', JSON.stringify(data, null, 2), 'application/json');
  document.querySelectorAll('[data-del]').forEach(b => b.onclick = () => delBallot(+b.dataset.del, b.dataset.name));
}

async function post(body) {
  const res = await fetch('/api/admin', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
  const d = await res.json();
  if (!res.ok) throw new Error(d.error || 'Error');
  return d;
}

async function setConfig(patch) {
  try { const d = await post({ action: 'config', ...patch }); data.config = d.config; render(); toast('Guardado'); }
  catch (e) { toast(e.message); }
}

async function delBallot(id, name) {
  if (!confirm(`¿Resetear el voto de ${name}? Se borra todo lo que votó y podrá votar de nuevo desde cero. No se puede deshacer.`)) return;
  try { await post({ action: 'delete', voterId: id }); await load(); toast(`Voto de ${name} reseteado`); }
  catch (e) { toast(e.message); }
}

function download(name, text, type) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type }));
  a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

function downloadCSV() {
  const q = v => `"${String(v).replace(/"/g, '""')}"`;
  const rows = [['seccion', 'categoria', 'puesto', 'jugador', 'osu_id', 'puntos', 'votos', 'primeras', 'clips', 'comentarios'].join(',')];
  for (const c of ALL_CATS) (data.results[c.id] || []).forEach((r, i) =>
    rows.push([c.sectionName, c.name, i + 1, r.name, r.id || '', r.points, r.votes, r.firsts, (r.clips || []).map(x => x.url).join(' '), (r.notes || []).join(' | ')].map(q).join(',')));
  rows.push('', ['votante', 'osu_id', 'pais', 'categoria', 'opcion', 'jugador', 'clip', 'comentario'].join(','));
  for (const b of data.ballots) for (const [k, l] of Object.entries(b.picks)) l.forEach((p, i) =>
    rows.push([b.voter.username, b.voter.id, b.voter.country, ALL_CATS.find(c => c.id === k)?.name || k, i + 1, p.name, p.clip || '', p.note || ''].map(q).join(',')));
  download('resultados-pa-awards-2026.csv', '\ufeff' + rows.join('\n'), 'text/csv');
}

load();
