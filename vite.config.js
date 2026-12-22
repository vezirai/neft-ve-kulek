import { defineConfig } from 'vite';

export default defineConfig({
  // Nisbi yollar: həm veb serverdə, həm də Android tətbiqinin (Capacitor) içində işləyir.
  base: './',
  build: {
    outDir: 'dist',
    target: 'es2020',
    // three.js (mağazanın 3D baxışı, ayrıca və yalnız lazım olanda yüklənən chunk) ~625 KB-dır.
    chunkSizeWarningLimit: 700
  },
  server: {
    watch: { ignored: ['**/android/**', '**/dist/**'] }, // APK yığılanda səhifə yenilənməsin
    port: 5173
  },
  // three.js və onun addon-ları bir paketdə olsun (dev-də iki nüsxə yüklənməsin).
  optimizeDeps: {
    include: ['three', 'three/addons/loaders/GLTFLoader.js', 'three/addons/environments/RoomEnvironment.js']
  }
});
