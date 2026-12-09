import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { createServer } from 'node:http';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { dirname, extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { attachRooms } from './rooms.ts';
import { APP_VERSION } from '../src/shared/version.ts';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const webRoot = resolve(root, 'dist');
const mode = process.argv.includes('--dev') ? 'development' : 'production';
const host = process.env.MG_HOST ?? '127.0.0.1';
const port = Number(process.env.MG_PORT ?? process.env.PORT ?? 5173);

const mime: Record<string, string> = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.webp': 'image/webp', '.png': 'image/png',
  '.mid': 'audio/midi',
  '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.txt': 'text/plain; charset=utf-8',
};

async function serveBuild(request: IncomingMessage, response: ServerResponse): Promise<void> {
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    response.writeHead(405, { Allow: 'GET, HEAD' }).end();
    return;
  }
  try {
    const path = decodeURIComponent(new URL(request.url ?? '/', 'http://localhost').pathname);
    const page = path.replace(/\/$/u, '');
    const entry = ['', '/junk-yard', '/shipyard', '/music-garage'].includes(page) ?
      `.${page}/index.html` : `.${path}`;
    const filename = resolve(webRoot, entry);
    if (!filename.startsWith(webRoot + sep)) {
      response.writeHead(404).end();
      return;
    }
    const info = await stat(filename);
    if (!info.isFile()) {
      response.writeHead(404).end();
      return;
    }
    response.writeHead(200, {
      'Content-Type': mime[extname(filename)] ?? 'application/octet-stream',
      'Content-Length': info.size,
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': path.startsWith('/assets/') ? 'public, max-age=31536000, immutable' : 'no-cache',
    });
    if (request.method === 'HEAD') response.end();
    else createReadStream(filename).on('error', () => response.destroy()).pipe(response);
  } catch {
    response.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }).end('File unavailable. Build the client with npm run build.');
  }
}

const server = createServer();
const stopRooms = attachRooms(server);

if (mode === 'development') {
  // Using the same origin for Vite and the room server makes real invitation
  // links behave the same in development and behind an HTTPS reverse proxy.
  const { createServer: createVite } = await import('vite');
  const vite = await createVite({ root, server: { middlewareMode: true, hmr: { server } }, appType: 'spa' });
  server.on('request', vite.middlewares);
  server.once('close', () => { void vite.close(); });
} else {
  await stat(resolve(webRoot, 'index.html')).catch(() => {
    throw new Error('Build MATH GRUNTS with npm run build before starting the production server.');
  });
  server.on('request', (request, response) => void serveBuild(request, response));
}

server.once('close', stopRooms);
for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.once(signal, () => {
    stopRooms();
    server.close();
  });
}
server.listen(port, host, () => {
  const address = server.address();
  console.log(`MATH GRUNTS v${APP_VERSION} · http://${host}:${typeof address === 'object' && address ? address.port : port} · ${mode}`);
});
