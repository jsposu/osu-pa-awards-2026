import { json, getSession, isAdmin } from '../lib/core.mjs';
import { getConfig } from '../lib/store.mjs';

export default async req => {
  const s = getSession(req);
  const cfg = await getConfig();
  return json({
    user: s ? { id: s.id, username: s.username, avatar: s.avatar, country: s.country } : null,
    isAdmin: isAdmin(s),
    open: cfg.open,
    onlyPanama: cfg.onlyPanama,
  });
};

export const config = { path: '/api/me' };
