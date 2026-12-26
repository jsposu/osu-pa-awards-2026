import { json, getSession, cleanBallot } from '../lib/core.mjs';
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
