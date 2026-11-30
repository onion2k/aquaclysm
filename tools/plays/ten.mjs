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
import { TILE, buildLevel } from '../../src/level.js';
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
  // A vine climbed leaf by leaf: from the floor at its foot, a burn up to the highest leaf out (no more than seventeen over the one stood on, which a
  // tank carries) and a landing on it, and again, waiting for leaves when there are none above, until the top leaf is stood on. A leaf waits for a body
  // in its way, so the top of what is grown is not stood on while it grows: the one stood on is two under the top. Then a walk on to `offX`.
  const climb = async (id, offX, most = 120, upTo = null) => {
    const v = byId[id];
    const stop = upTo ?? v.height;
    const side = v.lean === 'left' ? -1 : 1;
    // The middle of the body over the leaf, as near the shaft's wall as a body ten pixels wide can be (the shaft is three tiles, 24 pixels).
    const cx = side > 0 ? (v.x + 2) * TILE - 7 : (v.x - 1) * TILE + 7;
    const floor = (v.y + 1) * TILE;
    const t0 = await read(() => sluice.game.time);
    const landed = [];
    let failed = null;
    for (;;) {
      const now = await read(() => sluice.game.time);
      if (now - t0 > most) {
        failed = 'out of time';
        break;
      }
      const st = await read(
        ([id, floor]) => {
          const g = sluice.game;
          const q = g.byId[id];
          let out = 0;
          while (out < q.leaves.length && q.leaves[out] !== null) out++;
          return { out, k: Math.round((floor - (g.player.y + 14)) / 8), on: g.player.onGround, x: g.player.x + 5 };
        },
        [id, floor],
      );
      if (st.k >= stop && st.on) break;
      const frontier = st.out >= v.height ? v.height : st.out - 2;
      const target = Math.min(frontier, st.k + 17, stop);
      if (target <= st.k) {
        await waitGame(0.4);
        continue;
      }
      const top = floor - target * TILE;
      if (st.k === 0 && Math.abs(st.x - cx) > 3) await walk(cx, 8);
      const r = await steer.fly([{ x: cx, feet: top - 6, tol: 2 }, { x: cx, land: true, tol: 2 }], 12);
      if (!r.ok) {
        failed = `a flight to leaf ${target} ended: ${r.why} at ${f1(r.x)},${f1(r.feet)}`;
        break;
      }
      landed.push(target);
    }
    if (!failed && offX !== null) await walk(offX, 8);
    return { took: (await read(() => sluice.game.time)) - t0, landed, failed };
  };
  // Held at a height and carried to `x`, as a hover in a gap is: where a passage is two tiles over a hole and a body is fourteen pixels in sixteen.
  const lane = (x, feet, most = 8) => steer.drive(hover(x, feet), `Math.abs(g.player.x + 5 - ${x}) <= 4`, most);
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
  // How many particles lie in a box of tiles, the far edges in it: counted from every particle, read off the GPU.
  const lying = (x0, y0, x1, y1) =>
    read(
      async ([x0, y0, x1, y1]) => {
        const w = await sluice.water();
        const b = Uint8Array.from(atob(w.cells), (c) => c.charCodeAt(0));
        let n = 0;
        for (let cy = y0 * 4; cy < (y1 + 1) * 4; cy++) for (let cx = x0 * 4; cx < (x1 + 1) * 4; cx++) n += b[cy * w.w + cx];
        return n;
      },
      [x0, y0, x1, y1],
    );
  return { steer, f1, px, gem, planned, part, where, fly, walk, state, hover, lane, setBlock, into, climb, take, liquid, vine, lying };
}

export async function opening({ read, waitGame, shot }) {
  console.log(`particles: ${await read(() => sluice.particles)}, post pass: ${await read(() => sluice.posted)}`);
  await waitGame(1);
  await shot('0-start');
}

