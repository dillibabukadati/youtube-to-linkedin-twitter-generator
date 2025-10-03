import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { crx } from '@crxjs/vite-plugin';
import manifest from './manifest.json';

// Vite config for Chrome MV3 extension with React and Tailwind
export default defineConfig(({ mode }) => {
  return {
    plugins: [
      react(),
      crx({
        manifest,
        contentScripts: {
          injectCss: true,
        },
      }),
    ],
    build: {
      sourcemap: mode !== 'production',
      outDir: 'build',
      emptyOutDir: true,
      cssCodeSplit: false,
    },
    server: {
      port: 3000,
      strictPort: true,
      hmr: {
        // Use websocket; crx plugin proxies HMR to content scripts
        protocol: 'ws',
        host: 'localhost',
        port: 3000,
      },
    },
    css: {
      devSourcemap: true,
    },
  };
});
