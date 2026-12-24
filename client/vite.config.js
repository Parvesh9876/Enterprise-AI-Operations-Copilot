import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:5000',
        timeout: 120000,
        proxyTimeout: 120000
      },
      '/mock-erp': {
        target: 'http://localhost:5000',
        timeout: 30000,
        proxyTimeout: 30000
      }
    }
  }
});
