import { SECTIONS, PLAYERS, ALL_CATS, avatar, mapCover, mapCard, mapPreview, mapUrl } from './awards.js';
import { tally } from './tally.js';
import { parseOsu, startAutoplay } from './autoplay.js';

const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const stage = $('#stage');
const DEMO = new URLSearchParams(location.search).has('demo');

// ---------- datos ----------
const DEMO_MAPS = [
  { map: 1, title: 'DISCO★PRINCE', artist: 'Kenji Ninuma', mapper: 'peppy' },
  { map: 39804, title: 'FREEDOM DiVE', artist: 'xi', mapper: 'Nakagawa-Kanon' },
  { map: 41823, title: 'The Big Black', artist: 'The Quick Brown Fox', mapper: 'Blue Dragon' },
];
const demoScore = (pp, mods, user, m, acc, combo, miss) => ({ id: 0, pp, mods, acc, combo, miss, rank: miss ? 'A' : 'S', user, map: m.map, title: m.title, artist: m.artist, mapper: m.mapper, version: m.version, stars: m.stars, hasReplay: false });
const DEMO_PLAYS = [
  { mod: 'NM', id: 1, video: 'https://youtu.be/dQw4w9WgXcQ', score: demoScore(512.4, [], { id: 18962732, username: 'Sirny' }, { map: 39804, title: 'FREEDOM DiVE', artist: 'xi', mapper: 'Nakagawa-Kanon', version: 'FOUR DIMENSIONS', stars: 7.6 }, .9812, 2385, 1) },
  { mod: 'DT', id: 2, score: demoScore(640.8, ['HD', 'DT'], { id: 16535905, username: 'Osakari' }, { map: 1, title: 'DISCO★PRINCE', artist: 'Kenji Ninuma', mapper: 'peppy', version: 'Normal', stars: 2.4 }, .9934, 314, 0) },
  { mod: 'HR', id: 3, score: demoScore(455.1, ['HR'], { id: 17545095, username: 'Neocraft' }, { map: 41823, title: 'The Big Black', artist: 'The Quick Brown Fox', mapper: 'Blue Dragon', version: "WHO'S AFRAID OF THE BIG BLACK", stars: 6.4 }, .9701, 1337, 3) },
];
function demoBallots() {
  // votos de ejemplo: favorece a los jugadores con mejor rank
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const pool = PLAYERS.slice(0, 30);
  const pick = () => pool[Math.floor(Math.pow(rnd(), 1.4) * pool.length)];
  return Array.from({ length: 38 }, (_, v) => ({
    voter: { id: v, username: `demo${v}` },
    picks: Object.fromEntries(ALL_CATS.filter(() => rnd() > .25).map(c => {
      if (c.kind === 'map') {
        const maps = [...DEMO_MAPS].sort(() => rnd() - .5).slice(0, 1 + Math.floor(rnd() * 3));
        return [c.id, maps.map(m => ({ ...m, name: `${m.artist} - ${m.title}` }))];
      }
      const set = new Map();
      while (set.size < 3) { const p = pick(); set.set(p.id, { id: p.id, name: p.name, ...(c.notes && rnd() > .5 ? { note: ['El 1000pp en vivo en el stream', 'Ganó la final del torneo en el TB', 'Pasó el mapa imposible a la primera'][Math.floor(rnd() * 3)] } : {}), ...(c.clips && !(c.notes && rnd() > .6) ? { clip: c.linkKind === 'map' ? 'https://osu.ppy.sh/beatmapsets/1' : 'https://osu.ppy.sh/rankings/osu/performance?country=PA' } : {}) }); }
      return [c.id, [...set.values()]];
    })),
  }));
}

async function loadData() {
  if (DEMO) { const ballots = demoBallots(); return { ballots, results: tally(ballots), plays: DEMO_PLAYS }; }
  const res = await fetch('/api/admin').catch(() => null);
  if (!res) throw { gate: 'offline' };
  if (!res.ok) throw { gate: 'auth' };
  return res.json();
}

// ---------- utilidades visuales ----------
const face = (p, cls = 'av') => p.map
  ? `<img class="${cls} map-thumb" src="${mapCard(p.map)}" alt="" draggable="false">`
  : p.id
  ? `<img class="${cls}" src="${avatar(p.id)}" alt="" draggable="false">`
  : `<span class="${cls} initials">${esc(p.name.replace(/[^\p{L}\p{N}]/gu, '').slice(0, 2).toUpperCase() || '?')}</span>`;
const flag = '<span class="flag"><i></i><i></i><i></i><i></i></span>';
// Convierte un link de clip en algo que se pueda incrustar (YouTube, Streamable, Twitch, Medal).
function clipEmbed(url) {
  let u; try { u = new URL(url); } catch { return null; }
  if (u.protocol !== 'https:') return null;
  const h = u.hostname.replace(/^www\.|^m\./, '');
  let m;
  if (h === 'youtu.be') return `https://www.youtube.com/embed/${encodeURIComponent(u.pathname.slice(1))}?autoplay=1`;
  if (h === 'youtube.com') {
    const id = u.searchParams.get('v') || (m = u.pathname.match(/^\/(?:shorts|embed|live)\/([\w-]+)/)) && m[1];
    if (id) return `https://www.youtube.com/embed/${encodeURIComponent(id)}?autoplay=1`;
  }
  if (h === 'streamable.com' && (m = u.pathname.match(/^\/(?:e\/)?(\w+)/))) return `https://streamable.com/e/${m[1]}?autoplay=1`;
  if (h === 'clips.twitch.tv' && (m = u.pathname.match(/^\/([\w-]+)/))) return `https://clips.twitch.tv/embed?clip=${m[1]}&parent=${location.hostname}&autoplay=true`;
  if (h === 'twitch.tv' && (m = u.pathname.match(/\/clip\/([\w-]+)/))) return `https://clips.twitch.tv/embed?clip=${m[1]}&parent=${location.hostname}&autoplay=true`;
  if (h === 'medal.tv' && (m = u.pathname.match(/\/clips?\/([\w-]+)/))) return `https://medal.tv/clip/${m[1]}?autoplay=1`;
  return null;
}

