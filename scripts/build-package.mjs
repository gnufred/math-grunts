import { chmod, copyFile, cp, readFile, rm, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'vite';

const root = fileURLToPath(new URL('../', import.meta.url));
const output = resolve(root, 'dist-package');
const source = JSON.parse(await readFile(resolve(root, 'package.json'), 'utf8'));
const repository = 'https://github.com/gnufred/math-grunts';
const entry = 'server/index.mjs';

await rm(output, { recursive: true, force: true });
// Node does not strip TypeScript inside an installed dependency. The archive
// carries a JavaScript server and the built client so it starts without Vite.
await build({
  root,
  configFile: false,
  publicDir: false,
  ssr: { external: ['vite', 'ws'] },
  build: {
    ssr: resolve(root, 'server/index.ts'),
    outDir: resolve(output, 'server'),
    target: 'node22',
    rollupOptions: { output: { entryFileNames: 'index.mjs', banner: '#!/usr/bin/env node' } },
  },
});

const manifest = {
  name: '@gnufred/math-grunts',
  version: source.version,
  description: 'A WebGL math roguelike with a self-hosted server for one to four pilots.',
  repository: { type: 'git', url: `git+${repository}.git` },
  homepage: 'https://gnufred.dev/math-grunts/',
  type: 'module',
  license: source.license,
  engines: source.engines,
  bin: { 'math-grunts': entry },
  files: ['dist/', 'server/'],
  dependencies: { ws: source.dependencies.ws },
  publishConfig: { registry: 'https://npm.pkg.github.com' },
};
const readme = `# MATH GRUNTS

Fly an industrial salvage tunnel, solve arithmetic under fire, and clear the contract solo or with a crew of up to four pilots.

Run the installed \`math-grunts\` command with Node.js 22.18 or newer, then open the [launch bay](http://127.0.0.1:5173). Set \`MG_HOST\` and \`MG_PORT\` to change the server address.

[Source and controls for ${source.version}](${repository}/tree/v${source.version}) · [Play solo online](${manifest.homepage})
`;

await Promise.all([
  cp(resolve(root, 'dist'), resolve(output, 'dist'), { recursive: true }),
  copyFile(resolve(root, 'LICENSE'), resolve(output, 'LICENSE')),
  chmod(resolve(output, entry), 0o755),
  writeFile(resolve(output, 'package.json'), `${JSON.stringify(manifest, null, 2)}\n`),
  writeFile(resolve(output, 'README.md'), readme),
]);