const wherePlanned = (check, name, r, planned) => check(name, r.ok && planned.has(r.here), `set ${r.here}; in hand ${r.after.left}; the list ${r.after.set.join(' ')}; the press ${JSON.stringify({ met: r.press.met, t: r.press.t })}`);

// Where the water of the level is counted (tools/water.mjs), in tiles, read off the level's own parts and rows: a box for each tank, wheel, well and pair of scales, the two tall vines' shafts and the fountain's, then the rooms of the left (a band down x 0 to 33), of the right (x 34 to 63, down to the gallery) and the foot across the whole level.
// The small boxes come first and the bands after them, since the first box named has a particle that lies in two; the bands run the level's whole height without a gap, so a
// room's row is what lies in that room outside its vessels and shafts, and "elsewhere" is nothing that is in the level at all. tools/water/check.mjs holds the boxes
// to the level (inside it, one name each, every source's water laid in one).
const rmLevel = buildLevel('ten');
const rmPart = (id) => rmLevel.parts.find((p) => p.id === id);
const rmAround = (id, name = id) => {
  const t = rmPart(id);
  return { name, x: t.x - 1, y: t.y - 1, w: t.w + 2, h: t.h + 2 };
};
const rmZone = (id, name = id) => {
  const z = rmPart(id).zone;
  return { name, x: z.x, y: z.y, w: z.w, h: z.h };
};
const rmPans = (id) => {
  const s = rmPart(id);
  const outer = s.pan.w + 2;
  return [
    ['left', s.x - s.arm],
    ['right', s.x + s.arm],
  ].map(([side, c]) => ({ name: `${id} ${side} pan`, x: c - Math.floor(outer / 2), y: s.y + 3 - s.travel, w: outer, h: s.pan.h + 1 + 2 * s.travel }));
};
const rmShaft = (id, name = id) => {
  const v = rmPart(id);
  return { name, x: v.x - 1, y: v.y - v.height, w: 3, h: v.height + 2 };
};
export const rooms = [
  ...['tankY1', 'tankW1', 'tankY2', 'tankW2', 'tank3', 'tankYF', 'tankWF', 'tankA6', 'tankB6'].map((id) => rmAround(id)),
  rmZone('wheelY1'),
  rmZone('wheel1'),
  rmZone('wheelYF'),
  rmZone('wheel5'),
  { name: 'well pit', x: 27, y: 118, w: 12, h: 6 },
  ...['scales2', 'scales6'].flatMap(rmPans),
  rmShaft('vine5', 'shaft of vine5'),
  rmShaft('vine6', 'shaft of vine6'),
  { name: 'fountain shaft', x: 34, y: 14, w: 28, h: 31 },
  { name: 'terrace', x: 0, y: 0, w: 34, h: 17 },
  { name: 'room 1', x: 0, y: 17, w: 34, h: 24 },
  { name: 'room 2', x: 0, y: 41, w: 34, h: 27 },
  { name: 'room 3', x: 0, y: 68, w: 34, h: 24 },
  { name: 'exit ledge', x: 34, y: 0, w: 30, h: 14 },
  { name: 'room 6', x: 34, y: 45, w: 30, h: 35 },
  { name: 'gallery', x: 34, y: 80, w: 30, h: 12 },
  { name: 'foot', x: 0, y: 92, w: 64, h: 88 },
];

