import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

// The Study: la segunda app. Mismo código y misma base de datos, con otra dirección, icono y colores.
process.env.VITE_STUDY = '1'

export default defineConfig({
  root: 'study',
  envDir: '..',
  base: './',
  cacheDir: '../node_modules/.vite-study',
  server: { fs: { allow: ['..'] } },
  build: { outDir: '../dist-study', emptyOutDir: true },
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icon.svg', 'apple-touch-icon.png'],
      workbox: { globPatterns: ['**/*.{js,css,html,svg,png,woff2}'] },
      manifest: {
        name: 'The Study',
        short_name: 'The Study',
        description: 'Mis cosas y los detalles que importan.',
        lang: 'es',
        start_url: './',
        scope: './',
        display: 'standalone',
        background_color: '#f2f0ee',
        theme_color: '#26262a',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
})
