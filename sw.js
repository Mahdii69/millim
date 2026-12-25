/* Change any file, raise this number, and phones pick up the new version */
const VER = 'natiga-7';
const FILES = ['./', 'index.html', 'style.css', 'engine.js', 'export.js', 'app.js', 'manifest.webmanifest', 'plex-400.woff2', 'plex-500.woff2', 'plex-600.woff2', 'plex-700.woff2', 'overpass.woff2', 'bodoni.woff2', 'figtree.woff2', 'spectral.woff2', 'archivo.woff2', 'text.ttf', 'bold.ttf', 'icon-metro-180.png', 'icon-vault-180.png', 'icon-ledger-180.png', 'icon-poster-180.png', 'icon-note-180.png', 'icon-192.png', 'icon-512.png', 'pics/today-metro.webp', 'pics/today-vault.webp', 'pics/today-ledger.webp', 'pics/today-poster.webp', 'pics/today-note.webp', 'pics/say.webp', 'pics/year.webp', 'pics/what.webp', 'pics/month.webp'];
self.addEventListener('install', e => e.waitUntil(caches.open(VER).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' }))))));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('natiga-') && x !== VER).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('message', e => { if (e.data === 'go') self.skipWaiting(); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url), home = new URL(self.registration.scope).pathname, nav = e.request.mode === 'navigate';
  if (e.request.method !== 'GET' || u.origin !== location.origin || !u.pathname.startsWith(home) || u.pathname.startsWith(home + 'ledger/')) return;
  if (nav && u.pathname !== home && u.pathname !== home + 'index.html') return;
  e.respondWith((async () => {
    const c = await caches.open(u.pathname.startsWith(home + 'ocr/') ? 'reader-1' : VER), key = nav ? './' : e.request, hit = await c.match(key, { ignoreSearch: true });
    if (hit) return hit;
    const r = await fetch(e.request); if (r.ok && !r.redirected) await c.put(key, r.clone()).catch(() => {});
    return r;
  })());
});
self.addEventListener('push', e => {
  let d = {}; try { d = e.data.json(); } catch (x) { }
  const me = new URL(self.registration.scope);
  e.waitUntil(self.registration.showNotification(String(d.t || 'Millim').slice(0, 120), { body: String(d.b || '').slice(0, 300), icon: new URL('icon-192.png', me).href, tag: String(d.g || 'day').slice(0, 60) }));
});
self.addEventListener('notificationclick', e => { e.notification.close(); e.waitUntil(self.clients.matchAll({ type: 'window' }).then(l => l.length ? l[0].focus() : self.clients.openWindow(self.registration.scope))); });
