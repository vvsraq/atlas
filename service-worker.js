const scope = new URL(self.registration.scope);
const cachePrefix = 'atlas-shell-' + scope.pathname + '-';
const cacheName = cachePrefix + '__ATLAS_BUILD__';
const assets = ['index.html', 'manifest.webmanifest', 'icons/atlas-180.png', 'icons/atlas-192.png', 'icons/atlas-512.png',
  'ui/base.css', 'ui/screens.css', 'ui/alfred.css', 'ui/phone.css', 'ui/app.js', 'ui/design.js', 'ui/screens.js',
  'ui/alfred.js', 'ui/extended.js', 'ui/forms.js', 'core/store.js', 'core/alfred-policy.js'];
const assetURLs = new Set(assets.map(path => new URL(path, scope).href));
const indexURL = new URL('index.html', scope).href;

self.addEventListener('install', event => {
  const requests = [...assetURLs].map(url => new Request(url, { cache: 'reload' }));
  event.waitUntil(caches.open(cacheName).then(cache => cache.addAll(requests)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys
    .filter(key => key.startsWith(cachePrefix) && key !== cacheName)
    .map(key => caches.delete(key)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', event => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  const isAppPage = request.mode === 'navigate' && url.origin === scope.origin &&
    (url.pathname === scope.pathname || url.pathname === new URL(indexURL).pathname);
  if (isAppPage) {
    event.respondWith(fetch(request).catch(async () => (await caches.open(cacheName)).match(indexURL)));
  } else if (assetURLs.has(url.href)) {
    event.respondWith(caches.open(cacheName).then(async cache => (await cache.match(url.href)) ?? fetch(request)));
  }
});
