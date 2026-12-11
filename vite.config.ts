import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  base: process.env.GITHUB_PAGES ? '/economics-and-knowledge-club/' : '/',
  plugins: [react()],
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          'react-vendor': ['react', 'react-dom'],
          motion: ['framer-motion'],
          carousel: ['embla-carousel-react', 'embla-carousel-autoplay'],
          i18n: ['i18next', 'react-i18next', 'i18next-browser-languagedetector'],
          qrcode: ['qr-code-styling'],
        },
      },
    },
  },
});
