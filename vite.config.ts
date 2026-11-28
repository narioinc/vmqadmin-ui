import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/vmq-bridge': {
        target: 'http://127.0.0.1:8787',
        changeOrigin: true,
      },
      '/vmq-direct': {
        target: process.env.VERNEMQ_URL || 'http://127.0.0.1:8888',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/vmq-direct/, ''),
      },
    },
  },
});