const keyOf = p => (p.map ? `m${p.map}` : p.id ? `u${p.id}` : `n:${p.name.toLowerCase()}`);

function spawnCircles() {
  const box = $('#circles');
  for (let i = 0; i < 14; i++) {
    const d = document.createElement('div');
    const size = 40 + Math.random() * 120;
    Object.assign(d.style, {
      width: `${size}px`, height: `${size}px`, left: `${Math.random() * 100}vw`,
      animationDuration: `${18 + Math.random() * 22}s`, animationDelay: `${-Math.random() * 40}s`,
    });
    d.className = 'hc';
    box.appendChild(d);
  }
}

// ---------- sonido (WebAudio, sin archivos) ----------
let soundOn = localStorage.getItem('pa-show-sound') !== 'off';
let ac;
function tone(freq, dur = .12, type = 'sine', gain = .15, when = 0) {
  if (!soundOn) return;
  ac ||= new AudioContext();
  const t = ac.currentTime + when;
  const o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
  o.connect(g).connect(ac.destination); o.start(t); o.stop(t + dur);
}
const sfx = {
  hit: () => { tone(880, .08, 'triangle', .12); tone(1320, .06, 'sine', .06, .01); },
  reveal: () => { tone(523, .15, 'triangle', .1); tone(784, .2, 'triangle', .1, .08); },
  win: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, .5, 'triangle', .12, i * .09)),
  whoosh: () => tone(220, .2, 'sine', .05),
};

// ---------- confeti ----------
const cv = $('#confetti'), cx = cv.getContext('2d');
let parts = [], raf = null;
const COLORS = ['#e8202a', '#ffffff', '#2a5cf0', '#ff66aa', '#ffcc4d'];
function confetti(amount = 160, spread = 1) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  cv.width = innerWidth * devicePixelRatio; cv.height = innerHeight * devicePixelRatio;
  for (let i = 0; i < amount; i++) {
    const fromLeft = i % 2 === 0;
    parts.push({
      x: fromLeft ? 0 : cv.width, y: cv.height * (.55 + Math.random() * .2),
      vx: (fromLeft ? 1 : -1) * (8 + Math.random() * 14) * devicePixelRatio * spread,
      vy: -(14 + Math.random() * 16) * devicePixelRatio,
      w: (6 + Math.random() * 8) * devicePixelRatio, h: (8 + Math.random() * 10) * devicePixelRatio,
      r: Math.random() * Math.PI, vr: (Math.random() - .5) * .3, c: COLORS[i % COLORS.length], life: 0,
    });
  }
  if (!raf) raf = requestAnimationFrame(tick);
}
function tick() {
  cx.clearRect(0, 0, cv.width, cv.height);
  parts = parts.filter(p => p.y < cv.height + 40 && p.life < 400);
  for (const p of parts) {
    p.life++; p.vy += .45 * devicePixelRatio; p.vx *= .985; p.vy *= .99;
    p.x += p.vx; p.y += p.vy; p.r += p.vr;
    cx.save(); cx.translate(p.x, p.y); cx.rotate(p.r);
    cx.fillStyle = p.c; cx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h * Math.abs(Math.cos(p.life / 8)));
    cx.restore();
  }
  raf = parts.length ? requestAnimationFrame(tick) : (cx.clearRect(0, 0, cv.width, cv.height), null);
}

// ---------- construir diapositivas ----------
function buildSlides({ ballots, results, plays = [] }) {
  const slides = [];
  const catsWithVotes = ALL_CATS.filter(c => results[c.id]?.length);
  slides.push({ kind: 'intro', label: 'Inicio', steps: 0, voters: ballots.length, cats: catsWithVotes.length });

  SECTIONS.forEach((sec, si) => {
    const cats = sec.groups.flatMap(g => g.cats.map(c => ({ ...c, group: g.name }))).filter(c => results[c.id]?.length);
    if (!cats.length) return;
    slides.push({ kind: 'section', label: sec.name, steps: 0, sec, num: si + 1, count: cats.length });
    for (const cat of cats) {
      const top = results[cat.id].slice(0, 3);
      const tie = top[1] && top[0].points === top[1].points && top[0].firsts === top[1].firsts && top[0].votes === top[1].votes;
      const clip = cat.clips ? top[0].clips?.[0]?.url : null;
      const notes = cat.notes ? (top[0].notes || []).slice(0, 3) : [];
      const isMap = cat.kind === 'map';
      // Mejor Momento: comentarios y clip de cada uno del top 3
      const moments = cat.clips && cat.notes ? top.map((p, i) => ({ p, place: i + 1, notes: [...new Set((p.notes || []).map(n => n.trim()).filter(Boolean))], clip: p.clips?.[0]?.url || null })) : null;
      const hasMoments = moments?.some(m => m.notes.length || m.clip);
      // después del podio (y del clip/comentarios), un paso más con todos los votos de la categoría
      const podSteps = isMap ? top.length * 2 : top.length + (clip || notes.length || hasMoments ? 1 : 0);
      slides.push({ kind: 'cat', label: cat.name, steps: podSteps + 1, fullStep: podSteps + 1, all: results[cat.id], sec, cat, top, tie, clip, notes, isMap, moments: hasMoments ? moments : null });
    }
    slides.push({ kind: 'summary', label: `Resumen ${sec.name}`, steps: 0, sec, items: cats.map(c => ({ cat: c, w: results[c.id][0] })) });
  });

  // quién ganó más categorías
  const wins = new Map();
  for (const c of catsWithVotes.filter(c => c.kind !== 'map')) {
    const w = results[c.id][0];
    const k = keyOf(w);
    const row = wins.get(k) || { ...w, wins: 0, pts: 0, cats: [] };
    row.wins++; row.pts += w.points; row.cats.push(c.name);
    wins.set(k, row);
  }
  const allWins = [...wins.values()].sort((a, b) => b.wins - a.wins || b.pts - a.pts);
  fullData = { results, wins: allWins };
  const board = allWins.slice(0, 5);
  if (board.length) {
    slides.push({ kind: 'board', label: 'Más premiados', steps: board.length, board });
    slides.push({ kind: 'mvp', label: 'MVP', steps: 1, p: board[0] });
  }
  const okPlays = plays.filter(p => p.score);
  if (okPlays.length) {
    slides.push({ kind: 'section', label: 'PP Plays', steps: 0, sec: { name: 'PP Plays', sub: 'Las plays con más PP del año en cada mod.' }, num: SECTIONS.length + 1, count: okPlays.length, extra: true });
    okPlays.forEach(p => slides.push({ kind: 'play', label: `PP play ${p.mod}`, steps: 1, play: p, sc: p.score }));
  }
  slides.push({ kind: 'outro', label: 'Gracias', steps: 0, voters: ballots.length });
  return slides;
}

