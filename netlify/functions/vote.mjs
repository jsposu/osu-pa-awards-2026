import { json, getSession, cleanBallot, MAP_CATS } from '../lib/core.mjs';
import { resolveMap, mapName } from '../lib/osu.mjs';
import { getConfig, getBallot, saveBallot } from '../lib/store.mjs';

export default async req => {
  const s = getSession(req);
  if (!s) return json({ error: 'Tienes que entrar con tu cuenta de osu!' }, 401);

  if (req.method === 'GET') {
    const b = await getBallot(s.id);
    return json({ ballot: b });
  }

  if (req.method !== 'POST') return json({ error: 'Método no permitido' }, 405);
  if (!(req.headers.get('content-type') || '').includes('application/json')) return json({ error: 'Formato inválido' }, 415);

  const cfg = await getConfig();
  if (!cfg.open) return json({ error: 'La votación está cerrada' }, 403);
  if (cfg.onlyPanama && s.country !== 'PA') return json({ error: 'Esta votación es solo para cuentas de Panamá' }, 403);

  let body;
  try { body = await req.json(); } catch { return json({ error: 'JSON inválido' }, 400); }
  const picks = cleanBallot(body?.picks);
  if (!Object.keys(picks).length) return json({ error: 'Elige al menos un jugador en una categoría' }, 400);

  // mapas: título, artista y mapper desde la API de osu! (con caché)
  for (const catId of Object.keys(picks)) {
    if (!MAP_CATS.has(catId)) continue;
    const out = [];
    for (const p of picks[catId]) {
      let meta;
      try { meta = await resolveMap({ set: p.map }); }
      catch { return json({ error: 'No se pudo verificar el mapa con osu!, intenta otra vez en un momento' }, 502); }
      if (!meta) continue; // el mapa no existe
      out.push({ map: meta.map, name: mapName(meta), title: meta.title, artist: meta.artist, mapper: meta.creator });
    }
    if (out.length) picks[catId] = out; else delete picks[catId];
  }
  if (!Object.keys(picks).length) return json({ error: 'Ese mapa no existe en osu!' }, 400);

  const prev = await getBallot(s.id);
  const ballot = {
    voter: { id: s.id, username: s.username, avatar: s.avatar, country: s.country },
    picks,
    createdAt: prev?.createdAt || new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  await saveBallot(s.id, ballot);
  return json({ ok: true, ballot });
};

export const config = { path: '/api/vote' };
