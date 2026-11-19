// Level seven, Dyeworks, played through by tools/play.mjs on the real liquid: each of its rooms worked in order, and the water seen to
// do what each room teaches.
//
//   1. the dyes: the yellow tank's valve is walked into, and what pours into the bucket that wants green is the yellow alone: after a
//      fair wait the bucket holds more than its need of it and is not filled by a fraction, and the gate is shut; the water tank's valve
//      is walked into, the two meet in the bucket, which fills, and the gate opens
//   2. the join: dropped to the ledge, along the floor under the join to the lever, with only the yellow in the cup and the wheel
//      still; the lever is walked into, the flap sends the water across, the cup turns green, the wheel winds and the door opens
//   3. the gutter: the water in the bucket that wants green and no yellow in it, with no block set; a block is set in the gap under the
//      yellow tank and another in the gap the run falls into, and the yellow runs the length of the shelves into the bucket, which
//      fills and opens the gate
//   4. kept apart: with no block set, the valve in the yellow's shaft is opened, and the well, which wants water, is green and empty of
//      the water it wants, and its gate is shut (a mistake); a block is set in the gap, the well's floor opened by the lever and shut
//      again, and the well fills with water alone and opens its gate; and the yellow, kept out of it, fills the bucket that wants yellow
//   5. the golden alcove: through the gate that bucket opens, to the golden gem
//   6. the foot: under the well, through the gate it opened, down the hole to the exit
//
// The real controls are held for every walk, flight and press (`hold`, from inside the page, every step of the game, by the plays'
// pilot: so at any speed alike), a block set by a press of `place` made on the step the body is in its gap. What is timed is timed by
// the game's clock. It is a set-up and then beats, each begun at a stage of the level (tools/beats.js).
import { TILE } from '../../src/level.js';
import { pilotFor } from './pilot.js';
import { AT } from '../../src/levels/seven.js';

export function setup({ read, byId }) {
  const steer = pilotFor({ read });
  const f1 = (v) => v.toFixed(1);
  // What a part's sensor reads: how many particles, and how many of them are yellow and how many green (the rest are water).
  const liquid = (id) =>
    read(async (id) => {
      const { TINT } = await import('/src/game.js');
      const k = sluice.game.byId[id].slot;
      return { n: Math.round(sluice.sensors[k * 4]), yellow: Math.round(sluice.sensors[TINT + k * 2]), green: Math.round(sluice.sensors[TINT + k * 2 + 1]) };
    }, id);
  const part = (id, pick) => read(([id, pick]) => new Function('p', `return ${pick};`)(sluice.game.byId[id]), [id, pick]);
  // A flight through points (tools/plays/pilot.js says what a point is), said when the pilot does not arrive.
  const fly = async (name, points, limit = 12) => {
    const r = await steer.fly(points, limit);
    if (!r.ok) console.log(`     the pilot did not finish "${name}": point ${r.i + 1} of ${points.length}, at ${f1(r.x)},${f1(r.feet)} after ${f1(r.t)}s (${r.why})`);
    return r.ok;
  };
  const walk = (x, most = 10) => steer.walkTo(x, most);
  // The block part's state: how many are set and where.
  const blocks = () => read(() => sluice.game.byId.blocks.set.map((s) => [s.tx, s.ty]));
  // Lowered slowly through a gap with the middle of the body at its middle and the jet held against the fall, and `place` pressed on the
  // step the middle of the body is level with the gap's middle: a block is set in the gap (the plan's tile `[tx, ty]`). Then the player
  // is flown up out of the shaft to `feet` (the level of the shaft's door) and across to `exitX`, all in one task: left to fall, they would
  // fly back up through the block and take it back. Gives back what the task gave, and the block events there have been.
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
    return { ...r, set: r.arg?.set, said: await read(() => sluice.log.filter((e) => e.type.startsWith('block')).map((e) => `${e.type}@${e.x},${e.y}`)) };
  };
  // The same descent, to take the block in the gap back by touching it, and out of the shaft as `into` goes.
  const take = async (tx, ty, feet, exitX, most = 16) => {
    const cx = (tx + 1) * TILE;
    const body = `const px = g.player.x + 5, feet = g.player.y + 14;
      if (!arg.set) {
        if (g.byId.blocks.set.length < arg.n0) { arg.set = true; return { jet: true }; }
        return { left: px > ${cx + 1}, right: px < ${cx - 1}, jet: g.player.vy > 25 };
      }
      const up = feet <= ${feet + 3};
      const to = up ? ${exitX} : ${cx};
      return { left: px > to + 2, right: px < to - 2, jet: feet > ${feet} || (up && g.player.vy > 20) };`;
    const n0 = await read(() => sluice.game.byId.blocks.set.length);
    const r = await steer.drive(body, `arg.set && Math.abs(g.player.x + 5 - ${exitX}) <= 6 && g.player.y + 14 <= ${feet + 4}`, most, { set: false, n0 });
    return { ...r, set: r.arg?.set };
  };
  // Where the player is: the middle of the body, the feet, and whether they stand.
  const where = () => read(() => ({ x: +(sluice.game.player.x + 5).toFixed(1), feet: +(sluice.game.player.y + 14).toFixed(1), on: sluice.game.player.onGround, fuel: +sluice.game.player.fuel.toFixed(2), vy: +sluice.game.player.vy.toFixed(0) }));
  return { steer, f1, liquid, part, fly, walk, blocks, into, take, where };
}

