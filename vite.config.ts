import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

const API = `http://localhost:${process.env.PORT ?? 3001}`;

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: { '/graphql': { target: API, changeOrigin: false } },
  },
  preview: {
    proxy: { '/graphql': { target: API, changeOrigin: false } },
  },
  build: {
    target: 'es2023',
    sourcemap: true,
  },
});
