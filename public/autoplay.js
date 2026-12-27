// Gameplay en "Auto" de un mapa de osu!standard, dibujado en un <canvas>.
// Versión simplificada: círculos, sliders, spinners, approach circles, números de combo y cursor.

const DEFAULT_COLORS = ['#ff6b9d', '#66ccff', '#ffcc4d', '#88e07a'];

// ---------- lectura del .osu ----------
// mods: ['HR', 'DT', …] (cambian tamaño, approach y, con HR, voltean el mapa)
export function parseOsu(text, mods = []) {
  const sec = {};
  let cur = null;
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith('//')) continue;
    const m = line.match(/^\[(\w+)\]$/);
    if (m) { cur = m[1]; sec[cur] = []; continue; }
    if (cur) sec[cur].push(line);
  }
  const kv = name => Object.fromEntries((sec[name] || []).map(l => {
    const i = l.indexOf(':');
    return [l.slice(0, i).trim(), l.slice(i + 1).trim()];
  }));
  const gen = kv('General'), dif = kv('Difficulty');
  if (gen.Mode && gen.Mode !== '0') return null; // solo osu!standard

  const has = m => mods.includes(m);
  const csMul = has('HR') ? 1.3 : has('EZ') ? 0.5 : 1, arMul = has('HR') ? 1.4 : has('EZ') ? 0.5 : 1;
  const flip = has('HR');
  const CS = Math.min(10, num(dif.CircleSize, 4) * csMul);
  const OD = num(dif.OverallDifficulty, 5);
  const AR = Math.min(10, num(dif.ApproachRate, OD) * arMul);
  const SM = num(dif.SliderMultiplier, 1.4);
  const preempt = AR < 5 ? 1200 + 600 * (5 - AR) / 5 : 1200 - 750 * (AR - 5) / 5;

  // puntos de tiempo: beatLength vigente y multiplicador de velocidad de sliders
  const timing = (sec.TimingPoints || []).map(l => {
    const p = l.split(',');
    return { t: +p[0], bl: +p[1], red: p[6] === undefined ? true : p[6] === '1' };
  }).filter(p => Number.isFinite(p.t) && Number.isFinite(p.bl)).sort((a, b) => a.t - b.t);
  const timingAt = t => {
    let bl = 500, sv = 1;
    for (const p of timing) {
      if (p.t > t + 1) break;
      if (p.red && p.bl > 0) { bl = p.bl; sv = 1; }
      else if (!p.red && p.bl < 0) sv = Math.min(10, Math.max(0.1, -100 / p.bl));
    }
    return { bl, sv };
  };

  const colors = Object.entries(kv('Colours'))
    .filter(([k]) => /^Combo\d+$/.test(k))
    .sort(([a], [b]) => parseInt(a.slice(5)) - parseInt(b.slice(5)))
    .map(([, v]) => { const [r, g, b] = v.split(',').map(Number); return `rgb(${r},${g},${b})`; });

  const objects = [];
  let combo = -1, number = 0;
  for (const l of sec.HitObjects || []) {
    const p = l.split(',');
    const x = +p[0], y = flip ? 384 - +p[1] : +p[1], time = +p[2], type = +p[3];
    if (![x, y, time, type].every(Number.isFinite)) continue;
    const isSpinner = type & 8, isSlider = type & 2;
    if ((type & 4) || objects.length === 0 || isSpinner) { combo += 1 + ((type >> 4) & 7); number = 0; }
    number++;
    const o = { x, y, time, end: time, combo, number, kind: 'circle' };
    if (isSlider && p[5]) {
      const [ctype, ...pts] = p[5].split('|');
      const ctrl = [{ x, y }, ...pts.map(s => { const [a, b] = s.split(':').map(Number); return { x: a, y: flip ? 384 - b : b }; })];
      const slides = Math.max(1, +p[6] || 1);
      const length = Math.max(1, +p[7] || 0);
      const { bl, sv } = timingAt(time);
      o.kind = 'slider';
      o.slides = slides;
      o.path = buildPath(ctype, ctrl, length);
      o.span = length / (SM * 100 * sv) * bl;
      o.end = time + o.span * slides;
      const last = slides % 2 ? o.path.atEnd() : o.path.list[0];
      o.ex = last.x; o.ey = last.y;
    } else if (isSpinner) {
      o.kind = 'spinner'; o.x = 256; o.y = 192;
      o.end = Math.max(time + 1, +p[5] || time + 1000);
    }
    if (o.kind !== 'slider') { o.ex = o.x; o.ey = o.y; }
    objects.push(o);
  }
  if (!objects.length) return null;

  let previewTime = num(gen.PreviewTime, -1);
  if (previewTime < 0) previewTime = Math.round(objects.at(-1).end * 0.4);
  return {
    objects, preempt, radius: 54.4 - 4.48 * CS,
    colors: colors.length ? colors : DEFAULT_COLORS,
    previewTime,
  };
}

