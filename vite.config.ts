import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';

export default defineConfig({
  assetsInclude: ['**/*.mid'],
  build: {
    assetsInlineLimit: file => file.endsWith('.mid') ? false : undefined,
    rollupOptions: {
      input: {
        game: fileURLToPath(new URL('./index.html', import.meta.url)),
        junkYard: fileURLToPath(new URL('./junk-yard/index.html', import.meta.url)),
        legacyShipyard: fileURLToPath(new URL('./shipyard/index.html', import.meta.url)),
        musicGarage: fileURLToPath(new URL('./music-garage/index.html', import.meta.url)),
        levelDesign: fileURLToPath(new URL('./docs/level-design.html', import.meta.url)),
      },
      output: {
        // The game and its galleries share Three.js core independently of the renderer.
        manualChunks(id) {
          if (id.endsWith('/node_modules/three/build/three.core.js')) return 'three-core';
        },
      },
    },
    // Keep the license notices for libraries bundled into the browser release.
    license: { fileName: 'third-party-licenses.txt' },
  },
});