// ---------- render por tipo ----------
const R = {
  intro: s => `<div class="slide">
    <img class="big-logo rise" src="/logo.png" alt="" draggable="false">
    <div class="eyebrow rise" style="animation-delay:.15s">${flag}&nbsp; osu! Panamá presenta</div>
    <div class="title rise" style="animation-delay:.3s">Awards <em>2026</em></div>
    <p class="sub rise" style="animation-delay:.45s">Los mejores jugadores de Panamá, votados por la comunidad.</p>
    <div class="chips rise" style="animation-delay:.6s"><span class="chip"><b>${s.voters}</b> votantes</span><span class="chip"><b>${s.cats}</b> categorías</span><span class="chip"><b>${SECTIONS.length}</b> secciones</span></div>
    <div class="hint">Presiona → o Espacio para empezar</div></div>`,

  section: s => `<div class="slide section-slide">
    <div class="sec-num">0${s.num}</div>
    <div class="eyebrow rise">${s.extra ? 'Bonus' : `Sección ${s.num} de ${SECTIONS.length}`}</div>
    <div class="title rise" style="animation-delay:.15s">${esc(s.sec.name)}</div>
    <div class="stripe"></div>
    <p class="sub rise" style="animation-delay:.35s">${esc(s.sec.sub)}</p>
    <div class="chips rise" style="animation-delay:.5s"><span class="chip"><b>${s.count}</b> ${s.extra ? 'plays' : 'premios'}</span></div></div>`,

  cat: s => {
    const n = s.top.length;
    const order = n === 3 ? [1, 0, 2] : n === 2 ? [1, 0] : [0];
    const labels = ['1º', '2º', '3º'];
    return `<div class="slide">
      <div class="cat-top">
        <div class="eyebrow rise">${esc(s.sec.name)}${s.cat.group !== s.sec.name ? ` · ${esc(s.cat.group)}` : ''}</div>
        <div class="cat-name rise" style="animation-delay:.1s">${esc(s.cat.name)}</div>
        <div class="cat-desc rise" style="animation-delay:.2s">${esc(s.cat.desc)}</div>
      </div>
      <div class="podium n${n}">
        ${order.map(i => { const p = s.top[i]; return `
          <div class="spot p${i + 1} rise" data-place="${i + 1}" style="animation-delay:${.3 + i * .08}s">
            <div class="card">
              <div class="face front"><div class="q">?</div><small>${labels[i]} LUGAR</small></div>
              ${s.isMap ? `<div class="face back map-back" style="--cover:url('${mapCover(p.map)}')">
                <div class="judgement"><b data-count="${p.points}">${p.points}</b><small>pts</small></div>
                <div class="map-title">${esc(p.title || p.name)}</div>
                ${p.artist ? `<div class="map-artist">${esc(p.artist)}</div>` : ''}
                ${p.mapper ? `<div class="map-artist">mapeado por <b>${esc(p.mapper)}</b></div>` : ''}
                <div class="pmeta">${p.votes} ${p.votes === 1 ? 'voto' : 'votos'} · ${p.firsts}× 1ª opción</div>
              </div>` : `<div class="face back">
                <div class="judgement"><b data-count="${p.points}">${p.points}</b><small>pts</small></div>
                <div class="av-wrap">${face(p)}</div>
                <div class="pname">${esc(p.name)}</div>
                <div class="pmeta">${p.votes} ${p.votes === 1 ? 'voto' : 'votos'} · ${p.firsts}× 1ª opción${p.rank ? ` · #${p.rank} PA` : ''}</div>
              </div>`}
            </div>
            <div class="stand">${labels[i]}</div>
          </div>`; }).join('')}
      </div>
      <div class="drum" id="drum"></div>
      ${s.clip || s.notes?.length || s.moments ? `<div class="clip-box" id="clip-box"></div>` : ''}
      ${s.isMap ? `<div class="map-full" id="map-full"></div>` : ''}
      <div class="votes-box" id="votes-box"></div></div>`;
  },

  summary: s => `<div class="slide ${s.items.length > 16 ? 'dense' : ''}">
    <div class="eyebrow rise">Resumen</div>
    <div class="cat-name rise" style="animation-delay:.1s">Ganadores de ${esc(s.sec.name)}</div>
    <div class="grid-sum">${s.items.map((it, i) => `
      <div class="sum" style="animation-delay:${.2 + i * .04}s">${face(it.w, '')}<div><small>${esc(it.cat.name)}</small><b>${esc(it.w.name)}</b></div></div>`).join('')}
    </div></div>`,

  board: s => `<div class="slide">
    <div class="eyebrow rise">El gran final</div>
    <div class="cat-name rise" style="animation-delay:.1s">Los más premiados</div>
    <div class="cat-desc rise" style="animation-delay:.2s">Jugadores que ganaron más categorías</div>
    <div class="board">${s.board.map((p, i) => `
      <div class="row ${i === 0 ? 'first' : ''}" data-row="${i}">
        <span class="pos">${i + 1}</span>${face(p, '')}
        <div class="who"><b>${esc(p.name)}</b><small>${p.cats.slice(0, 5).map(esc).join(' · ')}${p.cats.length > 5 ? ' …' : ''}</small></div>
        <span class="wins">${p.wins}<small>${p.wins === 1 ? 'premio' : 'premios'}</small></span>
      </div>`).join('')}
    </div>
    <button class="full-btn rise" id="full-board" style="animation-delay:.3s">📊 Ver leaderboard completo</button></div>`,

  play: s => {
    const sc = s.sc, mods = sc.mods.length ? sc.mods.map(esc).join('') : 'NM';
    return `<div class="slide">
    <div class="map-full on play-full" id="play-full" style="--cover:url('${mapCover(sc.map)}')">
      ${s.play.video ? videoHtml(s.play.video, s.play.videoSrc) : '<canvas class="map-play"></canvas>'}
      <div class="play-tag"><span class="mod-badge">${esc(s.play.mod)}</span>La play con más PP${s.play.mod.toUpperCase() === 'NM' ? ' sin mods' : ` con ${esc(s.play.mod)}`}</div>
      <div class="map-full-inner play-box">
        <div class="map-big">${esc(sc.title)}</div>
        <div class="map-sub">${esc(sc.artist)} · [${esc(sc.version)}]${sc.stars ? ` · ★${(+sc.stars).toFixed(2)}` : ''}</div>
        <div class="map-sub">mapeado por <b>${esc(sc.mapper)}</b> · +${mods}</div>
        <div class="play-who">
          ${face({ id: sc.user.id, name: sc.user.username }, 'av')}
          <div><b>${esc(sc.user.username)}</b><small>${sc.acc != null ? (sc.acc * 100).toFixed(2) + '%' : ''} · ${sc.combo ?? '?'}x · ${sc.miss ? sc.miss + ' miss' : 'FC'}${sc.rank ? ' · ' + esc(sc.rank) : ''}</small></div>
        </div>
      </div>
      <div class="pp-big"><b data-count="${Math.round(sc.pp || 0)}">???</b><small>pp</small></div>
      <div class="replay-tag" id="replay-tag"></div>
    </div></div>`;
  },

  mvp: s => `<div class="slide mvp">
    <div class="eyebrow rise">${flag}&nbsp; MVP de los osu! Panamá Awards 2026</div>
    <div class="spot p1 mvp-spot" data-place="1" style="max-width:640px;margin:2vh auto 0">
      <div class="card" style="height:clamp(300px,58vh,620px)">
        <div class="face front"><div class="q" style="width:30%">?</div><small>¿QUIÉN SERÁ?</small></div>
        <div class="face back">
          <div class="judgement">SS</div>
          <div class="av-wrap" style="width:46%;max-width:300px">${face(s.p)}</div>
          <div class="pname" style="font-size:clamp(36px,6vw,96px)">${esc(s.p.name)}</div>
          <div class="pmeta"><b>${s.p.wins}</b> premios ganados</div>
        </div>
      </div>
    </div></div>`,

  outro: s => `<div class="slide">
    <img class="big-logo rise" src="/logo.png" alt="" draggable="false">
    <div class="title rise" style="animation-delay:.15s">¡Gracias, <em>Panamá!</em></div>
    <p class="sub rise" style="animation-delay:.3s">${s.voters} jugadores votaron en los osu! Panamá Awards 2026. Nos vemos el próximo año.</p></div>`,
};

// ---------- Mejor Momento: el top 3 con sus comentarios ----------
function momentsHtml(s) {
  const labels = ['1º', '2º', '3º'];
  const win = s.moments[0];
  const emb = win.clip && clipEmbed(win.clip);
  const media = emb ? `<div class="clip-frame compact"><iframe src="${esc(emb)}" allow="autoplay; encrypted-media; fullscreen" allowfullscreen></iframe></div>` : '';
  const cols = s.moments.map((m, i) => `
    <div class="moment p${m.place}" style="animation-delay:${.15 + i * .2}s">
      <div class="m-head"><span class="m-place">${labels[i]}</span>${face(m.p, 'm-av')}<b>${esc(m.p.name)}</b></div>
      ${m.notes.length ? m.notes.map(n => `<blockquote>“${esc(n)}”</blockquote>`).join('') : `<p class="m-empty">${m.clip ? 'Sin comentario, pero hay clip 👇' : 'Sin comentario'}</p>`}
      ${m.clip && !(i === 0 && emb) ? `<a href="${esc(m.clip)}" target="_blank" rel="noopener noreferrer">🎬 Abrir clip ↗</a>` : ''}
    </div>`).join('');
  return `<div class="clip-inner wide"><div class="clip-title">🎬 Los mejores momentos del top ${s.moments.length}</div>${media}<div class="moments n${s.moments.length}">${cols}</div></div>`;
}

// ---------- leaderboard completo de todas las categorías ----------
let fullData = null;
function toggleFull(force) {
  const el = $('#fullboard');
  const open = force ?? el.hidden;
  el.hidden = !open;
  if (!open || !fullData) return;
  const { results, wins } = fullData;
  const row = (p, i, extra) => `<tr class="${i === 0 ? 'gold' : i === 1 ? 'silver' : i === 2 ? 'bronze' : ''}"><td class="fp">${i + 1}</td><td class="fn">${face(p, 'f-av')}<span>${esc(p.title || p.name)}${p.mapper ? ` <small>· ${esc(p.mapper)}</small>` : ''}</span></td>${extra}</tr>`;
  const cats = SECTIONS.map(sec => {
    const list = sec.groups.flatMap(g => g.cats).filter(c => results[c.id]?.length);
    if (!list.length) return '';
    return `<h3>${esc(sec.name)}</h3><div class="fb-cols">${list.map(c => `
      <div class="fb-card"><div class="fb-cat">${esc(c.name)}<small>${results[c.id].length} nominados</small></div>
        <table><thead><tr><th>#</th><th></th><th>pts</th><th>votos</th><th>1ª</th></tr></thead><tbody>
        ${results[c.id].map((p, i) => row(p, i, `<td class="pts">${p.points}</td><td>${p.votes}</td><td>${p.firsts}</td>`)).join('')}
        </tbody></table></div>`).join('')}</div>`;
  }).join('');
  el.innerHTML = `<div class="fb-head"><h2>📊 Leaderboard completo</h2><button id="fb-close">✕ Cerrar <small>(Esc)</small></button></div>
    ${wins.length ? `<h3>Más premiados</h3><div class="fb-card fb-wins"><table><thead><tr><th>#</th><th></th><th>premios</th><th>pts</th><th>categorías</th></tr></thead><tbody>
      ${wins.map((p, i) => row(p, i, `<td class="pts">${p.wins}</td><td>${p.pts}</td><td class="fc">${p.cats.map(esc).join(' · ')}</td>`)).join('')}
    </tbody></table></div>` : ''}
    ${cats}`;
  el.scrollTop = 0;
}

// ---------- aplicar paso (revelaciones) ----------
// los puntos de la carta suben de 0 al total
function countUp(spot, delay = 550) {
  const el = spot?.querySelector('[data-count]');
  if (!el) return;
  const to = +el.dataset.count, t0 = performance.now() + delay, dur = Math.min(1400, 500 + to * 25);
  el.textContent = '0';
  const tick = now => {
    if (!el.isConnected) return;
    const k = Math.min(1, Math.max(0, (now - t0) / dur));
    el.textContent = Math.round(to * (1 - Math.pow(1 - k, 3)));
    if (k < 1) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

const PLACE_LABEL = ['🏆 1er lugar', '2º lugar', '3er lugar'];
const PREVIEW_MS = 10000;
const beatmaps = new Map(); // set -> Promise<mapa leído | null>
function loadBeatmap(set) {
  if (!beatmaps.has(set)) beatmaps.set(set, fetch(`/api/osu?set=${set}`)
    .then(r => (r.ok ? r.text() : null))
    .then(t => (t ? parseOsu(t) : null))
    .catch(() => null));
  return beatmaps.get(set);
}
const cacheFetch = new Map();
function cached(key, fn) { if (!cacheFetch.has(key)) cacheFetch.set(key, fn().catch(() => null)); return cacheFetch.get(key); }
// .osu exacto de una play (en la demo, la top diff del set) con sus mods aplicados
const loadPlayMap = p => cached(`osu:${p.id}:${p.score.mods}`, () =>
  fetch(DEMO ? `/api/osu?set=${p.score.map}` : `/api/osu?score=${p.id}`).then(r => (r.ok ? r.text() : null)).then(t => (t ? parseOsu(t, p.score.mods) : null)));
const loadReplay = p => cached(`replay:${p.id}`, () =>
  DEMO || !p.score.hasReplay ? Promise.resolve(null) : fetch(`/api/replay?score=${p.id}`).then(r => (r.ok ? r.json() : null)));
// video de la replay: YouTube/Streamable en iframe; mp4/webm u o!rdr con <video>; si no carga, botón
function videoHtml(url, src) {
  const emb = src ? null : clipEmbed(url);
  const link = `<a class="video-link" href="${esc(url)}" target="_blank" rel="noopener noreferrer">▶ Abrir video ↗</a>`;
  if (emb) return `<div class="play-video"><iframe src="${esc(emb)}" allow="autoplay; encrypted-media; fullscreen" allowfullscreen></iframe></div>`;
  return `<div class="play-video"><video src="${esc(src || url)}" autoplay playsinline controls onerror="this.outerHTML=this.dataset.fb" data-fb="${esc(link)}"></video></div>`;
}
const rateOf = mods => (mods.includes('DT') || mods.includes('NC') ? 1.5 : mods.includes('HT') || mods.includes('DC') ? 0.75 : 1);

let play = null, playClock = 0, playRate = 1;
function stopPlay() { play?.stop(); play = null; }
// tiempo del mapa: sigue a la canción si está sonando; si no, un reloj propio de 10 s en bucle
function mapTime(set, bm) {
  if (!music.paused && music.src.endsWith(`/${set}.mp3`) && music.currentTime > 0) return bm.previewTime + music.currentTime * 1000;
  return bm.previewTime + (((performance.now() - playClock) * playRate) % PREVIEW_MS);
}
function startScorePlay(full, p) {
  stopPlay();
  playClock = performance.now();
  playRate = rateOf(p.score.mods);
  playMusic(p.score.map, playRate);
  Promise.all([loadPlayMap(p), loadReplay(p)]).then(([bm, rep]) => {
    const canvas = full.querySelector('canvas.map-play');
    if (!bm || !canvas?.isConnected) return;
    full.classList.add('playing');
    $('#replay-tag').textContent = rep?.frames?.length ? '🎬 Replay de ' + p.score.user.username : '🤖 Vista en Auto (sin replay)';
    play = startAutoplay(canvas, bm, () => mapTime(p.score.map, bm), { hidden: p.score.mods.includes('HD'), frames: rep?.frames });
  });
}
function startPlay(full, set) {
  stopPlay();
  playClock = performance.now();
  loadBeatmap(set).then(bm => {
    const canvas = full.querySelector('canvas.map-play');
    if (!bm || !canvas || full.dataset.set !== String(set)) return;
    full.classList.add('playing');
    play = startAutoplay(canvas, bm, () => mapTime(set, bm));
  });
}
let lastMapStep = 0;

// Mapas: paso impar = el mapa en pantalla completa (con su canción); par = baja a su lugar del podio.
function applyMapStep(s, step, animate) {
  const n = s.top.length;
  const introduced = Math.ceil(step / 2);       // mapas ya presentados
  const placed = Math.floor(step / 2);           // mapas ya en el podio
  const fullPlace = step % 2 ? n - introduced + 1 : 0;
  const full = $('#map-full');
  const flyTo = animate && step === lastMapStep + 1 && step % 2 === 0 ? n - placed + 1 : 0;
  lastMapStep = step;

  stage.querySelectorAll('.spot').forEach(el => {
    const place = +el.dataset.place;
    const on = place >= n - placed + 1;
    if (on && !el.classList.contains('shown')) {
      // sin voltear la carta: el mapa "aterriza" ya revelado
      el.classList.add('landed');
      if (place === flyTo) el.style.visibility = 'hidden';
    }
    el.classList.toggle('shown', on);
    if (!on) el.classList.remove('landed');
    if (place !== flyTo) el.style.visibility = ''; // si se cortó un vuelo a medias, que la carta no se quede oculta
  });

  const drum = $('#drum');
  const waiting = step === 2 * (n - 1) && n > 0;
  drum.className = waiting ? 'drum go' : 'drum';
  drum.textContent = waiting ? (n === 1 ? 'Y el mapa ganador es…' : 'Y el mapa ganador es…') : (step === 2 * n && s.tie ? '¡Empate en primer lugar! Desempate por más 1ª opciones.' : '');

  if (flyTo) {
    // la pantalla completa se encoge hasta la carta del podio
    const spot = stage.querySelector(`.spot[data-place="${flyTo}"]`);
    const r = spot.querySelector('.card').getBoundingClientRect();
    const vw = innerWidth, vh = innerHeight;
    full.classList.add('flying');
    const anim = full.animate([
      { transform: 'none', borderRadius: '0px', opacity: 1 },
      { transform: `translate(${r.left}px, ${r.top}px) scale(${r.width / vw}, ${r.height / vh})`, borderRadius: `${22 * vw / r.width}px / ${22 * vh / r.height}px`, opacity: 1 },
    ], { duration: 900, easing: 'cubic-bezier(.6, 0, .2, 1)', fill: 'forwards' });
    sfx.whoosh();
    anim.onfinish = () => {
      spot.style.visibility = '';
      countUp(spot, 0);
      full.classList.remove('on', 'flying', 'playing');
      anim.cancel();
      stopPlay();
      if (flyTo === 1) setTimeout(() => confetti(140), 100);
      else sfx.hit();
    };
  } else if (fullPlace) {
    const p = s.top[fullPlace - 1];
    full.getAnimations().forEach(a => a.cancel());
    full.classList.remove('flying');
    full.className = `map-full on p${fullPlace}`;
    full.style.setProperty('--cover', `url('${mapCover(p.map)}')`);
    full.dataset.set = p.map;
    full.innerHTML = `<canvas class="map-play"></canvas><div class="map-full-inner">
      <div class="map-place">${PLACE_LABEL[fullPlace - 1]} · ${esc(s.cat.name)}</div>
      <div class="map-big">${esc(p.title || p.name)}</div>
      ${p.artist ? `<div class="map-sub">${esc(p.artist)}</div>` : ''}
      ${p.mapper ? `<div class="map-sub">mapeado por <b>${esc(p.mapper)}</b></div>` : ''}
      <div class="chips"><span class="chip"><b>${p.points}</b> pts</span><span class="chip"><b>${p.votes}</b> votos</span></div>
      <a href="${mapUrl(p.map)}" target="_blank" rel="noopener noreferrer">Abrir mapa ↗</a></div>`;
    startPlay(full, p.map);
    if (animate) fullPlace === 1 ? (sfx.win(), setTimeout(() => confetti(200), 500)) : sfx.reveal();
  } else {
    full.getAnimations().forEach(a => a.cancel());
    full.className = 'map-full';
    stopPlay();
  }

  // música: la del último mapa presentado
  introduced > 0 ? playMusic(s.top[n - introduced].map) : stopMusic();
}

// categorías con comentario o clip: al final salen TODOS, de todos los nominados
function votesNotesHtml(s) {
  const all = s.all, N = all.length;
  const total = all.reduce((a, p) => a + p.votes, 0);
  const nNotes = all.reduce((a, p) => a + p.notes.length, 0), nClips = all.reduce((a, p) => a + p.clips.length, 0);
  return `<div class="votes-inner">
    <div class="votes-head"><div class="eyebrow">Todos los votos ${s.cat.clips ? 'y momentos' : 'y comentarios'}</div><div class="votes-title">${esc(s.cat.name)}</div>
      <div class="votes-sub">${N} ${N === 1 ? 'nominado' : 'nominados'} · ${total} ${total === 1 ? 'voto' : 'votos'} · ${nNotes} ${nNotes === 1 ? 'comentario' : 'comentarios'}${s.cat.clips ? ` · ${nClips} ${nClips === 1 ? 'clip' : 'clips'}` : ''}${N > 6 ? ' · rueda del mouse para bajar' : ''}</div></div>
    <div class="votes-notes"><div class="vn-cols">${all.map((p, i) => {
      const notes = [...new Set(p.notes.map(n => n.trim()).filter(Boolean))];
      return `<div class="vnote ${i < 3 ? 'top p' + (i + 1) : ''}" style="animation-delay:${Math.min(i * .05, 1.2).toFixed(2)}s">
        <div class="vnote-head"><span class="vpos">${i + 1}</span>${face(p, 'v-av')}<b>${esc(p.name)}</b>
          <span class="vpts">${p.points}<small>pts</small></span><span class="vvotes">${p.votes}<small>${p.votes === 1 ? 'voto' : 'votos'}</small></span></div>
        ${notes.map(n => `<blockquote>“${esc(n)}”</blockquote>`).join('')}
        ${p.clips.length ? `<div class="vclips">${p.clips.map((c, k) => `<a href="${esc(c.url)}" target="_blank" rel="noopener noreferrer">🎬 Clip${p.clips.length > 1 ? ' ' + (k + 1) : ''}${c.count > 1 ? ` ×${c.count}` : ''} ↗</a>`).join('')}</div>` : ''}
        ${!notes.length && !p.clips.length ? '<p class="m-empty">Sin comentario ni clip</p>' : ''}
      </div>`; }).join('')}
    </div></div></div>`;
}

function votesHtml(s) {
  if (s.cat.notes || s.cat.clips) return votesNotesHtml(s);
  const all = s.all, N = all.length, max = Math.max(1, ...all.map(p => p.points));
  const cols = N <= 10 ? 1 : N <= 24 ? 2 : 3, rows = Math.ceil(N / cols);
  const total = all.reduce((a, p) => a + p.votes, 0);
  return `<div class="votes-inner">
    <div class="votes-head"><div class="eyebrow">Todos los votos</div><div class="votes-title">${esc(s.cat.name)}</div>
      <div class="votes-sub">${N} ${N === 1 ? 'nominado' : 'nominados'} · ${total} ${total === 1 ? 'voto' : 'votos'} · 1ª opción = 3 pts, 2ª = 2, 3ª = 1</div></div>
    <div class="votes-list c${cols}" style="--rows:${rows};--cols:${cols}">${all.map((p, i) => `
      <div class="vrow ${i < 3 ? 'top p' + (i + 1) : ''}" style="animation-delay:${Math.min(i * .035, 1.4).toFixed(3)}s">
        <span class="vpos">${i + 1}</span>${face(p, 'v-av')}
        <span class="vname">${esc(p.title || p.name)}${p.mapper ? ` <small>· ${esc(p.mapper)}</small>` : ''}</span>
        <span class="vbar"><i style="width:${(p.points / max * 100).toFixed(1)}%;animation-delay:${(Math.min(i * .035, 1.4) + .2).toFixed(3)}s"></i></span>
        <span class="vpts">${p.points}<small>pts</small></span>
        <span class="vvotes">${p.votes}<small>${p.votes === 1 ? 'voto' : 'votos'}</small></span>
      </div>`).join('')}
    </div></div>`;
}

function applyStep(s, step, animate) {
  const raw = step;
  if (s.kind === 'cat') {
    const vb = $('#votes-box'), on = step >= s.fullStep;
    if (on && !vb.classList.contains('on')) { vb.innerHTML = votesHtml(s); vb.classList.add('on'); if (animate) sfx.reveal(); }
    if (!on) { vb.classList.remove('on'); vb.innerHTML = ''; }
    step = Math.min(step, s.fullStep - 1);
  }
  if (s.kind === 'cat' && s.isMap) return applyMapStep(s, step, animate);
  if (s.kind === 'cat') {
    const n = s.top.length;
    stage.querySelectorAll('.spot').forEach(el => {
      const place = +el.dataset.place;
      el.classList.toggle('shown', step >= n - place + 1);
    });
    const drum = $('#drum');
    if (step === n - 1 && n > 0) { drum.className = 'drum go'; drum.textContent = n === 1 ? 'Y el premio es para…' : 'Y el ganador es…'; }
    else if (step >= n) { drum.className = 'drum'; drum.textContent = s.tie ? '¡Empate en primer lugar! Desempate por más 1ª opciones.' : ''; }
    else { drum.className = 'drum'; drum.textContent = ''; }
    const box = $('#clip-box');
    if (box) {
      const on = step > n && raw < s.fullStep;
      box.classList.toggle('on', on);
      if (on && !box.dataset.ready && s.moments) { box.innerHTML = momentsHtml(s); box.dataset.ready = '1'; }
      if (on && !box.dataset.ready) {
        const isMap = s.cat.linkKind === 'map';
        let media = '', link = '';
        if (s.clip) {
          const emb = clipEmbed(s.clip);
          const cover = null;
          link = `<a href="${esc(s.clip)}" target="_blank" rel="noopener noreferrer">${isMap ? 'Abrir mapa' : 'Abrir clip'} ↗</a>`;
          media = emb ? `<div class="clip-frame"><iframe src="${esc(emb)}" allow="autoplay; encrypted-media; fullscreen" allowfullscreen></iframe></div>`
            : cover ? `<div class="clip-frame map"><img src="${esc(cover)}" alt="" onerror="this.parentNode.outerHTML='<p class=clip-url>${esc(s.clip).replace(/'/g, '&#39;')}</p>'"></div>`
            : `<p class="clip-url">${esc(s.clip)}</p>`;
        }
        const notes = s.notes?.length ? `<div class="notes ${s.clip ? 'small' : ''}">${s.notes.map(n => `<blockquote>“${esc(n)}”</blockquote>`).join('')}</div>` : '';
        const title = isMap ? '🗺️ El mapa de' : s.clip ? '🎬 El momento de' : (s.cat.noteTitle || '💬 Sobre');
        box.innerHTML = `<div class="clip-inner"><div class="clip-title">${title} ${esc(s.top[0].name)}</div>${media}${notes}${link}</div>`;
        box.dataset.ready = '1';
      }
      if (!on) { box.innerHTML = ''; delete box.dataset.ready; }
    }
    if (animate && step > 0 && step <= n) {
      const place = n - step + 1;
      countUp(stage.querySelector(`.spot[data-place="${place}"]`));
      if (place === 1) { sfx.win(); setTimeout(() => confetti(180), 650); }
      else sfx.reveal();
    }
  }
  if (s.kind === 'board') {
    const n = s.board.length;
    stage.querySelectorAll('.row').forEach(el => el.classList.toggle('shown', step >= n - +el.dataset.row));
    if (animate && step > 0) { step === n ? (sfx.win(), confetti(120)) : sfx.hit(); }
  }
  if (s.kind === 'play') {
    const full = $('#play-full');
    full.classList.toggle('revealed', step >= 1);
    if (step < 1) full.querySelector('[data-count]').textContent = '???';
    else if (animate) { countUp(full.querySelector('.pp-big'), 150); sfx.win(); setTimeout(() => confetti(220), 400); }
    else { const b = full.querySelector('[data-count]'); b.textContent = b.dataset.count; }
  }
  if (s.kind === 'mvp') {
    stage.querySelector('.mvp-spot').classList.toggle('shown', step >= 1);
    if (animate && step >= 1) {
      sfx.win();
      setTimeout(() => confetti(260, 1.2), 600);
      setTimeout(() => confetti(200, 1), 1600);
      setTimeout(() => confetti(200, .8), 2600);
    }
  }
}

// ---------- música (preview de osu!) ----------
const music = new Audio();
music.loop = true;
let fade;
function playMusic(id, rate = 1) {
  if (!soundOn) return;
  const src = mapPreview(id);
  if (music.src === src && !music.paused && music.playbackRate === rate) return;
  clearInterval(fade);
  music.src = src;
  music.defaultPlaybackRate = music.playbackRate = rate;
  music.volume = 0;
  music.play().catch(() => {});
  fade = setInterval(() => { music.volume = Math.min(.55, music.volume + .05); if (music.volume >= .55) clearInterval(fade); }, 60);
}
function stopMusic() {
  clearInterval(fade);
  if (music.paused) return;
  fade = setInterval(() => {
    music.volume = Math.max(0, music.volume - .06);
    if (music.volume <= 0) { clearInterval(fade); music.pause(); music.removeAttribute('src'); }
  }, 40);
}

// ---------- navegación ----------
let slides = [], cur = 0, step = 0;

function show(i, st, { animate = true, back = false } = {}) {
  cur = Math.max(0, Math.min(slides.length - 1, i));
  const s = slides[cur];
  step = Math.max(0, Math.min(s.steps, st));
  if (!s.isMap && s.kind !== 'play') stopMusic();
  lastMapStep = -1;
  stopPlay();
  if (s.isMap) s.top.forEach(p => loadBeatmap(p.map));
  // precarga la play actual y la siguiente
  [s, slides[cur + 1]].forEach(x => { if (x?.kind === 'play') { loadPlayMap(x.play); loadReplay(x.play); } });
  stage.innerHTML = R[s.kind](s);
  if (s.kind === 'play') s.play.video ? (stopMusic(), $('#play-full').classList.add('has-video')) : startScorePlay($('#play-full'), s.play);
  const el = stage.firstElementChild;
  if (back) el.classList.add('back');
  if (!animate) el.classList.add('instant');
  applyStep(s, step, false);
  if (!animate) requestAnimationFrame(() => requestAnimationFrame(() => el.classList.remove('instant')));
  else sfx.whoosh();
  updateHud();
}

function next() {
  const s = slides[cur];
  if (step < s.steps) { step++; applyStep(s, step, true); updateHud(); }
  else if (cur < slides.length - 1) show(cur + 1, 0);
}
function prev() {
  const s = slides[cur];
  if (step > 0) { step--; applyStep(s, step, false); updateHud(); }
  else if (cur > 0) show(cur - 1, slides[cur - 1].steps, { animate: false, back: true });
}

function updateHud() {
  $('#hud-progress').style.width = `${((cur + 1) / slides.length) * 100}%`;
  $('#hud-label').textContent = `${cur + 1} / ${slides.length} · ${slides[cur].label}${DEMO ? ' · DEMO' : ''}`;
  history.replaceState(null, '', `${location.search}#${cur}.${step}`);
  $('#b-sound').classList.toggle('off', !soundOn);
}

