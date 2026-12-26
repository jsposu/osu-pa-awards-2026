import { cookie, readCookies, makeSession, redirectUri } from '../lib/core.mjs';

const fail = msg => new Response(null, { status: 302, headers: { location: `/?error=${encodeURIComponent(msg)}` } });

export default async req => {
  const url = new URL(req.url);
  const code = url.searchParams.get('code');
  const state = url.searchParams.get('state');
  if (!code) return fail('Login cancelado');
  if (!state || state !== readCookies(req).pa_oauth_state) return fail('Sesión de login inválida, intenta otra vez');

  const tokenRes = await fetch('https://osu.ppy.sh/oauth/token', {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded', accept: 'application/json' },
    body: new URLSearchParams({
      client_id: process.env.OSU_CLIENT_ID,
      client_secret: process.env.OSU_CLIENT_SECRET,
      code,
      grant_type: 'authorization_code',
      redirect_uri: redirectUri(req),
    }),
  });
  if (!tokenRes.ok) return fail('osu! rechazó el login');
  const { access_token } = await tokenRes.json();

  const meRes = await fetch('https://osu.ppy.sh/api/v2/me/osu', {
    headers: { authorization: `Bearer ${access_token}`, accept: 'application/json' },
  });
  if (!meRes.ok) return fail('No se pudo leer tu perfil de osu!');
  const me = await meRes.json();

  const session = makeSession({
    id: me.id,
    username: me.username,
    avatar: me.avatar_url,
    country: me.country_code,
  });
  const headers = new Headers({ location: '/' });
  headers.append('set-cookie', cookie('pa_session', session, 60 * 60 * 24 * 30));
  headers.append('set-cookie', cookie('pa_oauth_state', '', 0));
  return new Response(null, { status: 302, headers });
};

export const config = { path: '/api/auth/callback' };