const num = (v, d) => (v === undefined || v === '' || !Number.isFinite(+v) ? d : +v);

// ---------- curvas de sliders ----------
function buildPath(type, ctrl, length) {
  let pts;
  if (type === 'L' || ctrl.length < 3 && type !== 'B' && type !== 'C') pts = ctrl;
  else if (type === 'P' && ctrl.length === 3) pts = arc(ctrl) || bezierAll(ctrl);
  else if (type === 'C') pts = catmull(ctrl);
  else pts = bezierAll(ctrl);
  // longitud acumulada; se corta (o alarga) a la longitud que dice el mapa
  const out = [{ x: pts[0].x, y: pts[0].y, d: 0 }];
  for (let i = 1; i < pts.length; i++) {
    const a = out.at(-1), b = pts[i];
    const seg = Math.hypot(b.x - a.x, b.y - a.y);
    if (seg < 1e-6) continue;
    if (a.d + seg >= length) {
      const k = (length - a.d) / seg;
      out.push({ x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, d: length });
      break;
    }
    out.push({ x: b.x, y: b.y, d: a.d + seg });
  }
  const last = out.at(-1);
  if (last.d < length && out.length > 1) {
    const prev = out.at(-2), seg = last.d - prev.d || 1;
    const k = (length - prev.d) / seg;
    out[out.length - 1] = { x: prev.x + (last.x - prev.x) * k, y: prev.y + (last.y - prev.y) * k, d: length };
  }
  const total = out.at(-1).d || 1;
  const at = t => { // t de 0 a 1 a lo largo del slider
    const d = Math.min(1, Math.max(0, t)) * total;
    let lo = 0, hi = out.length - 1;
    while (hi - lo > 1) { const mid = (lo + hi) >> 1; out[mid].d < d ? lo = mid : hi = mid; }
    const a = out[lo], b = out[hi], seg = b.d - a.d || 1;
    const k = (d - a.d) / seg;
    return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k };
  };
  return { list: out, at01: at, atEnd: () => out.at(-1) };
}

function bezierAll(ctrl) {
  // los puntos repetidos (rojos) separan segmentos bezier
  const segs = [];
  let cur = [ctrl[0]];
  for (let i = 1; i < ctrl.length; i++) {
    const p = ctrl[i], q = ctrl[i - 1];
    if (p.x === q.x && p.y === q.y) { if (cur.length > 1) segs.push(cur); cur = [p]; }
    else cur.push(p);
  }
  if (cur.length > 1) segs.push(cur);
  const out = [];
  for (const s of segs) {
    const n = Math.max(8, Math.min(200, Math.ceil(polyLen(s) / 4)));
    for (let i = 0; i <= n; i++) out.push(bezier(s, i / n));
  }
  return out.length ? out : ctrl;
}
function bezier(p, t) {
  const a = p.map(q => ({ ...q }));
  for (let k = a.length - 1; k > 0; k--)
    for (let i = 0; i < k; i++) a[i] = { x: a[i].x + (a[i + 1].x - a[i].x) * t, y: a[i].y + (a[i + 1].y - a[i].y) * t };
  return a[0];
}
const polyLen = p => p.slice(1).reduce((s, q, i) => s + Math.hypot(q.x - p[i].x, q.y - p[i].y), 0);