function toggleOverview(force) {
  const ov = $('#overview');
  const open = force ?? ov.hidden;
  ov.hidden = !open;
  if (!open) return;
  ov.innerHTML = `<h2>Índice</h2><div class="ov-grid">${slides.map((s, i) => `
    <button data-go="${i}" class="${i === cur ? 'cur' : ''}"><small>${i + 1} · ${esc(s.sec?.name || '')}</small>${esc(s.label)}</button>`).join('')}</div>`;
  ov.querySelector('.cur')?.scrollIntoView({ block: 'center' });
}

function fullscreen() {
  if (document.fullscreenElement) document.exitFullscreen();
  else document.documentElement.requestFullscreen?.();
}

function bindControls() {
  document.addEventListener('keydown', e => {
    if (e.target.closest?.('input')) return;
    if (!$('#fullboard').hidden) { if (e.key === 'Escape' || e.key.toLowerCase() === 'l') toggleFull(false); return; }
    if (!$('#overview').hidden && e.key === 'Escape') return toggleOverview(false);
    if (['ArrowRight', ' ', 'PageDown', 'Enter'].includes(e.key)) { e.preventDefault(); next(); }
    else if (['ArrowLeft', 'PageUp', 'Backspace'].includes(e.key)) { e.preventDefault(); prev(); }
    else if (e.key === 'Home') show(0, 0);
    else if (e.key === 'End') show(slides.length - 1, 0);
    else if (e.key.toLowerCase() === 'f') fullscreen();
    else if (e.key.toLowerCase() === 'g') toggleOverview();
    else if (e.key.toLowerCase() === 's') toggleSound();
    else if (e.key.toLowerCase() === 'l') toggleFull(true);
  });
  stage.addEventListener('click', e => {
    if (e.target.closest('#full-board')) return toggleFull(true);
    if (!e.target.closest('.clip-inner a, .clip-frame, .map-full-inner a, .play-video, .votes-notes a')) next();
  });
  $('#fullboard').addEventListener('click', e => { if (e.target.closest('#fb-close')) toggleFull(false); });
  stage.addEventListener('contextmenu', e => { e.preventDefault(); prev(); });
  $('#b-next').onclick = next;
  $('#b-prev').onclick = prev;
  $('#b-full').onclick = fullscreen;
  $('#b-grid').onclick = () => toggleOverview();
  $('#b-board').onclick = () => toggleFull(true);
  $('#b-sound').onclick = toggleSound;
  $('#overview').addEventListener('click', e => {
    const b = e.target.closest('[data-go]');
    if (b) { toggleOverview(false); show(+b.dataset.go, 0); }
    else if (e.target.id === 'overview') toggleOverview(false);
  });
  let idle;
  const wake = () => { $('#hud').classList.remove('idle'); clearTimeout(idle); idle = setTimeout(() => $('#hud').classList.add('idle'), 2500); };
  document.addEventListener('mousemove', wake); wake();
}

