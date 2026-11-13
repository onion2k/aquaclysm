// Opens the game on the freeze tool's made-up level (./scenes.mjs), served into the registry, and
// the ice check's made-up gauges into the kinds, for as long as the page is open and no longer:
// nothing on disk changes. In the page it installs `__frost`, which holds the player still where
// it is told to (`pin`), every frame, and keeps what the scenes read every step of the game.
import { readFileSync } from 'node:fs';
import { open } from '../../browser.mjs';

// `mode`, `query`, `viewport` and `context` as tools/browser.mjs takes them.
export async function openFrost({ mode = 'soft', query = '', viewport, context } = {}) {
  const tool = await open({ mode, title: true, viewport, context });
  const { page } = tool;
  const levels = readFileSync(new URL('../../../src/levels/index.js', import.meta.url), 'utf8');
  const parts = readFileSync(new URL('../../../src/parts/index.js', import.meta.url), 'utf8');
  const served = levels.replace(/export const LEVELS = \[([^\]]*)\];/, `import frostcheck from '/tools/kinds/frost/scenes.mjs';\nexport const LEVELS = [$1, frostcheck];`);
  await page.route('**/src/levels/index.js', (route) => route.fulfill({ contentType: 'text/javascript', body: served }));
  await page.route('**/src/parts/index.js', (route) => route.fulfill({ contentType: 'text/javascript', body: `${parts}\nexport { default as gauge } from '/tools/kinds/ice/gauge.mjs';\n` }));
  await page.goto(page.url().replace(/\?.*$/, `?${mode === 'gpu' ? '' : mode + '&'}play&quality=2&level=frostcheck${query ? '&' + query : ''}`));
  await page.waitForFunction(() => window.sluice?.game, null, { timeout: 60000 });
  tool.served = served !== levels;
  await tool.read(() => {
    const f = (window.__frost = { pin: null, rec: [], last: -1 });
    const keep = () => {
      const g = sluice.game;
      if (f.pin) Object.assign(g.player, f.pin, { vx: 0, vy: 0 });
      if (g.time !== f.last) {
        f.last = g.time;
        const p = g.player;
        f.rec.push({ t: g.time, gate: g.byId.gate.open, leak: g.byId.leak.out, x: p.x, y: p.y, ground: p.onGround, fuel: p.fuel, spent: g.byId.coil.spent.length });
        if (f.rec.length > 6000) f.rec.splice(0, 1000);
      }
      requestAnimationFrame(keep);
    };
    keep();
  });
  // Holds the player still at a place, or lets them go (null).
  tool.pin = (at) => tool.read((at) => (window.__frost.pin = at), at);
  // Presses the freeze as a player does: down for a tenth of a second of the game, and let go.
  tool.press = async () => {
    await tool.hold({ freeze: true });
    await tool.waitGame(0.1);
    await tool.hold({ freeze: false });
  };
  return tool;
}
