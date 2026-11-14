// A static file server with no dependencies, so the game runs with nothing installed.
// WebGPU needs a secure context: localhost counts, a phone on the LAN does not, so a phone
// needs this put behind HTTPS (a tunnel, or a dev server with a certificate).
//
//   node serve.mjs            serves on 5190, or on $PORT
//   import { serve }          the tools start one of their own, on any free port
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('.', import.meta.url));
const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp' };

// Resolves to the server once it is listening. Port 0 asks for any free one.
export function serve(port) {
  const server = createServer(async (req, res) => {
    const path = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname));
    const file = join(root, path === '/' ? 'index.html' : path);
    // A path that climbs out of the folder is refused rather than served.
    if (!file.startsWith(root)) return res.writeHead(403).end();
    try {
      const body = await readFile(file);
      res.writeHead(200, { 'content-type': types[extname(file)] ?? 'application/octet-stream', 'cache-control': 'no-store' });
      res.end(body);
    } catch {
      res.writeHead(404).end('not found');
    }
  });
  return new Promise((resolve) => server.listen(port, () => resolve(server)));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const server = await serve(Number(process.env.PORT ?? 5190));
  console.log(`Aquaclysm at http://localhost:${server.address().port}`);
}
