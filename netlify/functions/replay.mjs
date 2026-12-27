import { json, getSession, isAdmin } from '../lib/core.mjs';
import { getPlays, getReplay } from '../lib/plays.mjs';

// Replay de una de las plays de la lista (solo admin).
export default async req => {
  if (!isAdmin(getSession(req))) return json({ error: 'Solo Osakari puede ver esto' }, 403);
  const id = Number(new URL(req.url).searchParams.get('score'));
  if (!(await getPlays()).some(p => p.id === id)) return json({ error: 'Esa play no está en la lista' }, 404);
  try {
    const r = await getReplay(id);
    return r ? json(r, 200, { 'cache-control': 'private, max-age=86400' }) : json({ error: 'Sin replay' }, 404);
  } catch (e) {
    return json({ error: 'No se pudo bajar la replay de osu!' }, 502);
  }
};

export const config = { path: '/api/replay' };