function toggleSound() {
  soundOn = !soundOn;
  localStorage.setItem('pa-show-sound', soundOn ? 'on' : 'off');
  if (soundOn) { sfx.hit(); applyStep(slides[cur], step, false); if (slides[cur].kind === 'play' && !slides[cur].play.video) playMusic(slides[cur].sc.map, playRate); } else { clearInterval(fade); music.pause(); }
  updateHud();
}

// ---------- inicio ----------
async function init() {
  spawnCircles();
  let data;
  try { data = await loadData(); }
  catch (e) {
    $('#hud').hidden = true;
    stage.innerHTML = `<div class="slide gate">
      <img class="big-logo" src="/logo.png" alt="" draggable="false">
      <div class="cat-name">Solo para <span style="color:var(--pink)">Osakari</span></div>
      <p class="sub">${e.gate === 'offline'
        ? 'El servidor no responde.'
        : 'La presentación usa los votos reales, así que solo la cuenta de osu! de Osakari puede abrirla.'}</p>
      ${e.gate === 'offline' ? '<a href="?demo=1">Ver demo con votos de ejemplo</a>' : '<a href="/api/auth/login">Entrar con osu!</a>'}
    </div>`;
    return;
  }
  slides = buildSlides(data);
  bindControls();
  const [i, st] = (location.hash.slice(1) || '0.0').split('.').map(Number);
  show(i || 0, st || 0, { animate: !(i || st) });
}
init();
