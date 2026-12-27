import { getSession } from '../lib/core.mjs';
import { osuFile } from '../lib/osu.mjs';

// Devuelve el .osu de un set (osu! no permite leerlo directo desde el navegador).
export default async req => {
  const txt = (body, status) => new Response(body, { status, headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': status === 200 ? 'private, max-age=86400' : 'no-store' } });
  if (!getSession(req)) return txt('Entra con tu cuenta de osu!', 401);
  const set = Number(new URL(req.url).searchParams.get('set'));
  if (!Number.isInteger(set) || set <= 0 || set >= 1e9) return txt('set inválido', 400);
  try {
    const osu = await osuFile(set);
    return osu ? txt(osu, 200) : txt('No encontrado', 404);
  } catch {
    return txt('osu! no respondió', 502);
  }
};

export const config = { path: '/api/osu' };
