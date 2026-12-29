/* Life Timeline V4.0 — service worker: aplikasi bisa dibuka tanpa internet */
const CACHE = 'lta-v4.0.2';
const SHELL = ['./', './index.html', './manifest.webmanifest', './css/app.css',
  './js/vendor/qrcode.js', './js/util.js', './js/store.js', './js/data.js', './js/fx.js', './js/ui.js', './js/lock.js',
  './js/v-today.js', './js/v-habit.js', './js/v-ibadah.js', './js/v-diary.js', './js/v-more.js', './js/app.js',
  './icons/icon-192.png', './icons/icon-512.png',
  './fonts/plus-jakarta-sans-latin-400-normal.woff2', './fonts/plus-jakarta-sans-latin-600-normal.woff2', './fonts/plus-jakarta-sans-latin-800-normal.woff2'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || /\.apk$/.test(u.pathname)) return; // API Google & APK tidak di-cache
  // jaringan dulu (supaya selalu versi terbaru), cache bila offline
  e.respondWith(fetch(e.request).then(r => { if (r.ok) { const c = r.clone(); caches.open(CACHE).then(x => x.put(e.request, c)); } return r; })
    .catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || caches.match('./index.html'))));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window' }).then(cs => { for (const c of cs) { if ('focus' in c) return c.focus(); } return self.clients.openWindow('./#today'); }));
});
