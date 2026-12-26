// Servidor local para probar sin Netlify: archivos estáticos + funciones + Blobs en disco.
// Uso: node dev/server.mjs  → http://127.0.0.1:8888
// Incluye /dev/login?id=..&name=..&country=.. para simular el login de osu! (solo local).
import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { BlobsServer } from '@netlify/blobs/server';
import { setEnvironmentContext } from '@netlify/blobs';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
process.env.SESSION_SECRET ||= 'dev-secret-dev-secret-dev-secret';
const blobs = new BlobsServer({ directory: path.join(root, '.netlify/dev-blobs'), token: 'dev', port: 8971 });
await blobs.start();
setEnvironmentContext({ siteID: 'local', token: 'dev', edgeURL: 'http://127.0.0.1:8971', uncachedEdgeURL: 'http://127.0.0.1:8971' });

const { makeSession, cookie } = await import('../netlify/lib/core.mjs');
const routes = {};
for (const f of await fs.readdir(path.join(root, 'netlify/functions'))) {
  const mod = await import(path.join(root, 'netlify/functions', f));
  routes[mod.config.path] = mod.default;
}
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png' };

http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://127.0.0.1:8888');
  let response;
  if (url.pathname === '/dev/login') {
    const s = makeSession({ id: +url.searchParams.get('id'), username: url.searchParams.get('name'), avatar: `https://a.ppy.sh/${url.searchParams.get('id')}`, country: url.searchParams.get('country') || 'PA' });
    response = new Response(null, { status: 302, headers: { location: '/', 'set-cookie': cookie('pa_session', s, 3600).replace('; Secure', '') } });
  } else if (routes[url.pathname]) {
    const chunks = []; for await (const c of req) chunks.push(c);
    const request = new Request(url, { method: req.method, headers: req.headers, body: ['GET', 'HEAD'].includes(req.method) ? undefined : Buffer.concat(chunks) });
    response = await routes[url.pathname](request);
  } else {
    const file = path.join(root, 'public', url.pathname === '/' ? 'index.html' : url.pathname);
    if (!file.startsWith(path.join(root, 'public'))) response = new Response('no', { status: 403 });
    else response = await fs.readFile(file).then(b => new Response(b, { headers: { 'content-type': types[path.extname(file)] || 'application/octet-stream' } }), () => new Response('Not found', { status: 404 }));
  }
  const headers = {};
  response.headers.forEach((v, k) => { headers[k] = k === 'set-cookie' ? response.headers.getSetCookie().map(c => c.replace('; Secure', '')) : v; });
  res.writeHead(response.status, headers);
  res.end(Buffer.from(await response.arrayBuffer()));
}).listen(8888, '127.0.0.1', () => console.log('http://127.0.0.1:8888'));
