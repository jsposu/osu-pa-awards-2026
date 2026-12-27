import { getStore } from '@netlify/blobs';
import { api } from './osu.mjs';
import { parseOsr } from './osr.mjs';

// Plays de más PP por mod (las pone el admin). Se guardan solo mod + id; los datos vienen de osu!.
const store = () => getStore({ name: 'pa-awards-2026', consistency: 'strong' });
const maps = () => getStore({ name: 'pa-awards-2026-maps', consistency: 'strong' });

export const MAX_PLAYS = 12;

// acepta osu.ppy.sh/scores/123, /scores/osu/123 o solo el número
export function parseScoreLink(v) {
  const s = String(v ?? '').trim();
  if (/^\d{1,13}$/.test(s)) return +s;
  let u; try { u = new URL(/^https?:\/\//i.test(s) ? s : 'https://' + s); } catch { return null; }
  if (!/(^|\.)ppy\.sh$/.test(u.hostname)) return null;
  const m = u.pathname.match(/^\/scores\/(?:(?:osu|taiko|fruits|mania)\/)?(\d{1,13})\/?$/);
  return m ? +m[1] : null;
}

export const cleanLabel = v => String(v ?? '').replace(/[\u0000-\u001f<>"'`]/g, '').trim().slice(0, 16);

// Links de página (o!rdr y similares): saca el video directo de su og:video (lo que usa Discord para el embed)
const EMBED_HOSTS = /(^|\.)(youtube\.com|youtu\.be|streamable\.com)$/;
export async function resolveVideo(url) {
  let u; try { u = new URL(url); } catch { return null; }
  if (EMBED_HOSTS.test(u.hostname) || /\.(mp4|webm|mov)$/i.test(u.pathname)) return null; // ya se reproduce tal cual
  try {
    const res = await fetch(url, { headers: { 'user-agent': 'Mozilla/5.0 (compatible; Discordbot/2.0; +https://discordapp.com)' }, redirect: 'follow', signal: AbortSignal.timeout(6000) });
    if (!res.ok || !(res.headers.get('content-type') || '').includes('html')) return null;
    const html = (await res.text()).slice(0, 200000);
    const m = html.match(/<meta[^>]+property=["']og:video(?::secure_url|:url)?["'][^>]+content=["']([^"']+)["']/i)
      || html.match(/<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:video(?::secure_url|:url)?["']/i);
    const src = m?.[1]?.replace(/&amp;/g, '&');
    return src && /^https:\/\/[^\s<>"'`]+$/.test(src) && src.length <= 400 ? src : null;
  } catch { return null; }
}

export async function getPlays() {
  return (await store().get('plays', { type: 'json' })) || [];
}
export const savePlays = list => store().setJSON('plays', list);

// datos de un score, con caché
export async function getScore(id) {
  const key = `score/${id}`;
  const hit = await maps().get(key, { type: 'json' });
  if (hit) return hit;
  const s = await api(`/scores/${id}`);
  if (!s) return null;
  const bm = s.beatmap || {}, set = s.beatmapset || bm.beatmapset || {};
  const st = s.statistics || {};
  const info = {
    id,
    pp: s.pp ?? null,
    acc: s.accuracy ?? null,
    mods: (s.mods || []).map(m => (typeof m === 'string' ? m : m.acronym)).filter(Boolean),
    combo: s.max_combo ?? null,
    maxCombo: bm.max_combo ?? s.maximum_statistics?.great ?? null,
    rank: s.rank || null,
    miss: st.miss ?? st.count_miss ?? 0,
    stats: { great: st.great ?? st.count_300 ?? 0, ok: st.ok ?? st.count_100 ?? 0, meh: st.meh ?? st.count_50 ?? 0, miss: st.miss ?? st.count_miss ?? 0 },
    user: { id: s.user?.id ?? s.user_id, username: s.user?.username || '?', country: s.user?.country_code || '' },
    diff: bm.id ?? s.beatmap_id, version: bm.version || '', stars: bm.difficulty_rating ?? null,
    map: set.id ?? bm.beatmapset_id, title: set.title || '', artist: set.artist || '', mapper: set.creator || '',
    hasReplay: !!(s.has_replay ?? s.replay),
    date: s.ended_at || s.created_at || null,
  };
  await maps().setJSON(key, info);
  return info;
}

// frames de la replay: [t, x, y, teclas]
export async function getReplay(id) {
  const key = `replay/${id}`;
  const hit = await maps().get(key, { type: 'json' });
  if (hit) return hit;
  const bytes = await api(`/scores/${id}/download`, { raw: true });
  if (!bytes) return null;
  const r = parseOsr(bytes);
  if (r.mode !== 0) return null;
  const out = { mods: r.mods, frames: r.frames };
  await maps().setJSON(key, out);
  return out;
}

// lista con los datos de cada play (los que fallen quedan con error)
export async function resolvedPlays() {
  const list = await getPlays();
  let changed = false;
  for (const p of list) {
    if (p.video && p.videoSrc === undefined) { p.videoSrc = await resolveVideo(p.video); changed = true; }
  }
  if (changed) await savePlays(list);
  return Promise.all(list.map(async p => {
    try { return { ...p, score: await getScore(p.id) }; }
    catch { return { ...p, score: null, error: 'osu! no respondió' }; }
  }));
}
