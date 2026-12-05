import { defineConfig } from 'vite';

export default defineConfig({
  // Nisbi yollar: həm veb serverdə, həm də Android tətbiqinin (Capacitor) içində işləyir.
  base: './',
  build: {
    outDir: 'dist',
    target: 'es2020'
  },
  server: {
    port: 5173
  }
});
