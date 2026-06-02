import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import {defineConfig, loadEnv} from 'vite';

export default defineConfig(({mode}) => {
  const env = loadEnv(mode, '.', '');
  const isProd = mode === 'production';
  return {
    base: isProd ? "/detectai/" : "/",
    plugins: [react(), tailwindcss()],
    define: {
      // API Key is now handled securely by the PHP backend.
    },
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify - file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      proxy: {
        '/detectai/api': {
          target: 'http://localhost',
          rewrite: (path) => path.replace(/^\/detectai/, '')
        },
        '/detectai/uploads': {
          target: 'http://localhost',
          rewrite: (path) => path.replace(/^\/detectai/, '')
        },
        '/api': 'http://localhost',
        '/uploads': 'http://localhost',
      }
    },
  };
});