export async function opening({ read, waitGame, shot }) {
  console.log(`particles: ${await read(() => sluice.particles)}, post pass: ${await read(() => sluice.posted)}`);
  await waitGame(1);
  await shot('0-start');
}

export const beats = [
  {
    stage: 'start',
    async run({ read, waitFor, waitGame, check, shot, byId, steer, walk, fly, liquid, part, f1 }) {
      // Room 1. Before any valve: both tanks shut, the bucket dry, the gate shut.
      const before = await read(() => ({ y: sluice.game.byId.tankY1.open, w: sluice.game.byId.tankW1.open, gate: sluice.game.byId.gate1.open, b: sluice.game.byId.bucket1.fill }));
      check('the first room: both tanks shut, the bucket dry, the gate shut', !before.y && !before.w && before.gate === 0 && before.b === 0);
      // The gem in the air over the way to the first valve.
      const g1 = byId.gem1;
      const high = await fly('the first gem', [{ x: g1.x, feet: g1.y + 12 }, { x: g1.x, land: true }]);
      check('the gem over the way to the valves is flown to', high && (await part('gem1', 'p.taken')));
      // The yellow tank's valve, in the way: walked into, and the yellow alone pours into the bucket.
      const vy = await walk(byId.valveY.x + 8 + 12, 8);
      check('the valve in the way to the gate is walked into, and the yellow tank opens', vy.met && (await part('valveY', 'p.open')) && (await part('tankY1', 'p.open')));
      await waitGame(9);
      const y = await liquid('bucket1');
      const fill = await part('bucket1', 'p.fill');
      check('the yellow alone is poured into the bucket that wants green: after nine seconds it holds more than its need of yellow, counts none of it, and is not filled by a fraction', y.yellow >= 150 && y.green === 0 && fill === 0, `${y.n} in it, ${y.yellow} yellow, ${y.green} green, fill ${fill}`);
      check('and the gate is shut', (await part('gate1', 'p.open')) === 0);
      await shot('1-yellow');
      // The water tank's valve, on the far side of the bucket: the two meet.
      const vw = await walk(byId.valveW.x + 8 + 12, 12);
      check('the water tank'+"'"+'s valve is walked into', vw.met && (await part('valveW', 'p.open')));
      const t0 = await read(() => sluice.game.time);
      const full = await waitFor(() => sluice.game.byId.bucket1.full, 15);
      const t1 = await read(() => sluice.game.time);
      const m = await liquid('bucket1');
      check('the two meet in the bucket, which turns green and fills', full && m.green >= 150, `${f1(t1 - t0)}s after the valve; ${m.n} in it, ${m.yellow} yellow, ${m.green} green`);
      const gate = await waitFor(() => sluice.game.byId.gate1.open >= 1, 15);
      check('and the gate opens', gate);
      await shot('1-gate');
      // Through the gate, the gem in the vestibule, and down the hole.
      const through = await walk((byId.gate1.x + byId.gate1.w + 3) * TILE, 8);
      check('the gate is walked through', through.met);
      await walk(50 * TILE, 6);
      check('and the gem in the vestibule is taken', await part('gem2', 'p.taken'));
      await walk(56 * TILE, 6);
    },
  },
  {
    stage: 'the dyes mixed',
    async run({ read, waitFor, waitGame, check, shot, byId, steer, walk, fly, liquid, part, where, f1 }) {
      // Room 2. Down the hole onto the ledge, and along it and off its end onto the floor under the join.
      const landed = await steer.wait('g.player.onGround', 6);
      check('the hole drops the player onto the ledge', landed.met && landed.feet < 60 * TILE, `feet at ${f1(landed.feet)}`);
      await walk(56 * TILE, 3);
      check('the gem on the ledge is taken', await part('gem3', 'p.taken'));
      await walk(48 * TILE, 10);
      await steer.wait('g.player.onGround', 5);
      await walk((byId.lever2.x + 6) * TILE, 6);
      const floorHeld = await steer.wait('g.player.onGround && g.player.y + 14 > ' + 78 * TILE, 5);
      check('and off its end onto the floor', floorHeld.met);
      // The yellow alone is in the cup, and the wheel under it is still, with the lever off: the flap sends the water to the drain.
      await waitGame(6);
      const cup = await liquid('wheel2');
      const prog = await part('wheel2', 'p.progress');
      check('with the lever off the wheel is turned by none of it: yellow falls through its zone and no green, the wheel unwound, the door shut', cup.green === 0 && prog === 0 && (await part('door2', 'p.open')) === 0, `${cup.n} in its zone, ${cup.yellow} yellow, ${cup.green} green, wound ${prog}`);
      await shot('2-yellow');
      // The lever in the way: walked into, and the flap sends the water across to the cup.
      const lv = await walk((byId.lever2.x - 2) * TILE, 6);
      check('the lever in the way is walked into, and thrown', lv.met && (await part('lever2', 'p.on')));
      const green = await waitFor(() => sluice.game.byId.wheel2.progress > 0.05, 15);
      const w = await liquid('wheel2');
      check('the water joins the yellow in the cup and the wheel turns on what comes out green', green && w.green > w.yellow, `${w.n} in its zone, ${w.yellow} yellow, ${w.green} green`);
      await walk(36 * TILE, 4);
      check('the gem in the passage is taken', await part('gem4', 'p.taken'));
      await shot('2-wheel');
      const t0 = await read(() => sluice.game.time);
      const door = await waitFor(() => sluice.game.byId.door2.open >= 1, 40);
      const t1 = await read(() => sluice.game.time);
      check('the wheel winds the door open', door, `${f1(t1 - t0)}s`);
      // Through the door, up to the gem in the little room, and down the hole.
      const through = await walk(12 * TILE, 12);
      check('the door is walked through into the little room', through.met);
      const g5 = byId.gem5;
      await fly('to the gem in the little room', [{ x: g5.x, feet: g5.y + 12 }, { x: g5.x, land: true }]);
      check('and the gem in the little room is flown to', await part('gem5', 'p.taken'));
    },
  },
  {
    stage: 'the wheel wound',
    async run({ read, waitFor, waitGame, check, shot, byId, steer, walk, fly, liquid, part, blocks, into, f1 }) {
      // Room 3. Down the hole onto the first shelf.
      const landed = await steer.wait('g.player.onGround', 6);
      check('the hole drops the player onto the first shelf of the gutter', landed.met && landed.feet < 102 * TILE + 2 && landed.feet > 100 * TILE, `feet at ${f1(landed.feet)}`);
      // With no block set the yellow is lost through the first gap, and the bucket holds water alone.
      await waitGame(6);
      const dry = await liquid('bucket3');
      check('with no block set the bucket that wants green is fed water alone: no yellow in it, none counted, not filled', dry.yellow === 0 && dry.green === 0 && (await part('bucket3', 'p.fill')) === 0, `${dry.n} in it, ${dry.yellow} yellow, ${dry.green} green`);
      check('and the gem on the shelf is taken', await part('gem6', 'p.taken'));
      await shot('3-lost');
      // A block in the first gap, under the yellow tank.
      const a = byId.blocks.plan[0][0];
      const c = byId.blocks.plan[0][1];
      const setA = await into(a[0], a[1], 102 * TILE - 2, 10 * TILE);
      await fly('onto the first shelf', [{ x: 10 * TILE, land: true }], 6);
      check('the first block is set in the gap under the yellow tank, from inside it', setA.set && (await blocks()).some(([x, y]) => x === a[0] && y === a[1]), `${JSON.stringify(await blocks())} ${JSON.stringify(setA.said)} `);
      check('and the plan names that tile', byId.blocks.plan.flat().some(([x, y]) => x === a[0] && y === a[1]));
      // The yellow runs along the first shelf, piles against its wall and goes down the second gap, onto the first block's twin.
      await waitGame(4);
      const midway = await liquid('bucket3');
      const midFill = await part('bucket3', 'p.fill');
      check('with one block set it is not enough: the yellow runs down the second gap to the drain, and the bucket that wants green is not filled and its gate is shut', !(await part('bucket3', 'p.full')) && midFill < 0.3 && (await part('gate3', 'p.open')) === 0, `${midway.n} in it, ${midway.yellow} yellow, ${midway.green} green, fill ${midFill.toFixed(2)}`);
      const tC = await read(() => sluice.game.time);
      const setC = await into(c[0], c[1], 109 * TILE - 2, 15.5 * TILE);
      await walk(22 * TILE, 6);
      await fly('over the bucket and down', [{ x: 36 * TILE, feet: 109 * TILE - 4, tol: 10, pass: true }, { x: 36 * TILE, land: true }], 12);
      check('the second block is set in the gap the run falls into, from inside it', setC.set && (await blocks()).length === 2, `${JSON.stringify(await blocks())}`);
      const full = await waitFor(() => sluice.game.byId.bucket3.full, 30);
      const t1 = await read(() => sluice.game.time);
      const m = await liquid('bucket3');
      check('the yellow runs the length of the shelves into the bucket, where it meets the water and turns green, and fills it', full, `${f1(t1 - tC)}s after the descent into the second gap began; ${m.n} in it, ${m.yellow} yellow, ${m.green} green`);
      const gate = await waitFor(() => sluice.game.byId.gate3.open >= 1, 20);
      check('and the gate opens', gate);
      await shot('3-carried');
      // Out of the second shaft by its door, along the second shelf over the bucket, and down to the floor.
      check('and the gem under the second shelf is taken', await part('gem7', 'p.taken'));
      await walk((byId.gate3.x + byId.gate3.w + 3) * TILE, 14);
      await walk(50 * TILE, 6);
      check('the gate is walked through and the gem in the vestibule taken', await part('gem8', 'p.taken'));
      await walk(56 * TILE, 6);
    },
  },
  {
    stage: 'the yellow carried',
    async run({ read, waitFor, waitGame, check, shot, byId, steer, walk, fly, liquid, part, blocks, into, f1 }) {
      // Room 4. Down the hole onto the ledge over the well.
      const landed = await steer.wait('g.player.onGround', 6);
      check('the hole drops the player onto the ledge', landed.met && landed.feet < 143 * TILE, `feet at ${f1(landed.feet)}`);
      await walk(55 * TILE + 2, 3);
      check('and the gem on the ledge is taken', await part('gem9', 'p.taken'));
      const before = await read(() => ({ valve: sluice.game.byId.valveY4.open, well: sluice.game.byId.well4.out, gate: sluice.game.byId.gateW.open }));
      check('the well is empty, its gate shut, and the valve for the tanks not yet opened', !before.valve && before.well === 0 && before.gate === 0);
      // Over the bucket that wants yellow to the shelf, and along it to the yellow's shaft.
      await fly('to the shelf', [{ x: 44 * TILE, feet: 140 * TILE }, { x: 34 * TILE, feet: 144 * TILE, tol: 6 }, { x: 33 * TILE, land: true }], 12);
      check('and the gem on the shelf is taken', await part('gem10', 'p.taken'));
      // A block in the gap first, from inside it, and out of the shaft by its door.
      const k = byId.blocks.plan[1][0];
      const cx = (AT.gapC4.x + 1) * TILE;
      const set = await into(k[0], k[1], 148 * TILE - 2, 25 * TILE);
      check('a block is set in the gap over the well, from inside it', set.set && (await blocks()).some(([x, y]) => x === k[0] && y === k[1]), `${JSON.stringify(await blocks())}`);
      // Up the shaft, above the block, to the valve, which opens both tanks.
      const up = await steer.drive(`return { left: g.player.x + 5 > ${cx + 2}, right: g.player.x + 5 < ${cx - 2} && g.player.x + 5 < 184, jet: g.player.x + 5 < 186 && g.player.y + 14 > ${140 * TILE + 14} };`, 'g.byId.valveY4.open', 10);
      check("the valve in the yellow's shaft is flown to, and opens both tanks", up.met && (await part('tankY4', 'p.open')) && (await part('tankW4', 'p.open')));
      const t0 = await read(() => sluice.game.time);
      await shot('4-valve');
      await fly('down the shaft and out of its door', [{ x: cx, feet: 148 * TILE - 6 }, { x: 25 * TILE, feet: 148 * TILE - 6, tol: 6 }, { x: 28 * TILE, land: true }], 12);
      // The yellow runs along the shelf into the bucket that wants yellow, and the well fills with water alone.
      const yfull = await waitFor(() => sluice.game.byId.bucketY.full, 30);
      const t1 = await read(() => sluice.game.time);
      const y = await liquid('bucketY');
      check('the yellow, kept out of the well, runs along the shelf into the bucket that wants yellow, which fills', yfull && y.green === 0, `${f1(t1 - t0)}s after the valve; ${JSON.stringify(y)}`);
      const full = await waitFor(() => sluice.game.byId.well4.out >= 1, 30);
      const t2 = await read(() => sluice.game.time);
      const w = await liquid('well4');
      check('and the well, which wants water, fills with water alone: none of it green, and its gate opens', full && w.green === 0 && w.yellow === 0 && (await waitFor(() => sluice.game.byId.gateW.open >= 1, 10)), `${f1(t2 - t0)}s after the valve; ${w.n} in it, ${w.yellow} yellow, ${w.green} green`);
      await shot('4-kept');
    },
  },
  {
    stage: 'kept apart',
    async run({ read, waitFor, waitGame, check, shot, byId, steer, walk, fly, liquid, part, blocks, into, take, f1 }) {
      // What a mistake costs, and how it is put right. From the shelf, into the gap over the well to take the block back: the touch takes
      // it, and the yellow falls through into the well.
      const t00 = await read(() => sluice.game.time);
      const k = byId.blocks.plan[1][0];
      const taken = await take(k[0], k[1], 148 * TILE - 2, 25 * TILE);
      check('the block in the gap is taken back by flying through it', taken.set && !(await blocks()).some(([x, y]) => x === k[0] && y === k[1]), `${JSON.stringify(await blocks())}`);
      await waitGame(9);
      const bad = await liquid('well4');
      const out = await part('well4', 'p.out');
      check('with no block the yellow falls into the well, which is green: it counts none of it as water, and its gate shuts', bad.green > 1500 && out < 0.05 && (await part('gateW', 'p.open')) < 0.05, `${bad.n} in it, ${bad.yellow} yellow, ${bad.green} green, ${out.toFixed(2)} full`);
      await shot('5-mistake');
      // Put right: the block set again, and the well's floor opened by the lever and shut again.
      const set = await into(k[0], k[1], 148 * TILE - 2, 25 * TILE);
      check('the block is set again in the gap', set.set && (await blocks()).some(([x, y]) => x === k[0] && y === k[1]));
      await walk(33 * TILE, 4);
      await fly('down to the floor', [{ x: 36 * TILE, feet: 146 * TILE, tol: 8 }, { x: 50.5 * TILE, feet: 146 * TILE, tol: 5, pass: true }, { x: 50.5 * TILE, land: true }], 16);
      const still = await liquid('well4');
      check('the well is still green with the block set: what is in it turns what comes in green', still.green > 1000 && (await part('well4', 'p.out')) < 0.05, `${still.n} in it, ${still.green} green`);
      // The lever is in a niche in the rock over the alcove: flown into from the column, and out again, and in again to throw it back.
      const niche = [{ x: 50.5 * TILE, feet: 150 * TILE - 8, tol: 4 }, { x: 53 * TILE, feet: 150 * TILE - 1, tol: 3 }];
      await fly('into the niche', niche, 10);
      check("the lever in the niche is flown into and thrown: the well's floor opens", await part('lever4', 'p.on'));
      const drained = await waitFor(() => sluice.sensors[sluice.game.byId.well4.slot * 4] < 100, 10);
      const d = await liquid('well4');
      check('and the well drains, green and all', drained && d.green < 50, `${d.n} left in it, ${d.green} green`);
      await waitGame(2);
      await fly('out of the niche', [{ x: 50.5 * TILE, feet: 150 * TILE - 8, tol: 4 }], 6);
      await waitGame(1);
      await fly('into the niche again', niche, 10);
      check('the lever is flown into again and thrown back: the floor shuts', !(await part('lever4', 'p.on')));
      await fly('down to the floor', [{ x: 50.5 * TILE, feet: 150 * TILE - 8, tol: 4 }, { x: 50.5 * TILE, land: true }], 8);
      const t1 = await read(() => sluice.game.time);
      const refilled = await waitFor(() => sluice.game.byId.well4.out >= 1, 40);
      const t2 = await read(() => sluice.game.time);
      const good = await liquid('well4');
      check('the well fills with water alone again, and its gate opens', refilled && good.green === 0 && good.yellow === 0 && (await waitFor(() => sluice.game.byId.gateW.open >= 1, 10)), `${f1(t2 - t1)}s after the floor shut; ${good.n} in it, ${good.green} green`);
      console.log(`  the mistake and putting it right took ${f1(t2 - t00)}s of the game`);
      await shot('5-kept');
    },
  },
  {
    stage: 'the golden alcove',
    async run({ read, waitFor, check, shot, byId, steer, walk, part, f1 }) {
      // Through the gate the bucket that wants yellow opened, to the golden gem; then back under the well to its gate, which the well,
      // full of water alone, has opened, and down the hole to the foot and the exit.
      const open = await part('gateY', 'p.open');
      check('the bucket that wants yellow has opened its gate, and the yellow in it is still the yellow', open >= 1 && (await part('bucketY', 'p.full')));
      const go = await walk(58 * TILE, 14);
      check('the golden gem in the alcove is taken', go.met && (await part('gem13', 'p.taken')), `${f1(go.t)}s`);
      await shot('6-gold');
      await walk(16 * TILE, 20);
      check('the gem under the well is taken', await part('gem11', 'p.taken'));
      const gate = await walk(4 * TILE, 8);
      check("the well's gate, opened by the water alone, is walked through", gate.met);
      const dropped = await steer.wait('g.player.onGround && g.player.y > ' + 169 * TILE, 8);
      check('the hole drops the player into the foot', dropped.met, `feet at ${f1(dropped.feet)}`);
      await walk(12 * TILE, 8);
      check('the gem in the foot is taken', await part('gem12', 'p.taken'));
      const exit = await steer.walkTo(byId.exit.x + 12, 8);
      check('the exit is walked to', exit.met || (await read(() => sluice.game.won)));
      const clock = await read(() => ({ gems: sluice.game.tally.gems, left: sluice.game.parts.filter((p) => p.kind === 'gem' && !p.taken).map((p) => p.id) }));
      check('every gem and the golden one', clock.gems.got === clock.gems.total, `${clock.gems.got} of ${clock.gems.total}${clock.left.length ? ', not ' + clock.left.join(' ') : ''}`);
      await shot('6-exit');
    },
  },
];
