// A static file server with no dependencies, so the game runs with nothing installed.
// WebGPU needs a secure context: localhost counts, a phone on the LAN does not, so a phone
// needs this put behind HTTPS (a tunnel, or a dev server with a certificate).
//
//   node serve.mjs            serves on 5190, or on $PORT, and keeps recordings in recordings/
//   import { serve }          the tools start one of their own, on any free port, keeping none
//
// One thing is written, and it is the recordings: the page posts each play session to
// `POST /recordings` (src/record.js, plans/watch.md) and, given a folder, this keeps it as
// `<folder>/<id>.json` for tools/watch.mjs to read. Whoever can reach the server can post to it (a
// tunnel for a phone makes that anyone), so it trusts nothing: the body is read up to 4 MB and no
// further, it must be JSON that `cleanRecording` accepts, the file is named only by the id that
// has been held to its shape and never by the request, what is written is the cleaned copy and not
// the body, a folder holds 500 recordings at most, a file is written whole and renamed over, and
// nothing in the folder is ever served back.
// With no folder, as every tool starts it, the post is answered 204 and nothing is kept.
// `root` is the folder served, the repo's if not said (a tool serves a release made by tools/ship.mjs, from a sub-path of a
// folder of its own), and everything above holds for any root. `compress` answers text gzipped when the client takes it, as
// Netlify does, so that a tool sees what the live site's responses are made of; it is off unless a tool asks.
import { createServer } from 'node:http';
import { readFile, readdir, mkdir, writeFile, rename, rm } from 'node:fs/promises';
import { extname, join, normalize, resolve as absolute, sep } from 'node:path';
import { gzipSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { cleanRecording } from './src/record.js';
// The server is a place that wires, as src/main.js is: a posted run is held to the size of the level it says it is of, by the registry's.
import { sizeOfLevel } from './src/levels/index.js';

const REPO = fileURLToPath(new URL('.', import.meta.url));
const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp' };

// What is answered gzipped when `compress` is asked for: text, as a host does it, never an image.
const ZIPPED = new Set(['.html', '.js', '.mjs', '.css', '.json']);

// The most a post may weigh, and the most recordings a folder may hold.
const MAX_BODY = 4 * 1024 * 1024;
const MAX_FILES = 500;

const answer = (res, status, body) => {
  const text = body === undefined ? '' : JSON.stringify(body);
  res.writeHead(status, { 'content-type': 'application/json', 'cache-control': 'no-store' });
  res.end(text);
};

// Reads a request's body up to MAX_BODY. Gives the text, or null once it is over: the rest is not read.
function readBody(req) {
  return new Promise((resolve) => {
    if (Number(req.headers['content-length']) > MAX_BODY) {
      req.resume();
      setTimeout(() => req.destroy(), 10000).unref();
      return resolve(null);
    }
    const chunks = [];
    let size = 0;
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > MAX_BODY) {
        // Nothing more is kept. What is still coming is thrown away as it arrives, so that the answer
        // can reach a client still sending, and the connection is cut if it goes on for ten seconds.
        chunks.length = 0;
        req.removeAllListeners('data');
        req.resume();
        setTimeout(() => req.destroy(), 10000).unref();
        resolve(null);
      } else chunks.push(chunk);
    });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', () => resolve(null));
  });
}

// Writes go one at a time, so that two posts at the limit cannot both be the last to fit.
let writing = Promise.resolve();

async function keep(recordings, text) {
  let raw;
  try {
    raw = JSON.parse(text);
  } catch {
    return [400, { refused: 'the body is not JSON' }];
  }
  const { recording, refused } = cleanRecording(raw, sizeOfLevel);
  if (refused) return [400, { refused }];
  const name = `${recording.id}.json`;
  const held = await readdir(recordings).catch(() => []);
  const files = held.filter((f) => f.endsWith('.json'));
  if (files.length >= MAX_FILES && !files.includes(name)) return [507, { refused: `the folder already holds ${MAX_FILES} recordings` }];
  await mkdir(recordings, { recursive: true });
  const temp = join(recordings, `.${recording.id}.tmp`);
  try {
    await writeFile(temp, JSON.stringify(recording));
    await rename(temp, join(recordings, name));
  } catch (err) {
    await rm(temp, { force: true }).catch(() => {});
    throw err;
  }
  return [200, { kept: true }];
}

// Resolves to the server once it is listening. Port 0 asks for any free one. `recordings` is the
// folder a posted recording is kept in, or null to keep none.
export function serve(port, { recordings = null, root = REPO, compress = false } = {}) {
  const kept = recordings ? absolute(recordings) : null;
  const base = absolute(root);
  const server = createServer(async (req, res) => {
    if (req.method === 'POST' && new URL(req.url, 'http://x').pathname === '/recordings') {
      if (!recordings) {
        req.resume();
        return res.writeHead(204).end();
      }
      const text = await readBody(req);
      if (text === null) return answer(res, 413, { refused: `the body is over ${MAX_BODY / 1024 / 1024} MB` });
      const done = writing.then(() => keep(recordings, text));
      writing = done.catch(() => {});
      try {
        const [status, body] = await done;
        return answer(res, status, body);
      } catch {
        return answer(res, 500, { refused: 'the recording could not be written' });
      }
    }
    const path = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname));
    const file = join(base, path.endsWith('/') ? join(path, 'index.html') : path);
    // A path that climbs out of the folder is refused rather than served.
    if (file !== base && !file.startsWith(base + sep)) return res.writeHead(403).end();
    // What is kept is not handed back: the folder of recordings is inside what is served when the
    // dev server keeps its own, and what a player did is nobody's to fetch.
    if (kept && (file === kept || file.startsWith(kept + sep))) return res.writeHead(404).end('not found');
    try {
      let body = await readFile(file);
      const headers = { 'content-type': types[extname(file)] ?? 'application/octet-stream', 'cache-control': 'no-store' };
      if (compress && ZIPPED.has(extname(file)) && /\bgzip\b/.test(req.headers['accept-encoding'] ?? '')) {
        body = gzipSync(body);
        headers['content-encoding'] = 'gzip';
        headers.vary = 'accept-encoding';
      }
      headers['content-length'] = body.length;
      res.writeHead(200, headers);
      res.end(body);
    } catch {
      res.writeHead(404).end('not found');
    }
  });
  return new Promise((resolve) => server.listen(port, () => resolve(server)));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const server = await serve(Number(process.env.PORT ?? 5190), { recordings: join(REPO, 'recordings') });
  console.log(`Aquaclysm at http://localhost:${server.address().port}, recordings kept in recordings/`);
}
