import path from 'path';
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
    const env = loadEnv(mode, '.', '');
  // Public builds ship without a key: the app reads a visitor-supplied key at runtime (public/byok.js).
  const GEMINI = env.GEMINI_API_KEY ? JSON.stringify(env.GEMINI_API_KEY) : 'window.__GEMINI_KEY__';
    return {
      base: './',
      server: {
        port: 3000,
        host: '0.0.0.0',
      },
      plugins: [react()],
      define: {
        'process.env.API_KEY': GEMINI,
        'process.env.GEMINI_API_KEY': GEMINI
      },
      resolve: {
        alias: {
          '@': path.resolve(__dirname, '.'),
        }
      }
    };
});
