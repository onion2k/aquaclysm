// The one way a check, or a picture, puts a made-up level on the page: for as long as the page is
// open, and no longer, it is served a registry with the made-up levels put after the real ones
// (`src/levels/index.js` with a line more), the made-up kinds put after the real ones in the
// rule's, the picture's and the effect's lists, and the liquid lent to the tool as
// `window.__liquid` (so that a check can count every particle: the game never reads one). Nothing
// on disk changes. It is not a check itself, which is why it is not an .mjs: `npm run check` runs
// every .mjs in this folder.
//
//   const lab = await openLab({ levels: [{ from: 'tools/kinds/ice/scenes.mjs' }], kinds: { gauge: 'tools/kinds/ice/gauge.mjs' }, level: 'icecheck' });
//
//   levels    each { from, name?, args? }: a module, from the top of the project, and the export
//             in it (the default if not named) that is a registry entry `{ id, name, build() }`,
//             or a list of them; `args`, if given, are handed to its `build`, as a JSON value
//   kinds     { name: module } for the rule; `pictures` and `effects` the same for the others
//   level     the id of the level to open
//   mode, query, viewport, context, speed, gl    as tools/browser.mjs takes them (`gl`, or SLUICE_GL, the liquid on
//             WebGL2, whose liquid is lent as WebGPU's is), and `play` (true unless
//             said) puts it straight into play, past the title
//
// Beside what tools/browser.mjs gives (read, waitGame, waitFor, teleport, hold, shot, close and
// errors), the lab has `census()`, every particle as [x, y, vx, vy, tag, liquid] (`tag` its source plus
// one while it lives, the negative of that while it waits to come back, 0 once gone for good: the liquid
// is not in it, so a check that counts by source reads what it always did; `liquid` is a number from
// LIQUIDS, or -1 for a particle that is gone), `censusAt()`, which is `{ at, all }`, that list with the game's
// clock as it was when the particles were copied, for a check that counts a rate, and
// `record(body)` and `stop()`, which note what a function of the game gives every frame the game's
// clock moves, where a look from the tool now and then would miss what one frame does. And `pace(body)`: while
// that function of the game holds, the game is stepped as at real time (the pilot's `realTime`), a step a frame,
// whatever speed the page was opened at. A reading of the liquid lands a frame or two after it is asked for, which
// at four times speed is four to twelve steps and on a busy machine thirty, so a check of what a part does on a
// reading (a float that shuts its tank at a line) is paced while that is happening; `pace(null)` ends it.
import { readFileSync } from 'node:fs';
import { open, glFlag } from '../browser.mjs';

const real = (path) => readFileSync(new URL(`../../${path}`, import.meta.url), 'utf8');
const url = (path) => `/${path.replace(/^\/+/, '')}`;

// The registry with the made-up levels put after the real ones.
export function servedRegistry(levels) {
  const registry = real('src/levels/index.js');
  const lines = levels.map(({ from, name = 'default', args }, i) => {
    const take = name === 'default' ? `import made${i} from '${url(from)}';` : `import { ${name} as made${i} } from '${url(from)}';`;
    const built = args === undefined ? '' : `.map((m) => ({ ...m, build: () => m.build(${JSON.stringify(args)}) }))`;
    return `${take}\nconst lab${i} = [made${i}].flat()${built};`;
  });
  const served = registry.replace(/export const LEVELS = \[([^\]]*)\];/, `${lines.join('\n')}\nexport const LEVELS = [$1, ${levels.map((_, i) => `...lab${i}`).join(', ')}];`);
  if (served === registry) throw new Error('the registry could not be given the made-up levels: src/levels/index.js has no `export const LEVELS = [...]`');
  return served;
}

