// Opens the game in a headless Chromium for a tool to drive: its own server on a free port,
// its own browser, and the page's test API (window.sluice) waited for.
//
// The liquid runs on Chromium's CPU adapter unless `gpu` is asked for, so a check never
// touches the machine's GPU by accident. On the CPU adapter the game runs at about a fifth
// of full speed, so a tool waits on the game's clock (`waitGame`), never on the wall's.
//
// Playwright is borrowed from the game template's install rather than added here; point
// PLAYWRIGHT_FROM at any folder that has it in node_modules.
import { createRequire } from 'node:module';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { serve } from '../serve.mjs';

const from = process.env.PLAYWRIGHT_FROM ?? join(homedir(), 'projects/artshape-game-template/');
const { chromium } = createRequire(from.endsWith('/') ? from : from + '/')('playwright');

// mode: 'soft' (liquid on the CPU), 'dry' (no liquid, no GPU at all) or 'gpu' (the real one).
// `level` is the id of the level to open, from src/levels/index.js, or the first if none is
// named. `query` is anything more for the address, such as 'flat'.
//
// A tool is put straight into play (`?play`), past the title, unless it asks for `title`. And
// the post pass's quality is pinned at 2 (`?quality=2`) unless the tool asks for the
// `governor` or names a quality in `query`: a governor that read this machine's frame times
// would give each run of a tool a different picture.
export async function open({ mode = 'soft', level = null, query = '', viewport = { width: 960, height: 540 }, context = {}, title = false, governor = false } = {}) {
  const server = await serve(0);
  const args = ['--autoplay-policy=no-user-gesture-required'];
  if (mode === 'dry') args.push('--disable-gpu');
  else args.push('--enable-unsafe-webgpu');
  if (mode === 'soft') args.push('--use-webgpu-adapter=swiftshader');
  const browser = await chromium.launch({ channel: 'chromium', args });
  const page = await browser.newPage({ viewport, ...context });
  const errors = [];
  page.on('console', (m) => m.type() === 'error' && !m.text().includes('404') && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(e.message));
  const pin = governor || /(^|&)quality=/.test(query) ? '' : 'quality=2';
  const flags = [mode === 'gpu' ? '' : mode, title ? '' : 'play', pin, level === null ? '' : `level=${encodeURIComponent(level)}`, query].filter(Boolean).join('&');
  await page.goto(`http://localhost:${server.address().port}/?${flags}`);
  await page.waitForFunction(() => window.sluice, null, { timeout: 60000 });

  const read = (fn, arg) => page.evaluate(fn, arg);
  const gameTime = () => read(() => sluice.game.time);
  return {
    page,
    errors,
    read,
    gameTime,
    // Waits for this many seconds of the game's own clock to pass.
    async waitGame(seconds) {
      const until = (await gameTime()) + seconds;
      while ((await gameTime()) < until) await page.waitForTimeout(250);
    },
    // Waits until `fn`, run in the page, is true, or the game's clock has gone `seconds` on. Says which.
    async waitFor(fn, seconds) {
      const until = (await gameTime()) + seconds;
      while ((await gameTime()) < until) {
        if (await read(fn)) return true;
        await page.waitForTimeout(250);
      }
      return read(fn);
    },
    teleport: (x, y) => read(([x, y]) => sluice.teleport(x, y), [x, y]),
    hold: (controls) => read((c) => sluice.hold(c), controls),
    shot: (path) => page.screenshot({ path }),
    async close() {
      await browser.close();
      server.close();
    },
  };
}
