import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { defineConfig } from 'vite';

/**
 * Simulyasiyanın versiyası: onun fayllarının izi. Onlayn döyüşdə iki telefonda eyni olmalıdır, yoxsa hesab ayrılar.
 * Sətir sonları nəzərə alınmır (Windows-da və GitHub-da yığılan oyun eyni versiya sayılsın).
 */
const SIM = [
  ...'ai cmd combat core dmath entities loop map modes named-maps net pathfinding points production rng units'
    .split(' ')
    .map(n => n + '.js'),
  ...readdirSync(new URL('./src/game/data/', import.meta.url))
    .filter(n => n === 'rules.js' || n.startsWith('map-'))
    .sort()
    .map(n => 'data/' + n)
];
const simVersion = () => {
  const h = createHash('sha256');
  for (const f of SIM)
    h.update(readFileSync(new URL('./src/game/' + f, import.meta.url), 'utf8').replace(/\r/g, ''));
  return h.digest('hex').slice(0, 12);
};

export default defineConfig({
  // Nisbi yollar: həm veb serverdə, həm də Android tətbiqinin (Capacitor) içində işləyir.
  base: './',
  define: { __SIM__: JSON.stringify(simVersion()) },
  build: {
    outDir: 'dist',
    target: 'es2020',
    // three.js (mağazanın 3D baxışı, ayrıca və yalnız lazım olanda yüklənən chunk) ~625 KB-dır.
    chunkSizeWarningLimit: 700
  },
  server: {
    watch: { ignored: ['**/android/**', '**/dist/**', '**/server/**'] }, // APK yığılanda səhifə yenilənməsin
    port: 5173,
    // "Dostla oyna" serveri (npm run server): telefon da eyni ünvandan qoşulur.
    proxy: { '/net': { target: 'ws://127.0.0.1:8787', ws: true, rewrite: p => p.replace(/^\/net/, '') } }
  },
  // three.js və onun addon-ları bir paketdə olsun (dev-də iki nüsxə yüklənməsin).
  optimizeDeps: {
    include: ['three', 'three/addons/loaders/GLTFLoader.js', 'three/addons/environments/RoomEnvironment.js']
  }
});