function arc([a, b, c]) {
  const d = 2 * (a.x * (b.y - c.y) + b.x * (c.y - a.y) + c.x * (a.y - b.y));
  if (Math.abs(d) < 1e-3) return null; // casi en línea recta
  const a2 = a.x * a.x + a.y * a.y, b2 = b.x * b.x + b.y * b.y, c2 = c.x * c.x + c.y * c.y;
  const cx = (a2 * (b.y - c.y) + b2 * (c.y - a.y) + c2 * (a.y - b.y)) / d;
  const cy = (a2 * (c.x - b.x) + b2 * (a.x - c.x) + c2 * (b.x - a.x)) / d;
  const r = Math.hypot(a.x - cx, a.y - cy);
  let t0 = Math.atan2(a.y - cy, a.x - cx), t2 = Math.atan2(c.y - cy, c.x - cx);
  const cross = (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
  if (cross < 0) { while (t2 > t0) t2 -= 2 * Math.PI; } else { while (t2 < t0) t2 += 2 * Math.PI; }
  const n = Math.max(8, Math.ceil(Math.abs(t2 - t0) * r / 4));
  return Array.from({ length: n + 1 }, (_, i) => {
    const t = t0 + (t2 - t0) * i / n;
    return { x: cx + r * Math.cos(t), y: cy + r * Math.sin(t) };
  });
}

function catmull(p) {
  const out = [];
  for (let i = 0; i < p.length - 1; i++) {
    const p0 = p[i - 1] || p[i], p1 = p[i], p2 = p[i + 1], p3 = p[i + 2] || p2;
    for (let k = 0; k <= 20; k++) {
      const t = k / 20, t2 = t * t, t3 = t2 * t;
      out.push({
        x: 0.5 * (2 * p1.x + (-p0.x + p2.x) * t + (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 + (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3),
        y: 0.5 * (2 * p1.y + (-p0.y + p2.y) * t + (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 + (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3),
      });
    }
  }
  return out;
}

// posición de la bola del slider en el tiempo t
function sliderPos(o, t) {
  const p = Math.min(o.slides, Math.max(0, (t - o.time) / o.span));
  const span = Math.min(o.slides - 1, Math.floor(p));
  let f = p - span;
  if (p >= o.slides) f = 1;
  return o.path.at01(span % 2 ? 1 - f : f);
}

// ---------- dibujo ----------
// opts.hidden: mod HD · opts.frames: replay [[t, x, y, teclas], …] (si no hay, cursor en Auto)
export function startAutoplay(canvas, map, getTime, opts = {}) {
  const hidden = !!opts.hidden, frames = opts.frames?.length ? opts.frames : null;
  let fi = 0;
  function replayAt(t) {
    while (fi > 0 && frames[fi][0] > t) fi--;
    while (fi < frames.length - 1 && frames[fi + 1][0] <= t) fi++;
    const a = frames[fi], b = frames[fi + 1] || a;
    const k = b[0] > a[0] ? Math.min(1, Math.max(0, (t - a[0]) / (b[0] - a[0]))) : 0;
    return { x: a[1] + (b[1] - a[1]) * k, y: a[2] + (b[2] - a[2]) * k, keys: a[3] };
  }
  const ctx = canvas.getContext('2d');
  const { objects, preempt, radius: R, colors } = map;
  const fadeIn = Math.min(400, preempt * 2 / 3);
  const trail = [];
  let raf = 0, alive = true, idx = 0;

  const ease = x => 1 - Math.pow(1 - x, 2.2);

  function cursorAt(t) {
    // objeto activo o el siguiente
    while (idx > 0 && objects[idx].time > t) idx--;
    while (idx < objects.length - 1 && objects[idx].end < t) idx++;
    const o = objects[idx];
    if (t >= o.time && t <= o.end) {
      if (o.kind === 'slider') return sliderPos(o, t);
      if (o.kind === 'spinner') { const a = (t - o.time) / 40; return { x: 256 + Math.cos(a) * 60, y: 192 + Math.sin(a) * 60 }; }
      return o;
    }
    const prev = objects[idx - 1];
    if (!prev || t < o.time - 2000 && !prev) return { x: o.x, y: o.y };
    const from = prev.end <= t ? { x: prev.ex, y: prev.ey, t: prev.end } : { x: o.x, y: o.y, t };
    const k = ease(Math.min(1, Math.max(0, (t - from.t) / Math.max(1, o.time - from.t))));
    return { x: from.x + (o.x - from.x) * k, y: from.y + (o.y - from.y) * k };
  }

  function frame() {
    if (!alive || !canvas.isConnected) { alive = false; return; }
    raf = requestAnimationFrame(frame);
    const dpr = Math.min(2, devicePixelRatio || 1);
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    }
    const t = getTime();
    const s = Math.min(w / 700, h / 520);
    const ox = (w - 512 * s) / 2, oy = (h - 384 * s) / 2 + 8 * s;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    ctx.translate(ox, oy);
    ctx.scale(s, s);
    ctx.lineCap = ctx.lineJoin = 'round';

    // objetos visibles, del último al primero (los primeros quedan encima)
    const vis = [];
    for (let i = 0; i < objects.length; i++) {
      const o = objects[i];
      if (o.time - preempt > t) break;
      if (o.end + 260 >= t) vis.push(o);
    }
    for (let i = vis.length - 1; i >= 0; i--) drawObject(vis[i], t);

    // cursor con estela
    const c = frames ? replayAt(t) : cursorAt(t);
    if (frames) {
      // teclas K1 / K2 de la replay
      const k1 = c.keys & 5, k2 = c.keys & 10;
      [[k1, 'K1', 180], [k2, 'K2', 226]].forEach(([on, label, y]) => {
        ctx.globalAlpha = on ? 1 : 0.45;
        ctx.fillStyle = on ? '#ffcc4d' : '#ffffff22';
        ctx.fillRect(536, y, 40, 38);
        ctx.fillStyle = on ? '#1b0612' : '#fff';
        ctx.font = '800 15px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(label, 556, y + 20);
      });
      ctx.globalAlpha = 1;
    }
    trail.push({ x: c.x, y: c.y });
    if (trail.length > 10) trail.shift();
    trail.forEach((p, i) => {
      ctx.globalAlpha = (i + 1) / trail.length * 0.35;
      ctx.fillStyle = '#ffe08a';
      ctx.beginPath(); ctx.arc(p.x, p.y, R * 0.22, 0, 7); ctx.fill();
    });
    ctx.globalAlpha = 1;
    ctx.shadowColor = '#ffcc4d'; ctx.shadowBlur = 18;
    ctx.fillStyle = '#fff2c4';
    ctx.beginPath(); ctx.arc(c.x, c.y, R * 0.3, 0, 7); ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = '#ffcc4d'; ctx.lineWidth = 3;
    ctx.stroke();
  }

  function drawObject(o, t) {
    const color = colors[o.combo % colors.length];
    const appear = Math.min(1, Math.max(0, (t - (o.time - preempt)) / fadeIn));
    const after = Math.max(0, t - o.end);
    const fadeOut = 1 - Math.min(1, after / 240);
    if (o.kind === 'spinner') {
      if (t < o.time - 300) return;
      const a = Math.min(1, (t - o.time + 300) / 300) * fadeOut;
      const rot = (t - o.time) / 120;
      ctx.globalAlpha = a;
      ctx.strokeStyle = '#ffffffcc'; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.arc(256, 192, 170, 0, 7); ctx.stroke();
      const left = Math.max(0, 1 - (t - o.time) / (o.end - o.time));
      ctx.strokeStyle = color; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(256, 192, 20 + 150 * left, 0, 7); ctx.stroke();
      for (let k = 0; k < 3; k++) {
        const an = rot + k * 2.094;
        ctx.beginPath(); ctx.moveTo(256, 192); ctx.lineTo(256 + Math.cos(an) * 150, 192 + Math.sin(an) * 150); ctx.stroke();
      }
      ctx.globalAlpha = 1;
      return;
    }
    if (o.kind === 'slider') {
      ctx.globalAlpha = appear * fadeOut * 0.95 * (hidden ? Math.max(0, 1 - (t - (o.time - preempt * 0.6)) / Math.max(1, o.end - o.time + preempt * 0.6)) : 1);
      const pts = o.path.list;
      ctx.beginPath(); ctx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = R * 2; ctx.stroke();
      ctx.strokeStyle = '#151933'; ctx.lineWidth = R * 1.8; ctx.stroke();
      ctx.strokeStyle = color; ctx.globalAlpha *= 0.35; ctx.lineWidth = R * 1.3; ctx.stroke();
      ctx.globalAlpha = appear * fadeOut;
      // flecha de repetición al final
      if (o.slides > 1 && t < o.end - o.span) {
        const e = o.path.atEnd();
        ctx.fillStyle = '#fff'; ctx.font = `900 ${R}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('↺', e.x, e.y);
      }
      if (t >= o.time && t <= o.end) {
        const b = sliderPos(o, t);
        ctx.globalAlpha = 1;
        ctx.fillStyle = color;
        ctx.beginPath(); ctx.arc(b.x, b.y, R * 0.85, 0, 7); ctx.fill();
        ctx.strokeStyle = '#fff'; ctx.lineWidth = 4; ctx.stroke();
        ctx.strokeStyle = '#ffffffaa'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(b.x, b.y, R * 2, 0, 7); ctx.stroke();
      }
    }
    // círculo (o cabeza del slider)
    if (t < o.time) {
      if (hidden) {
        // HD: aparece y se desvanece antes del golpe, sin approach circle
        const fin = (t - (o.time - preempt)) / (preempt * 0.4), fout = 1 - (t - (o.time - preempt * 0.6)) / (preempt * 0.3);
        ctx.globalAlpha = Math.max(0, Math.min(1, fin, fout));
        if (ctx.globalAlpha > 0) circle(o.x, o.y, color, o.number);
        ctx.globalAlpha = 1;
        return;
      }
      ctx.globalAlpha = appear;
      circle(o.x, o.y, color, o.number);
      const k = (o.time - t) / preempt;
      ctx.strokeStyle = color; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(o.x, o.y, R * (1 + 3 * k), 0, 7); ctx.stroke();
    } else if (t < o.time + 240) {
      // golpe: el círculo crece y se desvanece
      const k = (t - o.time) / 240;
      ctx.globalAlpha = 1 - k;
      ctx.save(); ctx.translate(o.x, o.y); ctx.scale(1 + k * 0.45, 1 + k * 0.45);
      circle(0, 0, color, null);
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  }

  function circle(x, y, color, n) {
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.arc(x, y, R * 0.92, 0, 7); ctx.fill();
    ctx.fillStyle = '#00000040';
    ctx.beginPath(); ctx.arc(x, y, R * 0.7, 0, 7); ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = R * 0.14;
    ctx.beginPath(); ctx.arc(x, y, R * 0.92, 0, 7); ctx.stroke();
    if (n != null) {
      ctx.fillStyle = '#fff'; ctx.font = `800 ${R * 0.85}px sans-serif`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(n, x, y + R * 0.04);
    }
  }

  raf = requestAnimationFrame(frame);
  return { stop() { alive = false; cancelAnimationFrame(raf); } };
}
