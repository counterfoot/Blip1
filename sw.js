// Blip service worker: app shell offline + cached map tiles.
const V = 'blip-1.0.0';
const SHELL = ['./', 'index.html', 'app.css', 'app.js', 'icons.js', 'style.js', 'ics.js', 'maplibre-gl.js', 'maplibre-gl.css',
  'bc-500.woff2', 'bc-600.woff2', 'bc-700.woff2', 'bc-800.woff2', 'icon-192.png', 'icon-512.png', 'manifest.webmanifest'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(V).then(c => c.addAll(SHELL))); self.skipWaiting(); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V && k !== 'blip-tiles').map(k => caches.delete(k)))).then(() => self.clients.claim())); });
let trimming = false;
async function trim() {
  if (trimming) return; trimming = true;
  const c = await caches.open('blip-tiles'); const ks = await c.keys();
  if (ks.length > 4000) for (const k of ks.slice(0, ks.length - 3500)) await c.delete(k);
  trimming = false;
}
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  if (u.hostname === 'tiles.openfreemap.org') {
    // Map tiles and fonts: network first, cache as fallback for offline use.
    e.respondWith(fetch(e.request).then(r => { if (r.ok) { const cl = r.clone(); caches.open('blip-tiles').then(c => c.put(e.request, cl)).then(trim); } return r; })
      .catch(() => caches.match(e.request)));
    return;
  }
  if (u.origin === location.origin) {
    // App files: network first so updates arrive, cached copy when offline.
    e.respondWith(fetch(e.request).then(r => { if (r.ok) { const cl = r.clone(); caches.open(V).then(c => c.put(e.request, cl)); } return r; })
      .catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || caches.match('index.html'))));
  }
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window' }).then(cs => cs.length ? cs[0].focus() : self.clients.openWindow('./')));
});
