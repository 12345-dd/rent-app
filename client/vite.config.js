import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

// https://vite.dev/config/
export default defineConfig({
  devtools: {
    // Remove this `apply` property to enable devtools for build as well
    apply: 'serve',
  },
  plugins: [
    react(),
    tailwindcss(),
    // Installable app + offline app shell (set up the same way as the HRMS portal).
    // Only the app's own files (JS/CSS/HTML/icons/fonts) are cached. API answers
    // and ID-proof photos are never cached: figures must always be live, and
    // nothing private may stay on a phone after logging out.
    VitePWA({
      // Ask before switching to a new version (see PwaUpdatePrompt) so nobody
      // loses a half-filled form to an automatic reload.
      registerType: 'prompt',
      injectRegister: false,
      includeAssets: ['favicon.svg', 'pwa/apple-touch-icon.png'],
      manifest: {
        id: '/',
        name: 'Rent Manager',
        short_name: 'Rent Manager',
        description: 'Houses, rooms, tenants, monthly bills and payments for the family.',
        lang: 'en-IN',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        orientation: 'any',
        theme_color: '#0c2547',
        background_color: '#0c2547',
        icons: [
          { src: '/pwa/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/pwa/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: '/pwa/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,jpg,ico,woff2}'],
        navigateFallback: '/index.html',
        // Server routes must always hit the network, never the cached app shell.
        navigateFallbackDenylist: [/^\/api/, /^\/\.well-known\//, /\.apk$/],
        cleanupOutdatedCaches: true,
      },
      // Also on in `npm run dev`, so the browser offers to install the app there too
      // (and the Install app button shows). In dev it saves nothing but the start page:
      // your code still comes fresh from the dev server on every reload.
      devOptions: {
        enabled: true,
        navigateFallbackAllowlist: [/^\/$/],
        suppressWarnings: true,
      },
    }),
  ],
  server: {
    port: 5174,
    // Fail instead of silently moving to another port: the server's CORS only allows 5174.
    // 5174, not 5173: the HRMS project uses 5173 on this machine.
    strictPort: true,
  },
});
