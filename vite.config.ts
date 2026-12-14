import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  base: '/hookmarked/',
  plugins: [react(), VitePWA({
    registerType: 'prompt',
    manifest: {
      name: 'Hookmarked', short_name: 'Hookmarked', description: 'Right where you left off.',
      start_url: './', scope: './', display: 'standalone', background_color: '#f7f2e8',
      theme_color: '#1f3b3f', icons: [
        { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
        { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' },
      ],
    },
    workbox: {
      navigateFallback: '/hookmarked/index.html',
      globPatterns: ['**/*.{html,js,mjs,css,woff2,svg,png,webp,wasm,bcmap,pfb,ttf,otf,icc}'],
      maximumFileSizeToCacheInBytes: 8 * 1024 * 1024,
    },
  })],
})
