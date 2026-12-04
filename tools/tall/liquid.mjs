// A level of another size on the real liquid: the made-up level of tools/tall/level.js (64 tiles across, 180 down)
// served to the page beside the real ones (tools/kinds/lab.js), in ONE page that begins on level one, which makes
// the liquid, the post pass and the camera for 180 by 64 tiles. Level one's first room is worked (its valve opens its
// tank, the bucket fills, the gate opens); then the page is given the tall level, as choosing it on the title does, and
// every particle of water let go at the top is counted by the well at the foot, below row 64, in the sensor's reading and in a
// window of the density asked for there, and comes back to its tank through the drain; the picture's memory of wetness
// is where the water was and its map of what lets light through is the level's; the camera stops at the level's
// edges, 32 pixels across and 1,170 down; and the page is then given level one again, whose first room works as it did.
// Nothing may be said on the console: a grid of the wrong size is a validation error there.
//
//   node tools/tall/liquid.mjs --gpu        on the machine's GPU, at four times speed
//   node tools/tall/liquid.mjs              on Chromium's CPU adapter
//   --speed N                               the game this many times as fast (the GPU only)
//   --shots dir                             a picture at each moment worth seeing, at 960x540
//   SLUICE_GL=1 ... --gpu                   on the WebGL2 liquid and its post pass (plans/webgl.md, src/postgl.js): all the checks. A page that
//                                           says it has no post pass (`sluice.posted` false) has the post pass's two checks left out, and it says so
//
// It is not in `npm run check`, which is Node only; `npm run full` runs it.
import '../steady.mjs';
import { mkdirSync } from 'node:fs';
import { openLab } from '../kinds/lab.js';
import { SPEED } from '../browser.mjs';
import { TALL, SIZE } from './level.js';

const arg = (name) => {
  const i = process.argv.indexOf(name);
  return i < 0 ? null : (process.argv[i + 1] ?? '');
};
const mode = process.argv.includes('--gpu') ? 'gpu' : 'soft';
const speed = mode === 'gpu' ? Number(arg('--speed') ?? SPEED) : 1;
const shots = arg('--shots');
if (shots) mkdirSync(shots, { recursive: true });
const TILE = 8;

