import { defineConfig } from 'vite'
import path from 'path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

// Small plugin: writes /version.json into the build output
// so ReloadPrompt can poll it to detect new deployments.
function versionJsonPlugin() {
  let buildTime: string;
  return {
    name: 'version-json',
    buildStart() {
      buildTime = new Date().toISOString();
    },
    generateBundle() {
      this.emitFile({
        type: 'asset',
        fileName: 'version.json',
        source: JSON.stringify({ buildTime }),
      });
    },
  } as import('vite').Plugin;
}

export default defineConfig({
    base: '/qya2010waq/xiaoxinji-source0330/'
  define: {
    __BUILD_TIME__: JSON.stringify(new Date().toISOString()),
  },
  plugins: [
    // The React and Tailwind plugins are both required for Make, even if
    // Tailwind is not being actively used – do not remove them
    react({
      babel: {
        compact: false,
      },
    }),
    tailwindcss(),
    versionJsonPlugin(),
    VitePWA({
      registerType: 'prompt',
      injectRegister: false, // We handle registration manually in ReloadPrompt
      // NOTE: Do NOT use includeAssets for files that might not exist —
      // Workbox precache will FAIL the entire SW install if any asset 404s.
      workbox: {
        maximumFileSizeToCacheInBytes: 4 * 1024 * 1024, // 4 MiB safety net
        // Exclude version.json from precache so the polling fetch always hits the network
        globIgnores: ['**/version.json'],
        navigateFallbackDenylist: [/^\/api\//], // Don't intercept API calls
        // skipWaiting: false — the new SW stays in 'waiting' state until
        // the user clicks "刷新" in ReloadPrompt, which sends SKIP_WAITING.
        // This is required for the "发现新版本" prompt card to appear.
        skipWaiting: false,
        clientsClaim: true,   // After activation, new SW immediately controls all open pages
        // Import custom SW script for notification handling
        importScripts: ['/sw-custom.js'],
      },
      manifest: {
        name: '小心机',
        short_name: '小心机',
        description: 'A minimalist RP chat application with WeChat style',
        theme_color: '#F5F5F7',
        background_color: '#F5F5F7',
        display: 'standalone',
        display_override: ['standalone', 'minimal-ui'],
        id: '/',
        orientation: 'portrait',
        start_url: '/',
        scope: '/',
        icons: [
          // PNG 192x192: all browsers + iOS apple-touch-icon
          {
            src: 'pwa-192x192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any'
          },
          // PNG 512x512: Android splash screen, install prompt
          {
            src: 'pwa-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any'
          },
          // Maskable: Android adaptive icon (uses safe zone)
          {
            src: 'pwa-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable'
          }
        ]
      },
      devOptions: {
        enabled: false
      }
    })
  ],
  resolve: {
    alias: {
      // Alias @ to the src directory
      '@': path.resolve(__dirname, './src'),
    },
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          // --- Vendor splits ---
          'vendor-react': ['react', 'react-dom'],
          'vendor-motion': ['motion'],
          'vendor-mui': [
            '@mui/material',
            '@mui/icons-material',
            '@emotion/react',
            '@emotion/styled',
          ],
          'vendor-radix': [
            '@radix-ui/react-accordion',
            '@radix-ui/react-alert-dialog',
            '@radix-ui/react-avatar',
            '@radix-ui/react-checkbox',
            '@radix-ui/react-collapsible',
            '@radix-ui/react-context-menu',
            '@radix-ui/react-dialog',
            '@radix-ui/react-dropdown-menu',
            '@radix-ui/react-hover-card',
            '@radix-ui/react-label',
            '@radix-ui/react-popover',
            '@radix-ui/react-progress',
            '@radix-ui/react-radio-group',
            '@radix-ui/react-scroll-area',
            '@radix-ui/react-select',
            '@radix-ui/react-separator',
            '@radix-ui/react-slider',
            '@radix-ui/react-slot',
            '@radix-ui/react-switch',
            '@radix-ui/react-tabs',
            '@radix-ui/react-toggle',
            '@radix-ui/react-toggle-group',
            '@radix-ui/react-tooltip',
          ],
          'vendor-charts': ['recharts'],
          'vendor-icons': ['lucide-react'],
          'vendor-utils': [
            'dexie',
            'jszip',
            'mammoth',
            'crypto-js',
            'lunar-javascript',
            'date-fns',
          ],
        },
      },
    },
  },
  server: {
    proxy: {
      // Proxy MiniMax TTS API to avoid CORS in development
      // Only matches /api/minimax/ (with trailing slash / sub-path)
      // Does NOT match /api/minimax-tts (the Vercel serverless function path)
      '/api/minimax/': {
        target: 'https://api.minimax.chat',
        changeOrigin: true,
        rewrite: (path: string) => path.replace(/^\/api\/minimax/, ''),
      },
    },
  },
})
