import fs from 'node:fs';
import path from 'node:path';

const distDir = path.resolve(process.cwd(), 'dist');
const port = Number(process.env.PORT ?? 4173);
const mountPath = '/furries';

if (!fs.existsSync(path.join(distDir, 'index.html'))) {
  console.error('dist/index.html not found. Run `bun run build:pages` first.');
  process.exit(1);
}

const MIME_TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.json': 'application/json; charset=utf-8',
  '.ico': 'image/x-icon',
  '.wav': 'audio/wav',
  '.mp3': 'audio/mpeg',
  '.woff2': 'font/woff2',
  '.wasm': 'application/wasm',
};

const server = Bun.serve({
  port,
  fetch(req) {
    const url = new URL(req.url);
    const pathname = decodeURIComponent(url.pathname);

    if (pathname === '/' || pathname === mountPath) {
      return Response.redirect(`${mountPath}/`, 302);
    }

    if (!pathname.startsWith(`${mountPath}/`)) {
      return new Response('Not Found', { status: 404 });
    }

    const relPath = pathname.slice(`${mountPath}/`.length) || 'index.html';
    const candidate = path.resolve(distDir, relPath);
    if (!candidate.startsWith(distDir + path.sep) && candidate !== distDir) {
      return new Response('Forbidden', { status: 403 });
    }

    let filePath = candidate;
    if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
      const ext = path.extname(relPath);
      if (ext) {
        return new Response('Not Found', { status: 404 });
      }
      filePath = path.join(distDir, 'index.html');
    }

    const ext = path.extname(filePath).toLowerCase();
    const contentType = MIME_TYPES[ext] ?? 'application/octet-stream';
    return new Response(Bun.file(filePath), {
      headers: {
        'Content-Type': contentType,
        'Cache-Control': 'no-cache',
      },
    });
  },
});

console.log(`GitHub Pages subpath preview ready at http://localhost:${server.port}${mountPath}/`);
console.log(`Serving files from ${distDir}`);
