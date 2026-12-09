import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';

export default defineConfig({
  build: {
    rollupOptions: {
      input: {
        game: fileURLToPath(new URL('./index.html', import.meta.url)),
        shipyard: fileURLToPath(new URL('./shipyard/index.html', import.meta.url)),
      },
      output: {
        // Both entry points can reuse Three.js core independently of the renderer.
        manualChunks(id) {
          if (id.endsWith('/node_modules/three/build/three.core.js')) return 'three-core';
        },
      },
    },
    // Keep the license notices for libraries bundled into the browser release.
    license: { fileName: 'third-party-licenses.txt' },
  },
});
