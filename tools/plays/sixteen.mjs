// Level sixteen, Reservoir, played through by tools/play.mjs on the real liquid: each of its rooms worked in order, each flown and walked with the plays'
// pilot (tools/plays/pilot.js), and the water seen to do what each room teaches.
//
//   1. the raft: the valve at the foot of the shaft is walked into, the great tank pours, and the raft is ridden twenty-two tiles to the gallery on the mid tier;
//      the gems of the gallery, and the chute at its east end drops the player into the sluice cave
//   2. the sluice: with the crate off the plate nothing opens for thirty seconds (the board shut, the wheel still); the crate is shoved west onto the plate, the board
//      opens, the shaft's water runs along the lip and falls through the wheel, which winds and opens the door
//   3. (aside) the golden gem: the pit, dry by now, dropped into, and the hatch at its foot, and the nook behind it
//   4. the vine: the valve of the third room, with no block the stream is lost for thirty seconds; a block is set in the gap, the stream runs to the vine's foot, and
//      the vine is climbed as it grows to the hall on the mid tier
//   5. the scales: the right pan has filled from the pipe the wheel pumps and the slab in the left holds the needle, the door in the floor shut for thirty seconds;
//      the slab is burnt, the left pan lightens, the needle lifts and the door opens
//   6. (aside) the nook over the left pan, by the pan raised to its top
//   7. the dyes: dropped through the door into the dye room; the yellow's valve alone for thirty seconds, the wheel that wants green still; then the water's valve,
//      and the wheel winds and the door opens
//   8. the tide: nothing runs for thirty seconds with the valve untouched; the valve is touched and the tide turns, and the wheel it falls onto winds
//   9. the fountain: the player walks to the nozzle, is carried up its column and steps off to the terrace and the exit
//
// SIXTEEN_HOLD=180 holds each "one short" for that many seconds of the game, and SIXTEEN_HOLD_ONLY=1 ends a run at the check that holds it, for the many
// starts the plan asks for (each begun alone with --from).
import { TILE } from '../../src/level.js';
import { T } from '../../src/tuning.js';
import { pilotFor } from './pilot.js';
import { AT, F } from '../../src/levels/sixteen.js';

const HOLD = Number(process.env.SIXTEEN_HOLD) || 30;
const ONLY = !!process.env.SIXTEEN_HOLD_ONLY;
const held = (ok, what) => {
  if (!ONLY) return;
  console.log(`HELD ${HOLD}s: ${ok ? 'nothing opened' : 'SOMETHING OPENED'}: ${what}`);
  process.exit(ok ? 0 : 1);
};
const px = (tile) => tile * TILE;
const A = AT;

