// Pictures of the ice's three scenes, lit, before, during and after melting, for a person to look
// at: the made-up level served as tools/kinds/ice.mjs serves it. Not a check, and not run by
// `npm run check`, which runs only the files in the folder above.
//
//   node tools/kinds/ice/look.mjs --out dir              on the GPU, at 960x540
//   node tools/kinds/ice/look.mjs --out dir --phone --size 844x390
//   node tools/kinds/ice/look.mjs --out dir --mode soft  on the CPU adapter (or dry, for no liquid)
//   node tools/kinds/ice/look.mjs --out dir --query flat anything more for the address
import { mkdirSync } from 'node:fs';
import { openIce } from './serve.mjs';
import { SPOTS } from './scenes.mjs';

const arg = (name, fallback = null) => {
  const i = process.argv.indexOf(name);
  return i < 0 ? fallback : (process.argv[i + 1] ?? '');
};
const out = arg('--out', 'tmp/ice');
mkdirSync(out, { recursive: true });
const [width, height] = arg('--size', '960x540').split('x').map(Number);
const phone = process.argv.includes('--phone');
const tag = phone ? `phone-${width}` : `${width}`;
const tool = await openIce({
  mode: arg('--mode', 'gpu'),
  query: arg('--query', ''),
  viewport: { width, height },
  context: phone ? { hasTouch: true, isMobile: true, deviceScaleFactor: 2 } : {},
});
const shot = async (name) => {
  const path = `${out}/${name}-${tag}.png`;
  await tool.shot(path);
  console.log(path);
};

await tool.waitGame(1.5);
// How far each scene is burnt before its picture during, and the line that says it is through.
const scenes = [
  ['floor', 1.2, 'g.player.y > 47 * 8'],
  ['store', 4, 'g.player.y > 38 * 8'],
  ['fall', 2, 'false'],
];
for (const [name, during, through] of scenes) {
  await tool.teleport(SPOTS[name].x, SPOTS[name].y);
  await tool.waitGame(0.6);
  await shot(`${name}-before`);
  await tool.burn(null, 'false', during);
  // Caught mid-burn, the flame on and the ice going.
  await tool.hold({ jet: true });
  await tool.waitGame(0.1);
  await shot(`${name}-during`);
  await tool.burn(null, through, 12);
  await tool.waitGame(2.5);
  await shot(`${name}-after`);
}
if (tool.errors.length) console.log('ERRORS\n' + [...new Set(tool.errors)].join('\n'));
await tool.close();
