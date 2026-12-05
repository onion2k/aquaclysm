// Level five, Pumphouse, played through by tools/play.mjs on the real liquid: each of its beats
// worked in order, and the water seen to do what each beat says it does.
//
//   1. the pipe: the valve on the start room's floor is walked into; the tank pours into the grated
//      mouth in the floor and nothing pours anywhere in the room but the spout high on the far side,
//      into the bucket, which fills and opens the gate
//   2. the pump: along the corridor to the pump room, where the pump is still and nothing comes
//      out of the pipe, whose water waits in it; the lever in the way is walked into, the small
//      stream falls over the wheel, the pump turns and the well beside the lift fills. Walked past
//      again the lever is thrown back, the pump stops within a few seconds and the well keeps its
//      water; and walked past once more, it turns again
//   3. the lift up to the upper floor on the full well; the second lever closes the loop with the
//      small stream still on, and the pump goes faster: the header runs over into the golden shaft,
//      which is walked into through its hatch and floated up to the golden gem
//   4. the loop: down the lift's shaft to the first lever, thrown back; the pump keeps turning on
//      the lifted water alone, counted for thirty seconds of the game's clock, and the small stream,
//      set free, fills the trough; up the lift again and across the trough afloat to the far floor
//   5. the three uses: the third lever lets the cistern out over the wheel under the far floor,
//      which winds the door; down the drop to see the bucket fill and open the gate; through the gate
//      to the last room, where the well fills under the lift; up the lift to the exit
//
// The real controls are held for every walk, flight and float by the plays' pilot (tools/plays/pilot.js),
// once every step of the game. Between beats the player is not moved: each beat begins where the last
// left them. What is timed is timed by the game's clock.
//
// It is a set-up and then beats, each begun at a stage of the level (tools/beats.js).
import { TILE } from '../../src/level.js';
import { pilotFor } from './pilot.js';
import { boxesOf } from '../water/boxes.js';