export function setup({ read, byId, waitGame }) {
  const steer = pilotFor({ read }, { paced: true });
  const f1 = (v) => v.toFixed(1);
  const part = (id, expr) => read(([id, expr]) => new Function('p', 'g', `return ${expr};`)(sluice.game.byId[id], sluice.game), [id, expr]);
  const val = (id, k = 'out') => read(([id, k]) => sluice.game.byId[id][k], [id, k]);
  const where = () => read(() => ({ x: +(sluice.game.player.x + 5).toFixed(1), feet: +(sluice.game.player.y + 14).toFixed(1), on: sluice.game.player.onGround, fuel: +sluice.game.player.fuel.toFixed(2) }));
  const fly = async (name, points, limit = 12) => {
    const r = await steer.fly(points, limit);
    if (!r.ok) console.log(`     the pilot did not finish "${name}": point ${r.i + 1} of ${points.length}, at ${f1(r.x)},${f1(r.feet)} after ${f1(r.t)}s (${r.why})`);
    return r;
  };
  const walk = (x, most = 10) => steer.walkTo(x, most);
  const blocks = () => read(() => sluice.game.byId.blocks.set.map((s) => [s.tx, s.ty]));
  const vine = (id) =>
    read((id) => {
      const g = sluice.game;
      const v = g.byId[id];
      let out = 0;
      while (out < v.leaves.length && v.leaves[out] !== null) out++;
      return { grown: +v.grown.toFixed(2), full: v.full, leaves: out, foot: Math.round(sluice.sensors[v.slot * 4]), out: +v.out.toFixed(2) };
    }, id);
  // Lowered slowly into a gap with the middle of the body at its middle and the jet held against the fall, and `place` pressed on the step the middle of the
  // body is level with the gap's middle; then up out of the gap to `feet` and across to `exitX`, all in one task (as level nine's play does it).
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
  // A vine climbed leaf by leaf as it grows (level nine's `climb`).
  const climb = async (id, offX, most = 120) => {
    const v = byId[id];
    const side = v.lean === 'left' ? -1 : 1;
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
      const s = await read(
        ([id, floor]) => {
          const g = sluice.game;
          const v = g.byId[id];
          let out = 0;
          while (out < v.leaves.length && v.leaves[out] !== null) out++;
          return { out, k: Math.round((floor - (g.player.y + 14)) / 8), on: g.player.onGround, x: g.player.x + 5 };
        },
        [id, floor],
      );
      if (s.k >= v.height && s.on) break;
      const frontier = s.out >= v.height ? v.height : s.out - 2;
      const target = Math.min(frontier, s.k + 17, v.height);
      if (target <= s.k) {
        await waitGame(0.4);
        continue;
      }
      const top = floor - target * TILE;
      if (s.k === 0 && Math.abs(s.x - cx) > 3) await walk(cx, 8);
      const r = await steer.fly([{ x: cx, feet: top - 6, tol: 2 }, { x: cx, land: true, tol: 2 }], 12);
      if (!r.ok) {
        failed = `a flight to leaf ${target} ended: ${r.why} at ${f1(r.x)},${f1(r.feet)}; ${JSON.stringify(await where())} ${JSON.stringify(s)} cx ${cx}`;
        break;
      }
      landed.push(target);
    }
    if (!failed) await walk(offX, 8);
    return { took: (await read(() => sluice.game.time)) - t0, landed, failed };
  };
  const take = async (id, limit = 10, via = [], land = true) => {
    const g = byId[id];
    // Down on the ground first, with a full tank: a flight is a leg of a tank.
    const now = await where();
    if (land) {
      if (!now.on) await steer.fly([{ x: now.x, land: true }], 8);
      await steer.wait('g.player.onGround && g.player.fuel >= 0.9', 6);
    }
    await fly(`to ${id}`, [...via, { x: g.x, feet: g.y + 9, tol: 5, pass: true }], limit);
    await waitGame(0.3);
    const taken = await part(id, 'p.taken');
    if (!taken) console.log(`     the gem ${id} was not taken: the player at ${JSON.stringify(await where())}, the gem at ${g.x}, ${g.y}`);
    return taken;
  };
  const shove = (until, most) => steer.holdUntil({ left: true }, until, most);
  const burnDown = (until, most) => steer.drive('return { down: true };', until, most);
  return { steer, f1, part, val, where, fly, walk, blocks, vine, into, climb, take, shove, burnDown };
}

export async function opening({ read, waitGame, shot }) {
  console.log(`particles: ${await read(() => sluice.particles)}, post pass: ${await read(() => sluice.posted)}`);
  await waitGame(1);
  await shot('0-start');
}

// Where the water of the level is counted (tools/water.mjs), in tiles, read off the level's own numbers. A box that is inside another is named before it (the first box
// named has a particle that lies in two): the pits, the gaps' pits and the tanks stand in rooms, and the hall's chute in the way down to the dye room. "The dye room" is
// the landing under the hall's door and the room of the two tanks, the wheel and the gap's pit is `gap pit 5`; "the sluice's pit" is `sluice pit`.
const box = (name, b) => ({ name, x: b.x0, y: b.y0, w: b.x1 - b.x0 + 1, h: b.y1 - b.y0 + 1 });
export const rooms = [
  box('gap pit 3', { x0: AT.gap3.x, y0: AT.gap3.y, x1: AT.gap3.x + 1, y1: AT.gap3.y + 2 }),
  box('gap pit 3b', { x0: AT.gap3b.x, y0: AT.gap3b.y, x1: AT.gap3b.x + 1, y1: AT.gap3b.y + 2 }),
  box('gap pit 5', { x0: AT.gap5.x, y0: AT.gap5.y, x1: AT.gap5.x + 1, y1: AT.gap5.y + 5 }),
  box('sluice pit', { x0: AT.pit.x0, y0: AT.pit.top, x1: AT.pit.x1, y1: AT.pit.mouth }),
  box('great tank', AT.tank1),
  box('vine tank', AT.tank3),
  box('yellow tank', AT.tankY),
  box('water tank', AT.tankW),
  box('tide tank', AT.tank6),
  box('tide basin', AT.basin),
  box('raft shaft', { x0: AT.shaft.x0, y0: AT.shaft.top, x1: AT.shaft.x1, y1: F.low - 1 }),
  box('gallery chute', { x0: AT.chute.x0, y0: F.mid, x1: AT.chute.x1, y1: 42 }),
  box('hall chute', { x0: AT.door3.x, y0: AT.door3.y, x1: AT.door3.x + AT.door3.w - 1, y1: 42 }),
  box('vine', { x0: AT.vine3.x - 1, y0: F.mid, x1: AT.vine3.x + 1, y1: AT.lower.floor - 1 }),
  box('lower cave', { x0: AT.lower.x0, y0: AT.lower.y0, x1: AT.lower.x1, y1: AT.lower.y1 }),
  box('fountain shaft', { x0: AT.fountain.x0, y0: F.high, x1: AT.fountain.x1, y1: F.low - 1 }),
  box('terrace', { x0: 150, y0: 2, x1: 177, y1: F.high - 1 }),
  box('start cave', { x0: 2, y0: 43, x1: 18, y1: 51 }),
  box('sluice cave', { x0: 27, y0: 43, x1: 56, y1: 51 }),
  box('vine cave', { x0: 58, y0: 43, x1: 67, y1: 56 }),
  box('gallery', { x0: 27, y0: 21, x1: 62, y1: F.mid - 1 }),
  box('hall', { x0: AT.hall.x0, y0: AT.hall.y0, x1: AT.hall.x1, y1: F.mid - 1 }),
  box('dye room', { x0: 112, y0: 43, x1: 153, y1: 51 }),
  box('tide room', { x0: 155, y0: 43, x1: AT.fountain.x1, y1: 51 }),
];

