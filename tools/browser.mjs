// Opens the game in a headless Chromium for a tool to drive: its own server on a free port,
// its own browser, and the page's test API (window.sluice) waited for.
//
// The liquid runs on Chromium's CPU adapter unless `gpu` is asked for, so a check never
// touches the machine's GPU by accident. On the CPU adapter the game runs at about a fifth
// of full speed, so a tool waits on the game's clock (`waitGame`), never on the wall's.
//
// Playwright is borrowed from the game template's install rather than added here; point
// PLAYWRIGHT_FROM at any folder that has it in node_modules.
import './steady.mjs';
import { createRequire } from 'node:module';
import { homedir, tmpdir } from 'node:os';
import { join } from 'node:path';
import { mkdirSync, openSync, writeSync, closeSync, readFileSync, unlinkSync } from 'node:fs';
import { serve } from '../serve.mjs';

const from = process.env.PLAYWRIGHT_FROM ?? join(homedir(), 'projects/artshape-game-template/');
const { chromium } = createRequire(from.endsWith('/') ? from : from + '/')('playwright');

// How many browsers on the CPU adapter may run at once on this machine, across every tool and
// every builder. Each takes several cores for the liquid, and with nine at once on twelve cores a
// play-through of three minutes took over an hour and the checks failed by being starved. A tool
// that would be the fourth waits, before its browser starts, so no check's timing sees the wait.
export const SOFT_SLOTS = 3;
// Where the slots are kept: a lock file each, holding its owner's pid.
export const SLOT_DIR = join(tmpdir(), 'sluice-soft-slots');

const alive = (pid) => {
  try {
    process.kill(pid, 0);
    return true;
  } catch (e) {
    return e.code === 'EPERM';
  }
};
const pause = (ms) => new Promise((done) => setTimeout(done, ms));

// Takes one of `slots` slots in `dir`, waiting for one if all are held, and gives back a function
// that frees it. A slot whose owner is no longer alive is free, so a tool that was killed holds
// nothing; and every slot this process holds is freed when it exits. `say` is told, once, that it
// is waiting.
export async function softSlot({ dir = SLOT_DIR, slots = SOFT_SLOTS, say = (m) => process.stderr.write(`${m}\n`) } = {}) {
  mkdirSync(dir, { recursive: true });
  let told = false;
  for (;;) {
    for (let i = 0; i < slots; i++) {
      const lock = join(dir, `slot-${i}.lock`);
      try {
        const fd = openSync(lock, 'wx');
        writeSync(fd, String(process.pid));
        closeSync(fd);
      } catch {
        // Held: by someone alive, or left by someone who is not, which frees it for the next look.
        let owner = NaN;
        try {
          owner = Number(readFileSync(lock, 'utf8'));
        } catch {}
        if (owner && !alive(owner)) {
          try {
            unlinkSync(lock);
          } catch {}
        }
        continue;
      }
      // Two waiters can both take a slot left by the dead in the same moment; the one whose pid
      // is not in it a moment later gives way and looks again.
      await pause(30);
      let mine = false;
      try {
        mine = readFileSync(lock, 'utf8') === String(process.pid);
      } catch {}
      if (!mine) continue;
      const free = () => {
        process.off('exit', free);
        try {
          if (readFileSync(lock, 'utf8') === String(process.pid)) unlinkSync(lock);
        } catch {}
      };
      process.on('exit', free);
      return free;
    }
    if (!told) say(`waiting for one of the ${slots} slots for a browser on the CPU adapter (${dir})`);
    told = true;
    await pause(500);
  }
}

// mode: 'soft' (liquid on the CPU), 'dry' (no liquid, no GPU at all) or 'gpu' (the real one).
// `level` is the id of the level to open, from src/levels/index.js, or the first if none is
// named. `query` is anything more for the address, such as 'flat'.
//
// A tool is put straight into play (`?play`), past the title, unless it asks for `title`. The
// title's picture is held no time (`?hold=0`) unless it asks for `loading`, to see the picture. And
// the post pass's quality is pinned at 2 (`?quality=2`) unless the tool asks for the
// `governor` or names a quality in `query`: a governor that read this machine's frame times
// would give each run of a tool a different picture.
//
// On the CPU adapter it first waits for one of the machine's `SOFT_SLOTS`, and frees it on close.
//
// `recordings` is a folder for the server to keep the page's recording in (src/record.js, `POST /recordings`);
// left out, as every tool leaves it, the server answers 204 and keeps nothing, and the page stops posting.
//
// The speed the tools play at on the GPU when they are not told (`--speed`): levels one and two
// play through at it exactly as at 1. The CPU adapter plays at 1, and the play of record is at 1.
export const SPEED = 4;

