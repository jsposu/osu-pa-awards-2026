import { json, getSession, isAdmin, tally, cleanClip } from '../lib/core.mjs';
import { getConfig, setConfig, allBallots, deleteBallot } from '../lib/store.mjs';
import { parseScoreLink, cleanLabel, savePlays, resolvedPlays, getScore, resolveVideo, MAX_PLAYS } from '../lib/plays.mjs';

export default async req => {
  const s = getSession(req);
  if (!isAdmin(s)) return json({ error: 'Solo Osakari puede ver esto' }, 403);

  if (req.method === 'POST') {
    if (!(req.headers.get('content-type') || '').includes('application/json')) return json({ error: 'Formato inválido' }, 415);
    const body = await req.json().catch(() => ({}));
    if (body.action === 'config') {
      const patch = {};
      if (typeof body.open === 'boolean') patch.open = body.open;
      if (typeof body.onlyPanama === 'boolean') patch.onlyPanama = body.onlyPanama;
      return json({ config: await setConfig(patch) });
    }
    if (body.action === 'delete' && Number.isInteger(body.voterId)) {
      await deleteBallot(body.voterId);
      return json({ ok: true });
    }
    if (body.action === 'plays' && Array.isArray(body.plays)) {
      // [{ mod, url }] -> se valida cada link contra osu!
      const list = [], errors = [];
      for (const [i, p] of body.plays.slice(0, MAX_PLAYS).entries()) {
        const mod = cleanLabel(p?.mod), id = parseScoreLink(p?.url);
        const rawVideo = String(p?.video ?? '').trim();
        const video = rawVideo ? cleanClip(/^https?:\/\//i.test(rawVideo) ? rawVideo.replace(/^http:/i, 'https:') : 'https://' + rawVideo) : null;
        if (!mod && !p?.url) continue;
        if (rawVideo && !video) { errors.push(`${mod || 'Fila ' + (i + 1)}: el link del video no es válido`); continue; }
        if (!mod) { errors.push(`Fila ${i + 1}: falta el mod`); continue; }
        if (!id) { errors.push(`${mod}: el link no es de un score de osu! (osu.ppy.sh/scores/…)`); continue; }
        try {
          const sc = await getScore(id);
          if (!sc) { errors.push(`${mod}: ese score no existe`); continue; }
        } catch { errors.push(`${mod}: osu! no respondió, intenta otra vez`); continue; }
        list.push(video ? { mod, id, video, videoSrc: await resolveVideo(video) } : { mod, id });
      }
      if (errors.length) return json({ error: errors.join(' · ') }, 400);
      await savePlays(list);
      return json({ plays: await resolvedPlays() });
    }
    return json({ error: 'Acción desconocida' }, 400);
  }

  const ballots = await allBallots();
  ballots.sort((a, b) => a.updatedAt.localeCompare(b.updatedAt));
  return json({ config: await getConfig(), ballots, results: tally(ballots), plays: await resolvedPlays() });
};

export const config = { path: '/api/admin' };
