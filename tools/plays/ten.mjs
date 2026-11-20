// Level ten, Confluence, played through by tools/play.mjs on the real liquid: each of its rooms worked in order, each flown with the plays' pilot
// (tools/plays/pilot.js), and the water seen to do what each room teaches. Down the left of the level, across the foot, up the right.
//
//   1. dyes: the terrace and the hole down; the valve is walked into; with no block set the wheel that wants yellow is not turned and the water tank
//      stays shut (held); a block is set in the gap from inside it, the yellow runs the corridor over its weirs and falls through the wheel that wants
//      yellow, which opens the water, the two meet over the wheel that wants green, which winds the door in the pit's floor; the fountain across the
//      wall wakes with it
//   2. the needle: the valve is walked into; with no block the yellow fills the left pan and the door is shut (held); a block in the gap sends the
//      yellow along the tunnel to the right pan, the needle rises and the door in the landing's floor opens
//   3. the vine: the valve in the chute; the lever left alone (held), and the stream goes to the sprout; the lever thrown, the stream goes down the
//      pipe and across the wall to the vine's foot, which grows, and the door in the floor opens when it is full
//   4. the foot: the valve; no block (held); a block, the yellow through the wheel, the green in the well, the pump turned, the wheel in the gallery wound
//      and the door over the vine's top opened; the vine climbed
//   5. the sixth room: the stream along the floor to the second vine; with no block the scales are level (held); a block, the needle rises, the second
//      vine is climbed to the door and through it; aside, the chamber in the wall by the vine's top leaves
//   6. the fountain, and the exit
//
// It is a set-up and then beats, each begun at a stage of the level (tools/beats.js).
import { TILE } from '../../src/level.js';
import { T } from '../../src/tuning.js';
import { pilotFor } from './pilot.js';
import { AT, R } from '../../src/levels/ten.js';

// How long a room that wants more than one thing is held with one short, in seconds of the game: thirty in a play, and a hundred and eighty when a beat is
// begun alone to be held (`TEN_HOLD=180`; `TEN_HOLD_ONLY=1` ends the play there, with the hold's result as its status).
const HOLD = Number(process.env.TEN_HOLD ?? 30);
const ONLY = !!process.env.TEN_HOLD_ONLY;
const held = (ok, what) => {
  if (!ONLY) return;
  console.log(`HELD ${HOLD}s: ${ok ? 'nothing opened' : 'SOMETHING OPENED'}: ${what}`);
  process.exit(ok ? 0 : 1);
};

