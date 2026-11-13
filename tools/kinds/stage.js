// A made-up level played on the page with the real liquid, for a kind's check: the page is opened
// as tools/browser.mjs opens it, and for the length of the check it is served a registry with the
// made-up levels of `tools/kinds/water.js` put after the real ones, as tools/house.mjs serves a
// second level. The liquid is lent to the check as `window.__liquid` by serving `src/liquid.js`
// with a line more, so that the check can count every particle (`census`): the game never reads
// one, and nothing of either change is kept. This is not a check itself, which is why it is not
// an .mjs: `npm run check` runs every .mjs in this folder.
import { readFileSync } from 'node:fs';
import { open } from '../browser.mjs';

const real = (path) => readFileSync(new URL(`../../${path}`, import.meta.url), 'utf8');

// Opens level `id` of the made-up ones. `mode` is 'soft', 'gpu' or 'dry', as `open` takes it.
export async function openStage({ mode = 'soft', id, query = '', viewport, context, shots = null } = {}) {
  const tool = await open({ mode, title: true, viewport, context });
  const { page } = tool;
  const registry = real('src/levels/index.js');
  const served = registry.replace(/export const LEVELS = \[([^\]]*)\];/, "import { LABS } from '/tools/kinds/water.js';\nexport const LEVELS = [$1, ...LABS];");
  if (served === registry) throw new Error('the registry could not be given the made-up levels: src/levels/index.js has no `export const LEVELS = [...]`');
  const liquid = real('src/liquid.js');
  const lent = liquid.replace('export async function createLiquid(', 'async function createLiquid0(') + '\nexport async function createLiquid(...a) { const l = await createLiquid0(...a); window.__liquid = l; return l; }\n';
  if (lent === liquid) throw new Error('the liquid could not be lent to the check: src/liquid.js has no `export async function createLiquid(`');
  await page.route('**/src/levels/index.js', (route) => route.fulfill({ contentType: 'text/javascript', body: served }));
  await page.route('**/src/liquid.js', (route) => route.fulfill({ contentType: 'text/javascript', body: lent }));
  const flags = [mode === 'gpu' ? '' : mode, 'play', 'quality=2', `level=${encodeURIComponent(id)}`, query].filter(Boolean).join('&');
  const url = new URL(page.url());
  url.search = `?${flags}`;
  tool.errors.length = 0;
  await page.goto(url.href);
  await page.waitForFunction(() => window.sluice, null, { timeout: 60000 });
  // Every particle, as { x, y, vx, vy, tag }: `tag` is its source plus one while it lives, the
  // negative of that while it waits to come back, and 0 once it is gone for good.
  tool.census = () =>
    tool.read(async () => {
      const f = await window.__liquid.readParticles();
      const out = [];
      for (let i = 0; i < f.length; i += 6) out.push([f[i], f[i + 1], f[i + 2], f[i + 3], f[i + 5]]);
      return out;
    });
  tool.shoot = async (name) => shots && (await tool.shot(`${shots}/${name}.png`));
  // Notes, every frame the game's clock has moved, what `body` (the source of a function of the
  // game and the player-inside test `hits`) gives, with the clock, until `stop()` hands them over:
  // a look at every frame, where a look from the tool now and then would miss what one frame does.
  tool.record = (body) =>
    tool.read(async (body) => {
      const { hits } = await import('/src/game.js');
      const fn = new Function('g', 'hits', `return (${body})(g, hits);`);
      const notes = (window.__notes = []);
      let last = -1;
      const look = () => {
        if (window.__notes !== notes) return;
        const g = sluice.game;
        if (g.time !== last) notes.push([g.time, fn(g, hits)]);
        last = g.time;
        requestAnimationFrame(look);
      };
      look();
    }, String(body));
  tool.stop = () => tool.read(() => {
    const notes = window.__notes;
    window.__notes = null;
    return notes;
  });
  return tool;
}
