import { defineConfig } from 'vite';

// The built game is written to docs/ so GitHub Pages can serve it straight from the main branch.
export default defineConfig({
  base: './',
  build: {
    outDir: 'docs',
    emptyOutDir: true,
    target: 'es2020',
    chunkSizeWarningLimit: 2000,
  },
});
