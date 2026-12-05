// Level three, Floodgate, played through by tools/play.mjs on the real liquid: the first lever thrown by
// walking out of the alcove; the shaft filling from the header tank the lever opens, and the player, who has
// walked in and done nothing, carried to its top and out through its hatch onto the ledge; the riser over the
// ledge's end tried dry (a burn from its floor takes its low gem and falls short of the high ones); the lift
// ridden on the well's water; the second lever of the pair thrown at the dead end of the lift's alcove, which
// opens the gold tank and fills the riser, and the riser floated up to its golden gem and left by the hatch at
// its top and the chute down to the corridor; the fork's lever thrown both ways and the fountain carrying the
// player up; the cistern in the pit under the shallows filled by the second lever, flown to on one tank and
// floated in while the tank refills, and flown on to the far bank, where the third lever, thrown, finds the
// tipper dry; back over the full cistern, the second lever thrown off, and across again; the tipper winding
// the wheel and the last door; the exit; and the run kept as level three's best.
//
// Flights are flown with the real controls, held by the plays' pilot (tools/plays/pilot.js), which
// runs in the page and decides the controls once every step of the game, steering to a list of points
// as a player would: every flight in the run is flown, and nothing is teleported. What the pilot cannot
// show is that a person can fly as steadily; tools/reach.mjs is what shows each flight is within the
// jetpack's reach. Steered once a step, it flies the same at any speed: the tools play it at theirs, and
// `npm run plays` at 1.
import { TILE } from '../../src/level.js';
import { AT } from '../../src/levels/three.js';
import { pilotFor } from './pilot.js';
import { boxesOf } from '../water/boxes.js';

const H = 14;
const W = 10;
// The particles the shaft holds when it is full to its brim (the pit over its top, counted from the
// particles), measured on the GPU, 2026-11-18: 2130 to 2145 once the feed has filled it and every time
// after, with a player in it or not. It is counted full from this many.
export const SHAFT_FULL = 1900;
// The same of the riser: 2200 to 2230 at its brim, 2350 for a moment at the most as the stream first
// arrives; counted full from this many.
export const RISER_FULL = 2000;
// The seconds from the first lever's throw to the shaft's being full (1900 particles), at the most: 9.05 to
// 9.22 in ten rides from a lever thrown in the level's first second (tmp-measured on the GPU at speed 1,
// 2026-11-18), the shaft's water to the brim 8.5 seconds at the pipe's rate once its stock was there; the
// player, in it or not, makes no difference.
export const FILLS = 12;
// The seconds from the second lever's throw to the riser's being full (2000 particles), at the most: 7.9
// in the play, 9 to 10 with the stock still arriving.
export const RISES = 12;
// The particles the cistern holds when it is full to its rim (4 tiles deep, 6 across at the top): 650 to 690 once the stream has
// filled it, kept for as long as it was watched (a minute); counted full from this many, in 3 seconds of the second lever at the most.
export const CISTERN_FULL = 580;
export const CISTERNS = 8;
// The seconds from the last door's opening to both sprouts by the tipper being in flower, at the most.
const BLOOMS = 60;