export const beats = [
  {
    stage: 'start',
    async run({ read, waitFor, waitGame, check, shot, byId, f1, part, val, fly, walk, take, steer, where }) {
      const before = await read(() => ({ tank: sluice.game.byId.tank1.open, valve: sluice.game.byId.valve1.open, rise: sluice.game.byId.raft1.rise }));
      check('the first room: the valve shut, the tank shut, the raft on the floor of its shaft', !before.tank && !before.valve && before.rise === 0, JSON.stringify(before));
      check('the gem by the start is taken', await take('gem1', 8));
      check('and the one over the cave', await take('gem2', 8));
      // Through the hatch into the shaft: the valve is walked into on the way, and the deck is stepped onto at once.
      await walk(px(19), 10);
      const valve = await walk(byId.valve1.x + 12, 8);
      check('the valve is walked into and opens the tank', valve.met && (await val('valve1', 'open')) && (await val('tank1', 'open')), `${f1(valve.t)}s`);
      const t0 = await read(() => sluice.game.time);
      // Onto the deck, which rises as the shaft fills.
      const deck = await walk(px(A.raft1.x) + 5, 8);
      check('the player steps onto the deck', deck.met, `${f1(deck.t)}s`);
      await shot('1-valve');
      const up = await steer.wait('g.byId.raft1.rise >= g.byId.raft1.rest.travel - 6', 40);
      const top = await where();
      check('the great tank fills the shaft and the raft carries the player up twenty-two tiles', up.met && top.on && Math.abs(top.feet - (F.mid * TILE - 2)) < 9, `${f1((await read(() => sluice.game.time)) - t0)}s after the valve; feet at ${top.feet}, the gallery's floor at ${F.mid * TILE}; ${JSON.stringify(up)}`);
      check('the gem in the shaft was taken on the way up', await part('gem3', 'p.taken'));
      await shot('1-raft');
      // Out through the doorway and east along the gallery.
      const out = await walk(px(28), 8);
      check('the player walks off the raft into the gallery', out.met, `${f1(out.t)}s`);
      check('the first gem of the gallery is taken', await take('gem4', 10));
      check('and the second', await take('gem5', 10));
      check('and the third', await take('gem6', 10));
      // The chute at the gallery's east end drops the player into the sluice cave.
      const fell = await fly('down the chute', [{ x: (A.chute.x0 + 1) * TILE, feet: (F.low - 3) * TILE, drop: true }, { x: (A.chute.x0 + 1) * TILE, land: true }], 14);
      check('the chute drops the player into the sluice cave', fell.ok && fell.feet > (F.low - 2) * TILE, `at ${Math.round(fell.x)}, ${Math.round(fell.feet)}`);
    },
  },
  {
    stage: 'the raft ridden',
    async run({ read, waitFor, waitGame, check, shot, f1, val, fly, walk, take, shove, where }) {
      await shot('2-cave');
      console.log(`     the crate at ${await val('crate', 'x')} at the start of the beat`);
      const idle0 = await read(() => ({ plate: sluice.game.byId.plate.out, board: sluice.game.byId.board.open, door: sluice.game.byId.door2.open, wheel: sluice.game.byId.wheel2.out }));
      check('the sluice cave: the plate up, the board shut, the wheel still, the door shut', idle0.plate === 0 && idle0.board === 0 && idle0.wheel === 0 && idle0.door === 0, JSON.stringify(idle0));
      check('the gem on the floor is taken', await take('gem8', 10));
      check('and the one over the pit', await take('gem7', 14));
      await fly('down to the floor', [{ x: px(56), land: true }], 8);
      console.log(`     the crate at ${await val('crate', 'x')} after the gems`);
      // With the crate off the plate the board stays shut and the shaft's water stays in it.
      const t0 = await read(() => sluice.game.time);
      await waitGame(HOLD);
      const idle = await read(() => ({ plate: sluice.game.byId.plate.out, board: sluice.game.byId.board.open, door: sluice.game.byId.door2.open, wheel: sluice.game.byId.wheel2.progress, raft: sluice.game.byId.raft1.out }));
      held(idle.board === 0 && idle.wheel < 0.03 && idle.door < 0.1, JSON.stringify(idle));
      check(`with the crate off the plate the board stays shut and the wheel is still for ${HOLD} seconds`, idle.board === 0 && idle.wheel < 0.03 && idle.door < 0.1, `${JSON.stringify(idle)} after ${f1((await read(() => sluice.game.time)) - t0)}s`);
      // From the east of the crate, west along the floor, shoving it onto the plate.
      await walk(px(A.crate.x + 3), 8);
      const x0 = await read(() => sluice.game.byId.crate.x);
      const pushed = await shove('g.byId.plate.out >= 1', 30);
      const on = await read(() => ({ crate: sluice.game.byId.crate.x, plate: sluice.game.byId.plate.out, down: sluice.game.byId.plate.down }));
      check('the crate is shoved west onto the plate, which goes down', pushed.met && on.down && on.crate < x0, `from ${Math.round(x0)} to ${on.crate.toFixed(1)} in ${f1(pushed.t)}s; the plate ${on.plate}`);
      await shot('2-crate');
      const t1 = await read(() => sluice.game.time);
      const open = await waitFor(() => sluice.game.byId.board.open >= 0.9, 6);
      check('the board in the shaft wall opens', open, `${f1((await read(() => sluice.game.time)) - t1)}s`);
      const wound = await waitFor(() => sluice.game.byId.wheel2.out >= 1, 90);
      check("the shaft's water runs out and falls through the wheel, which winds", wound, `${f1((await read(() => sluice.game.time)) - t1)}s after the board`);
      const door = await waitFor(() => sluice.game.byId.door2.open >= 0.9, 10);
      check('and the wheel winds the door open', door, `${(await val('door2', 'open')).toFixed(2)}`);
      await shot('2-open');
    },
  },
  {
    stage: 'the golden gem',
    async run({ read, waitFor, waitGame, check, shot, f1, fly, walk, take, where, steer, val }) {
      // The sluice's water has gone into the pipe by now and the pit is dry: down into it by its east side, and in by the hatch at its foot.
      const drained = await waitFor(() => sluice.game.byId.nookDoor.open >= 0.9, 90);
      check('the nook’s door, wired from a float on the pit, opens once the pit is drained', drained, `${(await val('nookDoor', 'open')).toFixed(2)}`);
      await fly('into the pit', [{ x: px(37.5), feet: (F.low - 3) * TILE, tol: 6, pass: true }, { x: px(38.5), feet: (A.pit.mouth) * TILE, drop: true }, { x: px(38.5), land: true }], 14);
      const into = await walk(px(A.nook1.x0 + 2), 8);
      check('the player goes in by the hatch at the pit’s foot', into.met, `${f1(into.t)}s`);
      await shot('3-nook');
      check('the golden gem in the nook is taken', await take('gem27', 8));
      await walk(px(A.nook1.hatch) - 4, 8);
      await fly('up out of the pit', [{ x: px(38.5), feet: 380, tol: 6, pass: true }, { x: px(43), land: true }], 14);
      await steer.wait('g.player.onGround && g.player.fuel >= 0.9', 6);
      const out = await fly('over the pillar', [{ x: px(45), feet: 372, tol: 6 }, { x: px(50), feet: 372, tol: 8, pass: true }, { x: px(54), land: true }], 12);
      check('and out of the pit again, over the pillar', out.ok && out.x > px(52), `at ${Math.round(out.x)}, ${Math.round(out.feet)}`);
    },
  },
  {
    stage: 'the door open',
    async run({ read, waitFor, waitGame, check, shot, byId, f1, part, val, fly, walk, take, blocks, vine, into, climb, steer, where }) {
      // Through the door into the vine's cave, and the valve by it.
      const through = await walk(px(A.door2.x + 1.5), 12);
      check('the door is walked through', through.met, `${f1(through.t)}s`);
      const valve = await walk(byId.valve3.x + 12, 8);
      check('the valve is walked into and opens the tank', valve.met && (await val('valve3', 'open')) && (await val('tank3', 'open')), `${f1(valve.t)}s`);
      check('the gem under the tank is taken', await take('gem9', 10));
      check('and the one by the chute', await take('gem12', 10));
      const g1 = byId.blocks.plan[0][0];
      const g2 = byId.blocks.plan[1][0];
      const hatch = px(A.gap3.x - 1) + 4;
      // The first gap's block, from inside it, and out by the hatch on its west side.
      const goUp = async () => {
        await steer.wait('g.player.onGround && g.player.fuel >= 0.9', 8);
        await fly('up the chute', [{ x: px(A.hole2.x0 + 1), feet: A.lower.floor * TILE - 6, tol: 3 }, { x: px(A.hole2.x0 + 1), feet: (F.low - 1) * TILE - 6, tol: 8, pass: true }, { x: hatch + 3, land: true }], 14);
      };
      const setFirst = async () => {
        if ((await where()).feet > 440) await goUp();
        await fly('to the hatch', [{ x: px(A.hole2.x0 + 1), feet: 396, tol: 8, pass: true }, { x: hatch + 3, land: true }], 10);
        await steer.wait('g.player.onGround && g.player.fuel >= 0.9', 8);
        const set = await into(g1[0], g1[1], F.low * TILE - 2, hatch, 18);
        check('a block is set in the first gap from inside it, and the plan names that place', set.set && (await blocks()).some(([x, y]) => x === g1[0] && y === g1[1]), `${JSON.stringify(await blocks())}`);
      };
      // The chute in the floor at the cave's west end, into the lower cave.
      const down = () => fly('down the chute', [{ x: px(A.hole2.x0 + 1), feet: (A.lower.floor - 1) * TILE, drop: true }, { x: px(A.hole2.x0 + 1), land: true }], 14);
      if (process.env.SIXTEEN_SHORT === 'g2') {
        // The second block not set: the first is, and the stream runs out of the shaft, falls through the hole and is lost again in the second gap.
        await setFirst();
        const t = await read(() => sluice.game.time);
        await waitGame(HOLD);
        const dry = await vine('vine3');
        held(dry.grown < 0.5 && dry.leaves === 0, JSON.stringify(dry));
        check(`with the second block short the vine has no leaf in ${HOLD} seconds`, dry.grown < 0.5 && dry.leaves === 0 && dry.foot < 3, `${JSON.stringify(dry)} after ${f1((await read(() => sluice.game.time)) - t)}s`);
        return;
      }
      const fell = await down();
      check('the chute drops the player into the lower cave', fell.ok && fell.feet > (A.lower.floor - 2) * TILE, `at ${Math.round(fell.x)}, ${Math.round(fell.feet)}`);
      check('the gem on the lower floor is taken', await take('gem10', 10));
      check('and the one by the vine', await take('gem11', 10));
      // The second gap's block, in the lower floor, set dry: the first gap is open and the stream is lost in its pit.
      await walk(px(A.gap3b.x - 2), 12);
      const set2 = await into(g2[0], g2[1], A.lower.floor * TILE - 2, px(A.gap3b.x + 3.5), 18);
      check('a block is set in the second gap from inside it, and the plan names that place', set2.set && (await blocks()).some(([x, y]) => x === g2[0] && y === g2[1]), `${JSON.stringify(await blocks())}`);
      // Back up the chute, and the first gap still open: the stream is lost and the vine drinks none of it.
      await goUp();
      const t0 = await read(() => sluice.game.time);
      await waitGame(HOLD);
      const dry = await vine('vine3');
      held(dry.grown < 0.5 && dry.leaves === 0, JSON.stringify(dry));
      check(`with the first block short the vine has no leaf in ${HOLD} seconds`, dry.grown < 0.5 && dry.leaves === 0 && dry.foot < 3, `${dry.grown} tiles, the foot reads ${dry.foot}, ${f1((await read(() => sluice.game.time)) - t0)}s`);
      await shot('4-lost');
      await setFirst();
      await shot('4-set');
      const tSet = await read(() => sluice.game.time);
      await steer.wait('g.player.onGround && g.player.fuel >= 0.9', 8);
      // This time the stream is running: it falls through the east hole onto the second block and stands at this dead end of the cave, deep enough to cover a
      // body (a moment after the chute's foot the player read wholly under in 5 plays of 8, nine tenths under in 2 and dry in 1, 2026-11-29). A landing there is one
      // touch of the floor at the bottom of the fall, after which the body floats (feet at 466 to 471 over a floor at 480): asked for, it ran out its fourteen
      // seconds in 5 plays of 12 that day (4 of 6 on `main`, 1 of 6 on the ending's branch) and in none of 6 on `main` as it was before the ending's first part (`922976b`), and why the three
      // differ is not known. So this descent is the drop alone: in the lower cave, on its floor or afloat over it, and the walk to the vine goes on from either.
      const fell2 = await fly('down the chute, the stream running', [{ x: px(A.hole2.x0 + 1), feet: (A.lower.floor - 1) * TILE, drop: true }], 14);
      const foot = await read(() => ({ on: sluice.game.player.onGround, wet: +sluice.game.player.wet.toFixed(2) }));
      check('and down the chute again, to the vine', fell2.ok && fell2.feet > (A.lower.floor - 2) * TILE, `at ${Math.round(fell2.x)}, ${Math.round(fell2.feet)}; a moment on, ${foot.on ? 'standing' : 'not standing'} and wet ${foot.wet}`);
      await walk(px(A.vine3.x - 1) + 4, 14);
      const grew = await waitFor(() => sluice.game.byId.vine3.grown > 0.5, 25);
      check("the stream stands on the first block, falls through the hole onto the second, runs on to the vine's foot, and the vine begins to grow", grew, `${f1((await read(() => sluice.game.time)) - tSet)}s after the first block`);
      const up = await climb('vine3', px(A.vine3.x + 4), 120);
      check('the vine is climbed to the hall', !up.failed, up.failed ?? `${f1(up.took)}s`);
      const there = await read(() => ({ y: sluice.game.player.y + 14, on: sluice.game.player.onGround }));
      check('and the player stands on the floor of the hall', there.on && Math.abs(there.y - F.mid * TILE) < 1, `feet at ${f1(there.y)}`);
    },
  },
  {
    stage: 'the vine grown',
    async run({ read, waitFor, waitGame, check, shot, f1, part, val, fly, walk, take, burnDown, where }) {
      await shot('5-hall');
      check('the gem by the vine is taken', await take('gem13', 10));
      check('the gem between the pans is taken', await take('gem14', 12));
      check('the gem over the beam is taken', await take('gem15', 12));
      check('the gem east of the right pan is taken', await take('gem16', 14));
      // The right pan has been filled by the pipe the wheel pumps; the slab in the left holds the needle. Where it holds it is no one number: the left pan, sunk to
      // 0.14 at the level's start, comes up in one stride as the right fills and stops where it meets the scales' smoothed aim, and it weighs only the rows of the
      // slab that are inside it there (320 with ten, 288 with nine). In 59 plays on the GPU (2026-11-29) it rested at 0.536 to 0.603, 58 of them under 0.585, and did not stir after, and 6,000
      // made-up fillings in Node, wider than any measured, rested at 0.50 to 0.69. The door is a floor until 0.94 (`bars` keeps a row of cells until then), so the
      // check asks that it is far from that and has not stirred in the hold. It asked "under 0.6", which that one rest was over. Seen to fail with the scales' stride put
      // down to a pixel in the page (`sluice.tuning.scalesStride = 1`): the needle crept to 0.78 unburnt.
      const s0 = await read(() => ({ tilt: sluice.game.byId.scales4.tilt, door: sluice.game.byId.door3.open, w: sluice.game.byId.scales4.weight.map(Math.round) }));
      console.log(`     the scales: ${JSON.stringify(s0)}`);
      const t0 = await read(() => sluice.game.time);
      await waitGame(HOLD);
      const s1 = await read(() => ({ tilt: sluice.game.byId.scales4.tilt, door: sluice.game.byId.door3.open, w: sluice.game.byId.scales4.weight.map(Math.round) }));
      const shut = s1.door < 0.75 && Math.abs(s1.tilt - s0.tilt) < 0.001;
      held(shut, JSON.stringify(s1));
      check(`with the slab not burnt the door stays shut for ${HOLD} seconds`, shut, `${JSON.stringify(s1)} after ${f1((await read(() => sluice.game.time)) - t0)}s, the needle where it was`);
      // Onto the slab from above, and the down burn until it is gone.
      await walk(px(97), 20);
      const land = await fly('onto the slab', [{ x: px(97), feet: (A.slab.y - 1) * TILE - 12, tol: 8, pass: true }, { x: px(A.slab.x + 2), feet: (A.slab.y - 1) * TILE - 14, tol: 8 }, { x: px(A.slab.x + 2), land: true }], 14);
      if (!land.ok) await shot('5-stuck');
      check('the player lands on the slab', land.ok, `at ${Math.round(land.x)}, ${Math.round(land.feet)}`);
      const t1 = await read(() => sluice.game.time);
      const fell = await burnDown(`g.byId.slab.f.left === 0 || g.byId.door3.open >= 0.9`, 60);
      check('the slab is burnt through', fell.met, `through in ${f1(fell.t)}s`);
      await waitGame(2);
      const open = await waitFor(() => sluice.game.byId.door3.open >= 0.9, 60);
      const s2 = await read(() => ({ tilt: sluice.game.byId.scales4.tilt, w: sluice.game.byId.scales4.weight.map(Math.round) }));
      check("the slab's water leaks from the pan, the needle lifts and the door opens", open, `${f1((await read(() => sluice.game.time)) - t1)}s after the burn; tilt ${s2.tilt.toFixed(2)}, the pans hold ${s2.w}`);
      await shot('5-open');
    },
  },
  {
    stage: 'the slab burnt',
    async run({ read, waitFor, waitGame, check, shot, f1, fly, walk, take, where }) {
      // The left pan is up at the top of its travel: from its rim, through the hatch in the wall beside it, to the nook.
      // The player is in the left pan, which has come up to the top of its travel with the slab gone: up out of it, over its wall and the gap beside it, and in by the hatch.
      const through = await fly('through the hatch', [{ x: px(A.slab.x + 2), feet: (A.nook2.y1 + 1) * TILE - 2, tol: 5 }, { x: px(A.nook2.hatch - 2), feet: (A.nook2.y1 + 1) * TILE - 2, tol: 8, pass: true }, { x: px(A.nook2.x1 - 1), land: true }], 14);
      check('the player goes from the raised pan through the hatch into the nook', through.ok, `at ${Math.round(through.x)}, ${Math.round(through.feet)}`);
      await shot('6-nook');
      check('the first gem in the nook is taken', await take('gem24', 8));
      check('and the second', await take('gem25', 8));
      check('and the third', await take('gem26', 8));
      await fly('out again and over the hall to the floor', [{ x: px(A.nook2.hatch - 1), feet: (A.nook2.y1 + 1) * TILE - 4, tol: 6, pass: true }, { x: px(A.nook2.hatch + 4), feet: (A.nook2.y1 + 1) * TILE - 14, tol: 8, pass: true }, { x: px(98), feet: (A.nook2.y1 + 1) * TILE - 12, tol: 12, pass: true }, { x: px(98), land: true }], 14);
    },
  },
  {
    stage: 'the dye room',
    async run({ read, waitFor, waitGame, check, shot, byId, f1, part, val, fly, walk, take, where, blocks, into }) {
      // Down through the door in the hall's floor into the dye room.
      const fell = await fly('down through the door', [{ x: (A.door3.x + 1) * TILE, feet: (F.low - 3) * TILE, drop: true }, { x: (A.door3.x + 1) * TILE, land: true }], 14);
      check('the door in the floor drops the player into the dye room', fell.ok && fell.feet > (F.low - 2) * TILE, `at ${Math.round(fell.x)}, ${Math.round(fell.feet)}`);
      await shot('7-room');
      check('the gem by the landing is taken', await take('gem17', 10));
      check('and the one under the machine', await take('gem18', 10));
      await fly('down to the floor', [{ x: px(A.valveY.x - 3), land: true }], 8);
      const g5 = byId.blocks.plan[2][0];
      const vy = await walk(byId.valveY.x + 12, 10);
      check('the yellow valve is walked into and opens its tank', vy.met && (await val('valveY', 'open')) && (await val('tankY', 'open')), `${f1(vy.t)}s`);
      if (process.env.SIXTEEN_SHORT === 'g5') {
        // The block short, both valves open: the yellow falls through the gap and is lost, and the water falls through the wheel alone.
        await read(() => { const v = sluice.game.byId.valveW; v.open = true; v.out = 1; });
        const t = await read(() => sluice.game.time);
        await waitGame(HOLD);
        const idle = await read(() => ({ wheel: sluice.game.byId.wheel5.progress, door: sluice.game.byId.door4.open, pipe: sluice.game.byId.pipe3.out }));
        held(idle.wheel < 0.03 && idle.door < 0.1, JSON.stringify(idle));
        check(`with the block short the wheel that wants green is still for ${HOLD} seconds`, idle.wheel < 0.03 && idle.door < 0.1, `${JSON.stringify(idle)} after ${f1((await read(() => sluice.game.time)) - t)}s`);
        return;
      }
      // The block, from inside the gap, and out by the shaft's east side: the yellow stands on it and runs to the pipe's mouth.
      await walk(px(A.gap5.x - 2), 12);
      const set5 = await into(g5[0], g5[1], F.low * TILE - 2, px(A.gap5.x + 4), 18);
      check('a block is set in the gap from inside it, and the plan names that place', set5.set && (await blocks()).some(([x, y]) => x === g5[0] && y === g5[1]), `${JSON.stringify(await blocks())}`);
      const piped = await waitFor(() => sluice.game.byId.pipe3.out > 0.3, 20);
      check("the yellow runs along the floor into the pipe's mouth and the pipe passes it", piped, `${(await val('pipe3', 'out')).toFixed(2)}`);
      // The yellow's stream alone: for thirty seconds the wheel that wants green is still.
      const t0 = await read(() => sluice.game.time);
      await waitGame(HOLD);
      const idle = await read(() => ({ wheel: sluice.game.byId.wheel5.progress, door: sluice.game.byId.door4.open, water: sluice.game.byId.tankW.open }));
      held(idle.wheel < 0.03 && idle.door === 0, JSON.stringify(idle));
      check(`with the yellow alone the wheel that wants green is still for ${HOLD} seconds`, idle.wheel < 0.03 && idle.door === 0 && !idle.water, `${JSON.stringify(idle)} after ${f1((await read(() => sluice.game.time)) - t0)}s`);
      // On to the water's valve.
      const vw = await walk(byId.valveW.x + 12, 20);
      check('the water valve is walked into and opens its tank', vw.met && (await val('valveW', 'open')) && (await val('tankW', 'open')), `${f1(vw.t)}s`);
      const t1 = await read(() => sluice.game.time);
      const wound = await waitFor(() => sluice.game.byId.wheel5.out >= 1, 60);
      check('the two streams meet and the wheel that wants green winds', wound, `${f1((await read(() => sluice.game.time)) - t1)}s after the water's valve`);
      const door = await waitFor(() => sluice.game.byId.door4.open >= 0.9, 10);
      check('and the wheel winds the door open', door);
      check('the gem by the door is taken', await take('gem19', 10));
      const through = await walk(px(A.door4.x + 2), 12);
      check('the door is walked through', through.met, `${f1(through.t)}s`);
    },
  },
  {
    stage: 'the dyes mixed',
    async run({ read, waitFor, waitGame, check, shot, byId, f1, part, val, fly, walk, take, where }) {
      await shot('8-tide');
      check('the gem in the tide room is taken', await take('gem20', 10));
      check('and the one over the fountain’s foot', await take('gem21', 12));
      await fly('down to the floor', [{ x: px(A.valve6.x - 2), land: true }], 8);
      const t0 = await read(() => sluice.game.time);
      await waitGame(HOLD);
      const idle = await read(() => ({ tank: sluice.game.byId.tank6.open, wheel: sluice.game.byId.wheel6.progress, fountain: sluice.game.byId.fountain.on }));
      held(!idle.tank && idle.wheel < 0.03, JSON.stringify(idle));
      check(`with the valve untouched nothing runs for ${HOLD} seconds`, !idle.tank && idle.wheel < 0.03 && !idle.fountain, `${JSON.stringify(idle)} after ${f1((await read(() => sluice.game.time)) - t0)}s`);
      const valve = await fly('up to the valve on the wall', [{ x: byId.valve6.x + 8, feet: byId.valve6.y + 15, tol: 4, pass: true }], 10);
      check('the valve is flown into and opens the tank', valve.ok && (await val('valve6', 'open')) && (await val('tank6', 'open')), `${f1(valve.t)}s`);
      const t1 = await read(() => sluice.game.time);
      await shot('8-valve');
      const turned = await waitFor(() => sluice.game.byId.bars6.open >= 0.9, 40);
      check('the basin fills to the float’s line and the floor of bars opens', turned, `${f1((await read(() => sluice.game.time)) - t1)}s`);
      const wound = await waitFor(() => sluice.game.byId.wheel6.out >= 1, 60);
      check('the tide falls through the wheel and winds it', wound, `${f1((await read(() => sluice.game.time)) - t1)}s after the valve`);
      const on = await waitFor(() => sluice.game.byId.fountain.on === true, 10);
      check('and the fountain is on', on);
    },
  },
  {
    stage: 'the fountain running',
    async run({ read, waitFor, waitGame, check, shot, byId, f1, part, val, fly, walk, take, steer, where }) {
      // To the nozzle, against the wall at its side.
      const to = await walk(px(A.fountain.x) + 3.5, 20);
      check('the player walks to the nozzle', to.met, `${f1(to.t)}s`);
      await steer.holdUntil({ right: true }, 'g.player.y + 14 < 100', 14);
      const head = await where();
      check('the column carries the player up to the terrace', head.feet < 100, `feet at ${head.feet}`);
      await shot('9-up');
      check('the gem at the head of the column is taken', await take('gem23', 8, [], false));
      check('the gem over the head of the column is taken', await take('gem22', 8, [], false));
      // Off the column onto the ledge beside the exit.
      await fly('onto the ledge', [{ x: px(A.exit.x - 0.5), land: true }], 10);
      const win = await walk(px(A.exit.x + 1), 20);
      const end = await read(() => ({ won: sluice.game.won, gems: sluice.game.tally.gems, blooms: sluice.game.tally.blooms, left: sluice.game.parts.filter((p) => p.kind === 'gem' && !p.taken).map((p) => p.id) }));
      check('the exit is walked to', end.won, `${f1(win.t)}s`);
      check('every gem and the golden one', end.gems.got === end.gems.total, `${end.gems.got} of ${end.gems.total}${end.left.length ? ', not ' + end.left.join(' ') : ''}`);
      check('every sprout is in flower', end.blooms.got === end.blooms.total, `${end.blooms.got} of ${end.blooms.total}`);
      console.log(`  blooms: ${JSON.stringify(end.blooms)}, in flower: ${(await read(() => sluice.game.parts.filter((p) => p.kind === 'sprout' && p.open).map((p) => p.id))).join(' ')}`);
      await shot('9-exit');
    },
  },
];
