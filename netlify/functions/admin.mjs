import { json, getSession, isAdmin, tally } from '../lib/core.mjs';
import { getConfig, setConfig, allBallots, deleteBallot } from '../lib/store.mjs';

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
    return json({ error: 'Acción desconocida' }, 400);
  }

  const ballots = await allBallots();
  ballots.sort((a, b) => a.updatedAt.localeCompare(b.updatedAt));
  return json({ config: await getConfig(), ballots, results: tally(ballots) });
};

export const config = { path: '/api/admin' };
