import { readdirSync, writeFileSync } from 'node:fs'

const build = process.env.VITE_BUILD_ID ?? 'local'
const paths = ['index.html', 'manifest.webmanifest', ...readdirSync('dist/assets').map(name => 'assets/' + name)]
writeFileSync('dist/build.json', JSON.stringify({build}))
writeFileSync('dist/.nojekyll', '')
writeFileSync('dist/service-worker.js', `
const root = new URL('./', self.location.href);
const prefix = 'atlas-shell-' + root.pathname + '-';
const tag = prefix + ${JSON.stringify(build)};
const shell = new URL('index.html', root).href;
const files = ${JSON.stringify(paths)}.map(path => new URL(path, root).href);
self.addEventListener('install', event => event.waitUntil(
  caches.open(tag).then(cache => cache.addAll(files.map(url => new Request(url, {cache:'reload'})))).then(() => self.skipWaiting())
));
self.addEventListener('activate', event => event.waitUntil(
  caches.keys().then(keys => Promise.all(keys.filter(key => key.startsWith(prefix) && key !== tag).map(key => caches.delete(key))))
    .then(() => self.clients.claim())
));
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET' || !event.request.url.startsWith(root.href)) return;
  if (event.request.mode === 'navigate' &&
      [root.pathname, new URL(shell).pathname].includes(new URL(event.request.url).pathname)) {
    event.respondWith(fetch(event.request).catch(() => caches.open(tag).then(cache => cache.match(shell))));
  } else if (files.includes(event.request.url)) {
    event.respondWith(caches.open(tag).then(cache => cache.match(event.request.url, {ignoreVary:true})).then(response => response || fetch(event.request)));
  }
});
`)
