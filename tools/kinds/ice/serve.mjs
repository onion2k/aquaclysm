// Opens the game on the ice's made-up level (./scenes.mjs), served into the registry, and its
// made-up gauges into the kinds, for as long as the page is open and no longer: nothing on disk
// changes. A feathered burn is driven in the page, at the game's own pace.
import { readFileSync } from 'node:fs';
import { open } from '../../browser.mjs';

// `mode`, `query`, `viewport` and `context` as tools/browser.mjs takes them.
export async function openIce({ mode = 'soft', query = '', viewport, context } = {}) {
  const tool = await open({ mode, title: true, viewport, context });
  const { page } = tool;
  const levels = readFileSync(new URL('../../../src/levels/index.js', import.meta.url), 'utf8');
  const parts = readFileSync(new URL('../../../src/parts/index.js', import.meta.url), 'utf8');
  const served = levels.replace(/export const LEVELS = \[([^\]]*)\];/, `import icecheck from '/tools/kinds/ice/scenes.mjs';\nexport const LEVELS = [$1, icecheck];`);
  await page.route('**/src/levels/index.js', (route) => route.fulfill({ contentType: 'text/javascript', body: served }));
  await page.route('**/src/parts/index.js', (route) => route.fulfill({ contentType: 'text/javascript', body: `${parts}\nexport { default as gauge } from '/tools/kinds/ice/gauge.mjs';\n` }));
  await page.goto(page.url().replace(/\?.*$/, `?${mode === 'gpu' ? '' : mode + '&'}play&quality=2&level=icecheck${query ? '&' + query : ''}`));
  await page.waitForFunction(() => window.sluice?.game, null, { timeout: 60000 });
  tool.served = served !== levels;
  // Burns from a spot as a player feathers the jet: held 8 steps in 20, until `until` (a line of
  // script about `g`, the game) holds or the clock has run `most` seconds. Gives back how long
  // it took and where the player is.
  tool.burn = (spot, until, most) =>
    tool.read(
      ([spot, until, most]) =>
        new Promise((done) => {
          if (spot) sluice.teleport(spot.x, spot.y);
          const t0 = sluice.game.time;
          const step = sluice.tuning.step;
          const test = new Function('g', `return ${until}`);
          const tick = () => {
            const g = sluice.game;
            const t = g.time - t0;
            if (test(g) || t > most) {
              sluice.hold({ jet: false });
              return done({ t, y: g.player.y });
            }
            sluice.hold({ jet: Math.floor(t / step) % 20 < 8 });
            requestAnimationFrame(tick);
          };
          tick();
        }),
      [spot, until, most],
    );
  return tool;
}