// The helpers the beats share, made from the level and the kit: nothing here touches the page until a
// beat calls it. `ensure` puts the play's record and its pilot in the page if they are not there, as
// at the start of every beat, so that a beat begun from a kept state has them too.
export function setup({ read, waitFor, gameTime, byId }) {
  const f2 = (v) => (typeof v === 'number' ? v.toFixed(2) : String(v));
  // The middle of the riser's high gem, from the level.
  const GEM_HIGH = byId.gem5.y;
  const steer = pilotFor({ read });
  // Every step of the game, what the timed beats and the tipper need, kept in the page by the pilot: the
  // time, whether each lever of the first room is on (the first, then the second), the player, the
  // tipper, the door, the wheel and the lever of the shallows, and whether the player stands and how wet
  // and how full of fuel they are. Put in place at the start of every beat if it is not there, so that
  // a beat begun from a kept state has it too, and with it a count of the particles in a box of tiles.
  const ensure = async () => {
    await read(() => {
      window.__count = async (x0, y0, x1, y1) => {
        const w = await sluice.water();
        const bin = atob(w.cells);
        let n = 0;
        for (let cy = y0 * 4; cy < (y1 + 1) * 4; cy++) for (let cx = x0 * 4; cx < (x1 + 1) * 4; cx++) n += bin.charCodeAt(cy * w.w + cx);
        return n;
      };
    });
    return steer.record('__rec', `(g) => [g.time, g.byId.lever0.on ? 1 : 0, g.player.x, g.player.y + 14, g.byId.tipper.state, g.byId.door.open, g.byId.wheel.omega, g.byId.lever2.on, g.player.onGround ? 1 : 0, g.player.wet, g.player.fuel, g.byId.leverG.on ? 1 : 0, g.byId.lever3.on && !g.byId.lever2.on ? 1 : 0]`, 40000);
  };
  // A flight through points (tools/plays/pilot.js says what a point is).
  const pilot = (points, limit = 12) => steer.fly(points, limit);
  const fly = async (name, points, limit) => {
    const r = await pilot(points, limit);
    if (!r.ok) console.log(`     the pilot did not finish "${name}": point ${r.i + 1} of ${points.length}, at ${f2(r.x)},${f2(r.feet)} after ${f2(r.t)}s (${r.why})`);
    return r.ok;
  };
  const player = () => read(() => ({ ...sluice.game.player, feet: sluice.game.player.y + 14 }));
  // Walks with a control held until a condition in the page holds, or the game's clock runs out:
  // held and let go on the step it first holds.
  const walk = async (controls, until, seconds) => (await steer.holdUntil(controls, until, seconds)).met;
  const said = (type, id) => read(([type, id]) => sluice.log.filter((e) => e.type === type && (!id || e.id === id)).map((e) => ({ ...e })), [type, id]);

  // Where things are, in level pixels.
  const ledge = AT.ledge * TILE;
  const floor = AT.floor * TILE;
  const nearBank = AT.shallows.x0 * TILE;
  const farBank = (AT.shallows.x1 + 1) * TILE;
  const head = AT.head * TILE;
  const low = AT.low * TILE;
  // The glass shaft: its inside, and the bay outside its door.
  const tube = { x0: AT.tube.x0 * TILE, x1: (AT.tube.x1 + 1) * TILE };
  const bay = (AT.tube.x1 + 3) * TILE;
  // The riser's inside, and its floor, its sill and its brim.
  const rs = AT.riser;
  const riser = { x0: rs.x0 * TILE, x1: (rs.x1 + 1) * TILE, floor: rs.floor * TILE, sill: rs.sill * TILE, brim: (rs.slot + 1) * TILE };
  // The particles in a box of tiles now, and the shaft's and the riser's.
  const count = (x0, y0, x1, y1) => read(([x0, y0, x1, y1]) => window.__count(x0, y0, x1, y1), [x0, y0, x1, y1]);
  const shaftN = () => count(AT.tube.x0, AT.tube.top, AT.tube.x1, AT.floor - 1);
  const riserN = () => count(rs.x0, rs.top, rs.x1, rs.floor - 1);
  // Waits, in the game's clock, until a box of tiles holds `n` particles; the seconds it took, or null.
  const until = async (box, n, most) => {
    const t0 = await gameTime();
    const ok = await waitFor(new Function(`return window.__count(${box.join(',')}).then((c) => c >= ${n});`), most);
    return ok ? (await gameTime()) - t0 : null;
  };
  // The game's clock at the step a lever of the first room was last thrown on, from the step record.
  const thrownAt = (which = 1) => read((which) => window.__rec.findLast((s, i, r) => s[which] && i > 0 && !r[i - 1][which])?.[0] ?? null, which);
  // Into the wall beside the nozzle, and wait to be carried up; a player not taken up steps back and
  // walks in again, and so does the play, twice: once in eight rides or so, the column, though on and
  // full, did not take up a player stood there for twelve seconds, and took them on the next walk in.
  // What each try saw is kept, for a ride that fails: where the player stood, how high the column
  // took them, and whether the fountain was on.
  const tries = [];
  const ride = async () => {
    tries.length = 0;
    for (let i = 0; i < 3; i++) {
      if (i) await walk({ left: true }, new Function(`return sluice.game.player.x < ${(AT.nozzle.x - 4) * TILE};`), 3);
      await walk({ right: true }, new Function(`return sluice.game.player.vx === 0 && sluice.game.player.x > ${(AT.nozzle.x - 3) * TILE};`), 6);
      const t0 = await gameTime();
      const up = await waitFor(new Function(`return sluice.game.player.y + 14 <= ${head + 6};`), 12);
      tries.push(await read((t0) => ({ x: +window.__rec.find((s) => s[0] >= t0)?.[2].toFixed(1), top: +Math.min(...window.__rec.filter((s) => s[0] >= t0).map((s) => s[3])).toFixed(1), on: sluice.game.byId.fountain.on, column: Math.round(sluice.sensors[sluice.game.byId.fountain.slot * 4]) }), t0));
      if (up) return true;
    }
    return false;
  };
  // Off the column and onto the ledge, stopping short of the second lever beyond it.
  // The column holds the feet about level with the ledge, a little under it or over it as its water
  // comes and goes: a short burn over the ledge's edge, and down onto it.
  const offColumn = () => fly('off the column onto the ledge', [{ x: 68 * TILE + 4, feet: head - 8, tol: 6 }, { x: 70 * TILE + 2, land: true, tol: 3 }], 5);
  // From the start to the ledge over the first room, as a player goes who does nothing in the shaft: out
  // of the alcove (which throws the first lever), left through the shaft's door, and no key held from
  // there, the water carrying them to its top; then a step onto the ledge. Gives back what it saw: the
  // lever's throw and the time the shaft took to be full, by the clock, the time the player was on the
  // ledge, and whether they were. `before` is what the player does first, once out of the alcove.
  const toLedge = async () => {
    const out = await walk({ left: true }, () => sluice.game.byId.lever0.on, 6);
    const thrown = await thrownAt();
    // Into the shaft: left, through the door at its foot, until the middle of the player is inside.
    const inside = await walk({ left: true }, new Function(`return sluice.game.player.x + 5 <= ${tube.x1 - 4};`), 6);
    const enteredAt = await gameTime();
    // Nothing held: the water carries them up.
    const up = await steer.wait(`g.player.y + 14 <= ${ledge + 6}`, 40);
    const stepped = await steer.holdUntil({ right: true }, `g.player.onGround && g.player.x >= ${tube.x1 + 8} && g.player.y + 14 === ${ledge}`, 6);
    return { out, thrown, inside, enteredAt, up: up.met, upAt: up.at, onLedge: stepped.met, steppedAt: stepped.at, feet: up.feet };
  };
  return { f2, GEM_HIGH, ensure, steer, pilot, fly, player, walk, said, ledge, floor, nearBank, farBank, head, low, tube, bay, riser, count, shaftN, riserN, until, thrownAt, ride, tries, offColumn, toLedge };
}