export function setup({ read, byId }) {
  const sensor = (id) => read((id) => Math.round(sluice.sensors[sluice.game.byId[id].slot * 4]), id);
  const f1 = (v) => v.toFixed(1);
  // Every control is the plays' pilot's (tools/plays/pilot.js): decided once every step of the game, in the page, so a press is made on its
  // step at four times speed as at one. `body` is the text of what gives the controls for a step, from `g` the game, `t` the seconds since it
  // began, `arg`, and `k` the steps since it began; it goes on until `until` (the text of an expression of the same) holds or `most` seconds
  // of the game's clock have gone, and gives back how long it took, where the player is, and `arg`, which `body` may keep things in. It is
  // paced: in the water or falling the game is stepped as at real time, since what the player is told of the water comes a frame or two late.
  //
  // It was steered once a frame until 2026-11-20, and failed about one run in five, in spells: with a frame twelve steps long at the trough's
  // edge the player was through its two tiles of water and its floor of hatch before a frame saw them wet (the trace: steps 26, 38, 50, 62, 74,
  // feet falling at 280 pixels a second, where a run that crossed was looked at every four steps), and a count made once a frame read a quarter
  // of what the pump let through. On the pilot it held 18 plays of 18, turn about with the old play, which held 11.
  const steer = pilotFor({ read }, { paced: true });
  const drive = (body, until, most, arg = null) => steer.drive(body, until, most, arg);
  // A walk one way, as a player walks: held, with a hop where something is in the way, timed by the
  // game's clock so that it is the same hop at any speed.
  const walk = (dir, until, most) =>
    drive(`arg.still = g.player.onGround && Math.abs(g.player.vx) < 4 && t > 0.15 ? arg.still || t : 0; if (arg.still && t - arg.still > 0.05) arg.hop = t + 0.3; return { ${dir}: true, jet: t < arg.hop };`, until, most, { still: 0, hop: 0 });
  // Walks to stand with the middle of the player at x, in level pixels.
  const goTo = (x, most = 8) => drive(`return { right: g.player.x + 5 < ${x - 1}, left: g.player.x + 5 > ${x + 1}, jet: g.player.onGround && Math.abs(g.player.vx) < 4 && t > 0.3 && (t % 1) < 0.15 };`, `Math.abs(g.player.x + 5 - ${x}) <= 2 && g.player.onGround`, most);
  const where = () => read(() => ({ x: sluice.game.player.x + 5, feet: sluice.game.player.y + sluice.tuning.playerH, wet: sluice.game.player.wet, on: sluice.game.player.onGround }));
  // The pump: its share of its turn, and what it lets through, said as the liquid is told it.
  const pump = () => read(() => ({ drive: sluice.game.byId.lifter.drive, n: Math.round(sluice.sensors[sluice.game.byId.pump.slot * 4]) }));
  // What the pump lets through over `secs` of the game's clock, in particles: the rate the liquid is
  // told each step, its share of its turn in twentieths times its rate, added up; and the least and
  // the most it was told. Added up once a step it is 16,500 to 18,400 in thirty seconds (20 runs), at four times speed as at one; added up once a
  // frame, as it was, it read a quarter of that at four times speed (3,500 to 4,500) and 1,080 in a slow spell, and its bar was 3,000.
  const passed = (secs) =>
    drive(
      'const p = g.byId.lifter; const q = p.drive <= 0 ? 0 : Math.ceil(p.drive * 20) / 20; arg.n += q * p.rate * sluice.tuning.step; arg.lo = Math.min(arg.lo, q); arg.hi = Math.max(arg.hi, q); if (q === 0) arg.still += sluice.tuning.step; return {};',
      'false',
      secs,
      { n: 0, lo: 1, hi: 0, still: 0 },
    );
  const at = {
    lever1: (byId.lever1.x + 1) * TILE,
    lift2: (byId.lift2.x + 2) * TILE,
    lever2: (byId.lever2.x + 1) * TILE,
    shaft: (byId.goldWater.x + 1) * TILE,
    farFloor: (byId.trough.x + byId.trough.w + 1) * TILE,
    lift4: (byId.lift4.x + 2) * TILE,
  };
  return { sensor, f1, drive, walk, goTo, where, pump, passed, at };
}

export async function opening({ read, waitGame, shot }) {
  console.log(`particles: ${await read(() => sluice.particles)}, post pass: ${await read(() => sluice.posted)}`);
  await waitGame(1);
  await shot('0-start');
}