// A list of kinds with the made-up ones put after the real ones. The effects' list is an object
// whose order is the order chance is drawn in, so a made-up effect goes at its end.
function servedKinds(file, more) {
  const list = real(file);
  if (!Object.keys(more).length) return null;
  if (file.endsWith('effects/index.js')) {
    const served = list.replace(/export const EFFECTS = \{([\s\S]*?)\n\};/, (all, body) => `export const EFFECTS = {${body}\n${Object.entries(more).map(([k, from]) => `  ${k}: (await import('${url(from)}')).default,`).join('\n')}\n};`);
    if (served === list) throw new Error('the effects could not be given the made-up kinds: src/effects/index.js has no `export const EFFECTS = { ... };`');
    return served;
  }
  return `${list}\n${Object.entries(more).map(([k, from]) => `export { default as ${k} } from '${url(from)}';`).join('\n')}\n`;
}

export async function openLab({ levels = [], kinds = {}, pictures = {}, effects = {}, level, mode = 'soft', query = '', viewport, context, play = true, speed = 1, curtain = false, story = false, gl = undefined } = {}) {
  const asGL = glFlag(mode, gl);
  const tool = await open({ mode, title: true, viewport, context, speed, gl });
  const { page } = tool;
  const serve = (pattern, body) => body !== null && page.route(pattern, (route) => route.fulfill({ contentType: 'text/javascript', body }));
  if (levels.length) await serve('**/src/levels/index.js', servedRegistry(levels));
  await serve('**/src/parts/index.js', servedKinds('src/parts/index.js', kinds));
  await serve('**/src/pictures/index.js', servedKinds('src/pictures/index.js', pictures));
  await serve('**/src/effects/index.js', servedKinds('src/effects/index.js', effects));
  // Lent from whichever liquid the page makes: WebGPU's, or with `gl` the WebGL2 one.
  const [file, maker] = asGL ? ['src/liquidgl.js', 'createLiquidGL'] : ['src/liquid.js', 'createLiquid'];
  const liquid = real(file);
  const lent = liquid.replace(`export async function ${maker}(`, `async function ${maker}0(`) + `\nexport async function ${maker}(...a) { const l = await ${maker}0(...a); window.__liquid = l; return l; }\n`;
  if (lent === liquid) throw new Error(`the liquid could not be lent to the check: ${file} has no \`export async function ${maker}(\``);
  await serve(`**/${file}`, lent);
  const flags = [mode === 'gpu' ? '' : mode, play ? 'play' : '', /(^|&)quality=/.test(query) ? '' : 'quality=2', level ? `level=${encodeURIComponent(level)}` : '', speed > 1 ? `speed=${speed}` : '', curtain || /(^|&)curtain=/.test(query) ? '' : 'curtain=0', story || /(^|&)story=/.test(query) ? '' : 'story=0', asGL, query].filter(Boolean).join('&');
  const at = new URL(page.url());
  at.search = `?${flags}`;
  tool.errors.length = 0;
  await page.goto(at.href);
  await page.waitForFunction((id) => window.sluice?.game && (!id || sluice.level.id === id), level ?? null, { timeout: 60000 });
  // The particles are copied the moment they are asked for, and the game's clock is read then, in the page: a
  // clock read from the tool after the count has come back is later by the time the count took to come, which
  // at four times speed was up to 0.8 s of the game's.
  tool.censusAt = () =>
    tool.read(async () => {
      const { sourceOf, liquidOf } = await import('/src/level.js');
      const at = sluice.game.time;
      const f = await window.__liquid.readParticles();
      const all = [];
      for (let i = 0; i < f.length; i += 6) all.push([f[i], f[i + 1], f[i + 2], f[i + 3], f[i + 5] === 0 ? 0 : Math.sign(f[i + 5]) * (sourceOf(f[i + 5]) + 1), liquidOf(f[i + 5])]);
      return { at, all };
    });
  tool.census = async () => (await tool.censusAt()).all;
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
  tool.pace = (body) =>
    tool.read(async (body) => {
      const m = await import('/tools/plays/pilot.js');
      if (body === null) return m.unwatch('pace');
      const when = new Function('g', `return (${body})(g);`);
      m.watch('pace', (g) => when(g) && m.realTime());
    }, body === null ? null : String(body));
  tool.stop = () =>
    tool.read(() => {
      const notes = window.__notes;
      window.__notes = null;
      return notes;
    });
  return tool;
}
