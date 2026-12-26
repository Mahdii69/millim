/* Change any file, raise this number, and phones pick up the new version */
const VER = 'ledger-2026-12-26d';
const FILES = ["./", "extra.css", "engine.js", "say.js", "manifest.webmanifest", "icon-180.png", "icon-192.png", "icon-512.png", "f/1199eade.woff2", "f/21bf9b92.woff2", "f/452f6281.js", "f/65919910.woff2", "f/7e1a83ea.woff2", "f/946d8a0b.woff2", "f/alexandria.woff2", "f/alexandria-ar.woff2", "f/95fc44c4.woff2", "f/b5ae9c63.woff2", "f/bd143638.woff2", "f/react-dom.js", "f/react.js", "f/runtime.js", "pics/ahead.webp", "pics/credit.webp", "pics/home.webp", "pics/ledger.webp", "pics/report.webp"];
self.addEventListener('install', e => e.waitUntil(caches.open(VER).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('ledger-') && x !== VER && x !== 'ledger-reader-1').map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url), home = new URL(self.registration.scope).pathname, nav = e.request.mode === 'navigate';
  if (e.request.method !== 'GET' || u.origin !== location.origin || !u.pathname.startsWith(home) || u.pathname.startsWith(home + 'ledger/')) return;
  if (nav && u.pathname !== home && u.pathname !== home + 'index.html') return;
  e.respondWith((async () => {
    const c = await caches.open(u.pathname.startsWith(home + 'ocr/') ? 'ledger-reader-1' : VER), key = nav ? './' : e.request, hit = await c.match(key, { ignoreSearch: true });
    if (hit) return hit;
    const r = await fetch(e.request); if (r.ok && !r.redirected) await c.put(key, r.clone()).catch(() => {});
    return r;
  })());
});
