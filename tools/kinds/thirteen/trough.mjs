// What level thirteen's third room was drawn to, measured on the real liquid in the level's own trough (its tank over the near end, a sill a tile high, the
// plate, a grate wall, a gap two tiles wide behind it, a hatch for a wall): the crate's three questions, ten starts each, and the depth of the flood.
//
//   node tools/kinds/thirteen/trough.mjs --gpu [--starts 10] [--only open|flood|shove]
//
//   open    the valve opened and the gap left open (the block short): the trough stays shallow, and the crate stays on its side of the sill for 90 s
//   flood   the block set in the gap, the trough floods and the crate floats over the sill; then the block taken back, the trough drains and the crate is left on the
//           plate with the plate down and the board open (the level's `door3`): ten starts
//   shove   the crate on the plate, shoved off it from the sill's side by the player walking into it (the grate wall stops it at the plate's far end:
//           the player cannot, and the crate stays held), and a crate against the hatch shoved back from the closet's side
//
// A block is set and taken back here by the part's own list, as the block part does it (`set`), since the player's flight to it is the play's. It is not in
// `npm run check`, which is Node only.
import '../../steady.mjs';
import { openLab } from '../lab.js';
import { AT } from '../../../src/levels/thirteen.js';

const arg = (name) => {
  const i = process.argv.indexOf(name);
  return i < 0 ? null : (process.argv[i + 1] ?? '');
};
const mode = process.argv.includes('--gpu') ? 'gpu' : 'soft';
const starts = Number(arg('--starts') ?? 10);
const only = arg('--only');
// `--warm 30`: the valve stands open this many seconds before the block is set, as in the play, where the water is already going round and the tank is not full.
const warm = Number(arg('--warm') ?? 0);
const TILE = 8;
const F = AT.F3 * TILE;
const PLATE = { x0: AT.plate3.x * TILE, x1: (AT.plate3.x + AT.plate3.w) * TILE };
// The sill's near face, the crate having crossed once its far edge is past it (the room is the hatch's mirror: the crate goes west).
const SILL = AT.sill3.x * TILE;
const f1 = (v) => v.toFixed(1);

let failed = 0;
const check = (name, ok, detail = '') => {
  if (!ok) failed++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail ? '   (' + detail + ')' : ''}`);
};

// What the page's frames saw of the crate, the plate and the board, noted every frame the game's clock moves.
const NOTE = (g) => {
  const c = g.byId.crate3;
  const p = g.byId.plate3;
  return [c.x, c.y, c.afloat, p.out, p.down, g.byId.door3.open];
};
const NOTE_TEXT = String(NOTE);
const onPlate = ([x]) => x + 12 > PLATE.x0 && x < PLATE.x1;
const pressed = (n) => n[3] === 1 && n[4] && onPlate(n);

// `--over '{"tank3": {...}}'` puts other numbers than the level's in place of its `AT` entries.
const over = arg('--over') ? JSON.parse(arg('--over')) : undefined;
async function begin(query = '') {
  const t = await openLab({ levels: [{ from: 'tools/kinds/thirteen/lab.js', name: 'lab', args: over }], level: 'thirteen-lab', mode, query, speed: 4 });
  // The player out of the way, in the first room's chamber.
  await t.read(() => {
    sluice.teleport(300, 300);
  });
  t.set = (on) =>
    t.read(([on, gx, gy]) => {
      const b = sluice.game.byId.blocks;
      b.set.length = 0;
      if (on) b.set.push({ tx: gx, ty: gy, at: 0, armed: true });
    }, [on, AT.gap3.x, AT.gap3.t + 6]);
  t.valve = () =>
    t.read(() => {
      const v = sluice.game.byId.valve3;
      v.open = true;
      v.out = 1;
    });
  // The surface of the water over the trough, between two tiles: the 5th percentile of the height of the particles under the tank's floor.
  t.surface = async (a = AT.grate3.x + 1, b = 43) => {
    const all = await t.census();
    const ys = all.filter((p) => p[4] > 0.5 && p[1] > 79 * TILE && p[1] < F && p[0] > a * TILE && p[0] < b * TILE).map((p) => p[1]).sort((x, y) => x - y);
    return { n: ys.length, depth: ys.length ? (F - ys[Math.floor(ys.length * 0.05)]) / TILE : 0 };
  };
  t.crate = () => t.read((text) => new Function('g', `return (${text})(g);`)(sluice.game), NOTE_TEXT);
  return t;
}

async function open() {
  console.log(`-- the gap left open, the valve open: ${starts} start(s) of 90 s (${mode})`);
  for (let k = 0; k < starts; k++) {
    const t = await begin();
    await t.valve();
    await t.record(NOTE_TEXT);
    const depths = [];
    // The first twelve seconds each second: the whole tank comes down at once, and the crate may cross on that alone.
    const first = [];
    for (let i = 0; i < 12; i++) {
      await t.waitGame(1);
      first.push((await t.surface()).depth);
    }
    for (let i = 0; i < 9; i++) {
      await t.waitGame(10);
      depths.push((await t.surface()).depth);
    }
    console.log(`   the first twelve seconds, each second: ${first.map(f1).join(' ')}`);
    const notes = await t.stop();
    const xs = notes.map(([, n]) => n[0]);
    const door = notes.map(([, n]) => n[5]);
    const crossed = Math.min(...xs) + 12 <= SILL;
    const all = await t.census();
    const w = all.filter((p) => Math.abs(p[4]) < 0.5).length;
    console.log(`   at the end: ${all.filter((p) => p[4] > 0.5).length} alive, ${all.filter((p) => p[4] < -0.5).length} waiting to come back, ${all.filter((p) => p[4] > 0.5 && p[1] > 79 * TILE && p[0] > AT.grate3.x * TILE && p[0] < 49 * TILE).length} in the trough, ${all.filter((p) => p[4] > 0.5 && p[1] < 79 * TILE).length} up in the tank`);
    check(`start ${k + 1}: it stays shallow and the crate stays on its side of the sill with the door shut`, !crossed && Math.max(...door) === 0, `depth ${depths.map(f1).join(' ')} tiles; the crate between x ${f1(Math.min(...xs))} and ${f1(Math.max(...xs))}, the sill's far side at ${SILL}; door ${Math.max(...door)}; water gone ${w}; errors ${t.errors.length}`);
    await t.close();
  }
}

