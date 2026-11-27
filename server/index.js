import { createServer } from 'node:http';
import { createReadStream, statSync } from 'node:fs';
import { resolve, extname, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { timingSafeEqual } from 'node:crypto';
import { handleAlfredRequest } from './alfred.js';

const root = fileURLToPath(new URL('../', import.meta.url));
const port = Number(process.env.PORT || 4173);
const host = process.env.ATLAS_HOST || '127.0.0.1';
const contentTypes = {'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.webp':'image/webp','.jpg':'image/jpeg','.png':'image/png','.json':'application/json; charset=utf-8','.webmanifest':'application/manifest+json; charset=utf-8'};
const releaseCookie = process.env.ATLAS_ALFRED_SESSION;
function authenticate(req) {
  if (!releaseCookie || releaseCookie.length < 32) return false;
  const session = req.headers.cookie?.split(';').map(v => v.trim()).find(v => v.startsWith('atlas_session='))?.slice(14);
  const actual = Buffer.from(session || '');
  const expected = Buffer.from(releaseCookie);
  return actual.length === expected.length && timingSafeEqual(actual, expected) ? 'atlas-owner' : false;
}
function sameOrigin(req) {
  const expectedOrigin = process.env.ATLAS_PUBLIC_ORIGIN ?? 'http://' + req.headers.host;
  return req.headers.origin === expectedOrigin;
}
const server = createServer(async (req,res) => {
  res.setHeader('X-Content-Type-Options','nosniff');
  res.setHeader('Referrer-Policy','no-referrer');
  res.setHeader('Permissions-Policy','camera=(), geolocation=(), microphone=(self)');
  res.setHeader('Content-Security-Policy',"default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; connect-src 'self'; frame-ancestors 'none'; form-action 'self'; base-uri 'none'");
  let path;
  try { path = decodeURIComponent(new URL(req.url, 'http://localhost').pathname); }
  catch { res.writeHead(400).end(); return; }
  if (path === '/api/alfred') {
    if (!sameOrigin(req)) { res.writeHead(403).end(); return; }
    await handleAlfredRequest(req,res,{authorize:authenticate});
    return;
  }
  if (path === '/healthz' && req.method === 'GET') {
    res.writeHead(200, {'Content-Type':'application/json'}).end('{"ok":true}');
    return;
  }
  if (!['GET','HEAD'].includes(req.method)) { res.writeHead(405).end(); return; }
  const publicPath = path === '/' ? '/index.html' : path;
  const local = resolve(root, '.' + publicPath);
  const relativePath = relative(root, local);
  if (!(['index.html','service-worker.js','manifest.webmanifest'].includes(relativePath) || relativePath.startsWith('icons'+sep) || relativePath.startsWith('ui'+sep) || ['store.js','alfred-policy.js'].some(name => relativePath === ['core',name].join(sep)))) {
    res.writeHead(404).end(); return;
  }
  try {
    const length = statSync(local).size;
    const mime = contentTypes[extname(local)];
    if (!mime) { res.writeHead(404).end(); return; }
    res.writeHead(200, {'Content-Type':mime, 'Content-Length':length, 'Cache-Control':'no-cache'});
    if (req.method === 'HEAD') res.end();
    else createReadStream(local).on('error', () => res.destroy()).pipe(res);
  } catch { res.writeHead(404).end(); }
});
server.listen(port,host,() => console.log(`Atlas.OS listening at http://${host}:${port}`));