export const beats = [
  {
    stage: 'start',
    async run({ read, waitFor, waitGame, check, shot, byId, f1, px, part, where, fly, walk, take, into, lane, planned, state, liquid }) {
      // The terrace, in the sun: the fountain is not running, and the first room's tanks are shut.
      const before = await read(() => ({ fountain: sluice.game.byId.fountain.on, tankY: sluice.game.byId.tankY1.open, tankW: sluice.game.byId.tankW1.open, door: sluice.game.byId.door1.open }));
      check('the first room: both tanks shut, the door in the pit shut, the fountain across the wall not running', !before.fountain && !before.tankY && !before.tankW && before.door === 0, JSON.stringify(before));
      check('the gems on the terrace are flown to', (await take(1, 6)) && (await take(2, 8)));
      // The hole at the east end of the terrace, and down it to the corridor.
      const fell = await fly([{ x: px(3) + 4, feet: px(R.r1 - 3), drop: true }, { x: px(3) + 4, land: true }], 12);
      check('the hole in the terrace drops the player into the first corridor', fell.ok && fell.feet > px(R.r1 - 2), `at ${Math.round(fell.x)}, ${Math.round(fell.feet)}`);
      await shot('1-corridor');
      await waitGame(2.5);
      // The gems at the west, while the corridor is dry: the one in the shaft over the landing, and the one by the valve.
      check('the gems at the west of the corridor are taken', (await take(3, 10)) && (await take(4, 10)));
      await fly([{ x: px(5), land: true }], 8);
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
      // The water tank is listed before the wheel that opens it, so it opens the step after the wheel is wound: the wait is for the tank itself. Waited
      // for the wheel and then asked of the tank, the play fell between the two steps on the CPU adapter, where a frame may have no step in it (the wheel
      // wound and the tank shut 2.5 s after the block, 2026-11-21).
      const yw = await waitFor(() => sluice.game.byId.wheelY1.progress >= 1 && sluice.game.byId.tankW1.open, 40);
      check('with the block the yellow runs the corridor over its weirs and falls through the wheel that wants yellow, which opens the water tank', yw, `${f1((await read(() => sluice.game.time)) - tSet)}s after the block`);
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
  {
    stage: 'the second door open',
    async run({ read, waitFor, waitGame, check, shot, byId, f1, px, part, where, fly, walk, take, vine }) {
      // The third room. Down the door in the second room's nook, past the valve in the chute, to the nook at the west of the third.
      const fell = await fly([{ x: px(3), feet: px(R.r3 - 12), drop: true }, { x: px(3.5), land: true }], 14);
      check('the door in the second room lets the player fall past the valve to the nook in the third room', fell.ok && fell.feet > px(R.r3 - 2), `at ${Math.round(fell.x)}, ${Math.round(fell.feet)}`);
      check('and the valve in the chute is flown into on the way: the third room tank and the sixth room tanks are open', (await part('valve3', 'p.open')) && (await part('tank3', 'p.open')) && (await part('tankA6', 'p.open')) && (await part('tankB6', 'p.open')));
      await shot('3-landing');
      const before = await read(() => ({ lever: sluice.game.byId.lever3.on, flap: sluice.game.byId.flap3.at, door: sluice.game.byId.door3.open, vine: sluice.game.byId.vine5.grown }));
      check('the third room: the lever off, the flap at its first place, the vine a shoot, the door in the floor shut', !before.lever && before.flap === 0 && before.vine === 0 && before.door === 0, JSON.stringify(before));
      // The stream falls on the flap and runs left, to the sprout and the drain: the lever is left alone, and for a while nothing grows.
      const t0 = await read(() => sluice.game.time);
      await waitGame(HOLD);
      const dry = await vine('vine5');
      const door0 = await part('door3', 'p.open');
      held(dry.grown === 0 && dry.foot < 3 && door0 === 0, JSON.stringify({ dry, door0 }));
      check(`with the lever left alone the stream goes to the sprout and the drain: the vine across the wall drinks none of it in ${HOLD} seconds, and the door is shut`, dry.grown === 0 && dry.foot < 3 && door0 === 0, `${dry.grown} tiles, the foot reads ${dry.foot}, ${f1((await read(() => sluice.game.time)) - t0)}s`);
      await shot('3-left');
      // The lever, walked into from the west along the floor (through the hatch under the pillar and over the pipe's mouth).
      const lever = await walk(px(AT.lever3.x) + 8, 20);
      check('the lever is walked into and thrown', lever.met && (await part('lever3', 'p.on')) && (await part('flap3', 'p.at')) > 0, `${f1(lever.t)}s`);
      const t1 = await read(() => sluice.game.time);
      const sip = await waitFor(() => sluice.game.byId.vine5.grown > 0.5, 25);
      check('the flap swings and the stream goes down the pipe, across the wall, to the vine at the foot of the level, which begins to grow', sip, `${f1((await read(() => sluice.game.time)) - t1)}s after the lever`);
      check('the gems in the room are taken while it grows', (await take(9, 10)) && (await take(10, 10)));
      await fly([{ x: px(27), land: true }], 10);
      const full = await waitFor(() => sluice.game.byId.vine5.full, 60);
      check('the vine grows to its full height', full, `${f1((await read(() => sluice.game.time)) - t1)}s after the lever: ${JSON.stringify(await vine('vine5'))}`);
      const open = await waitFor(() => sluice.game.byId.door3.open >= 0.94, 10);
      check('and the door in the floor of the nook is wound out as it grows', open, `door ${await part('door3', 'p.open')}`);
      await shot('3-grown');
      // The gem in the nook, and back along the floor to the door: the way west is through the lever, which is thrown back as a player who walks
      // home through it throws it. The vine keeps what it grew and the door stays open; the stream goes left again, to the sprout and the drain, and
      // what runs on over the drain falls down the open door to the foot (where the west end is drained for it: the foot's beat holds that).
      await walk(px(8), 30);
      const back = await read(() => ({ lever: sluice.game.byId.lever3.on, vine: sluice.game.byId.vine5.full, door: sluice.game.byId.door3.open }));
      check('walked back through, the lever is thrown off again, and the vine and the door it opened stay as they were', !back.lever && back.vine && back.door >= 0.94, JSON.stringify(back));
      check('the gem by the nook is taken', await take(8, 10));
      await fly([{ x: px(3.5), land: true }], 10);
    },
  },
  {
    stage: 'the third door open',
    async run({ read, waitFor, waitGame, check, shot, byId, f1, px, part, where, fly, walk, take, into, climb, planned, state, liquid, vine, lying }) {
      // The foot. Down the door in the third room's nook, and the chute to the corridor's west end.
      const fell = await fly([{ x: px(3), feet: px(R.foot - 12), drop: true }, { x: px(3.5), land: true }], 16);
      check('the door in the third room lets the player fall to the west end of the foot', fell.ok && fell.feet > px(R.foot - 2), `at ${Math.round(fell.x)}, ${Math.round(fell.feet)}`);
      await shot('4-landing');
      const before = await read(() => {
        const b = sluice.game.byId;
        return { yellow: b.tankYF.open, water: b.tankWF.open, wheelY: b.wheelYF.progress, well: b.well.out, pump: b.pump.out, wheel5: b.wheel5.progress, door6: b.door6.open, vine: b.vine5.full };
      });
      check('the foot: both tanks shut, nothing turned, the door over the vine shut, and the vine across the wall full', !before.yellow && !before.water && before.wheelY === 0 && before.well === 0 && before.wheel5 === 0 && before.door6 === 0 && before.vine, JSON.stringify(before));
      check('the gem in the corridor is taken', await take(11, 8));
      await fly([{ x: px(6), land: true }], 8);
      const valve = await walk(byId.valveF.x * 0 + px(AT.valveF.x) + 12, 8);
      check('the valve is walked into and the yellow tank opens', valve.met && (await part('valveF', 'p.open')) && (await part('tankYF', 'p.open')), `${f1(valve.t)}s`);
      const t0 = await read(() => sluice.game.time);
      // With no block the yellow is lost through the gap: nothing turns, the water tank is shut, and the well, the pump and the wheel over the vine are still.
      await waitGame(HOLD);
      const dry = await read(() => {
        const b = sluice.game.byId;
        return { wheelY: b.wheelYF.progress, water: b.tankWF.open, well: b.well.out, pump: b.pump.out, wheel5: b.wheel5.progress, door6: b.door6.open };
      });
      held(dry.wheelY < 0.02 && !dry.water && dry.well === 0 && dry.pump === 0 && dry.wheel5 === 0 && dry.door6 === 0, JSON.stringify(dry));
      check(`with no block set the yellow is lost through the gap: the water tank stays shut and the well, the pump and the door over the vine are still for ${HOLD} seconds`, dry.wheelY < 0.02 && !dry.water && dry.well === 0 && dry.pump === 0 && dry.wheel5 === 0 && dry.door6 === 0, `after ${f1((await read(() => sluice.game.time)) - t0)}s: ${JSON.stringify(dry)}`);
      await shot('4-lost');
      // The third room's stream has been falling down its open door all this while (its lever was thrown back): none of it stands at the west end of the foot.
      const west = await lying(2, R.foot - 4, AT.gapF.x - 2, R.foot - 1);
      const stood = await where();
      check('what falls down the door from the third room drains away: the west end of the foot is dry underfoot, and the player stands on its floor', west < 150 && stood.on && stood.wet < 0.3, `${west} particles lying west of the gap; ${JSON.stringify(stood)}`);
      // The block, from inside the gap through the hatch in its west wall, and out of it by the east.
      const g = byId.blocks.plan[2][0];
      await walk(px(AT.gapF.x - 2) + 4, 8);
      const set = await into(g[0], g[1], px(R.foot) - 2, px(AT.gapF.x + 4) + 4, 18);
      check('a block is set in the gap from inside it, and the plan names that place', set.set && (await state()).set.includes(`${g[0]},${g[1]}`) && planned.has(`${g[0]},${g[1]}`), `${JSON.stringify((await state()).set)}`);
      const tSet = await read(() => sluice.game.time);
      await shot('4-set');
      // Along the corridor over the weirs, across the pit under the water tank's fall, to the crawl on the far side, and on under the wall.
      await fly([{ x: px(26), feet: px(R.foot) - 12, tol: 6, pass: true }, { x: px(34), feet: px(R.foot) - 12, tol: 8, pass: true }, { x: px(41) + 4, feet: px(R.foot) - 12, tol: 6, pass: true }, { x: px(44), land: true, tol: 4 }], 16);
      // As in the first room: the tank opens the step after its wheel is wound, and is what is waited for.
      const yw = await waitFor(() => sluice.game.byId.wheelYF.progress >= 1 && sluice.game.byId.tankWF.open, 40);
      check('with the block the yellow runs the corridor over its weirs and falls through the wheel that wants yellow, which opens the water tank', yw, `${f1((await read(() => sluice.game.time)) - tSet)}s after the block`);
      const green = await waitFor(() => sluice.game.byId.well.out >= 0.3, 40);
      const pumping = await waitFor(() => sluice.game.byId.pump.running, 20);
      const w = await liquid('well');
      check('the two streams meet in the well that wants green, which fills with green and turns the pump', green && pumping, `${f1((await read(() => sluice.game.time)) - tSet)}s after the block; the well reads ${w.n} (${w.yellow} yellow, ${w.green} green), out ${(await part('well', 'p.out')).toFixed(2)}, the pump ${(await part('pump', 'p.flow')).toFixed(0)} a second`);
      await shot('4-pumped');
      check('the gem past the pit is taken', await take(12, 8));
      await fly([{ x: px(AT.vine5.x - 1) + 4, land: true }], 10);
      // The vine is full already; the player climbs it to the door over its top, and the wheel in the gallery winds that door as they climb.
      const up = await climb('vine5', px(50), 120);
      const door = await part('door6', 'p.open');
      check('the vine is climbed to the top and the door over it, wound open by the wheel the pump pours over, is passed to the sixth room', !up.failed && door >= 0.94, up.failed ?? `${f1(up.took)}s, landed on leaves ${up.landed.join(', ')}; the door ${door.toFixed(2)}; the wheel ${(await part('wheel5', 'p.progress')).toFixed(2)}`);
      const there = await read(() => ({ y: sluice.game.player.y + 14, on: sluice.game.player.onGround }));
      check('and the player stands on the floor of the sixth room', there.on && Math.abs(there.y - px(R.r6)) < 2, `feet at ${f1(there.y)}, the floor at ${px(R.r6)}`);
      await shot('4-top');
    },
  },
  {
    stage: 'the pump turned',
    async run({ read, waitFor, waitGame, check, shot, byId, f1, px, part, where, fly, walk, take, setBlock, planned, state, vine }) {
      // The sixth room. The tanks opened with the valve in the second room, and the vine's stream along the floor has long since grown it.
      const before = await read(() => {
        const b = sluice.game.byId;
        return { a: b.tankA6.open, b: b.tankB6.open, vine: b.vine6.full, tilt: b.scales6.tilt, door: b.door7.open };
      });
      check('the sixth room: both tanks open, the second vine grown by its stream along the floor, and the door over its top shut', before.a && before.b && before.vine && before.door < 0.6, JSON.stringify(before));
      await shot('5-room');
      check('the gem between the pans is taken', await take(14, 10));
      await fly([{ x: px(50), land: true }], 8);
      // Under the left pan along the floor to the vine's foot, through the hatch in the wall behind the tank's stream.
      await walk(px(40) + 4, 30);
      check('the gem in the crawl is taken', await part('gem15', 'p.taken'));
      // The block short: the stream falls through the gap into the left pan, which leaks, and the door stays shut.
      const t0 = await read(() => sluice.game.time);
      await waitGame(HOLD);
      const w = await read(() => { const q = sluice.game.byId.scales6; return { tilt: q.tilt, weight: q.weight.map(Math.round), door: sluice.game.byId.door7.open }; });
      held(w.door < 0.6 && w.tilt <= 0.55, JSON.stringify(w));
      check(`with no block set the stream falls through the gap into the left pan: the needle does not rise and the door stays shut for ${HOLD} seconds`, w.door < 0.6 && w.tilt <= 0.55, `the pans hold ${w.weight}, tilt ${w.tilt.toFixed(2)}, door ${w.door.toFixed(2)} after ${f1((await read(() => sluice.game.time)) - t0)}s`);
      await shot('5-lost');
      // The block, from a hover in the gap over the left pan, reached from the strip beside the vine's tank: up the strip to the pan's west wall.
      await walk(px(44.5), 30);
      await waitGame(3);
      const g = byId.blocks.plan[3][0];
      const a = await setBlock(g[0], g[1], [{ x: px(45), feet: px(R.r6 - 14), tol: 9, pass: true }, { x: px(46.5), feet: px(R.r6 - 14), tol: 8, pass: true }, { x: px(46.5), land: true, tol: 3 }], { x: px(45), feet: px(R.r6 - 14) });
      wherePlanned(check, 'a block is set in the gap over the left pan', a, planned);
      await fly([{ x: px(44.5), land: true }], 14);
      const t1 = await read(() => sluice.game.time);
      const opened = await waitFor(() => sluice.game.byId.door7.open >= 0.94, 60);
      check('the stream is carried along the tunnel to the right pan, the needle rises and the door over the vine opens', opened, `${f1((await read(() => sluice.game.time)) - t1)}s after the block; ${JSON.stringify(await read(() => { const q = sluice.game.byId.scales6; return { tilt: +q.tilt.toFixed(2), weight: q.weight.map(Math.round), door: +sluice.game.byId.door7.open.toFixed(2) }; }))}`);
      await shot('5-open');
    },
  },
  {
    stage: 'the chamber in the wall',
    async run({ read, waitGame, check, shot, byId, f1, px, part, where, fly, walk, take, climb, vine }) {
      // Aside, on the way: the second vine, climbed from its foot to the leaf level with the floor of the wall's hatch, where the way in is a hatch in what
      // looks like rock. The gem is at the chamber's foot, eight tiles under the way in: stood on that leaf for two seconds, the magnet draws nothing out.
      await walk(px(AT.vine6.x + 1) + 4, 40);
      const before = await read(() => ({ found: sluice.game.byId.secret.found, taken: sluice.game.byId.gem20.taken }));
      check('the false wall is not found yet and the golden gem not taken', !before.found && !before.taken);
      const leaf = R.r6 - (AT.secret.y + AT.secret.h);
      const r = await climb('vine6', null, 90, leaf);
      const gold = byId.gem20;
      await waitGame(2);
      const still = await read(() => { const m = sluice.game.byId.gem20; return { x: m.x, y: m.y, taken: m.taken, drifting: m.drifting, found: sluice.game.byId.secret.found, drifts: sluice.log.filter((e) => e.type === 'drift' && e.id === 'gem20').length }; });
      check('the second vine is climbed to the leaf level with the floor of the hatch in the wall, and the golden gem does not stir for a player who stands there', !r.failed && !still.taken && !still.found && still.drifts === 0 && still.x === gold.x && still.y === gold.y, r.failed ?? `${f1(r.took)}s, landed on leaves ${r.landed.join(', ')}; the gem ${JSON.stringify(still)}`);
      // On into the hatch, and off its floor down the chamber to the gem at its foot.
      await walk(px(AT.chamber.x0 + 1) + 4, 8);
      const found = await read(() => sluice.game.byId.secret.found);
      check('walking into the hatch in the wall finds the false wall', found, JSON.stringify(await where()));
      await fly([{ x: px(AT.chamber.x0 + 1) + 4, land: true }], 8);
      check('the golden gem at the foot of the chamber is taken', await take(20, 8), JSON.stringify(await where()));
      await shot('6-gold');
    },
  },
  {
    stage: 'the needle up',
    async run({ read, waitFor, waitGame, check, shot, byId, f1, px, part, where, fly, walk, take, climb, lane, steer }) {
      // Out of the chamber: up it to the way in under its roof, through the hatch at a held height and onto the leaf beside it, with a full tank first.
      // Then up the rest of the vine, through the door the needle has opened, to the fountain's floor.
      const way = px(AT.secret.y + AT.secret.h);
      await fly([{ x: px(AT.chamber.x0 + 1) + 4, land: true }], 8);
      await waitGame(2.5);
      await fly([{ x: px(AT.chamber.x0 + 1) + 4, feet: way - 1, tol: 2 }], 10);
      await lane(px(AT.secret.x) + 4, way - 1, 8);
      const out = await walk(px(AT.vine6.x - 1) + 7, 8);
      const leafed = await where();
      check('the chamber is left by the way in: up to its roof, through the hatch, and onto the leaf beside it', out.met && leafed.on && Math.abs(leafed.feet - way) <= 1, JSON.stringify(leafed));
      const up = await climb('vine6', null, 90);
      // The top leaf is on the west of the shaft and the floor of the fountain's room on the east, with the open door's width between: a hop.
      if (!up.failed) await fly([{ x: px(37.5), feet: px(R.r7) - 14, tol: 4, pass: true }, { x: px(40), land: true }], 8);
      check('the second vine is climbed to its top and the door over it passed, to the floor of the fountain\'s room', !up.failed, up.failed ?? `${f1(up.took)}s, landed on leaves ${up.landed.join(', ')}`);
      const there = await read(() => ({ y: sluice.game.player.y + 14, on: sluice.game.player.onGround }));
      check('and the player stands on the floor of the fountain\'s room', there.on && Math.abs(there.y - px(R.r7)) < 2, `feet at ${f1(there.y)}, the floor at ${px(R.r7)}`);
      check('the gem in the shaft was taken on the way', await part('gem16', 'p.taken'));
      await shot('7-floor');
      check('the gem on the floor is taken', await take(17, 10));
      // The fountain has been running since the first room's door was wound open. Walked into the pillar at its side, the player is taken up beside it.
      const on = await part('fountain', 'p.on');
      check('the fountain across the wall has been running since the first room was solved', on);
      const tries = [];
      let rode = false;
      for (let i = 0; i < 4 && !rode; i++) {
        if (i) await walk(px(AT.nozzle.x - 3), 8);
        await walk(px(AT.nozzle.x) + 4, 12);
        await steer.holdUntil({ right: true }, `g.player.vx === 0 && g.player.x + 5 > ${px(AT.nozzle.x)}`, 5);
        const t0 = await read(() => sluice.game.time);
        rode = await waitFor(() => sluice.game.player.y + 14 <= 15 * 8 + 4, 14);
        tries.push(`${f1((await read(() => sluice.game.time)) - t0)}s ${rode ? 'up' : 'not up'}`);
      }
      check('walked into the pillar beside the nozzle, the fountain carries the player up to its head', rode, tries.join('; '));
      await shot('7-ride');
      // Off the column onto the ledge (the player steps off as it carries them up), and along it, the gems on the way.
      await walk(px(55) + 2, 12);
      await walk(px(58) + 2, 12);
      check('the gems on the ledge in the sun are taken', (await part('gem18', 'p.taken')) && (await part('gem19', 'p.taken')));
      const exit = await walk(byId.exit.x + 12, 20);
      check('the exit is walked to', exit.met || (await read(() => sluice.game.won)));
      const end = await read(() => ({ won: sluice.game.won, gems: sluice.game.tally.gems, blooms: sluice.game.tally.blooms, left: sluice.game.parts.filter((p) => p.kind === 'gem' && !p.taken).map((p) => p.id) }));
      check('every gem and the golden one', end.gems.got === end.gems.total, `${end.gems.got} of ${end.gems.total}${end.left.length ? ', not ' + end.left.join(' ') : ''}`);
      // The best run's ghost is kept, says it is of a tall level, and goes round the U: down the left from the terrace, along the foot, up the right to the ledge.
      await waitGame(1);
      const ghost = await read(async () => {
        const { createGhost } = await import('/src/ghost.js');
        const rec = sluice.save?.ghost;
        const g = rec ? createGhost(rec, sluice.game.level.size) : null;
        if (!g) return { kept: !!rec };
        let lowest = { y: -1, x: 0 };
        let first = null;
        let last = null;
        for (let t = 0; t < g.length; t += 0.25) {
          const p = g.at(t);
          if (!p) break;
          first ??= { x: Math.round(p.x), y: Math.round(p.y) };
          last = { x: Math.round(p.x), y: Math.round(p.y) };
          if (p.y > lowest.y) lowest = { y: Math.round(p.y), x: Math.round(p.x) };
        }
        return { kept: true, tall: rec.tall === true, length: +g.length.toFixed(1), first, lowest, last };
      });
      // A run the stuck hunt has put the game back in part way (`wander --along`) records only the end of it: its ghost is asked only when it is a whole run's.
      const wonAt = await read(() => sluice.game.wonAt);
      const whole = ghost.length >= wonAt * 0.9;
      check('the best run is kept as a ghost of a tall level, and goes round the U: from the terrace at the left, down to the foot, and up to the ledge at the right', ghost.kept && ghost.tall && (!whole || ghost.first.x < 150 && ghost.first.y < 140 && ghost.lowest.y > px(R.foot - 4) && ghost.last.x > px(48) && ghost.last.y < px(R.terrace + 1)), JSON.stringify(ghost));
      console.log(`  blooms: ${JSON.stringify(end.blooms)}, in flower: ${(await read(() => sluice.game.parts.filter((p) => p.kind === 'sprout' && p.open).map((p) => p.id))).join(' ')}`);
      await shot('8-exit');
    },
  },
];
