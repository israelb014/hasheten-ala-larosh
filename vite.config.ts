import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';
import { readFileSync } from 'node:fs';

const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8'));

export default defineConfig({
  base: './',
  define: { __APP_VERSION__: JSON.stringify(pkg.version) },
  build: { target: 'es2020', chunkSizeWarningLimit: 900 },
  plugins: [
    VitePWA({
      // 'prompt' + never prompting = the new version waits and loads on the next open (no reload mid-use).
      registerType: 'prompt',
      injectRegister: null,
      workbox: { globPatterns: ['**/*.{js,css,html,woff2,png,svg,ico,webmanifest}'], cleanupOutdatedCaches: true },
      manifest: {
        name: 'השתן עלה לראש', short_name: 'השתן עלה לראש', description: 'אפליקציית מדבקות לגמילה מחיתולים',
        lang: 'he', dir: 'rtl', display: 'standalone', orientation: 'portrait',
        start_url: './', scope: './', background_color: '#7CCBF2', theme_color: '#7CCBF2',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
});
