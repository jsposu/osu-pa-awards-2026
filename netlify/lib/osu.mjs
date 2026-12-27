import { getStore } from '@netlify/blobs';

// Token de la app (client credentials, scope public). Se guarda en memoria mientras viva la función.
let token = null, tokenExp = 0;
async function appToken() {
  if (token && Date.now() < tokenExp) return token;
  const res = await fetch('https://osu.ppy.sh/oauth/token', {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded', accept: 'application/json' },
    body: new URLSearchParams({
      client_id: process.env.OSU_CLIENT_ID,
      client_secret: process.env.OSU_CLIENT_SECRET,
      grant_type: 'client_credentials',
      scope: 'public',
    }),
  });
  if (!res.ok) throw new Error('osu! token');
  const d = await res.json();
  token = d.access_token;
  tokenExp = Date.now() + (d.expires_in - 120) * 1000;
  return token;
}

export async function api(path, { raw = false } = {}) {
  const res = await fetch(`https://osu.ppy.sh/api/v2${path}`, {
    headers: { authorization: `Bearer ${await appToken()}`, accept: raw ? '*/*' : 'application/json', 'x-api-version': '20240529' },
  });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`osu! api ${res.status}`);
  return raw ? new Uint8Array(await res.arrayBuffer()) : res.json();
}

const cache = () => getStore({ name: 'pa-awards-2026-maps', consistency: 'strong' });

// Devuelve { map, title, artist, creator } o null si el mapa no existe.
export async function resolveMap(ref) {
  const store = cache();
  let set = ref.set;
  if (!set && ref.beatmap) {
    const known = await store.get(`b/${ref.beatmap}`, { type: 'json' });
    if (known) set = known.set;
    else {
      const bm = await api(`/beatmaps/${ref.beatmap}`);
      if (!bm) return null;
      set = bm.beatmapset_id;
      await store.setJSON(`b/${ref.beatmap}`, { set });
    }
  }
  if (!Number.isInteger(set) || set <= 0) return null;
  const hit = await store.get(`s/${set}`, { type: 'json' });
  if (hit) return hit;
  const s = await api(`/beatmapsets/${set}`);
  if (!s) return null;
  const meta = { map: s.id, title: s.title, artist: s.artist, creator: s.creator, diff: hardest(s) };
  await store.setJSON(`s/${set}`, meta);
  return meta;
}

export const mapName = m => `${m.artist} - ${m.title}`;

// dificultad más difícil de osu!standard (si no hay, la más difícil de cualquier modo)
function hardest(s) {
  const all = (s.beatmaps || []).slice().sort((a, b) => b.difficulty_rating - a.difficulty_rating);
  return (all.find(b => b.mode === 'osu') || all[0])?.id || null;
}

// .osu de la dificultad más difícil del set (para el gameplay en Auto de la presentación)
export async function osuFile(set) {
  const store = cache();
  let meta = await store.get(`s/${set}`, { type: 'json' });
  if (!meta?.diff) {
    const s = await api(`/beatmapsets/${set}`);
    if (!s) return null;
    meta = { map: s.id, title: s.title, artist: s.artist, creator: s.creator, diff: hardest(s) };
    await store.setJSON(`s/${set}`, meta);
  }
  if (!meta.diff) return null;
  return osuFileById(meta.diff);
}

export async function osuFileById(diff) {
  const store = cache();
  const key = `osu/${diff}`;
  const hit = await store.get(key);
  if (hit) return hit;
  const res = await fetch(`https://osu.ppy.sh/osu/${diff}`);
  if (!res.ok) return null;
  const text = await res.text();
  if (!text.startsWith('osu file format') || text.length > 3e6) return null;
  await store.set(key, text);
  return text;
}
