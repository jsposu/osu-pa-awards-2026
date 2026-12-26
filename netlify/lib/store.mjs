import { getStore } from '@netlify/blobs';

const store = () => getStore({ name: 'pa-awards-2026', consistency: 'strong' });

const DEFAULT_CONFIG = { open: true, onlyPanama: false };

export async function getConfig() {
  const c = await store().get('config', { type: 'json' });
  return { ...DEFAULT_CONFIG, ...(c || {}) };
}

export async function setConfig(patch) {
  const next = { ...(await getConfig()), ...patch };
  await store().setJSON('config', next);
  return next;
}

export const getBallot = id => store().get(`ballot/${id}`, { type: 'json' });
export const saveBallot = (id, ballot) => store().setJSON(`ballot/${id}`, ballot);
export const deleteBallot = id => store().delete(`ballot/${id}`);

export async function allBallots() {
  const s = store();
  const { blobs } = await s.list({ prefix: 'ballot/' });
  const items = await Promise.all(blobs.map(b => s.get(b.key, { type: 'json' })));
  return items.filter(Boolean);
}
