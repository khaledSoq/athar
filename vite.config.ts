import { defineConfig } from 'vite'
import preact from '@preact/preset-vite'
import { VitePWA } from 'vite-plugin-pwa'
import { version } from './package.json'

// `--mode android` builds the files that go inside the installed app. They are already on the phone, so no service worker.
export default defineConfig(({ mode }) => ({
  base: './',
  assetsInclude: ['**/*.qtd'],
  define: { __VERSION__: JSON.stringify(version) },
  build: { outDir: mode === 'android' ? 'dist-android' : 'dist' },
  plugins: [
    preact(),
    mode !== 'android' && VitePWA({
      registerType: 'autoUpdate',
      manifest: {
        name: 'أثر Athar', short_name: 'أثر', description: 'Learn Quran and daily adhkar around the five prayers',
        lang: 'ar', dir: 'rtl', display: 'standalone', orientation: 'portrait', start_url: './', scope: './',
        background_color: '#EDF2EC', theme_color: '#17443A',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,woff2,png,svg}'],
        // Juz 1 and juz Amma come with the first visit. Each of the others is kept once it has been opened.
        globIgnores: ['**/meanings-*.js', '**/juz-{02,03,04,05,06,07,08,09,1?,2?}-*.js'],
        runtimeCaching: [
          // The mushaf: its engine, its colours, and each page once it has been opened.
          { urlPattern: /\/pages\/v[\d.]+\/\d{3}\.qz$|\/assets\/(qvp_ffi|qurancom)-[\w-]+\.(wasm|qtd)$/, handler: 'CacheFirst', options: { cacheName: 'mushaf', expiration: { maxEntries: 640 } } },
          { urlPattern: /\/assets\/(juz-\d\d|meanings)-[\w-]+\.js$/, handler: 'CacheFirst', options: { cacheName: 'quran', expiration: { maxEntries: 60 } } },
        ],
      },
    }),
  ],
}))
