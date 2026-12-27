import crypto from 'node:crypto';
import { ADMIN_ID, MAX_PICKS, PLAYERS, ALL_CATS } from '../../public/awards.js';

export { ADMIN_ID };

// ---------- respuestas ----------
export const json = (data, status = 200, headers = {}) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...headers },
  });

// ---------- cookies ----------
export function readCookies(req) {
  const out = {};
  for (const part of (req.headers.get('cookie') || '').split(';')) {
    const i = part.indexOf('=');
    if (i > 0) out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim());
  }
  return out;
}

export const cookie = (name, value, maxAge) =>
  `${name}=${encodeURIComponent(value)}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${maxAge}`;

// ---------- sesión firmada (HMAC) ----------
const secret = () => {
  const s = process.env.SESSION_SECRET;
  if (!s || s.length < 16) throw new Error('SESSION_SECRET no está configurado');
  return s;
};
const b64 = buf => Buffer.from(buf).toString('base64url');
const sign = data => crypto.createHmac('sha256', secret()).update(data).digest('base64url');

export function makeSession(user) {
  const body = b64(JSON.stringify({ ...user, exp: Date.now() + 1000 * 60 * 60 * 24 * 30 }));
  return `${body}.${sign(body)}`;
}

export function getSession(req) {
  const raw = readCookies(req).pa_session;
  if (!raw) return null;
  const [body, sig] = raw.split('.');
  if (!body || !sig) return null;
  const expected = sign(body);
  if (sig.length !== expected.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
  try {
    const data = JSON.parse(Buffer.from(body, 'base64url').toString());
    return data.exp > Date.now() ? data : null;
  } catch { return null; }
}

export const isAdmin = s => !!s && Number(s.id) === ADMIN_ID;

// ---------- validación de votos ----------
const PLAYER_BY_ID = new Map(PLAYERS.map(p => [p.id, p]));
const PLAYER_BY_NAME = new Map(PLAYERS.map(p => [p.name.toLowerCase(), p]));
const CAT_IDS = new Set(ALL_CATS.map(c => c.id));
const CLIP_CATS = new Set(ALL_CATS.filter(c => c.clips).map(c => c.id));
const NOTE_CATS = new Set(ALL_CATS.filter(c => c.notes).map(c => c.id));
export const MAP_CATS = new Set(ALL_CATS.filter(c => c.kind === 'map').map(c => c.id));

// Comentario corto: sin caracteres de control ni < >, máx. 200.
export function cleanNote(v) {
  if (typeof v !== 'string') return null;
  const s = v.replace(/[\u0000-\u001f\u007f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 200);
  return s || null;
}

// Link de clip: solo https, sin espacios ni caracteres raros, máx. 300.
export function cleanClip(v) {
  if (typeof v !== 'string') return null;
  const s = v.trim();
  if (s.length > 300 || !/^https:\/\/[^\s<>"'`]+$/.test(s)) return null;
  try { return new URL(s).protocol === 'https:' ? s : null; } catch { return null; }
}

export function cleanBallot(input) {
  const picks = {};
  if (!input || typeof input !== 'object') return picks;
  for (const [catId, list] of Object.entries(input)) {
    if (!CAT_IDS.has(catId) || !Array.isArray(list)) continue;
    const seen = new Set();
    const out = [];
    for (const p of list) {
      if (out.length >= MAX_PICKS) break;
      let entry = null;
      if (MAP_CATS.has(catId)) {
        // en categorías de mapa solo vale el id del beatmapset; el nombre lo pone el servidor
        if (p && Number.isInteger(p.map) && p.map > 0 && p.map < 1e9) entry = { map: p.map };
      } else if (p && Number.isInteger(p.id) && PLAYER_BY_ID.has(p.id)) {
        entry = { id: p.id, name: PLAYER_BY_ID.get(p.id).name };
      } else if (p && typeof p.name === 'string') {
        const name = p.name.replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 32);
        if (!name) continue;
        const known = PLAYER_BY_NAME.get(name.toLowerCase());
        entry = known ? { id: known.id, name: known.name } : { name };
      }
      if (!entry) continue;
      if (CLIP_CATS.has(catId)) { const clip = cleanClip(p.clip); if (clip) entry.clip = clip; }
      if (NOTE_CATS.has(catId)) { const note = cleanNote(p.note); if (note) entry.note = note; }
      const key = entry.map ? `m${entry.map}` : entry.id ? `u${entry.id}` : `n:${entry.name.toLowerCase()}`;
      if (seen.has(key)) continue;
      seen.add(key);
      out.push(entry);
    }
    if (out.length) picks[catId] = out;
  }
  return picks;
}

export { tally } from '../../public/tally.js';

// URL de callback registrada en la app OAuth de osu!
export const redirectUri = req =>
  process.env.OSU_REDIRECT_URI || `${process.env.URL || new URL(req.url).origin}/api/auth/callback`;
