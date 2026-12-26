import crypto from 'node:crypto';
import { cookie, redirectUri } from '../lib/core.mjs';

export default async req => {
  if (!process.env.OSU_CLIENT_ID) return new Response('Falta configurar OSU_CLIENT_ID en Netlify.', { status: 500 });
  const state = crypto.randomBytes(16).toString('hex');
  const url = new URL('https://osu.ppy.sh/oauth/authorize');
  url.search = new URLSearchParams({
    client_id: process.env.OSU_CLIENT_ID,
    redirect_uri: redirectUri(req),
    response_type: 'code',
    scope: 'identify',
    state,
  });
  return new Response(null, {
    status: 302,
    headers: { location: url.toString(), 'set-cookie': cookie('pa_oauth_state', state, 600) },
  });
};

export const config = { path: '/api/auth/login' };
