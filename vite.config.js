import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: {
    outDir: 'dist',
    sourcemap: false,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (/\/node_modules\/(@firebase|firebase)\//.test(id)) return 'firebase';
          if (/\/node_modules\/highlight\.js\//.test(id)) return 'highlight';
          if (/\/node_modules\/(react-markdown|remark-|mdast-|micromark|hast-|unist-|vfile|character-entities|property-information|space-separated-tokens|comma-separated-tokens|decode-named-character-reference|devlop|bail|trough)\//.test(id)) return 'markdown';
          return undefined;
        },
      },
    },
  },
});