export async function opening({ read, waitGame, shot }) {
  console.log(`particles: ${await read(() => sluice.particles)}, post pass: ${await read(() => sluice.posted)}`);
  await waitGame(1);
  await shot('0-start');
}

// One beat for each stage the play comes to, in the order it comes to them. Not come to by the play,
// and so begun at by no beat: 'under the shallows, the fountain off' and 'the far bank, the door wound'
// (the player is on the far bank before the door is wound, and at the door after), and 'the top of the
// riser', which the beat of 'the riser full' comes to as it floats up.
export const beats = [
  {
    stage: 'start',
    async run(kit) {
      const { read, waitGame, check, shot, f2, ensure, shaftN, toLedge, ledge } = kit;
      await ensure();
      console.log('-- beat one: the first lever and the shaft');
      const before = await read(() => ({ on: sluice.game.byId.lever0.on, x: sluice.game.player.x, box: sluice.game.byId.lever0.box }));
      check('the first lever is off at the start and the player is outside its box', !before.on && before.x >= before.box.x + before.box.w, `the player at ${f2(before.x)}, the lever's box from ${before.box.x} to ${before.box.x + before.box.w}`);
      // Walked out of the alcove into the bay, the lever is thrown; on through the shaft's door and
      // standing still inside, the water carries the player up and out onto the ledge.
      const r = await toLedge();
      check('walked out of the alcove, the first lever is thrown on', r.out && r.thrown !== null && r.thrown < 3, `thrown at ${f2(r.thrown)}s of the game`);
      check(`in the shaft, no key held, the water carries the player to its top within ${FILLS} seconds of the lever`, r.up && r.upAt - r.thrown <= FILLS, `the feet at ${f2(r.feet)}, the ledge at ${ledge}; the player in the shaft ${f2(r.enteredAt - r.thrown)}s after the lever, at its top ${f2(r.upAt - r.thrown)}s after it`);
      await shot('1-carried');
      await waitGame(0.3);
      const stood = await kit.player();
      check('and a step to the right puts them on the ledge, with the gem the water brings them to taken', r.onLedge && stood.onGround && stood.feet === ledge && (await read(() => sluice.game.byId.gem3.taken)), `on the ledge ${f2(r.steppedAt - r.thrown)}s after the lever, at ${f2(stood.x + 5)},${f2(stood.feet)}`);
      // The shaft full, and left full: the count of its particles, now and a few seconds on.
      const n1 = await shaftN();
      await waitGame(4);
      const n2 = await shaftN();
      check(`the shaft stands full, from ${SHAFT_FULL} particles, and stays full`, n1 >= SHAFT_FULL && n2 >= SHAFT_FULL, `${n1} particles, and ${n2} four seconds on`);
      await shot('1-ledge');
    },
  },
  {
    stage: 'the shaft full',
    async run(kit) {
      const { read, waitGame, check, shot, f2, ensure, steer, fly, player, walk, ledge, riser, GEM_HIGH } = kit;
      await ensure();

      // ---- The riser over the ledge's end, dry: along the ledge, up the column beside the header tank
      // to the sill at its door, in, and a burn held from its floor until the tank is dry.
      console.log('-- the riser, dry');
      await shot('2-riser-from-ledge');
      await steer.walkTo(AT.riser.sill * TILE - 6, 5);
      const sillUp = await fly('up the column to the sill at the riser\'s door', [{ x: AT.riser.sill * TILE - 6, feet: riser.floor - 14, tol: 5 }, { x: riser.sill + 5, land: true, tol: 3 }], 8);
      const onSill = await player();
      check('from the ledge a burn up the column beside the header tank puts the player on the sill at the riser\'s door', sillUp && onSill.onGround && onSill.feet === riser.floor && onSill.x >= riser.sill - 4, `at ${f2(onSill.x + 5)},${f2(onSill.feet)}, the sill's floor at ${riser.floor}`);
      const inRiser = await steer.walkTo((riser.x0 + riser.x1) / 2, 4);
      await waitGame(0.3);
      const stoodIn = await player();
      check('walked in at the door, they are standing on the riser\'s floor', inRiser.met && stoodIn.onGround && stoodIn.x + 5 >= riser.x0 && stoodIn.x + 5 <= riser.x1, `at ${f2(stoodIn.x + 5)},${f2(stoodIn.feet)}`);
      await shot('2-riser-dry');
      // A burn held until the tank is dry: up past the low gem, and short of the high ones.
      const t1 = await kit.gameTime();
      await steer.burn('g.player.fuel <= 0', 4);
      await steer.wait('g.player.onGround', 8);
      const peak = await read((t1) => Math.min(...window.__rec.filter((s) => s[0] >= t1).map((s) => s[3])), t1);
      const got = await read(() => ['gem4', 'gem5', 'gem6'].map((id) => sluice.game.byId[id].taken));
      // The high gem's lower edge is 5 under its middle (40), and the player's head is 14 over their feet.
      const clear = peak - 14 - (GEM_HIGH + 5);
      check('a burn held from the riser\'s floor takes its low gem and falls short of the high one and the golden one', got[0] && !got[1] && !got[2] && clear > 0, `the feet up to ${f2(peak)}, the high gem's lower edge at ${GEM_HIGH + 5}, so the head ${f2(clear)}px short of it; taken: ${got.join(', ')}`);
      await shot('2-riser-burn');
      // Out of the door and down onto the ledge, and under the chute's foot: a burn held from the corridor's
      // floor there is far short of the hatch at the chute's top.
      await walk({ left: true }, new Function(`return sluice.game.player.x + 5 < ${riser.sill - 4};`), 4);
      await steer.wait('g.player.onGround', 4);
      const under = ((AT.riser.chute.x0 + AT.riser.chute.x1 + 1) / 2) * TILE;
      await walk({ right: true }, new Function(`return sluice.game.player.x + 5 >= ${under - 24};`), 6);
      await fly('to the middle of the chute\'s foot', [{ x: under, land: true, tol: 1 }], 6);
      await steer.wait('g.player.fuel >= 0.99', 8);
      const chuteX = (await player()).x + 5;
      const t2 = await kit.gameTime();
      await steer.burn('g.player.fuel <= 0', 4);
      await steer.wait('g.player.onGround', 8);
      const peak2 = await read((t2) => Math.min(...window.__rec.filter((s) => s[0] >= t2).map((s) => s[3])), t2);
      const hatchFoot = (AT.riser.out + 2) * TILE;
      const goldTaken = await read(() => sluice.game.byId.gem6.taken);
      check('under the chute, a burn held from the corridor\'s floor until the tank is dry is far short of the hatch at its top', peak2 - hatchFoot >= 80 && peak2 < ledge - 140 && !goldTaken, `from ${f2(chuteX)}, in the chute's foot, the feet up to ${f2(peak2)}, the hatch's foot at ${hatchFoot}: ${f2(peak2 - hatchFoot)}px short`);
      // Along the corridor towards the fork, as far as the stage that begins there sets a player down.
      await walk({ right: true }, new Function(`return sluice.game.player.x + 5 >= ${38 * TILE};`), 8);
    },
  },
  {
    stage: 'along the corridor',
    async run(kit) {
      const { read, waitFor, check, shot, f2, ensure, fly } = kit;
      await ensure();

      // ---- Beat three: the fork. The stream fills the well while the fork's lever is off.
      console.log('-- beat three: the fork, the lift and the fountain');
      const well = await read(() => ({ out: sluice.game.byId.well.out, charge: sluice.game.byId.lift.charge }));
      check('the fork\'s lever off, the stream fills the well and charges the lift', well.charge > 0.2, `the well ${f2(well.out)} full`);
      const liftX = (AT.lift.x + AT.lift.w / 2) * TILE - W / 2;
      await fly('onto the lift', [{ x: liftX + W / 2, land: true, tol: 4 }], 6);
      const rose = await waitFor(() => sluice.game.byId.lift.rise >= sluice.game.byId.lift.charge * sluice.game.byId.lift.travel - 2 && sluice.game.byId.lift.rise > 30, 10);
      const top = await read(() => sluice.game.byId.lift.rise);
      check('and the lift rises with the player on it', rose, `risen ${f2(top)}px`);
      await shot('4-lift');
    },
  },
  {
    stage: 'the well full',
    async run(kit) {
      const { read, waitFor, check, shot, f2, ensure, fly, walk, until, thrownAt, riserN } = kit;
      await ensure();
      // A held burn up the shaft's side and in over the alcove's floor as soon as the feet clear it, to
      // land clear of the second lever at its dead end: the gems come to the player by the magnet.
      const alcove = await fly('into the gems\' alcove', [{ x: 296, feet: 96, tol: 8 }, { x: 292, land: true, tol: 6 }], 8);
      const lifted = await waitFor(() => ['gem8', 'gem9', 'gem10'].every((id) => sluice.game.byId[id].taken), 3);
      const untouched = await read(() => !sluice.game.byId.leverG.on);
      check("from the lift's top the player reaches the alcove and takes its three gems without touching the second lever at its dead end", alcove && lifted && untouched);
      await shot('3-alcove');
      // Walked on to the dead end, the second lever is thrown, and the riser fills.
      const thrown = await walk({ left: true }, () => sluice.game.byId.leverG.on, 4);
      const at = await thrownAt(11);
      check('walked into at the alcove\'s dead end, the second lever is thrown on', thrown && at !== null, `at ${f2(at)}s of the game`);
      await shot('3-lever-g');
      const took = await until([AT.riser.x0, AT.riser.top, AT.riser.x1, AT.riser.floor - 1], RISER_FULL, RISES + 6);
      const n = await riserN();
      check(`the riser is full within ${RISES} seconds of the second lever, and stays full`, took !== null && took <= RISES && n >= RISER_FULL, `${took === null ? 'never' : f2(took) + 's'} after the throw at the latest; ${n} particles now`);
      await fly('back down past the lift', [{ x: 300, feet: 98, tol: 6 }, { x: 327, feet: 98, tol: 4 }, { x: 327, land: true, tol: 4 }], 10);
    },
  },
  {
    stage: 'the riser full',
    async run(kit) {
      const { read, waitGame, waitFor, gameTime, check, shot, f2, ensure, steer, fly, player, walk, ledge, head, low, riser, ride, tries, offColumn } = kit;
      await ensure();

      // ---- The riser, full: back along the corridor, up the column to the sill, in at the door and
      // no key held; the water carries the player to the high gem and the golden one at its top. Out
      // through the hatch there, down the chute to the corridor.
      console.log('-- the riser, full');
      await steer.walkTo(AT.riser.sill * TILE - 6, 12);
      const up = await fly('up the column to the sill', [{ x: AT.riser.sill * TILE - 6, feet: riser.floor - 14, tol: 5 }, { x: riser.sill + 5, land: true, tol: 3 }], 8);
      await shot('3-riser-full');
      const inside = await walk({ right: true }, new Function(`return sluice.game.player.x + 5 >= ${riser.x0 + 6};`), 4);
      const t0 = await gameTime();
      const gold = await waitFor(() => sluice.game.byId.gem6.taken, 20);
      const afloat = await player();
      const gems = await read(() => ['gem5', 'gem6'].map((id) => sluice.game.byId[id].taken));
      check('in at the door of the full riser, no key held, the water floats the player to its top and the golden gem', up && inside && gold && gems.every(Boolean), `the golden gem taken ${f2((await gameTime()) - t0)}s after walking in; the feet at ${f2(afloat.feet)}, the brim at ${riser.brim}`);
      await shot('3-riser-gold');
      // Out of the hatch in the right wall at the top, into the chute, and down it to the corridor.
      const out = await walk({ right: true }, new Function(`return sluice.game.player.x >= ${(AT.riser.chute.x0 + 0.5) * TILE};`), 5);
      const down = await steer.wait(`g.player.onGround && g.player.y + 14 === ${ledge}`, 12);
      const landed = await player();
      check('and out through the hatch at the top, down the chute to the corridor\'s floor', out && down.met && landed.x > AT.riser.chute.x0 * TILE - 2 && landed.x < (AT.riser.chute.x1 + 1) * TILE, `landed at ${f2(landed.x + 5)},${f2(landed.feet)}`);
      await shot('3-chute');

      // ---- The fork's lever, thrown on: the flap swings, the stream goes right and the fountain wakes.
      await walk({ right: true }, new Function(`return sluice.game.player.x > ${(AT.lever1.x - 6) * TILE};`), 8);
      const lever1X = AT.lever1.x * TILE;
      const throwOn = await walk({ right: true }, () => sluice.game.byId.lever1.on, 6);
      await waitGame(1.5);
      const on = await read(() => ({ flap: sluice.game.byId.flap1.at, fountain: sluice.game.byId.fountain.on }));
      check('walked into, the fork\'s lever is thrown on: the flap swings and the fountain wakes', throwOn && on.flap === 6 && on.fountain, JSON.stringify(on));
      await shot('4-lever-on');
      await walk({ left: true }, new Function(`return sluice.game.player.x < ${lever1X - 30};`), 3);
      await waitGame(0.6);
      const throwOff = await walk({ right: true }, () => !sluice.game.byId.lever1.on, 4);
      await waitGame(1.5);
      const off = await read(() => ({ flap: sluice.game.byId.flap1.at, fountain: sluice.game.byId.fountain.on }));
      check('and thrown off again: the flap swings back and the fountain sleeps', throwOff && off.flap === 0 && !off.fountain, JSON.stringify(off));
      await walk({ left: true }, new Function(`return sluice.game.player.x < ${lever1X - 30};`), 3);
      await waitGame(0.6);
      await walk({ right: true }, () => sluice.game.byId.lever1.on, 4);
      // To the fountain: down the drop at the corridor's end, and along the low floor into the wall
      // beside the nozzle, where the column takes the player up.
      await walk({ right: true }, new Function(`return sluice.game.player.y + 14 >= ${low} && sluice.game.player.onGround;`), 6);
      const rideT = await gameTime();
      const carried = await ride();
      const rode = await read((t0) => { const r = window.__rec.filter((s) => s[0] >= t0); return { x: r[0]?.[2], top: Math.min(...r.map((s) => s[3])) }; }, rideT);
      await shot('5-fountain');
      // Read a moment after the landing: the ledge is grate in the column's spray, and once the feet were
      // read two pixels over it as they came to rest.
      console.log(`     RIDE: up the fountain on walk-in ${tries.length} of 3 ${JSON.stringify(tries)}`);
      const stepped = (await offColumn()) && (await waitGame(0.3), true) && Math.abs((await read(() => sluice.game.player.y + 14)) - head) <= 1;
      check('walked into the wall beside the nozzle, within three walk-ins the fountain carries the player up to its head, and they step off onto the ledge', carried && stepped, `carried from x ${f2(rode.x)} up to feet ${f2(rode.top)} on walk-in ${tries.length} of 3; now feet at ${f2((await player()).feet)}, the ledge at ${head}`);
      const sprays = await waitFor(() => sluice.game.byId.sprout1.open && sluice.game.byId.sprout2.open, 15);
      check("the fountain's spray waters the sprout at its head, and its spill the one on the low floor", sprays, await read(() => ['sprout1', 'sprout2'].map((id) => `${id} ${sluice.game.byId[id].water.toFixed(2)}`).join(', ')));
    },
  },
  {
    stage: 'the fountain running',
    async run(kit) {
      const { read, waitGame, waitFor, gameTime, check, shot, f2, ensure, steer, fly, player, walk, farBank, nearBank } = kit;
      await ensure();

      // ---- Beat four: the shallows and the cistern. The second lever, on the near bank, is thrown on by
      // walking on from the fountain's head: the stream falls into the cistern in the pit, which fills in a
      // few seconds and keeps what it is given. The player flies to it on one tank, lands afloat, floats
      // while the tank refills, and flies on to the far bank, where the third lever is in the way: thrown
      // on, it finds the tipper dry, since the stream is still going into the cistern. Back over the full
      // cistern to the near bank, where the second lever is thrown off by landing in it, and across again:
      // the stream goes on to the tipper.
      console.log('-- beat four: the shallows and the cistern');
      const throw2 = await walk({ right: true }, () => sluice.game.byId.lever2.on, 6);
      const lever2On = await read(() => window.__rec.findLast((s, i, r) => s[7] && i > 0 && !r[i - 1][7])?.[0] ?? null);
      check(
        'walked on from the fountain\'s head, the second lever is thrown on and the flap over the cistern swings',
        throw2 && lever2On !== null && (await waitFor(() => sluice.game.byId.flap3.at === 6, 2)),
        `the player at ${await read(() => `${sluice.game.player.x.toFixed(1)},${(sluice.game.player.y + 14).toFixed(1)}`)}`,
      );
      await steer.walkTo(nearBank - 6, 4);
      await shot('6-lever2');
      const cis = [AT.cistern.x0 + 1, AT.cistern.rim, AT.cistern.x1 - 1, AT.cistern.floor - 1];
      const filled = await kit.until(cis, CISTERN_FULL, CISTERNS + 6);
      const dry = await kit.count(...cis);
      check(`the stream fills the cistern within ${CISTERNS} seconds of the second lever`, filled !== null && filled <= CISTERNS, `${filled === null ? 'never' : f2(filled) + 's'} after the throw at the latest; ${dry} particles`);
      await shot('6-cistern-full');
    },
  },
  {
    stage: 'the cistern full',
    async run(kit) {
      const { read, waitGame, waitFor, gameTime, check, shot, f2, ensure, steer, fly, player, walk, farBank, nearBank } = kit;
      await ensure();
      const cis = [AT.cistern.x0 + 1, AT.cistern.rim, AT.cistern.x1 - 1, AT.cistern.floor - 1];
      // The middle of the cistern: its water, afloat.
      const mid = ((AT.cistern.x0 + AT.cistern.x1 + 1) / 2) * TILE;
      const toCistern = (from) => fly('over the pit to the cistern, and afloat in it', [{ x: from, feet: 204, tol: 6, pass: true }, { x: mid, feet: 212, tol: 6, pass: true }, { x: mid, feet: 232, drop: true, wet: 0.7, paced: true }], 10);
      const aboard = await toCistern(nearBank - 6);
      const afloat = await steer.wait('g.player.wet > 0.7 && g.player.fuel >= 0.99', 14);
      const inWater = await player();
      check('flown to on one tank, the player lands afloat in the cistern and floats while the tank refills', aboard && afloat.met, `afloat at ${f2(inWater.x + 5)},${f2(inWater.feet)}, wet ${f2(inWater.wet)}, fuel ${f2(inWater.fuel)}`);
      await shot('6-afloat');
      const onward = await fly('on to the far bank', [{ x: mid, feet: 206, tol: 5 }, { x: farBank - 40, feet: 206, tol: 8, pass: true }, { x: farBank + 12, feet: 214, tol: 8, pass: true }, { x: farBank + 12, land: true, tol: 3 }], 10);
      await waitGame(0.3);
      const far = await player();
      check('and flown on to the far bank', onward && far.x >= farBank && far.onGround, `at ${f2(far.x + 5)},${f2(far.feet)}`);
      await shot('8-far-bank');
      // The third lever is in the way to the hall, and is thrown by walking on into it: a player who finds it
      // thrown off (it is thrown every time it is walked into) goes back out of it and in again.
      const throw3 = async () => {
        for (let i = 0; i < 3 && !(await read(() => sluice.game.byId.lever3.on)); i++) {
          await walk({ right: true }, () => sluice.game.byId.lever3.on, 4);
          if (!(await read(() => sluice.game.byId.lever3.on))) await walk({ left: true }, new Function(`return sluice.game.player.x + 10 <= ${AT.lever3.x * TILE};`), 3);
          await waitGame(0.6);
        }
        return read(() => sluice.game.byId.lever3.on);
      };
      const lever3 = await throw3();
      await walk({ left: true }, new Function(`return sluice.game.player.x + 10 <= ${AT.lever3.x * TILE};`), 3);
      await waitGame(8);
      const dryTipper = await read(() => ({ fill: sluice.game.byId.tipper.fill, state: sluice.game.byId.tipper.state, wheel: sluice.game.byId.wheel.progress }));
      check('the third lever thrown, the tipper is dry while the stream goes into the cistern', lever3 && dryTipper.wheel === 0 && dryTipper.fill < 5, JSON.stringify(dryTipper));
      // Back over the full cistern to the near bank, landing in the second lever, which throws it off.
      const there = await toCistern(farBank + 6);
      await steer.wait('g.player.wet > 0.7 && g.player.fuel >= 0.99', 14);
      const back = await fly('back to the near bank', [{ x: mid, feet: 206, tol: 5 }, { x: nearBank - 20, feet: 204, tol: 8, pass: true }, { x: nearBank - 8, land: true, tol: 4 }], 10);
      const off = await waitFor(() => !sluice.game.byId.lever2.on, 3);
      const kept = await kit.count(...cis);
      check('back over the full cistern, landing in the second lever throws it off, and the cistern has kept its water', there && back && off && kept >= CISTERN_FULL, `${kept} particles in it; the player at ${await read(() => `${sluice.game.player.x.toFixed(1)},${(sluice.game.player.y + 14).toFixed(1)}`)}`);
      await shot('6-back');
      const again = await toCistern(nearBank - 6);
      await steer.wait('g.player.wet > 0.7 && g.player.fuel >= 0.99', 14);
      const second = await fly('on to the far bank again', [{ x: mid, feet: 206, tol: 5 }, { x: farBank - 40, feet: 206, tol: 8, pass: true }, { x: farBank + 12, feet: 214, tol: 8, pass: true }, { x: farBank + 12, land: true, tol: 3 }], 10);
      await waitGame(0.3);
      const lever3Again = await throw3();
      const farT = await gameTime();
      check('and across again, with the third lever left thrown on, the second thrown back off', again && second && lever3Again && !(await read(() => sluice.game.byId.lever2.on)), `on the far bank ${f2(farT)}s`);

      console.log('-- beat five: the tipper and the last door');
      const tipX = (AT.tipper.x + AT.tipper.w) * TILE;
      // On the far bank the player watches the tipper throw twice onto the wheel, and goes down into the
      // hall as it comes back from the second throw, which is the gap to cross under its arc in: down past
      // its side, clear of where it swings, and along the hall's floor to the last door before it next
      // goes over. The door opens as the third throw lands, and now and then the fourth; gone down after
      // the first throw seen, the player was at the door at thirteen seconds, and the fourth throw kept
      // them waiting there five and a third.
      await fly('to the far bank\'s edge', [{ x: (AT.tipper.x - 1) * TILE, land: true, tol: 3 }], 4);
      // The gap is taken from its first step, watched for every step in the page: the tipper fills again
      // in a second and a half or so, and a gap seen a quarter of a second late, as a look every quarter
      // second sees it, was once too short to walk under the arc in. And the flight down begins on the
      // step the gap is seen, with no step lost between them.
      // A throw is counted only if it was seen to begin. The stream ran on to the tipper for a moment
      // before the landing in the third lever cut it off, so a throw from before the lever was thrown
      // again is often still open when the watch begins, 0.3 seconds or so after it: counted, it sent
      // the player down a throw early (1 play in 12, at the door 10 seconds after the lever and not
      // 15), and when the door then wanted its fourth throw they stood at it 5.9 seconds.
      // The third lever is in the way to the hall, and walked into once more it is thrown off: a player who sees its
      // lamps red goes back into it, and out.
      if (!(await read(() => sluice.game.byId.lever3.on))) {
        await walk({ left: true }, new Function(`return sluice.game.player.x + 5 <= ${AT.lever3.x * TILE - 4};`), 4);
        await waitGame(0.6);
        await walk({ right: true }, () => sluice.game.byId.lever3.on, 3);
        await walk({ right: true }, new Function(`return sluice.game.player.x + 5 >= ${(AT.lever3.x + 2) * TILE - 2};`), 3);
      }
      const lever3Final = await read(() => sluice.game.byId.lever3.on);
      // When the stream was sent on: the last step the third lever came on with the second off.
      const lever2T = await read(() => window.__rec.findLast((s, i, r) => s[12] && i > 0 && !r[i - 1][12])?.[0] ?? null);
      check('and with the third lever on and the second off, the stream is sent on to the tipper', lever3Final && lever2T !== null, `sent at ${f2(lever2T)}s`);
      const gapSeen = `(() => { const s = g.byId.tipper.state; if (arg.was === null) arg.first = s; else if (s === 'over' && arg.was !== 'over') arg.begun = true; arg.was = s; if (arg.begun && s === 'open') arg.open = true; if (arg.open && s === 'back') { arg.open = false; arg.begun = false; arg.gaps++; } return arg.gaps === 2; })()`;
      const [gapAt, downAt] = await steer.chain(steer.spec.drive({}, gapSeen, 25, { was: null, first: null, begun: false, open: false, gaps: 0 }), steer.spec.fly([{ x: tipX + 14, feet: 270, tol: 10 }, { x: tipX + 50, land: true, tol: 12 }], 8));
      const gap = gapAt.met;
      const crossT = gapAt.at;
      if (!downAt.ok) console.log(`     the pilot did not finish "down past the tipper to the hall floor": point ${downAt.i + 1} of 2, at ${f2(downAt.x)},${f2(downAt.feet)} after ${f2(downAt.t)}s (${downAt.why})`);
      const down = downAt.ok;
      await shot('9-hall');
      const doorX = AT.door.x * TILE - W - 2;
      await walk({ right: true }, new Function(`return sluice.game.player.x >= ${doorX} || sluice.game.byId.door.open >= 1 && sluice.game.player.x > ${doorX - 40};`), 6);
      const atDoorT = await gameTime();
      const under = await read(([t0, x0, x1]) => window.__rec.filter((s) => s[0] >= t0 && s[2] > x0 && s[2] < x1).map((s) => s[4]), [crossT, tipX, (AT.wheel.x + AT.wheel.w) * TILE]);
      // Between throws is while no water is thrown: the tipper may be filling, settling or tipping over,
      // but not standing open over the hall pouring what it held.
      check('between throws, the player goes down and walks under the arc to the last door', gap && down && !under.includes('open'), `${under.length} steps under the arc, the tipper ${[...new Set(under)].join(', ')}`);
      // The door is waited for in the record, which notes it on the step after the one that opens it: asked
      // of the game, the script was once here before that step, found no opening in the record, and failed
      // the check below with the door open (1 play in 18, the player there before the door).
      const door = await waitFor(() => window.__rec.at(-1)?.[5] >= 1, 60);
      // The door's opening is the first step after the second lever is thrown that it stands open.
      const doorAt = await read((t0) => window.__rec.find((s) => s[0] >= t0 && s[5] >= 1)?.[0] ?? null, lever2T);
      const wound = await read(() => sluice.game.byId.wheel.progress);
      const waited = Math.max(0, doorAt - atDoorT);
      check('the tipper throws, again and again, and its throws wind the wheel and open the last door', door && wound >= 1, `the door open ${f2(doorAt - lever2T)}s after the second lever; the wheel ${f2(wound)}`);
      check(
        'the door is open within thirty seconds of the second lever, and the player waits at it five at most',
        doorAt !== null && doorAt - lever2T <= 30 && waited <= 5,
        `open ${f2(doorAt - lever2T)}s after the lever; the player on the far bank ${f2(farT - lever2T)}s and at the door ${f2(atDoorT - lever2T)}s after it, so waited ${f2(waited)}s`,
      );
      console.log(`     DOOR: open ${f2(doorAt - lever2T)}s after the second lever; far bank at ${f2(farT - lever2T)}s, at the door ${f2(atDoorT - lever2T)}s, waited ${f2(waited)}s; the tipper was "${gapAt.arg.first}" when the watch began`);
      // How long the sprout beyond the wheel takes goes by how much of each throw carries that far: both
      // were in flower 21 to 46 seconds after the lever in 36 plays on the GPU (2026-11-21), which is up to
      // 30.4 after the door, where the wait was 30 and one play of the 36 failed at 0.91 drunk.
      const bloomed = await waitFor(() => sluice.game.byId.sprout3.open && sluice.game.byId.sprout4.open, BLOOMS);
      check(
        'what the tipper spills waters the sprout behind it, and only a throw reaches the one beyond the wheel',
        bloomed,
        `${await read(() => ['sprout3', 'sprout4'].map((id) => `${id} ${sluice.game.byId[id].water.toFixed(2)}`).join(', '))}; seen ${f2((await gameTime()) - lever2T)}s after the lever`,
      );
      await shot('9-door');
      // Throws seen from the far side: each time the tipper went over between the player's reaching the
      // far bank and the moment they could go through the last door (there, and it open), and how hard
      // the wheel turned in the three seconds after, which is the throw landing on it: a throw spins it to
      // a turn and a half a second or so, and half a turn is counted. The wait for the sprouts, stood by
      // the open door, is not counted.
      const throws = await read(
        ([t0, t1]) => {
          const r = window.__rec;
          return r
            .filter((s, i) => i > 0 && s[0] >= t0 && s[0] < t1 && s[4] === 'over' && r[i - 1][4] !== 'over')
            .map((s) => ({ at: s[0], spin: Math.max(...r.filter((q) => q[0] >= s[0] && q[0] < s[0] + 3).map((q) => q[6])) }));
        },
        [farT, Math.max(atDoorT, doorAt ?? Infinity)],
      );
      const landed = throws.filter((t) => t.spin >= 0.5);
      check(
        'and from the far side the player sees throws land on the wheel',
        landed.length >= 2,
        `${throws.length} throws between the far bank and the door, at ${throws.map((t) => f2(t.at - lever2T)).join(', ')}s after the lever, the wheel spun to ${throws.map((t) => f2(t.spin)).join(', ')}`,
      );
    },
  },
  {
    stage: 'the door wound',
    async run(kit) {
      const { read, waitGame, check, shot, f2, ensure, walk, said } = kit;
      await ensure();
      const won = await walk({ right: true }, () => sluice.game.won, 6);
      const win2 = await said('win');
      check('through the last door to the exit', won && win2.length === 1 && win2[0].id === 'exit');
      await waitGame(0.3);
      await shot('10-exit');
      const end = await read(() => ({ best: sluice.best, at: sluice.game.wonAt, level: sluice.level.id, gems: sluice.game.tally.gems, blooms: sluice.game.tally.blooms, splits: sluice.splits }));
      check(
        "the run is kept as level three's best",
        end.level === 'three' && end.best.time !== null && end.best.time <= end.at + 1e-6 && end.best.gems >= end.gems.got && end.best.blooms >= end.blooms.got,
        `${f2(end.at)}s, ${end.gems.got} of ${end.gems.total} gems, ${end.blooms.got} of ${end.blooms.total} blooms; best ${JSON.stringify(end.best).slice(0, 160)}`,
      );
      console.log(`     SPLITS ${JSON.stringify(end.splits)}`);
    },
  },
];

// Where the water of the level is counted (tools/water.mjs): a box round each vessel, then the level in bands of columns
// (tools/water/boxes.js, plans/meantime.md part 3).
export const rooms = boxesOf('three', [['west, the shafts', 0, 30], ['the fork and the well', 31, 64], ['the fountain and the cistern', 65, 100], ['the tipper', 101, 145], ['east, the far bank', 146, 179]]);
