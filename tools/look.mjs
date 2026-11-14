// Takes a picture of the game at a place, for looking at a change. Everything is optional.
//
//   node tools/look.mjs --out shot.png --at 250,330 --wait 2 --do "g.byId.bucket.full = true"
//   node tools/look.mjs --lab tools/kinds/ice/scenes.mjs --kinds gauge=tools/kinds/ice/gauge.mjs --at 516,250
//
//   --mode soft|dry|gpu   liquid on the CPU (the default), no liquid, or the real GPU
//   --level two           the level to look at, by its id in src/levels/index.js (level one if not)
//   --lab file            a made-up level's file, served to the page as tools/kinds/lab.js serves
//                         one: its default export is a registry entry or a list of them (or the
//                         export named by --export), and the first is looked at unless --level names
//                         another; --kinds name=file,... puts made-up kinds beside the real ones
//   --query flat          anything more for the address
//   --at x,y              put the player here, in level pixels, before waiting
//   --do "js"             run this in the page first, with g as the game and sluice as the test API
//   --wait seconds        let this much of the game's own clock pass before the picture
//   --hold left,right,jet controls held while waiting
//   --size 960x540        the browser window; add --phone for a touch device
import './steady.mjs';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { open } from './browser.mjs';
import { openLab } from './kinds/lab.js';

const arg = (name, fallback = null) => {
  const i = process.argv.indexOf(name);
  return i < 0 ? fallback : (process.argv[i + 1] ?? '');
};
const [width, height] = arg('--size', '960x540').split('x').map(Number);
const phone = process.argv.includes('--phone');
const sized = { viewport: { width, height }, context: phone ? { hasTouch: true, isMobile: true, deviceScaleFactor: 2 } : {} };
const lab = arg('--lab');
let game;
if (lab) {
  const name = arg('--export', 'default');
  const mod = await import(pathToFileURL(resolve(lab)).href);
  const first = [mod[name]].flat()[0];
  const kinds = Object.fromEntries((arg('--kinds', '') || '').split(',').filter(Boolean).map((kv) => kv.split('=')));
  game = await openLab({ levels: [{ from: lab, name }], kinds, level: arg('--level') ?? first.id, mode: arg('--mode', 'soft'), query: arg('--query', ''), ...sized });
} else {
  game = await open({ mode: arg('--mode', 'soft'), level: arg('--level'), query: arg('--query', ''), ...sized });
}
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
