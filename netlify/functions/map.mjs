import { json, getSession } from '../lib/core.mjs';
import { resolveMap, mapName } from '../lib/osu.mjs';
import { parseMapLink } from '../../public/awards.js';

export default async req => {
  if (!getSession(req)) return json({ error: 'Entra con tu cuenta de osu! para agregar mapas' }, 401);
  const ref = parseMapLink(new URL(req.url).searchParams.get('url') || '');
  if (!ref) return json({ error: 'Ese link no es de un mapa de osu! (osu.ppy.sh/beatmapsets/…)' }, 400);
  let meta;
  try { meta = await resolveMap(ref); } catch { return json({ error: 'No se pudo consultar osu!, intenta otra vez' }, 502); }
  if (!meta) return json({ error: 'Ese mapa no existe en osu!' }, 404);
  return json({ map: meta.map, name: mapName(meta), title: meta.title, artist: meta.artist, mapper: meta.creator });
};

export const config = { path: '/api/map' };
