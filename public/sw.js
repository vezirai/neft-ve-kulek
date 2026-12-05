// Köhnə PWA versiyasını təmizləyən service worker.
// Əvvəlki versiya faylları keşdən verirdi; bu fayl həmin keşi silir və özünü söndürür.
// Veb üçün oflayn rejim lazım olsa, sonra vite-plugin-pwa ilə yenidən qurulacaq.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => {
  e.waitUntil(
    (async () => {
      for (const k of await caches.keys()) await caches.delete(k);
      await self.registration.unregister();
      for (const c of await self.clients.matchAll({ type: 'window' })) c.navigate(c.url);
    })()
  );
});
