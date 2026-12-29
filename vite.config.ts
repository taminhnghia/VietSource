import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig, loadEnv} from 'vite';
import {VitePWA} from 'vite-plugin-pwa';
import firebaseConfig from './firebase-applet-config.json';
import { resolveFirebaseClientConfig } from './src/lib/firebaseClientConfig';

export default defineConfig(({ mode }) => {
  // Fail the build before deployment rather than silently targeting the legacy project.
  resolveFirebaseClientConfig(loadEnv(mode, process.cwd(), 'VITE_'), firebaseConfig, false, process.env.VERCEL_ENV);
  return {
    plugins: [
      react(),
      tailwindcss(),
      VitePWA({
        registerType: 'autoUpdate',
        devOptions: {
          enabled: process.env.ENABLE_DEV_PWA === 'true',
          type: 'module',
        },
        includeAssets: [
          'icon.svg',
          'favicon-32x32.png',
          'apple-touch-icon.png',
          'og-thumbnail.jpg',
          'vietsource-logo.jpg',
          'vietsource-avatar.png',
        ],
        manifest: {
          name: 'VietSource Global — Sàn Xuất Khẩu & Mua Lẻ Việt Nam',
          short_name: 'VietSource',
          description:
            'Kết nối trực tiếp nhà máy sản xuất Việt Nam với người mua toàn cầu, thanh toán ký quỹ an toàn và mua lẻ tại xưởng.',
          theme_color: '#1D4ED8',
          background_color: '#F8FAFC',
          display: 'standalone',
          orientation: 'portrait',
          scope: '/',
          start_url: '/',
          lang: 'vi',
          icons: [
            {
              src: 'pwa-192x192.png',
              sizes: '192x192',
              type: 'image/png',
            },
            {
              src: 'pwa-512x512.png',
              sizes: '512x512',
              type: 'image/png',
            },
            {
              src: 'pwa-maskable-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable',
            },
          ],
        },
        workbox: {
          maximumFileSizeToCacheInBytes: 4 * 1024 * 1024,
          globPatterns: ['**/*.{js,css,html,ico,png,svg,woff2}'],
          globIgnores: ['**/vendor-charts-*.js', '**/vendor-map-*.js', '**/*.map'],
          runtimeCaching: [
            {
              urlPattern: /\/assets\/(vendor-charts|vendor-map)-.*\.js$/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'lazy-vendor-chunks-cache',
                expiration: { maxEntries: 12, maxAgeSeconds: 60 * 60 * 24 * 30 },
                cacheableResponse: { statuses: [0, 200] },
              },
            },
            {
              urlPattern: /\/api\/.*/i,
              handler: 'NetworkOnly',
            },
            {
              urlPattern: /^https:\/\/(firestore\.googleapis\.com|identitytoolkit\.googleapis\.com|securetoken\.googleapis\.com|firebaseinstallations\.googleapis\.com|firebasestorage\.googleapis\.com|storage\.googleapis\.com)\/.*/i,
              handler: 'NetworkOnly',
            },
            {
              urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'google-fonts-cache',
                expiration: { maxEntries: 10, maxAgeSeconds: 60 * 60 * 24 * 365 },
                cacheableResponse: { statuses: [0, 200] },
              },
            },
            {
              urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'gstatic-fonts-cache',
                expiration: { maxEntries: 10, maxAgeSeconds: 60 * 60 * 24 * 365 },
                cacheableResponse: { statuses: [0, 200] },
              },
            },
            {
              urlPattern: /^https:\/\/([a-d]\.basemaps\.cartocdn\.com|tile\.openstreetmap\.org|(server|services)\.arcgisonline\.com)\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'free-map-tiles-cache',
                expiration: { maxEntries: 60, maxAgeSeconds: 60 * 60 * 24 },
                cacheableResponse: { statuses: [0, 200] },
              },
            },
          ],
        },
      }),
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(import.meta.dirname, 'dist');
          const srcAssets = path.resolve(import.meta.dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
    ],
    build: {
      chunkSizeWarningLimit: 600,
      rolldownOptions: {
        output: {
          manualChunks(id: string) {
            if (!id.includes('node_modules')) return undefined;
            if (id.includes('/firebase/') || id.includes('/@firebase/')) return 'vendor-firebase';
            if (id.includes('/recharts/') || id.includes('/d3-') || id.includes('/victory-vendor/')) {
              return 'vendor-charts';
            }
            if (id.includes('/leaflet/')) return 'vendor-map';
            if (id.includes('/lucide-react/')) return 'vendor-icons';
            if (id.includes('/react/') || id.includes('/react-dom/') || id.includes('/scheduler/')) {
              return 'vendor-react';
            }
            return undefined;
          },
        },
      },
    },
    // Pre-bundle pre-installed React hook libraries at boot so lazy discovery
    // with HMR disabled cannot split React across mismatched .vite/deps hashes.
    optimizeDeps: {
      include: ['react', 'react-dom', 'react-dom/client', 'lucide-react'],
    },
    resolve: {
      dedupe: ['react', 'react-dom'],
      alias: {
        '@': path.resolve(import.meta.dirname, '.'),
      },
    },
    server: {
      // HMR and Vite WebSocket are disabled in AI Studio unless ENABLE_LOCAL_HMR=true.
      // Do not enable file watching by default to prevent flickering during agent edits.
      hmr: process.env.ENABLE_LOCAL_HMR === 'true' && process.env.DISABLE_HMR !== 'true',
      ws: process.env.ENABLE_LOCAL_HMR === 'true' && process.env.DISABLE_HMR !== 'true' ? undefined : (false as const),
      watch:
        process.env.ENABLE_LOCAL_HMR === 'true' && process.env.DISABLE_HMR !== 'true'
          ? {}
          : null,
    },
  };
});
