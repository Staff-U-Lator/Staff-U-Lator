const CACHE = 'staffulator-v11';
const ASSETS = [
  './',
  './index.html',
  './app.css?v=18',
  './app3.js?v=18',
  './extras.js?v=18',
  './config.js?v=18',
  './help.js?v=18',
  './theme-init.js?v=18',
  './manifest.webmanifest',
  './icon-1024.png',
  './icon-maskable-1024.png',
  './mark.png'
];

self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE)
      .then(c => Promise.all(ASSETS.map(a => c.add(a).catch(() => null))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(k => Promise.all(k.filter(x => x !== CACHE).map(x => caches.delete(x))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin && !url.host.includes('jsdelivr')) return;
  e.respondWith(
    fetch(req)
      .then(res => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then(c => c.put(req, copy)).catch(() => {});
        }
        return res;
      })
      .catch(() =>
        caches.match(req).then(r => r || (req.mode === 'navigate' ? caches.match('./index.html') : Response.error()))
      )
  );
});
