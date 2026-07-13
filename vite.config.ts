import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Code splitting note:
// We do NOT need manualChunks for the lab — every `React.lazy(() => import(...))`
// call automatically becomes its own chunk. Run `npm run build` and look at the
// dist/assets output: each section (Products, Reviews, Search, Playground) is a
// separate .js file that the browser only downloads when the tab is opened.
export default defineConfig({
  plugins: [react()],
  build: {
    // Report each chunk's size so students can compare before/after splitting.
    reportCompressedSize: true,
  },
});