export function setup({ read, byId, waitGame }) {
  const steer = pilotFor({ read }, { paced: true });
  const f1 = (v) => v.toFixed(1);
  const px = (tile) => tile * TILE;
  const gem = (n) => byId[`gem${n}`];
  const planned = new Set(byId.blocks.plan.flat().map(([x, y]) => `${x},${y}`));
  const part = (id, pick) => read(([id, pick]) => new Function('p', `return ${pick};`)(sluice.game.byId[id]), [id, pick]);
  const where = () => read(() => { const p = sluice.game.player; return { x: Math.round(p.x + 5), feet: Math.round(p.y + 14), fuel: +p.fuel.toFixed(2), wet: +p.wet.toFixed(2), vy: Math.round(p.vy), on: p.onGround }; });
  const fly = async (points, limit = 12) => {
    const r = await steer.fly(points, limit);
    if (!r.ok) console.log(`  a flight ended: ${r.why} at point ${r.i} (${JSON.stringify(points[r.i])}), the player at ${Math.round(r.x)}, ${Math.round(r.feet)} after ${f1(r.t)}s; ${JSON.stringify(await where())}`);
    return r;
  };
  const walk = (x, most = 10) => steer.walkTo(x, most);
  const state = () =>
    read(() => {
      const b = sluice.game.byId.blocks;
      return { set: b.set.map((s) => `${s.tx},${s.ty}`), left: b.count - b.set.length, taken: sluice.log.filter((e) => e.type === 'blockTaken').length, no: sluice.log.filter((e) => e.type === 'blockNo').length };
    });
  const hover = (x, feet) =>
    `const cx = g.player.x + 5; const feet = g.player.y + 14; const want = Math.max(-85, Math.min(85, (${x} - cx) * 5)); const wantVy = Math.max(-115, Math.min(140, (feet - ${feet}) * -5)); return { right: g.player.vx < want - 6, left: g.player.vx > want + 6, jet: g.player.vy > wantVy && g.player.fuel > 0 };`;
  // A block set in the gap whose top-left tile is (tx, ty): the player brought by `via` to a place to stand on (with a full tank), up or down into the
  // gap, held there with the middle of the body at its middle, and `place` pressed on the first step it is there and still.
  const setBlock = async (tx, ty, via = [], out = null) => {
    const x = (tx + 1) * TILE;
    const mid = (ty + 1) * TILE;
    const feet = mid + T.playerH / 2;
    const before = await state();
    if (via.length) {
      await fly(via, 14);
      // On the ground a moment, for a full tank: the hover in the gap burns it.
      await waitGame(2.5);
    }
    const near = `Math.abs(g.player.x + 5 - ${x}) <= 2.5 && Math.abs(g.player.y + 7 - ${mid}) <= 2.5 && Math.abs(g.player.vy) < 25 && Math.abs(g.player.vx) < 25`;
    const press = await steer.press('place', near, 8, hover(x, feet));
    // Out of the gap sideways at a held height, over the rim of the pan under it, and not down into the pan, where the player's body keeps its leak
    // from running (and they swim, for the pan is full).
    if (out && press.met) {
      await steer.drive(
        `const px = g.player.x + 5, feet = g.player.y + 14;
        return { left: px > ${out.x} + 2, right: px < ${out.x} - 2, jet: feet > ${out.feet} || g.player.vy > 30 };`,
        `Math.abs(g.player.x + 5 - ${out.x}) <= 6`,
        8,
      );
    }
    const after = await state();
    if (!press.met) console.log(`  the press was not made: the player at ${JSON.stringify(await where())}, the gap's middle at ${x}, ${mid}`);
    return { press, before, after, here: `${tx},${ty}`, ok: after.set.includes(`${tx},${ty}`) && !before.set.includes(`${tx},${ty}`) };
  };
  // Lowered slowly into a gap with the middle of the body at its middle and the jet held against the fall, and `place` pressed on the step the middle of
  // the body is level with the gap's middle: a block is set in the gap (the plan's tile `[tx, ty]`). Then the player is flown out of the gap to `feet`
  // (the floor the shaft's door is on) and across to `exitX`, all in one task: left to fall, they would fly back up through the block and take it back.
  // Gives back what the task gave, and whether a block was set.
  const into = async (tx, ty, feet, exitX, most = 16) => {
    const cx = (tx + 1) * TILE;
    const cy = (ty + 1) * TILE;
    const body = `const px = g.player.x + 5, feet = g.player.y + 14;
      if (!arg.set) {
        if (Math.abs(px - ${cx}) <= 3 && Math.abs(g.player.y + 7 - ${cy}) <= 3) { arg.set = true; return { place: true, jet: true }; }
        return { left: px > ${cx + 1}, right: px < ${cx - 1}, jet: g.player.vy > 25 };
      }
      const up = feet <= ${feet + 3};
      const to = up ? ${exitX} : ${cx};
      return { left: px > to + 2, right: px < to - 2, jet: feet > ${feet} || (up && g.player.vy > 20) };`;
    const r = await steer.drive(body, `arg.set && Math.abs(g.player.x + 5 - ${exitX}) <= 6 && g.player.y + 14 <= ${feet + 4}`, most, { set: false });
    return { ...r, set: r.arg?.set };
  };
  const take = async (n, limit = 8, via = []) => {
    const g = gem(n);
    const r = await fly([...via, { x: g.x, feet: g.y + T.playerH / 2 + 2, tol: 5, pass: true }], limit);
    const taken = await read((id) => sluice.game.byId[id].taken, g.id);
    if (!taken) console.log(`  the gem ${g.id} was not taken: ${JSON.stringify(r)}`);
    return taken;
  };
  // What a part's sensor reads: how many particles, and how many of them are yellow and how many green (the rest are water).
  const liquid = (id, j = 0) =>
    read(
      async ([id, j]) => {
        const { TINT } = await import('/src/game.js');
        const k = sluice.game.byId[id].slot + j;
        return { n: Math.round(sluice.sensors[k * 4]), yellow: Math.round(sluice.sensors[TINT + k * 2]), green: Math.round(sluice.sensors[TINT + k * 2 + 1]) };
      },
      [id, j],
    );
  const vine = (id) =>
    read((id) => {
      const v = sluice.game.byId[id];
      let out = 0;
      while (out < v.leaves.length && v.leaves[out] !== null) out++;
      return { grown: +v.grown.toFixed(2), full: v.full, leaves: out, foot: Math.round(sluice.sensors[v.slot * 4]), out: +v.out.toFixed(2) };
    }, id);
  return { steer, f1, px, gem, planned, part, where, fly, walk, state, hover, setBlock, into, take, liquid, vine };
}

