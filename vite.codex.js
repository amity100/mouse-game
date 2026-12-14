import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  build: {
    outDir: 'preview',
    rollupOptions: { input: 'TOPO-Codex.html', output: { codeSplitting: false } },
    assetsInlineLimit: 30000,
    chunkSizeWarningLimit: 1300,
    target: 'es2020',
  },
});
