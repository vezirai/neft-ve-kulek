const V = 'neft-v1.6';
const CORE = ['./', 'index.html', 'css/style.css', 'css/meta.css', 'js/intro.js', 'js/game.js', 'js/meta.js', 'js/app.js', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(V).then(c => c.addAll(CORE)).then(() => self.skipWaiting())) });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim())) });
// Cache first, refresh in the background so the next launch gets updates.
self.addEventListener('fetch', e => {
    if (e.request.method !== 'GET') return;
    e.respondWith(caches.open(V).then(async c => {
        const hit = await c.match(e.request);
        const net = fetch(e.request).then(res => { if (res && (res.ok || res.type === 'opaque')) c.put(e.request, res.clone()); return res }).catch(() => hit);
        return hit || net
    }))
});
