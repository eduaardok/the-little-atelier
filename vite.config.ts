import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  // Rutas relativas: funciona igual en un dominio propio o en usuario.github.io/the-little-atelier/
  base: './',
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icon.svg', 'apple-touch-icon.png'],
      // Cloudflare entrega 404.html con código 404 y eso haría fallar la instalación sin conexión.
      workbox: { globPatterns: ['**/*.{js,css,html,svg,png,woff2}'], globIgnores: ['404.html'] },
      manifest: {
        name: 'The Little Atelier',
        short_name: 'Atelier',
        description: 'Mi espacio para la universidad y la vida.',
        lang: 'es',
        start_url: './',
        scope: './',
        display: 'standalone',
        background_color: '#fbf6f0',
        theme_color: '#6a1b32',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
  test: { include: ['src/**/*.test.ts'] },
})