let failed = 0;
const check = (name, ok, detail = '') => {
  if (!ok) failed++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail ? '   (' + detail + ')' : ''}`);
};

console.log(`-- one page, level one, the tall level and level one again, with the real liquid (${mode === 'gpu' ? `GPU, at ${speed} times speed` : 'CPU adapter'})`);
const t = await openLab({ levels: [{ from: 'tools/tall/level.js' }], level: 'one', mode, speed });
// A page that has no post pass (the page says so: `sluice.posted`) has nothing of it to ask, and its two checks are left out and said. The liquid
// on WebGL2 has one now (src/postgl.js), and these two checks hold it as they hold WebGPU's.
const postless = !(await t.read(() => sluice.posted));
if (postless) console.log(`the page says it has no post pass${t.gl ? ` (the liquid on WebGL2, ?${t.gl})` : ''}: its two checks are left out`);
const shoot = async (name) => shots && (await t.shot(`${shots}/${name}-${mode}.png`));
// The size the liquid holds, the picture's map and the camera's edges, as the page has them now.
const sizeNow = () => t.read(() => ({ ...__liquid.size, level: sluice.level.id, game: { gw: sluice.game.size.gw, gh: sluice.game.size.gh } }));
// Plays another level of the registry in the page, as choosing it on the title does: no reload, and the liquid, the picture and the camera as they were.
const use = async (id) => {
  await t.read((id) => sluice.use(id), id);
  await t.waitFor(() => sluice.game.time < 1, 2);
};

// Level one's first room, as tools/plays/one.mjs works it: into the first valve, which opens its tank over the bucket, which fills
// and hauls the gate open.
async function firstRoom(label) {
  const size = await sizeNow();
  check(`${label}: the liquid holds the grid of the level it is playing, ${size.game.gw} by ${size.game.gh} cells`, size.gw === size.game.gw && size.gh === size.game.gh && size.level === 'one' && size.gw === 720 && size.gh === 256, JSON.stringify(size));
  const valve = await t.read(() => {
    const v = sluice.game.byId.valve1;
    return { x: v.x, y: v.y };
  });
  await t.teleport(valve.x + 3, valve.y + 1);
  const opened = await t.waitFor(() => sluice.game.byId.valve1.open && sluice.game.byId.tank1.open, 2);
  const gate = await t.waitFor(() => sluice.game.byId.gate.open >= 1, 14);
  const bucket = await t.read(() => Math.round(sluice.sensors[sluice.game.byId.bucket.slot * 4]));
  check(`${label}: its first valve opens its tank, the bucket fills and the gate opens`, opened && gate, `bucket ${bucket}`);
  await shoot(`${label.replace(/ /g, '-')}-gate`);
}

await t.waitGame(1);
await firstRoom('level one');

// ---- The tall level -------------------------------------------------------------------------
await use('tall');
await t.waitGame(1);
{
  const size = await sizeNow();
  check('the page is playing the tall level, the liquid is made again for 256 by 720 cells, and the game agrees', size.level === 'tall' && size.gw === SIZE.gw && size.gh === SIZE.gh && size.game.gw === SIZE.gw && size.game.gh === SIZE.gh, JSON.stringify(size));
  const post = postless ? null : await t.read(async () => {
    const seen = await sluicePost.seeing();
    const wet = await sluicePost.wetness();
    return { cells: seen.length, grate: seen[172 * 4 * 256 + 5 * 4], floor: seen[174 * 4 * 256 + 5 * 4], wetCells: wet.cells };
  });
  if (!postless) check("the post pass's map of what lets light through is the tall level's: a grate where its drain is, row 172, and rock under it", post.cells === SIZE.gw * SIZE.gh && post.grate === 2 && post.floor === 0, JSON.stringify(post));
  await shoot('tall-start');
}

const well = TALL.well;
const inWell = (q) => q[0] >= well.x * TILE && q[0] < (well.x + well.w) * TILE && q[1] >= well.y * TILE && q[1] < (well.y + well.h) * TILE;
const reading = () => t.read(() => Math.round(sluice.sensors[sluice.game.byId.well.slot * 4]));
const lone = await t.census();
check('before it is opened, every particle is the tank\'s, in the tank, and the sensor at the foot reads none', lone.length > 3000 && lone.every((q) => q[4] > 0.5 && q[1] < 20 * TILE) && (await reading()) === 0, `${lone.length} particles; well ${await reading()}`);
const first = lone.length;

await t.read(() => (sluice.game.byId.tap.out = 1));
const arrived = await t.waitFor(() => sluice.sensors[sluice.game.byId.well.slot * 4] > 40, 20);
check('water let go at the top is counted by the sensor at the foot, a hundred and forty tiles down (below row 64, which the old grid never had)', arrived && TALL.well.y > 64, `well reads ${await reading()}`);
await shoot('tall-pouring');

// The sensor's reading against every particle in its box, and against a window of the density asked for there: three counts of one
// stream, a few steps apart, so each of the three is taken a few times and the middle of them is held to.
const count = (list) => list.filter((q) => q[4] > 0.5 && inWell(q)).length;
const samples = [];
const inBox = [];
const sensorSeen = [];
const windowSeen = [];
const windowOf = [];
for (let i = 0; i < 9; i++) {
  await t.waitGame(0.5);
  await t.read(([x, y]) => __liquid.look(x, y), [(well.x + well.w / 2) * TILE, (well.y + well.h / 2) * TILE]);
  await t.waitGame(0.3);
  const list = await t.census();
  const got = await t.read(() => ({ sensor: sluice.sensors[sluice.game.byId.well.slot * 4], window: sluice.window }));
  const n = count(list);
  if (n < 20) continue;
  samples.push(i);
  sensorSeen.push(got.sensor);
  inBox.push(n);
  const w = got.window;
  if (w) {
    let sum = 0;
    for (let cy = well.y * 4; cy < (well.y + well.h) * 4; cy++) for (let cx = well.x * 4; cx < (well.x + well.w) * 4; cx++) if (cx >= w.x0 && cx < w.x0 + w.w && cy >= w.y0 && cy < w.y0 + w.h) sum += w.cells[(cy - w.y0) * w.w + (cx - w.x0)];
    windowSeen.push(sum);
    windowOf.push(n);
  }
}
// The stream is not steady (the tank empties, and a reading is a few steps old), so the three are held to each other over the
// whole of the samples taken, not sample by sample.
const total = (a) => a.reduce((n, v) => n + v, 0);
check('the sensor at the foot agrees with the particles in its box, to a half, over the samples', samples.length >= 4 && Math.abs(total(sensorSeen) / total(inBox) - 1) < 0.5, `readings ${sensorSeen.map((r) => Math.round(r)).join(' ')} against particles ${inBox.join(' ')}`);
check('and so does the density window asked for at the foot, a hundred and forty tiles from where the water was let go', windowSeen.length >= 4 && Math.abs(total(windowSeen) / total(windowOf) - 1) < 0.5, `window ${windowSeen.map((r) => Math.round(r)).join(' ')} against particles ${windowOf.join(' ')}`);
{
  const w = await t.read(() => ({ x0: sluice.window.x0, y0: sluice.window.y0, w: sluice.window.w, h: sluice.window.h }));
  check('the window is inside the grid of 256 by 720 cells, and down at the foot', w.x0 >= 0 && w.x0 + w.w <= SIZE.gw && w.y0 >= 0 && w.y0 + w.h <= SIZE.gh && w.y0 > 64 * 4, JSON.stringify(w));
}

// Round again: what the drain swallows waits, and is laid in the tank's inlet again, as the same source's.
const waited = new Set();
const back = new Set();
let lost = 0;
for (let i = 0; i < 60 && back.size < 50; i++) {
  await t.waitGame(1);
  const list = await t.census();
  lost = list.filter((q) => Math.abs(q[4]) < 0.5).length;
  list.forEach((q, k) => {
    if (q[4] < -0.5) waited.add(k);
    else if (q[4] > 0.5 && waited.has(k)) back.add(k);
  });
}
const after = await t.census();
check('water that goes down the drain comes back to its tank, laid again, and goes round: some of it was waiting and is living again', waited.size > 100 && back.size > 50, `${waited.size} seen waiting, ${back.size} of them living again`);
check('and none is made, and none is lost for good but a film', after.length === first && lost <= first * 0.03, `${after.length} of ${first} particles, ${lost} gone`);
await shoot('tall-round');
if (!postless) {
  const wet = await t.read(() => sluicePost.wetness([0, 640, 256, 720]));
  const none = await t.read(() => sluicePost.wetness([0, 0, 256, 16]));
  check("the post pass's memory of wetness is the level's own: wet at the foot where the stream came down, and not at the top of the level where nothing was", wet.cells > 8 && wet.most > 0.5 && none.cells === 0, `${wet.cells} cells wet at the foot, the most ${wet.most.toFixed(2)}; ${none.cells} at the top`);
}

// The camera stops at the edges of the level: 512 pixels across against a view of 480, 1,440 down against 270.
{
  await t.teleport(500, TALL.exit.y * TILE);
  await t.waitGame(1.5);
  const foot = await t.read(() => sluice.camera.view());
  await t.teleport(20, 1300);
  await t.waitGame(1.5);
  const left = await t.read(() => sluice.camera.view());
  check('the camera stops 32 pixels across and 1,170 down: at the foot of the level, at either side, it never shows what is outside it', foot.x === 32 && foot.y === 1170 && left.x === 0 && left.y === 1170, `right ${JSON.stringify(foot)}, left ${JSON.stringify(left)}`);
  await t.teleport(300, 1100);
  await t.waitGame(1);
  await shoot('tall-foot');
}
check('no errors on the console while the tall level was played', t.errors.length === 0, [...new Set(t.errors)].slice(0, 3).join(' | '));

// ---- Level one again --------------------------------------------------------------------------
await use('one');
await t.waitGame(1);
await firstRoom('level one again');
check('no errors on the console at all', t.errors.length === 0, [...new Set(t.errors)].slice(0, 3).join(' | '));
await t.close();

console.log(failed ? `\n${failed} failed` : '\na level of another size holds, on the real liquid');
process.exit(failed ? 1 : 0);
