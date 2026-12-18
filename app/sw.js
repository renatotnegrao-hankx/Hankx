/* Cache offline do Hankx (só o app; os dados ficam no Google Drive) */
const CACHE = 'hankx-v101';
const FILES = ['./', 'index.html', 'styles.css?v=101', 'app.js?v=101', 'config.js?v=101', 'manifest.json', 'icons/icon-192.png?v=8', 'icons/apple-touch-icon.png?v=8'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => { const c = r.clone(); caches.open(CACHE).then(ca => ca.put(e.request, c)); return r; }).catch(() => caches.match(e.request).then(r => r || caches.match('index.html'))));
});
