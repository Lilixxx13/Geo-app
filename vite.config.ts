import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['ikona-180.png'],
      manifest: {
        name: 'Południk: geografia do matury', short_name: 'Południk', lang: 'pl', description: 'Mapa, skały i powtórki do matury rozszerzonej z geografii.',
        start_url: '/', display: 'standalone', background_color: '#f7f0e1', theme_color: '#f7f0e1',
        icons: [{ src: 'ikona-192.png', sizes: '192x192', type: 'image/png' }, { src: 'ikona-512.png', sizes: '512x512', type: 'image/png' }, { src: 'ikona-maska-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }],
      },
      workbox: { globPatterns: ['**/*.{js,css,html,woff2,png,svg,json}', 'skaly/*.jpg'], maximumFileSizeToCacheInBytes: 6_000_000, navigateFallbackDenylist: [/^\/api\//] },
    }),
  ],
})
