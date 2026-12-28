/* Cache offline do HANKX Finanças */
const CACHE = 'hankx-fin-v103';
const FILES = ['./', 'index.html', 'styles.css?v=103', 'app.js?v=102', 'skin-foxbills.css?v=1', 'skin-foxbills.js?v=1', 'fonts/outfit-latin-wght-normal.woff2', 'fonts/nunito-latin-wght-normal.woff2', 'icons/wordmark.png?v=3', 'icons/wordmark-branco.png?v=3', 'manifest.json', 'icons/icon-192.png?v=8', 'icons/apple-touch-icon.png?v=8', 'icons/logo.png?v=8', 'banks.js?v=1', 'vendor/xlsx.full.min.js', 'config.js?v=6', 'native.js?v=1', 'vendor/supabase.js?v=2.119.2'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  // rede primeiro (pega atualizações), cache quando estiver offline
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).then(r => { const c = r.clone(); caches.open(CACHE).then(ca => ca.put(e.request, c)); return r; }).catch(() => caches.match(e.request).then(r => r || caches.match('index.html'))));
});
