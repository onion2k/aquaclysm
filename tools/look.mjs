// Takes a picture of the game at a place, for looking at a change. Everything is optional.
//
//   node tools/look.mjs --out shot.png --at 250,330 --wait 2 --do "g.byId.bucket.full = true"
//
//   --mode soft|dry|gpu   liquid on the CPU (the default), no liquid, or the real GPU
//   --level two           the level to look at, by its id in src/levels/index.js (level one if not)
//   --query flat          anything more for the address
//   --at x,y              put the player here, in level pixels, before waiting
//   --do "js"             run this in the page first, with g as the game and sluice as the test API
//   --wait seconds        let this much of the game's own clock pass before the picture
//   --hold left,right,jet controls held while waiting
//   --size 960x540        the browser window; add --phone for a touch device
import { open } from './browser.mjs';

const arg = (name, fallback = null) => {
  const i = process.argv.indexOf(name);
  return i < 0 ? fallback : (process.argv[i + 1] ?? '');
};
const [width, height] = arg('--size', '960x540').split('x').map(Number);
const phone = process.argv.includes('--phone');
const game = await open({
  mode: arg('--mode', 'soft'),
  query: [arg('--query', ''), arg('--level') ? `level=${arg('--level')}` : ''].filter(Boolean).join('&'),
  viewport: { width, height },
  context: phone ? { hasTouch: true, isMobile: true, deviceScaleFactor: 2 } : {},
});
const run = arg('--do');
if (run) await game.read((js) => new Function('g', 'sluice', js)(sluice.game, sluice), run);
const at = arg('--at');
if (at) await game.teleport(...at.split(',').map(Number));
const held = arg('--hold');
if (held) await game.hold(Object.fromEntries(held.split(',').map((k) => [k, true])));
await game.waitGame(Number(arg('--wait', '0.5')));
const out = arg('--out', 'look.png');
await game.shot(out);
console.log(`${out} at game time ${(await game.gameTime()).toFixed(2)}s${game.errors.length ? '\nERRORS\n' + [...new Set(game.errors)].join('\n') : ''}`);
await game.close();