export async function opening({ read, waitGame, shot }) {
  console.log(`particles: ${await read(() => sluice.particles)}, post pass: ${await read(() => sluice.posted)}`);
  await waitGame(1);
  await shot('0-start');
}

const wherePlanned = (check, name, r, planned) => check(name, r.ok && planned.has(r.here), `set ${r.here}; in hand ${r.after.left}; the list ${r.after.set.join(' ')}; the press ${JSON.stringify({ met: r.press.met, t: r.press.t })}`);

export const beats = [
  {
    stage: 'start',
    async run({ read, waitFor, waitGame, check, shot, byId, f1, px, part, where, fly, walk, take, into, planned, state, liquid }) {
      // The terrace, in the sun: the fountain is not running, and the first room's tanks are shut.
      const before = await read(() => ({ fountain: sluice.game.byId.fountain.on, tankY: sluice.game.byId.tankY1.open, tankW: sluice.game.byId.tankW1.open, door: sluice.game.byId.door1.open }));
      check('the first room: both tanks shut, the door in the pit shut, the fountain across the wall not running', !before.fountain && !before.tankY && !before.tankW && before.door === 0, JSON.stringify(before));
      check('the gems on the terrace are flown to', (await take(1, 6)) && (await take(2, 8)));
      // The hole at the east end of the terrace, and down it to the corridor.
      const fell = await fly([{ x: px(3) + 4, feet: px(R.r1 - 3), drop: true }, { x: px(3) + 4, land: true }], 12);
      check('the hole in the terrace drops the player into the first corridor', fell.ok && fell.feet > px(R.r1 - 2), `at ${Math.round(fell.x)}, ${Math.round(fell.feet)}`);
      await shot('1-corridor');
      // The gems first, while the corridor is dry: the one between the weirs, and the one in the pit, then back along the corridor to the hatch.
      check('the gem between the weirs is taken', await take(3, 12, [{ x: px(14), feet: px(R.r1) - 14, tol: 5, pass: true }]));
      await fly([{ x: px(18), land: true }], 8);
      check('the gem in the pit is taken', await take(4, 14, [{ x: px(21), feet: px(R.r1) - 14, tol: 5, pass: true }, { x: px(25), feet: px(R.r1) + 4, tol: 6, pass: true }]));
      await fly([{ x: px(24), land: true }], 8);
      await fly([{ x: px(22.5), feet: px(R.r1) - 14, tol: 5, pass: true }, { x: px(18), land: true }], 14);
      await fly([{ x: px(13.5), feet: px(R.r1) - 8, tol: 4, pass: true }, { x: px(13.5), land: true, tol: 3 }], 10);
      await fly([{ x: px(10.5), feet: px(R.r1) - 8, tol: 5, pass: true }, { x: px(6), land: true }], 12);
      const valve = await walk(byId.valve1.x + 12, 8);
      check('the valve is walked into and the yellow tank opens', valve.met && (await part('valve1', 'p.open')) && (await part('tankY1', 'p.open')), `${f1(valve.t)}s`);
      const t0 = await read(() => sluice.game.time);
      // With no block the yellow is lost through the gap: nothing turns, and the water tank stays shut.
      await waitGame(HOLD);
      const dry = await read(() => {
        const g = sluice.game;
        return { yellow: g.byId.wheelY1.progress, water: g.byId.tankW1.open, wheel: g.byId.wheel1.progress, door: g.byId.door1.open, fountain: g.byId.fountain.on };
      });
      held(dry.yellow < 0.02 && !dry.water && dry.wheel === 0 && dry.door === 0 && !dry.fountain, JSON.stringify(dry));
      check(`with no block set the yellow is lost through the gap: neither wheel is turned, the water tank is shut, the door is shut and the fountain sleeps for ${HOLD} seconds`, dry.yellow < 0.02 && !dry.water && dry.wheel === 0 && dry.door === 0 && !dry.fountain, `after ${f1((await read(() => sluice.game.time)) - t0)}s: ${JSON.stringify(dry)}`);
      await shot('1-lost');
      // The block, from inside the gap, through the hatch in the shaft's west wall, and out of it by the west again: the yellow runs east, away from
      // the player, and the door they wait on is at their feet.
      const g = byId.blocks.plan[0][0];
      const set = await into(g[0], g[1], px(R.r1) - 2, px(AT.gap1.x - 3) + 4, 18);
      check('a block is set in the gap from inside it, and the plan names that place', set.set && (await state()).set.includes(`${g[0]},${g[1]}`) && planned.has(`${g[0]},${g[1]}`), `${JSON.stringify((await state()).set)}`);
      const tSet = await read(() => sluice.game.time);
      await shot('1-set');
      await fly([{ x: px(3), land: true }], 10);
      const yw = await waitFor(() => sluice.game.byId.wheelY1.progress >= 1, 40);
      check('with the block the yellow runs the corridor over its weirs and falls through the wheel that wants yellow, which opens the water tank', yw && (await part('tankW1', 'p.open')), `${f1((await read(() => sluice.game.time)) - tSet)}s after the block`);
      const wound = await waitFor(() => sluice.game.byId.wheel1.progress >= 1, 45);
      const mix = await liquid('wheel1');
      check('and the two streams meet over the wheel that wants green, which turns on the green and winds', wound, `${f1((await read(() => sluice.game.time)) - tSet)}s after the block; ${mix.n} in the zone, ${mix.yellow} yellow, ${mix.green} green`);
      const door = await waitFor(() => sluice.game.byId.door1.open >= 1, 20);
      check('the door in the floor under the player is wound open and the fountain across the wall wakes with it', door && (await part('fountain', 'p.on')), `door ${await part('door1', 'p.open')}`);
      await shot('1-door');
    },
  },
  {
    stage: 'the first door open',
    async run({ read, waitFor, waitGame, check, shot, byId, f1, px, part, where, fly, walk, take, setBlock, planned, state, liquid }) {
      // The second room. Down the door in the first room's floor to the nook at the west of the second.
      const fell = await fly([{ x: px(3), feet: px(R.r2 - 20), drop: true }, { x: px(3.5), land: true }], 14);
      check('the door in the first corridor lets the player fall to the nook in the second room', fell.ok && fell.feet > px(R.r2 - 2), `at ${Math.round(fell.x)}, ${Math.round(fell.feet)}`);
      await shot('2-landing');
      const before = await read(() => ({ y: sluice.game.byId.tankY2.open, w: sluice.game.byId.tankW2.open, door: sluice.game.byId.door2.open, tilt: sluice.game.byId.scales2.tilt }));
      check('the second room: both tanks shut, the pans level and the door in the floor shut', !before.y && !before.w && before.door > 0.4 && before.door < 0.6 && before.tilt === 0.5, JSON.stringify(before));
      const valve = await walk(byId.valve2.x + 8, 8);
      check('the valve is walked into, and both tanks open', valve.met && (await part('valve2', 'p.open')) && (await part('tankY2', 'p.open')) && (await part('tankW2', 'p.open')), `${f1(valve.t)}s`);
      const t0 = await read(() => sluice.game.time);
      await waitGame(14);
      const left = await liquid('scales2', 0);
      const right = await liquid('scales2', 1);
      const door = await part('door2', 'p.open');
      check('the yellow fills the left pan and the water the right: the pans are level and the door is half shut', left.yellow > 200 && left.green < 80 && right.green < 40 && door > 0.4 && door < 0.7, `left ${left.n} (${left.yellow} yellow, ${left.green} green), right ${right.n} (${right.green} green), door ${door.toFixed(2)}`);
      await shot('2-level');
      // The block short: held, and the door stays shut and the left pan yellow.
      await waitGame(Math.max(0, HOLD - 14));
      const door2 = await part('door2', 'p.open');
      const r2 = await liquid('scales2', 1);
      const l2 = await liquid('scales2', 0);
      held(door2 < 0.7 && l2.yellow > 150 && l2.green < 40 && (HOLD > 60 || r2.green < 40), `door ${door2.toFixed(2)}; left ${l2.n} (${l2.yellow} yellow, ${l2.green} green), right ${r2.n} (${r2.green} green)`);
      check(`with no block set the door is shut for ${HOLD} seconds, and the left pan keeps its yellow${HOLD > 60 ? '' : ' and the right pan has none of it'}`, door2 < 0.7 && l2.yellow > 150 && l2.green < 40 && (HOLD > 60 || r2.green < 40), `the door ${door2.toFixed(2)}; left ${l2.n} (${l2.yellow} yellow, ${l2.green} green), right ${r2.n} (${r2.green} green) after ${f1((await read(() => sluice.game.time)) - t0)}s`);
      // The block, from a hover in the gap over the left pan, reached from the west wall of the pan, close to the nook.
      const g = byId.blocks.plan[1][0];
      const a = await setBlock(g[0], g[1], [{ x: px(8), feet: px(R.r2 - 10) }, { x: px(10) + 4, feet: px(R.r2 - 9), tol: 3, pass: true }, { x: px(10) + 4, land: true, tol: 3 }], { x: px(8), feet: px(R.r2 - 9) - 6 });
      wherePlanned(check, 'a block is set in the gap over the left pan', a, planned);
      await fly([{ x: px(8), land: true }], 14);
      const t1 = await read(() => sluice.game.time);
      const opened = await waitFor(() => sluice.game.byId.door2.open >= 0.94, 45);
      await waitFor(async () => { const { TINT } = await import('/src/game.js'); const s = sluice.game.byId.scales2; return sluice.sensors[TINT + (s.slot + 1) * 2 + 1] > 150; }, 20);
      const t2 = await read(() => sluice.game.time);
      const rg = await liquid('scales2', 1);
      check('the yellow is carried into the right pan, which turns green, and the door in the floor opens', opened && rg.green > 150, `${f1(t2 - t1)}s after the block; the right pan ${rg.n} (${rg.yellow} yellow, ${rg.green} green); the needle ${JSON.stringify(await read(() => { const q = sluice.game.byId.scales2; return { tilt: +q.tilt.toFixed(2), dy: q.dy, weight: q.weight.map(Math.round), door: +sluice.game.byId.door2.open.toFixed(2) }; }))}`);
      await shot('2-open');
      // The gem at the east is flown to while the needle comes up, and back to the nook for the door.
      await shot('2-open');
      check('the gems at the west are taken', (await take(5, 10)) && (await take(7, 10)));
      await fly([{ x: px(8), land: true }], 10);
      await walk(px(26), 30);
      check('and the one at the east', await take(6, 12));
      await fly([{ x: px(26), land: true }], 8);
      await walk(px(3.5), 40);
    },
  },
];
