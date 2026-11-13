// Holds the post pass to the level being played, on the GPU or the CPU adapter: its map of what
// lets light through (glass and grates) is made from the tiles of the level that is played, and
// made again when another is chosen on the title, copied back off the GPU and compared cell for
// cell with what those tiles say. A made-up level (tools/kinds/glass.js), with glass and grates
// where level one has rock, is put in the registry beside level one for the length of the check.
//
//   node tools/lens.mjs            on Chromium's CPU adapter
//   node tools/lens.mjs --gpu      on the machine's GPU
import './steady.mjs';
import { openLab } from './kinds/lab.js';
import { seeThrough } from '../src/post.js';
import { buildLevel } from '../src/level.js';
import glass from './kinds/glass.js';

let failed = 0;
const check = (name, ok, detail = '') => {
  if (!ok) failed++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail ? '   (' + detail + ')' : ''}`);
};
const gpu = process.argv.includes('--gpu');
const want = { glass: seeThrough(glass.build().tiles), one: seeThrough(buildLevel('one').tiles) };
const differ = (a, b) => a.reduce((n, v, i) => n + (v !== b[i] ? 1 : 0), 0);
check('the made-up level lets light through where level one does not', differ(want.glass, want.one) > 1000, `${differ(want.glass, want.one)} cells differ`);

const tool = await openLab({ levels: [{ from: 'tools/kinds/glass.js' }], level: 'glass', mode: gpu ? 'gpu' : 'soft', play: false });
const seeing = async () => Array.from(await tool.read(async () => Array.from(await sluicePost.seeing())));
const first = await seeing();
check('started on the made-up level, the post pass lets light through where its tiles say', differ(first, want.glass) === 0, `${differ(first, want.glass)} cells unlike its tiles, ${differ(first, want.one)} unlike level one's`);
// On the title, the first level is chosen as a player chooses one: a press back for every level
// the registry has before the made-up one, however many those are.
for (let i = await tool.read(() => sluice.levels.length); i > 0 && (await tool.read(() => sluice.level.id)) !== 'one'; i--) {
  const was = await tool.read(() => sluice.level.id);
  await tool.page.keyboard.press('ArrowLeft');
  await tool.page.waitForFunction((was) => sluice.level.id !== was, was, { timeout: 20000 }).catch(() => {});
}
const after = await seeing();
check('another level chosen, the map is made again from that one', (await tool.read(() => sluice.level.id)) === 'one' && differ(after, want.one) === 0, `on ${await tool.read(() => sluice.level.id)}: ${differ(after, want.one)} cells unlike level one's tiles`);
for (let i = await tool.read(() => sluice.levels.length); i > 0 && (await tool.read(() => sluice.level.id)) !== 'glass'; i--) {
  const was = await tool.read(() => sluice.level.id);
  await tool.page.keyboard.press('ArrowRight');
  await tool.page.waitForFunction((was) => sluice.level.id !== was, was, { timeout: 20000 }).catch(() => {});
}
await tool.page.waitForFunction(() => sluice.level.id === 'glass', null, { timeout: 20000 }).catch(() => {});
const back = await seeing();
check('and chosen back, from the made-up one again', (await tool.read(() => sluice.level.id)) === 'glass' && differ(back, want.glass) === 0, `${differ(back, want.glass)} cells unlike its tiles`);
check('no errors on the console', tool.errors.length === 0, [...new Set(tool.errors)].slice(0, 3).join(' | '));
await tool.close();
console.log(failed ? `\n${failed} failed` : '\nthe lens knows which level it is in');
process.exit(failed ? 1 : 0);