export const beats = [
  {
    stage: 'start',
    async run({ read, waitFor, check, shot, byId, walk, drive, f1, sensor }) {
      // Beat 1. Before the valve: the tank shut, the bucket empty, the gate shut.
      const before = await read(() => ({ open: sluice.game.byId.tank1.open, gate: sluice.game.byId.gate1.open, b: sluice.game.byId.bucket1.fill }));
      check('the start room: the tank is shut, the bucket dry, the gate shut', !before.open && before.gate === 0 && before.b === 0);
      // The gem over the start first, flown to.
      const g1 = byId.gem1;
      const high = await drive(`return { right: g.player.x + 5 < ${g1.x - 2}, left: g.player.x + 5 > ${g1.x + 2}, jet: g.player.y + 7 > ${g1.y + 2} };`, 'g.byId.gem1.taken', 4);
      await drive('return {};', 'g.player.onGround', 3);
      check('the gem over the start is flown to', high.met);
      const shut = await read(() => !sluice.game.byId.valve1.open);
      const v = await walk('right', 'g.byId.valve1.open', 6);
      check('the valve is still shut after the flight, and is in the way: the first step towards the gate walks into it, and it opens', shut && v.met && v.t < 1, `${f1(v.t)}s`);
      const t0 = await read(() => sluice.game.time);
      // The water goes down the mouth and comes out of the spout high on the far side.
      const out = await waitFor(() => sluice.game.byId.pipe1.running, 6);
      const t1 = await read(() => sluice.game.time);
      check('the tank pours into the mouth in the floor, and the pipe passes it out of its spout high on the far side', out, `the spout running ${f1(t1 - t0)}s after the valve`);
      await shot('1-pipe');
      const full = await waitFor(() => sluice.game.byId.bucket1.full, 15);
      check('the bucket under the spout fills', full, `${await sensor('bucket1')} in it`);
      const gate = await waitFor(() => sluice.game.byId.gate1.open >= 1, 15);
      const t2 = await read(() => sluice.game.time);
      check('and opens the gate out of the room', gate, `${f1(t2 - t0)}s after the valve`);
      // Nothing of the tank's water is left lying on the room's floor but on the grate by the bucket.
      await shot('1-gate');
      const g2 = byId.gem2;
      await walk('right', `g.player.x + 5 >= ${g2.x - 2}`, 6);
      const by = await drive(`return { right: g.player.x + 5 < ${g2.x - 2}, left: g.player.x + 5 > ${g2.x + 2}, jet: g.player.y + 7 > ${g2.y + 2} };`, 'g.byId.gem2.taken', 5);
      check('and the gem by the bucket', by.met);
      const through = await walk('right', `g.player.x > ${(byId.gate1.x + byId.gate1.w) * TILE + 4}`, 8);
      check('and the gate is walked through', through.met);
    },
  },
  {
    stage: 'the pipe passing',
    async run({ read, waitGame, waitFor, check, shot, byId, walk, drive, goTo, f1, pump, at, sensor }) {
      // Beat 2. Along the corridor into the pump room, to just short of the lever.
      const came = await walk('right', `g.player.x + 5 > ${at.lever1 - 40}`, 12);
      check('the corridor leads into the pump room', came.met, `${f1(came.t)}s`);
      await waitGame(1);
      const still = await pump();
      const dry = await read(() => ({ running: sluice.game.byId.lifter.running, well: sluice.game.byId.well2.out, wheel: sluice.game.byId.wheel2.omega }));
      check('the pump is still and nothing comes out of the pipe: its water waits in it', still.drive === 0 && !dry.running, `its well counts ${still.n}, under the hundred it starts at; ${JSON.stringify(await read(() => ({ on: sluice.game.byId.lever1.on, at: sluice.game.byId.flap1.at, drive: sluice.game.byId.lifter.drive, p: [sluice.game.player.x, sluice.game.player.y] })))}`);
      check('the well beside the lift is dry, and the wheel all but still', dry.well === 0 && dry.wheel < 4, JSON.stringify(dry));
      await shot('2-still');
      // Into the lever: the small stream over the wheel, the pump turns.
      const t0 = await read(() => sluice.game.time);
      const on = await walk('right', 'g.byId.lever1.on', 3);
      check('the lever in the way is walked into, and thrown', on.met);
      const turned = await waitFor(() => sluice.game.byId.lifter.drive > 0, 6);
      const t1 = await read(() => sluice.game.time);
      check('the small stream falls over the wheel and the pump turns', turned, `${f1(t1 - t0)}s after the lever; ${JSON.stringify(await pump())}`);
      const lifting = await waitFor(() => sluice.game.byId.well2.out > 0.3, 12);
      const t2 = await read(() => sluice.game.time);
      check('and the pipe lifts the water to the well beside the lift, which fills', lifting, `a third full ${f1(t2 - t0)}s after the lever`);
      const spin = await read(() => sluice.game.byId.wheel2.omega);
      check('the wheel turns with the stream', spin > 0.5, `${spin.toFixed(2)} radians a second`);
      await shot('2-turned');
      // Walked past again, from the other side: the lever is thrown back, the pump stops, and the
      // water waits in the pipe; the well keeps what it has.
      await walk('right', `g.player.x > ${at.lever1 + 24}`, 3);
      const back = await walk('left', '!g.byId.lever1.on', 4);
      check('walked past again, the lever is thrown back', back.met);
      const t3 = await read(() => sluice.game.time);
      const stopped = await waitFor(() => sluice.game.byId.lifter.drive === 0, 8);
      const t4 = await read(() => sluice.game.time);
      check('the pump stops', stopped, `${f1(t4 - t3)}s after`);
      const w0 = await read(() => sluice.game.byId.well2.out);
      await waitGame(4);
      const held = await read(() => ({ well: sluice.game.byId.well2.out, drive: sluice.game.byId.lifter.drive, out: sluice.game.byId.lifter.out }));
      check('and stays still, nothing out of its spout, and the well keeps its water', held.drive === 0 && held.out === 0 && held.well >= w0 - 0.02, `the well at ${w0.toFixed(2)} and then ${held.well.toFixed(2)}`);
      await shot('2-stopped');
      // And on again, from this side.
      await walk('left', `g.player.x + 5 < ${at.lever1 - 24}`, 3);
      const again = await walk('right', 'g.byId.lever1.on', 4);
      check('walked past once more, it is thrown on again', again.met);
      const resumed = await waitFor(() => sluice.game.byId.lifter.drive > 0, 6);
      check('and the pump turns again', resumed);
      // The gem over the wheel, flown to through the falling stream.
      const g4 = byId.gem4;
      const wheelGem = await drive(`return { right: g.player.x + 5 < ${g4.x - 2}, left: g.player.x + 5 > ${g4.x + 2}, jet: g.player.y + 7 > ${g4.y + 2} };`, 'g.byId.gem4.taken', 6);
      check('the gem over the wheel is flown to', wheelGem.met);
    },
  },
  {
    stage: 'the pump turned',
    async run({ read, waitFor, check, shot, byId, walk, drive, goTo, f1, at }) {
      // Beat 2's end. Under the well to the lift, and up on it once the well is full.
      await goTo(at.lift2, 10);
      const full = await waitFor(() => sluice.game.byId.well2.out >= 0.96, 30);
      check('the well fills', full, `${(await read(() => sluice.game.byId.well2.out)).toFixed(2)}`);
      // Ridden until it stops: level with the upper floor, or a hop under it if the well stands a
      // little short of full.
      const top = byId.lift2.y * TILE - byId.lift2.travel;
      const ride = await drive('return {};', `g.player.onGround && t > 1 && g.byId.lift2.rise >= g.byId.lift2.charge * g.byId.lift2.travel - 0.5`, 12);
      check('and the lift beside it rises with the player to the upper floor', ride.met && ride.feet <= top + 8, `feet at ${f1(ride.feet)}, the upper floor at ${top}, in ${f1(ride.t)}s`);
      await shot('3-upper');
    },
  },
  {
    stage: 'the golden shaft',
    async run({ read, waitFor, waitGame, check, shot, byId, walk, drive, goTo, f1, pump, at }) {
      // Beat 3. With the small stream still on, the pump turns at its pace: one step.
      const one = await pump();
      const gold0 = await read(() => sluice.game.byId.goldWater.out);
      check('turned by the small stream alone, the pump passes what the header lets through, and the golden shaft stays dry', gold0 < 0.1, `the pump at ${one.drive.toFixed(3)} of its turn, the shaft ${gold0.toFixed(2)} full`);
      // To the second lever at the far end of the upper floor, through the shaft's hatches.
      const lv = await walk('left', 'g.byId.lever2.on', 12);
      check('the second lever is walked to and thrown: the lifted water falls back over the wheel', lv.met, `${f1(lv.t)}s`);
      const faster = await waitFor(() => sluice.game.byId.lifter.drive > 0.05, 15);
      const two = await pump();
      check('turned by both streams at once, the pump goes faster', faster && two.drive > one.drive, `${one.drive.toFixed(3)} then ${two.drive.toFixed(3)} of its turn, its well counting ${two.n}`);
      await shot('3-faster');
      const t0 = await read(() => sluice.game.time);
      const goldFull = await waitFor(() => sluice.game.byId.goldWater.out > 0.85, 30);
      const t1 = await read(() => sluice.game.time);
      check('and the header runs over into the golden shaft, which fills', goldFull, `${f1(t1 - t0)}s`);
      // Into the shaft through its hatch, and up on the float to the golden gem.
      await goTo(at.shaft, 8);
      const gem = byId.gem11;
      const up = await drive(`return { left: g.player.x + 5 > ${gem.x + 2}, right: g.player.x + 5 < ${gem.x - 2}, jet: g.player.wet < 0.2 };`, 'g.byId.gem11.taken', 15);
      check('the golden gem at the top of the full shaft is floated up to', up.met, `${f1(up.t)}s`);
      await shot('3-gold');
      // The way out the play takes is up out of the water at its top and over its glass into the
      // hall, and down to the upper floor. (Diving back down the shaft was once out of a tank's
      // reach; since a dive lasts twice as long it may not be, and nothing here rests on it.)
      const wall = (byId.goldWater.x + byId.goldWater.w + 1) * TILE;
      const over = await drive(`return { jet: g.player.x < ${wall} || g.player.y < 24, right: true };`, `g.player.x > ${wall + 4}`, 6);
      check('out of the top of the shaft and over its glass, into the hall', over.met, `${f1(over.t)}s`);
      const land = await drive(`return { right: g.player.x + 5 < ${wall + 12} };`, `g.player.onGround && g.player.y + 14 >= ${byId.lever2.y * TILE + 2 * TILE - 2}`, 10);
      check('and down the hall to the upper floor', land.met, `${f1(land.t)}s`);
    },
  },
  {
    stage: 'the loop closed',
    async run({ read, waitFor, waitGame, check, shot, byId, walk, drive, goTo, f1, pump, passed, at }) {
      // Beat 3's lesson. Down the lift's shaft to the first lever, and thrown back.
      const fell = await walk('right', `g.player.y + 14 >= ${byId.lift2.y * TILE - 2} && g.player.onGround`, 10);
      check('down the lift shaft to the pump room', fell.met, `${f1(fell.t)}s`);
      const back = await walk('left', '!g.byId.lever1.on', 15);
      check('the first lever is walked back to and thrown back', back.met);
      await waitGame(3);
      const p = await passed(30);
      const off = await read(() => !sluice.game.byId.lever1.on && sluice.game.byId.lever2.on);
      check('the pump keeps turning on the lifted water alone: the loop keeps itself going', off && p.arg.still < 0.5 && p.arg.n > 12000, `${Math.round(p.arg.n)} particles let through in 30s of the game, its turn between ${p.arg.lo} and ${p.arg.hi}, still for ${f1(p.arg.still)}s`);
      const trough = await read(() => sluice.game.byId.trough.out);
      check('and the small stream, set free, fills the trough', trough > 0.6, `${trough.toFixed(2)} full`);
      await shot('4-loop');
      // Up the lift again and across the trough afloat.
      await goTo(at.lift2, 12);
      const ride = await drive('return {};', `g.player.onGround && g.player.y + 14 <= ${byId.lift2.y * TILE - byId.lift2.travel + TILE}`, 12);
      check('up the lift again', ride.met);
      const cross = await drive('arg.still = g.player.onGround && Math.abs(g.player.vx) < 4 && t > 0.15 ? arg.still || t : 0; if (arg.still && t - arg.still > 0.05) arg.hop = t + 0.3; return { right: true, jet: t < arg.hop || (g.player.wet > 0.3 && (g.player.vy > 20 || g.player.x > ' + (at.farFloor - 24) + ')) };', `g.player.x > ${at.farFloor} && g.player.onGround`, 25, { still: 0, hop: 0 });
      check('and the trough is crossed afloat, to the far floor', cross.met, `${f1(cross.t)}s`);
      await shot('4-crossed');
      // The third lever, in the way across the far floor: the cistern is let out.
      const lv = await walk('right', 'g.byId.lever3.on', 6);
      check('the third lever is walked into and thrown: the cistern is let out', lv.met);
      const t0 = await read(() => sluice.game.time);
      const wet = await waitFor(() => sluice.sensors[sluice.game.byId.wheel4.slot * 4] > 10, 6);
      const t1 = await read(() => sluice.game.time);
      const door = await waitFor(() => sluice.game.byId.door4.open >= 1, 25);
      const t2 = await read(() => sluice.game.time);
      check('its water falls through the wheel under the floor, which winds the door', wet && door, `water at the wheel ${f1(t1 - t0)}s after the lever, the door open ${f1(t2 - t1)}s after that`);
      check('within about fifteen seconds of the water coming', t2 - t1 <= 16, `${f1(t2 - t1)}s`);
      await shot('5-door');
    },
  },
  {
    stage: 'the door open',
    async run({ read, waitFor, check, shot, byId, walk, f1 }) {
      // Through the door, and down the drop to the foot of the gate.
      const fall = await walk('right', `g.player.onGround && g.player.y + 14 >= ${byId.gate4.y * TILE + byId.gate4.h * TILE - 2}`, 12);
      check('through the door and down the drop to the gate', fall.met, `${f1(fall.t)}s`);
      const first = await waitFor(() => sluice.sensors[sluice.game.byId.bucket4.slot * 4] > 20, 15);
      const t1 = await read(() => sluice.game.time);
      const open = await waitFor(() => sluice.game.byId.gate4.open >= 1, 25);
      const t2 = await read(() => sluice.game.time);
      check('the water past the wheel fills the bucket, which opens the gate', first && open, `the gate open ${f1(t2 - t1)}s after the water came`);
      await shot('5-gate');
      const through = await walk('right', `g.player.x > ${(byId.gate4.x + byId.gate4.w) * TILE + 4}`, 6);
      check('and the gate is walked through', through.met);
    },
  },
  {
    stage: 'the gate open',
    async run({ read, waitFor, check, shot, byId, drive, goTo, f1, at }) {
      // The last room: the well fills under the lift.
      await goTo(at.lift4, 8);
      const t0 = await read(() => sluice.game.time);
      const full = await waitFor(() => sluice.game.byId.well4.out >= 0.95, 60);
      const t1 = await read(() => sluice.game.time);
      check('what the bucket runs over fills the well under the last lift', full, `${f1(t1 - t0)}s waited`);
      const ride = await drive('return {};', `g.player.onGround && g.player.y + 14 <= ${(byId.lift4.y - 21) * TILE}`, 14);
      check('and the lift rises with the player to the room at its top', ride.met, `feet at ${f1(ride.feet)}`);
      await shot('5-top');
    },
  },
  {
    stage: 'the last lift',
    async run({ read, check, shot, walk, f1 }) {
      const win = await walk('right', 'g.won', 8);
      check('the exit is walked to', win.met, `${f1(win.t)}s`);
      const clock = await read(() => ({ gems: sluice.game.tally.gems, blooms: sluice.game.tally.blooms, left: sluice.game.parts.filter((p) => p.kind === 'gem' && !p.taken).map((p) => p.id) }));
      check('every gem and the golden one', clock.gems.got === clock.gems.total, `${clock.gems.got} of ${clock.gems.total}${clock.left.length ? ', not ' + clock.left.join(' ') : ''}`);
      console.log(`  blooms: ${JSON.stringify(clock.blooms)}`);
      await shot('6-exit');
    },
  },
];

// Where the water of the level is counted (tools/water.mjs): a box round each vessel, then the level in bands of columns
// (tools/water/boxes.js, plans/meantime.md part 3).
export const rooms = boxesOf('five', [['west, the first pipe', 0, 40], ['the sump', 41, 79], ['the pump and the wells', 80, 99], ['the trough', 100, 124], ['east, the cistern and the last lift', 125, 179]]);