// `speed` runs the game that many times faster than real time (`?speed=N`: N steps owed for each
// one, up to 3N in a frame), for a tool that only wants it played. Every step still steps the
// liquid, and its readings come back later counted in steps, as on the CPU adapter. `waitGame` and
// `waitFor` look at the game's clock N times as often, so they wait as finely in the game's time as
// at 1; and the tool it gives back says the speed it asked for. 1 is the page as it is.
//
// Service workers are blocked in the tool's browser (`serviceWorkers: 'block'`: the browser has the API and
// every registration is refused, as Playwright's own option does it) unless a tool asks for them with `workers`,
// so that no tool but the offline page check (tools/offline/dry.mjs) ever runs behind one. `root` is a folder to
// serve in place of the repo's (a release made by tools/ship.mjs), `base` the path the game is at under it
// ('/' unless said: '/games/sluice/'), and `compress` answers text gzipped, as the live site does. `address` opens a page
// that is already served (the live site's), with no server of ours: `level`, `query` and the rest go on it as ever.
//
// `gl` puts the liquid on WebGL2 (`?gl`, src/liquidgl.js, plans/webgl.md): `true` for its counts in 32-bit floats, `'half'` for
// 16-bit ones. With nothing said it is read from the environment, `SLUICE_GL=1` or `SLUICE_GL=half`, so that any tool run with
// --gpu runs on WebGL2 unchanged. It is the machine's GPU's alone: `gl` is refused with the CPU adapter and with no liquid, by
// name, and SLUICE_GL with the CPU adapter; a page with no liquid (`dry`) that a tool opens beside its GPU one passes it over.
export function glFlag(mode, gl = undefined) {
  const env = process.env.SLUICE_GL;
  const fromEnv = gl === undefined;
  const asked = fromEnv ? (env === undefined || env === '' || env === '0' ? false : env === '1' ? true : env) : gl;
  if (!asked) return '';
  if (asked !== true && asked !== 'half') throw new Error(`gl is true or 'half' (SLUICE_GL 1 or half), not ${JSON.stringify(asked)}.`);
  if (fromEnv && mode === 'dry') return '';
  if (mode !== 'gpu') throw new Error(`The liquid on WebGL2 runs on the machine's GPU, and this tool asked for mode '${mode}': say --gpu, or leave SLUICE_GL out.`);
  return asked === 'half' ? 'gl=half' : 'gl';
}

export async function open({ mode = 'soft', level = null, query = '', viewport = { width: 960, height: 540 }, context = {}, title = false, governor = false, speed = 1, loading = false, recordings = null, workers = false, curtain = false, story = false, root = undefined, base = '/', compress = false, address = null, gl = undefined } = {}) {
  const asGL = glFlag(mode, gl);
  const slot = mode === 'soft' ? await softSlot() : () => {};
  const server = address ? null : await serve(0, { recordings, root, compress });
  const args = ['--autoplay-policy=no-user-gesture-required'];
  if (mode === 'dry') args.push('--disable-gpu');
  else args.push('--enable-unsafe-webgpu');
  if (mode === 'soft') args.push('--use-webgpu-adapter=swiftshader');
  const browser = await chromium.launch({ channel: 'chromium', args });
  const page = await browser.newPage({ viewport, serviceWorkers: workers ? 'allow' : 'block', ...context });
  const errors = [];
  page.on('console', (m) => m.type() === 'error' && !m.text().includes('404') && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(e.message));
  const pin = governor || /(^|&)quality=/.test(query) ? '' : 'quality=2';
  const flags = [mode === 'gpu' ? '' : mode, title ? '' : 'play', loading ? '' : 'hold=0', pin, level === null ? '' : `level=${encodeURIComponent(level)}`, speed > 1 ? `speed=${speed}` : '', curtain || /(^|&)curtain=/.test(query) ? '' : 'curtain=0', story || /(^|&)story=/.test(query) ? '' : 'story=0', asGL, query].filter(Boolean).join('&');
  const origin = address ? new URL(address).href.replace(/[?#].*$/, '') : `http://localhost:${server.address().port}${base}`;
  const began = Date.now();
  await page.goto(`${origin}?${flags}`);
  await page.waitForFunction(() => window.sluice, null, { timeout: 60000 });
  const loaded = Date.now() - began;

  const read = (fn, arg) => page.evaluate(fn, arg);
  const gameTime = () => read(() => sluice.game.time);
  const poll = 250 / speed;
  return {
    page,
    server,
    origin,
    // The milliseconds from the address asked for to `window.sluice`.
    loaded,
    errors,
    speed,
    // '', 'gl' or 'gl=half': what the liquid was asked to run on.
    gl: asGL,
    read,
    gameTime,
    // Waits for this many seconds of the game's own clock to pass.
    async waitGame(seconds) {
      const until = (await gameTime()) + seconds;
      while ((await gameTime()) < until) await page.waitForTimeout(poll);
    },
    // Waits until `fn`, run in the page, is true, or the game's clock has gone `seconds` on. Says which.
    async waitFor(fn, seconds) {
      const until = (await gameTime()) + seconds;
      while ((await gameTime()) < until) {
        if (await read(fn)) return true;
        await page.waitForTimeout(poll);
      }
      return read(fn);
    },
    teleport: (x, y) => read(([x, y]) => sluice.teleport(x, y), [x, y]),
    hold: (controls) => read((c) => sluice.hold(c), controls),
    shot: (path) => page.screenshot({ path }),
    async close() {
      await browser.close();
      server?.close();
      slot();
    },
  };
}