async function flood() {
  console.log(`-- the block set, the trough floods, the block taken back: ${starts} start(s) (${mode})`);
  const ends = [];
  for (let k = 0; k < starts; k++) {
    const t = await begin();
    await t.valve();
    if (warm) await t.waitGame(warm);
    await t.set(true);
    await t.record(NOTE_TEXT);
    const depths = [];
    let crossedAt = null;
    const t0 = await t.gameTime();
    for (let i = 0; i < 12; i++) {
      await t.waitGame(5);
      const [x] = await t.crate();
      if (crossedAt === null && x + 12 <= SILL) crossedAt = (await t.gameTime()) - t0;
      depths.push((await t.surface()).depth);
    }
    if (k === 0) await t.shot?.(`tmp/look/thirteen-trough-flooded.png`);
    await t.set(false);
    await t.waitGame(30);
    const notes = await t.stop();
    const end = notes.at(-1)[1];
    const crossed = Math.min(...notes.map(([, n]) => n[0])) + 12 <= SILL;
    const gone = (await t.census()).filter((p) => Math.abs(p[4]) < 0.5).length;
    if (k === 0) console.log(`   the first start's end: ${JSON.stringify(end)}`);
    ends.push({ end, crossed, crossedAt, depths, ok: crossed && pressed(end) && end[5] === 1 && gone === 0, gone, errors: t.errors.length });
    await t.close();
  }
  const good = ends.filter((e) => e.ok).length;
  check(
    `a crate floated over the sill by the flooded trough is left on the plate when the block is taken back: ${starts} starts in ${starts}, the plate down, the board open, no water lost`,
    good === starts && ends.every((e) => !e.errors),
    `${good} of ${starts}; ended at x ${ends.map((e) => f1(e.end[0])).join(', ')} (plate ${PLATE.x0} to ${PLATE.x1}); crossed the sill after ${ends.map((e) => (e.crossedAt === null ? 'never' : f1(e.crossedAt))).join(', ')} s; depth at 60 s ${ends.map((e) => f1(e.depths.at(-1))).join(', ')} tiles; the plate ${ends.map((e) => e.end[3]).join(',')}; water gone ${ends.map((e) => e.gone).join(',')}`,
  );
  console.log(`   depths of the first start every 5 s: ${ends[0].depths.map(f1).join(' ')}`);
}

async function shove() {
  console.log(`-- the crate on the plate, and against the hatch (${mode})`);
  {
    // On the plate, flush against the grate wall: stays for 60 s with the valve open and the gap open, whatever the stream does.
    const t = await begin(`crateon=${PLATE.x0 + 4}`);
    await t.read((x) => {
      const c = sluice.game.byId.crate3;
      c.x = x;
    }, PLATE.x0 + 4);
    await t.valve();
    await t.waitGame(2);
    await t.record(NOTE_TEXT);
    await t.waitGame(60);
    const notes = await t.stop();
    const held = notes.filter(([, n]) => pressed(n)).length;
    check('a crate on the plate stays there for 60 s with the stream running and the gap open: the plate down in every frame', held === notes.length && notes.length > 100, `${held} of ${notes.length} frames`);
    await t.close();
  }
}

if (!only || only === 'open') await open();
if (!only || only === 'flood') await flood();
if (!only || only === 'shove') await shove();
console.log(failed ? `\n${failed} failed` : '\nthe third room holds, on the real liquid');
process.exit(failed ? 1 : 0);
