import { cookie } from '../lib/core.mjs';

export default async () =>
  new Response(null, { status: 302, headers: { location: '/', 'set-cookie': cookie('pa_session', '', 0) } });

export const config = { path: '/api/auth/logout' };
