import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  base: './',
  plugins: [react()],
  build: {
    assetsInlineLimit: 0,
    rollupOptions: {
      output: {
        assetFileNames({ names }) {
          // Some static hosts only serve .js files with a JavaScript MIME type.
          if (names.includes('pdf.worker.min.mjs')) return 'assets/[name]-[hash].js';
          return 'assets/[name]-[hash].[ext]';
        },
        manualChunks(id) {
          if (id.includes('/node_modules/@lezer/')) return 'markdown-syntax';
          if (id.includes('/node_modules/@codemirror/')) return 'markdown-editor';
          return undefined;
        },
      },
    },
  },
  worker: { format: 'es' },
});
