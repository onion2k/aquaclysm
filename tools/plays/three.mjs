// Level three, Floodgate, played through by tools/play.mjs on the real liquid: the frost coil taken
// by walking out of the alcove; in the glass shaft, unplugged, a puddle that does not lift a player
// who walks straight in, and a burn held from its floor that falls short of the ledge; one press of
// the freeze from the middle of the shaft's floor plugging the leak, and the water carrying the
// player, no key held, to the shaft's top; too slow, the frost thawing, the shaft draining and the
// player sinking back with it; a second press, the ride up again and a walk onto the ledge, with the
// seconds to spare before that frost would thaw; the gold stair climbed on two frozen troughs; the
// lift ridden on the well's water; the first lever thrown both ways and the fountain carrying the
// player up; the shallows waded into (and fallen through) and then crossed on frost; the tipper
// winding the wheel and the last door; the exit; and the run kept as level three's best.
//
// The shaft is played as its trials played it: each press is made from the middle of its floor, never
// against the left lip (the one press in nineteen of the trials that left a slow leak), and only once
// the pipe's stream stands in the slots under the floor. What the play found the room does besides is
// said where it waits for it (STAND, SETTLED, SLOTS_FULL).
//
// Flights are flown with the real controls, held by the plays' pilot (tools/plays/pilot.js), which
// runs in the page and decides the controls once every step of the game, steering to a list of points
// as a player would: every flight in the run is flown, and nothing is teleported. The freeze is
// pressed as a player presses it, for a step, while the pilot holds the player where it is to be
// thrown. What the pilot cannot show is that a person can fly as steadily; tools/reach.mjs is what
// shows each flight is within the jetpack's reach. Steered once a step, it flies the same at any
// speed: the tools play it at theirs, and `npm run plays` at 1.
import { TILE } from '../../src/level.js';
import { AT } from '../../src/levels/three.js';
import { pilotFor } from './pilot.js';

const H = 14;
const W = 10;
// How long the play stands in the unplugged shaft before it presses, in seconds of the game's clock:
// as long as a player takes to walk in and press. Not longer: stood still at the middle of the floor,
// the player was lifted off it 4.2 to 4.4 seconds on, every time of five (on the GPU, at speed 4 and
// at 1), to feet 13 to 15 pixels over the floor against the left lip, and held there, on the sheet
// the pipe's stream throws across the shaft. That is the room's to mend, not the play's to hide.
const STAND = 3;
// How deep the water stands in the shaft two seconds after a press that plugs it, in pixels, at the
// least: plugged, it stood 52 to 82 deep then; a press that left a slow leak, 24 to 32, and the shaft
// stood there and never filled.
const FILLS = 40;
// The most a puddle stands, in pixels over the shaft's floor, as the play reads it from the particles:
// the pipe's stream, thrown across at a standing player's chest, two tiles up, and running down the
// left wall, reads as water to there now and then (16 seen once), and 0 to 6 otherwise.
const PUDDLE = 16;
// The most the water stands over the shaft's floor once it has drained, as the play reads it: the
// puddle, and the pipe's stream running down from its spout two tiles up, which a moment after the
// drain read as water to 18 and 20 pixels (the shaft full is 184).
const DRAINED = 24;
// The particles in the shaft's slots, under its floor, when they stand full of the pipe's stream: 100
// or so before every press that plugged at once; 70 to 79 just after the shaft had drained, when a
// press froze 4 to 17 cells and left a slow leak five times in eleven.
const SLOTS_FULL = 95;
// How far into the level, in seconds of the game's clock, the play waits in the bay before its first
// press: the pipe's stream stands in the shaft's slots by then (see the press).
const SETTLED = 12;

// The shallows crossed on frost, as the play makes it and a harness makes it from fresh games: out
// over the water, a hover twelve pixels over it, the flame let go, and the press as the falling feet
// pass six pixels over it, so that the player lands on the ice; again further out. Handed the play's
// `fly`, `frostIn`, `player` and `onFrost`; gives back whether each hop came to rest, where the
// player stood after each, and the frost each press left under the feet.
//
// Why so. The pulse freezes water from four pixels under the feet, as they are when the ice forms,
// to thirteen under where they were when it was pressed. Pressed from a hover six pixels over the
// basin, the flame, which blows the water down and apart for twenty-two pixels under the feet, had
// cleared most of it from under the player: a press froze 0 to 7 cells (one in two hops had none
// to stand on, and a second press then found no charge), and twenty crossings fell through twice.
// Let fall from twelve pixels, the flame is off for the seven pixels before the press and the water
// has closed again under the player, the press is made thirteen pixels over the basin's floor, and
// the ice forms a step or two later with the feet a pixel or two over the surface: 15 to 25 cells
// in forty presses from fresh games, and twenty crossings in twenty.
export const SHALLOWS = { hops: [AT.shallows.x0 * TILE + 112, AT.shallows.x0 * TILE + 220], hover: 12, press: 5 };
export async function crossShallows({ read, fly, frostIn, player, onFrost }) {
  const surface = AT.shallows.y * TILE;
  const presses = [];
  const hop = async (name, x) => {
    const ok = await fly(name, [{ x, feet: surface - SHALLOWS.hover, tol: 2 }, { x, feet: surface - SHALLOWS.press, drop: true, freeze: true }, { x, land: true, tol: 3 }], 8);
    const ring = await read(() => sluice.game.byId.frost.ring);
    presses.push({ x, n: (await frostIn([x - 14, surface - 4, x + 14, surface + 10])).n, late: ring ? Math.round((ring.at - ring.asked) * 60) : null });
    return ok;
  };
  const a1 = await hop('out over the shallows, frozen on the way down, and onto it', SHALLOWS.hops[0]);
  const first = { ...(await player()), frost: await onFrost() };
  const a2 = await hop('further out, frozen again, and onto it', SHALLOWS.hops[1]);
  const second = { ...(await player()), frost: await onFrost() };
  return { a1, a2, first, second, presses };
}


// The helpers the beats share, made from the level and the kit: nothing here touches the page until a
// beat calls it. `ensure` puts the play's record and its pilot in the page if they are not there, as
// at the start of every beat, so that a beat begun from a kept state has them too.
export function setup({ read, waitFor, gameTime }) {
  const f2 = (v) => (typeof v === 'number' ? v.toFixed(2) : String(v));
  const steer = pilotFor({ read });
  // Every step of the game, what the timed beats and the tipper need, kept in the page by the pilot: a
  // record of the frost in the shaft's slots and the tile over them (its cells), the player, the tipper, the door, the wheel
  // and the second lever, and whether the player stands and how wet they are. Put in place at the
  // start of every beat if it is not there, so that a beat begun from a kept state has it too.
  const slots = { cx0: AT.tube.x0 * (TILE / 2), cx1: (AT.tube.x1 + 1) * (TILE / 2), cy0: (AT.floor - 1) * (TILE / 2), cy1: AT.trap.y * (TILE / 2) };
  const slotFrost = `(() => { let n = 0; for (let cy = ${slots.cy0}; cy < ${slots.cy1}; cy++) for (let cx = ${slots.cx0}; cx < ${slots.cx1}; cx++) if (g.mask[cy * 720 + cx] & 8) n++; return n; })()`;
  const ensure = () => steer.record('__rec', `(g) => [g.time, ${slotFrost}, g.player.x, g.player.y + 14, g.byId.tipper.state, g.byId.door.open, g.byId.wheel.omega, g.byId.lever2.on, g.player.onGround ? 1 : 0, g.player.wet, g.player.fuel]`, 40000);
  // A flight through points (tools/plays/pilot.js says what a point is).
  const pilot = (points, limit = 12) => steer.fly(points, limit);
  const fly = async (name, points, limit) => {
    const r = await pilot(points, limit);
    if (!r.ok) console.log(`     the pilot did not finish "${name}": point ${r.i + 1} of ${points.length}, at ${f2(r.x)},${f2(r.feet)} after ${f2(r.t)}s (${r.why})`);
    return r.ok;
  };
  const player = () => read(() => ({ ...sluice.game.player, feet: sluice.game.player.y + 14 }));
  const charges = () => read(() => 3 - sluice.game.byId.frost.spent.length);
  const waitCharges = (n) => waitFor(new Function(`return 3 - sluice.game.byId.frost.spent.length >= ${n};`), 30);
  // Whether the cell under the middle of the player's feet is frost, and so what they stand on.
  const onFrost = () =>
    read(() => {
      const g = sluice.game;
      const p = g.player;
      const cy = Math.floor((p.y + 14) / 2);
      for (let cx = Math.floor(p.x / 2); cx <= Math.floor((p.x + 9.999) / 2); cx++) if (g.mask[cy * 720 + cx] & 8) return true;
      return false;
    });
  // Walks with a control held until a condition in the page holds, or the game's clock runs out:
  // held and let go on the step it first holds.
  const walk = async (controls, until, seconds) => (await steer.holdUntil(controls, until, seconds)).met;
  const said = (type, id) => read(([type, id]) => sluice.log.filter((e) => e.type === type && (!id || e.id === id)).map((e) => ({ ...e })), [type, id]);

  // Where things are, in level pixels.
  const ledge = AT.ledge * TILE;
  const floor = AT.floor * TILE;
  const surface = AT.shallows.y * TILE;
  const nearBank = AT.shallows.x0 * TILE;
  const farBank = (AT.shallows.x1 + 1) * TILE;
  const head = AT.head * TILE;
  const low = AT.low * TILE;
  // The glass shaft: its inside, from the lip a cell thick up its left wall to its right wall, and the
  // middle of its floor, where the play stands to press (a press against the left lip was the one in
  // nineteen of the room's trials that left a slow leak); and the bay outside its door.
  const tube = { x0: AT.tube.x0 * TILE + 2, x1: (AT.tube.x1 + 1) * TILE };
  const middle = (tube.x0 + tube.x1) / 2;
  const bay = (AT.tube.x1 + 3) * TILE;
  // To the middle of the shaft's floor, to within a little over half a pixel, stood still with the
  // tank full (or, not `onFloor`, over it and still, wherever the water holds the player): walked to, braking short of it. The pilot's landing is near enough at three pixels,
  // and coming in from the door that left the player's side in the doorway, under the glass over the
  // door, which a burn from there rises two pixels into and stops.
  const toMiddle = (onFloor = true, most = 8) =>
    steer.spec.drive(
      `const d = ${middle} - (g.player.x + 5); return { right: d > 0.4 && g.player.vx < Math.min(60, d * 8), left: d < -0.4 && g.player.vx > Math.max(-60, d * 8) };`,
      onFloor
        ? `g.player.onGround && Math.abs(${middle} - (g.player.x + 5)) <= 0.6 && Math.abs(g.player.vx) < 1 && g.player.fuel >= 0.99`
        : `Math.abs(${middle} - (g.player.x + 5)) <= 0.6 && Math.abs(g.player.vx) < 1 && Math.abs(g.player.vy) < 10`,
      most,
    );
  // How deep the water stands in the shaft over its floor, in pixels, from where the particles are:
  // the lowest row of cells, counted up from the floor, whose cells across the shaft hold less than
  // one particle each on the mean (half the resting density), and the particles in the shaft.
  const depth = () =>
    read(async ([cx0, cx1, cyFloor, cyTop, cySlots]) => {
      const w = await sluice.water();
      const bin = atob(w.cells);
      let n = 0;
      let top = null;
      for (let cy = cyFloor - 1; cy >= cyTop; cy--) {
        let row = 0;
        for (let cx = cx0; cx < cx1; cx++) row += bin.charCodeAt(cy * w.w + cx);
        n += row;
        if (top === null && row / (cx1 - cx0) < 1) top = cy + 1;
      }
      // And the water in the slots, under the floor.
      let slots = 0;
      for (let cy = cyFloor; cy < cySlots; cy++) for (let cx = cx0; cx < cx1; cx++) slots += bin.charCodeAt(cy * w.w + cx);
      return { depth: (cyFloor - (top ?? cyTop)) * 2, n, slots };
    }, [tube.x0 / 2, tube.x1 / 2, floor / 2, AT.tube.top * (TILE / 2), AT.trap.y * (TILE / 2)]);
  // The frost standing in the shaft's slots, in cells, now.
  const plug = () => read(() => window.__rec.at(-1)[1]);
  // The frost in a box of level pixels, from the game's mask: how many cells, and their extent.
  const frostIn = (box) =>
    read(([x0, y0, x1, y1]) => {
      const m = sluice.game.mask;
      let n = 0;
      let top = Infinity;
      let left = Infinity;
      let right = -Infinity;
      for (let cy = Math.floor(y0 / 2); cy < Math.ceil(y1 / 2); cy++)
        for (let cx = Math.floor(x0 / 2); cx < Math.ceil(x1 / 2); cx++)
          if (m[cy * 720 + cx] & 8) {
            n++;
            top = Math.min(top, cy * 2);
            left = Math.min(left, cx * 2);
            right = Math.max(right, cx * 2 + 2);
          }
      return { n, top, left, right };
    }, box);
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
  return { f2, ensure, steer, pilot, fly, player, charges, waitCharges, onFrost, walk, said, ledge, floor, surface, nearBank, farBank, head, low, tube, middle, bay, depth, plug, toMiddle, frostIn, ride, tries, offColumn };
}

export async function opening({ read, waitGame, shot }) {
  console.log(`particles: ${await read(() => sluice.particles)}, post pass: ${await read(() => sluice.posted)}`);
  await waitGame(1);
  await shot('0-start');
}

// One beat for each stage the play comes to, in the order it comes to them. Not come to by the play,
// and so begun at by no beat: 'fallen through the shallows, the fountain off' (the play falls through
// with the fountain running) and 'the far bank, the door wound' (the player is on the far bank before
// the door is wound, and at the door after).
export const beats = [
  {
    stage: 'start',
    async run(kit) {
      const { read, waitGame, check, shot, ensure, walk, said } = kit;
      await ensure();
      check('the coil is on its plinth and the freeze is not wanted yet', !(await read(() => sluice.game.kit.has('frost'))) && !(await read(() => sluice.game.wants.freeze)));

      // ---- Beat one: the coil.
      console.log('-- beat one: the frost coil');
      // Out of the alcove the player starts in, to the left, onto the plinth just outside it.
      const took = await walk({ left: true }, () => sluice.game.kit.has('frost'), 6);
      await waitGame(0.1);
      check('walked out of the alcove to the plinth, the coil is taken and the freeze is wanted', took && (await read(() => sluice.game.wants.freeze)), JSON.stringify(await said('upgrade')));
      await shot('1-coil');
    },
  },
  {
    stage: 'the coil held, no frost',
    async run(kit) {
      const { read, waitGame, waitFor, gameTime, check, shot, f2, ensure, steer, player, waitCharges, ledge, floor, tube, middle, bay, depth, plug, toMiddle } = kit;
      await ensure();

      // ---- Beat two: the shaft.
      console.log('-- beat two: the shaft');
      // The press: the freeze, once, on the step the player is over the middle of the floor (on it, if
      // `floor`), and the pulse waited for; and whether the shaft then fills, two seconds on.
      const press = async (onFloor) => {
        await waitCharges(1);
        const slots = (await depth()).slots;
        const before = await read(() => sluice.game.byId.frost.made);
        const [there, pressed] = await steer.chain(toMiddle(onFloor), steer.spec.press('freeze', 'true', 1));
        const formed = await waitFor(new Function(`return sluice.game.byId.frost.made > ${before};`), 1);
        // When the pulse froze, by the game's clock, and where it was thrown from.
        const ring = await read(() => sluice.game.byId.frost.ring);
        await waitGame(0.4);
        const cells = await plug();
        await waitFor(new Function(`return sluice.game.time >= ${(ring?.at ?? 0) + 2};`), 3);
        const rising = await depth();
        return { ok: there.met && pressed.met && formed, at: ring?.at ?? null, cells: ring?.cells ?? 0, x: ring?.x ?? null, feet: pressed.feet, plug: cells, rising: rising.depth, slots };
      };
      // In through the door at the shaft's foot to the middle of its floor, and stood there for as long
      // as a player takes to walk in and press: the leak takes the pipe's stream as fast as it comes,
      // and the puddle does not lift them.
      const inside = (await steer.run(toMiddle())).met;
      const t0 = await gameTime();
      await waitGame(STAND);
      const puddle = await depth();
      const stood = await read((t0) => {
        const r = window.__rec.filter((s) => s[0] >= t0);
        return { steps: r.length, ground: r.filter((s) => s[8]).length, top: Math.min(...r.map((s) => s[3])), wet: Math.max(...r.map((s) => s[9])) };
      }, t0);
      check(
        `walked straight in, the unplugged shaft holds only a puddle, and stood in it ${STAND} seconds the player is not lifted`,
        inside && puddle.depth <= PUDDLE && stood.top >= floor - 2,
        `the water ${puddle.depth}px deep (${puddle.n} particles in the shaft); on the floor ${stood.ground} steps of ${stood.steps}, the feet no higher than ${f2(stood.top)} (the floor at ${floor}), wet at most ${f2(stood.wet)}`,
      );
      await shot('2-puddle');

      // Still unplugged, a burn held from there, the tank run dry: up past the gem at the top of its
      // reach, and short of the ledge, which the water alone carries the player to.
      const t1 = await gameTime();
      await steer.burn('g.player.fuel <= 0', 4);
      const back = (await steer.wait(`g.player.vy >= 0 && g.player.y + 14 >= ${floor - 16}`, 6)).met;
      const peak = await read((t1) => Math.min(...window.__rec.filter((s) => s[0] >= t1).map((s) => s[3])), t1);
      check(
        'unplugged, a burn held from the shaft\'s floor until the tank is dry falls short of the ledge, and the player comes back down',
        peak > ledge + 8 && back && (await read(() => sluice.game.byId.gem1.taken)),
        `the feet up to ${f2(peak)}, the ledge at ${ledge}, so ${f2(peak - ledge)}px short; the gem at the top of the burn taken`,
      );
      await shot('2-burn');

      // Out of the door into the bay, as a player goes to look at the picture on its wall, and back in
      // once the pipe's stream has stood in the slots for a while: a press made within five seconds or
      // so of the level's start froze 5 to 11 cells and left a slow leak, six times in six (the shaft
      // stood 24 to 32 pixels deep and never filled), and one made right after the burn, three in
      // three; made ten seconds or more into the level, from the middle of the floor as soon as the
      // player is there, 22 to 25, eight in eight. The room's trials pressed twelve seconds in.
      const outFirst = (await steer.holdUntil({ right: true }, `g.player.x + 5 >= ${bay}`, 3)).met;
      await waitFor(new Function(`return sluice.game.time >= ${SETTLED};`), SETTLED);
      // One press, from the middle of the floor, as soon as the player is there, wherever the water
      // holds them: the leak is plugged and the shaft fills; and with no key held the water carries the
      // player to its top.
      const first = outFirst ? await press(false) : { ok: false, rising: 0 };
      const firstAt = first.at;
      check(
        `one press from the middle of the floor plugs the leak: the slots freeze and the shaft fills, ${FILLS}px or more two seconds on`,
        first.ok && first.rising >= FILLS,
        `${first.cells} cells frozen, pressed at ${f2(first.x)},${f2(first.feet)}, ${first.plug} of them in the slots and the tile over them (${first.slots} particles in the slots before); two seconds after the press the water ${first.rising}px deep`,
      );
      await shot('2-plugged');
      const up1 = await steer.wait(`g.player.y + 14 <= ${ledge + 6}`, 20);
      check('with no key held the water carries the player to the top of the shaft', up1.met, `the feet at ${f2(up1.feet)} ${f2(up1.at - firstAt)}s after the press, the ledge at ${ledge}`);
      await shot('2-carried');

      // Too slow: held against the shaft's left side at its top, off the ledge, until the frost thaws;
      // the leak opens, the shaft drains, and the player sinks with the water back to its floor.
      const thawed = (await steer.holdUntil({ left: true }, `window.__rec.at(-1)[1] < ${first.plug}`, 40)).met;
      // The step the first of the plug thawed, from the record.
      const thawAt = await read(([t0, n]) => window.__rec.find((s) => s[0] > t0 && s[1] < n)?.[0] ?? sluice.game.time, [firstAt + 1, first.plug]);
      const sank = await steer.wait(`g.player.y + 14 >= ${floor - 16}`, 20);
      // And a moment there, as long as the slots take to stand full of the pipe's stream again, looked
      // at every quarter second of the game's clock for ten: a press made as soon as the player had
      // sunk back froze 4 to 17 cells and left a slow leak five times in eleven, with 70 to 79
      // particles in the slots; with 100 or so, as at the first press, it did not.
      let after = await depth();
      while (after.slots < SLOTS_FULL && (await gameTime()) - sank.at < 10) {
        await waitGame(0.25);
        after = await depth();
      }
      const settled = (await gameTime()) - sank.at;
      check(
        'too slow: the frost thaws, the leak opens, the shaft drains and the player sinks with the water back to its foot',
        thawed && sank.met && after.depth <= DRAINED && after.slots >= SLOTS_FULL,
        `the plug whole for ${f2(thawAt - firstAt)}s after the press; the player down ${f2(sank.at - firstAt)}s after it, feet at ${f2(sank.feet)}; ${f2(settled)}s on the water ${after.depth}px deep and ${after.slots} particles in the slots`,
      );
      await shot('2-drained');

      // And a second press, from the middle of the shaft, wherever the water holds the player there (see
      // STAND): the shaft fills again, the player is carried to its top, and steps out onto the ledge.
      const second = await press(false);
      const secondAt = second.at;
      check(
        'a second press plugs it again',
        second.ok && second.rising >= FILLS,
        `${second.cells} cells frozen, pressed at ${f2(second.x)},${f2(second.feet)}, ${second.plug} of them in the slots and the tile over them (${second.slots} particles in the slots before); two seconds after the press the water ${second.rising}px deep`,
      );
      const carried = await steer.wait(`g.player.y + 14 <= ${ledge + 6}`, 20);
      const upAt = carried.at;
      check('and with no key held the water carries the player to the top again', carried.met, `the feet at ${f2(carried.feet)} ${f2(upAt - secondAt)}s after the press, the ledge at ${ledge}`);
      const stepped = await steer.holdUntil({ right: true }, `g.player.onGround && g.player.x >= ${tube.x1 + 8} && g.player.y + 14 === ${ledge}`, 4);
      await waitGame(0.3);
      const onLedge = await player();
      const ledgeAt = stepped.at;
      const spare = thawAt - firstAt - (ledgeAt - secondAt);
      check(
        'where a walk to the right takes them onto the ledge, with seconds to spare before the frost would thaw',
        stepped.met && onLedge.onGround && onLedge.feet === ledge && (await read(() => sluice.game.byId.gem3.taken)) && spare >= 5,
        `on the ledge ${f2(ledgeAt - secondAt)}s after the press, at ${f2(onLedge.x + 5)},${f2(onLedge.feet)}; the frost stood whole ${f2(thawAt - firstAt)}s, so ${f2(spare)}s to spare`,
      );
      console.log(
        `     SHAFT: the puddle ${puddle.depth}px; the burn short by ${f2(peak - ledge)}px; presses at ${f2(first.x)},${f2(first.feet)} and ${f2(second.x)},${f2(second.feet)} froze ${first.cells} and ${second.cells} cells (${first.plug} and ${second.plug} in the slots); carried up ${f2(up1.at - firstAt)}s and ${f2(upAt - secondAt)}s after the press, on the ledge ${f2(ledgeAt - secondAt)}s; the frost whole ${f2(thawAt - firstAt)}s, ${f2(spare)}s to spare`,
      );
      await shot('2-ledge');
    },
  },
  {
    stage: 'frost stood',
    async run(kit) {
      const { read, waitGame, waitFor, check, shot, f2, ensure, fly, player, waitCharges, walk, ledge, frostIn } = kit;
      await ensure();
      // The shaft plugged and full, and the player on the ledge: the gold stair is to be had.

      // ---- Off the main line: the gold stair, up two frozen troughs to the gold tank.
      console.log('-- the gold stair');
      // The middle trough is frozen and stood on at its right end, under the high trough and clear of
      // what that spills over its left lip, which held a player under it down short of the hover over the
      // trough, two times in three at real speed; and nearest the gap, for the tank of the burn up it.
      const mid = { x: (AT.mid.x1 - 0.75) * TILE, feet: AT.mid.y * TILE };
      // The high trough is stood on at its right end, clear of the gold tank's stream and as near as it can
      // be to the gap that climbs to the rim: the held burn from there has the climb and little more.
      const high = { right: AT.high.x1 * TILE, feet: AT.high.y * TILE };
      // Along the ledge out of what the upper tank spills over its right wall onto the ledge's drain (a
      // stream that holds a player under it down), up the gap beside the tank until the feet are over
      // its wall, and across to over the middle trough.
      const gap = 27 * TILE;
      const wall = AT.upper.y0 * TILE;
      await waitCharges(2);
      await walk({ right: true }, new Function(`return sluice.game.player.x + 5 >= ${gap};`), 4);
      // Taken in passing, with no hover to settle in, and pressed on the way down as the feet come within
      // five pixels of the water, the flame off, as the shallows are.
      const s1 = await fly(
        'up the gap, to over the middle trough, frozen on the way down, and onto it',
        [{ x: gap, feet: wall - 4, tol: 4, pass: true }, { x: mid.x, feet: mid.feet - 12, tol: 3, pass: true }, { x: mid.x, feet: mid.feet - 5, drop: true, freeze: true }, { x: mid.x, land: true }],
        10,
      );
      if (!s1) console.log(`     STAIR: ${JSON.stringify(await read(() => window.__rec.slice(-600).filter((_, i) => i % 30 === 0).map((s) => [+s[0].toFixed(1), +(s[2] + 5).toFixed(0), +s[3].toFixed(0), +s[9].toFixed(2), +s[10].toFixed(2)])))}`);
      await waitGame(0.4);
      const onMid = { ...(await player()), frost: (await frostIn([AT.mid.x0 * TILE, AT.mid.y * TILE - 8, (AT.mid.x1 + 1) * TILE, (AT.mid.y + 1) * TILE])).n > 0 };
      const s2 = await fly('to over the high trough, frozen, and onto it', [{ x: high.right, feet: high.feet - 10, tol: 2 }, { x: high.right, feet: high.feet - 7, drop: true, freeze: true }, { x: high.right, land: true }], 8);
      await waitGame(0.4);
      const onHigh = { ...(await player()), frost: (await frostIn([AT.high.x0 * TILE, AT.high.y * TILE - 8, (AT.high.x1 + 1) * TILE, (AT.high.y + 1) * TILE])).n > 0 };
      check('the middle trough frozen bears the player, a step up from the ledge', s1 && onMid.frost && Math.abs(onMid.feet - mid.feet) <= 8, `feet at ${f2(onMid.feet)}, its water at ${mid.feet}`);
      check('and the high trough frozen, under the gold tank, a step up from that', s2 && onHigh.frost && Math.abs(onHigh.feet - high.feet) <= 8, `feet at ${f2(onHigh.feet)}, its water at ${high.feet}`);
      await shot('2-stair');
      // Out from under the gold tank's floor, up the gap beside it, and over its rim, which is a
      // squeeze between the rim and the roof.
      const gx = (AT.gold.x1 + 2) * TILE;
      const rim = AT.gold.y0 * TILE - 1;
      const s3 = await fly("over the gold tank's rim", [{ x: gx - 2, feet: high.feet - 6, tol: 6, pass: true }, { x: gx, feet: rim, tol: 2 }, { x: AT.gold.x1 * TILE - 24, feet: rim, tol: 3 }, { x: 150, land: true, tol: 8 }], 10);
      const gold = await waitFor(() => sluice.game.parts.find((p) => p.kind === 'gem' && p.gold).taken, 4);
      check("from the high trough the player gets over the gold tank's rim and takes the golden gem", s3 && gold, `${await read(() => sluice.game.tally.gems.got)} gems`);
      await shot('2-gold');
      const out = await fly('out of the gold tank and down to the ledge', [{ x: 150, feet: rim, tol: 4 }, { x: gx, feet: rim, tol: 3 }, { x: gx, feet: ledge - 20, tol: 6 }, { x: 236, feet: ledge - 8, land: true, tol: 6 }], 12);
      await waitGame(0.4);
      check('and comes back down to the ledge', out && (await player()).feet === ledge);

      // Along the corridor towards the fork, as far as the stage that begins there sets a player down.
      // The shaft's frost has thawed by now; the troughs' may stand a few seconds more.
      await walk({ right: true }, new Function(`return sluice.game.player.x + 5 >= ${38 * TILE};`), 6);
    },
  },
  {
    stage: 'along the corridor, no frost',
    async run(kit) {
      const { read, waitGame, waitFor, gameTime, check, shot, f2, ensure, steer, fly, player, waitCharges, onFrost, walk, said, surface, nearBank, farBank, head, low, frostIn, ride, tries, offColumn } = kit;
      await ensure();

      // ---- Beat three: the fork. The stream fills the well while the first lever is off.
      console.log('-- beat three: the fork, the lift and the fountain');
      const well = await read(() => ({ out: sluice.game.byId.well.out, charge: sluice.game.byId.lift.charge }));
      check('the first lever off, the stream fills the well and charges the lift', well.charge > 0.2, `the well ${f2(well.out)} full`);
      const liftX = (AT.lift.x + AT.lift.w / 2) * TILE - W / 2;
      await fly('onto the lift', [{ x: liftX + W / 2, land: true, tol: 4 }], 6);
      const rose = await waitFor(() => sluice.game.byId.lift.rise >= sluice.game.byId.lift.charge * sluice.game.byId.lift.travel - 2 && sluice.game.byId.lift.rise > 30, 10);
      const top = await read(() => sluice.game.byId.lift.rise);
      check('and the lift rises with the player on it', rose, `risen ${f2(top)}px`);
      await shot('4-lift');
      // The well is as full as the stream fills it in the play (four tenths), not full as stage 5 has it,
      // and the frost of stage 5 has thawed: the lift's gems are the stage's goal, and they are got here.
    },
  },
  {
    stage: 'the well full',
    async run(kit) {
      const { read, waitGame, waitFor, gameTime, check, shot, f2, ensure, steer, fly, player, waitCharges, onFrost, walk, said, surface, nearBank, farBank, head, low, frostIn, ride, tries, offColumn } = kit;
      await ensure();
      // A held burn up the shaft's side and in over the alcove's floor as soon as the feet clear it.
      const alcove = await fly('into the gems\' alcove', [{ x: 296, feet: 96, tol: 8 }, { x: 260, land: true, tol: 8 }], 8);
      const lifted = await waitFor(() => ['gem8', 'gem9', 'gem10'].every((id) => sluice.game.byId[id].taken), 3);
      check("from the lift's top the player reaches the alcove and its gems", alcove && lifted);
      await fly('back down past the lift', [{ x: 300, feet: 98, tol: 6 }, { x: 327, feet: 98, tol: 4 }, { x: 327, land: true, tol: 4 }], 10);
      // The first lever, thrown on: the flap swings, the stream goes right and the fountain wakes.
      const lever1X = AT.lever1.x * TILE;
      const throwOn = await walk({ right: true }, () => sluice.game.byId.lever1.on, 6);
      await waitGame(1.5);
      const on = await read(() => ({ flap: sluice.game.byId.flap1.at, fountain: sluice.game.byId.fountain.on }));
      check('walked into, the first lever is thrown on: the flap swings and the fountain wakes', throwOn && on.flap === 6 && on.fountain, JSON.stringify(on));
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
      // Stage 3 has frost stood as well: the play's has thawed long since. The fountain runs, and the
      // player is at its head.
    },
  },
  {
    stage: 'the fountain running',
    async run(kit) {
      const { read, waitGame, waitFor, gameTime, check, shot, f2, ensure, steer, fly, player, waitCharges, onFrost, walk, said, surface, nearBank, farBank, head, low, frostIn, ride, tries, offColumn } = kit;
      await ensure();

      // ---- Beat four: the shallows. Walked into, they are too shallow to float in and the player
      // sinks through the hatches to the low floor, no nearer the far bank.
      console.log('-- beat four: the shallows');
      await read(() => (window.__wet = 0));
      await read(() => {
        const t0 = sluice.game.time;
        const w = () => {
          if (sluice.game.time - t0 > 14) return;
          window.__wet = Math.max(window.__wet, sluice.game.player.wet);
          requestAnimationFrame(w);
        };
        w();
      });
      // Over the second lever, not into it (it is thrown below, on the way across): straight up off the
      // ledge, clear of the lever, into the notch in the roof over it, along the notch to its far end,
      // between the lever and the crate, and there let fall into the water: at real time's pace, since
      // how far under the player is is read from the liquid, which at speed 4 once read them afloat.
      const notch = (AT.roof - 2) * TILE;
      const wading = await fly(
        'over the second lever and into the shallows',
        [
          { x: nearBank - 40, feet: notch + 18, tol: 4 },
          { x: nearBank - 8, feet: notch + 18, tol: 3 },
          { x: nearBank + 10, feet: notch + 18, tol: 2 },
          { x: nearBank + 10, land: true, tol: 2, paced: true },
        ],
        14,
      );
      const wade = { ...(await player()), wet: await read(() => window.__wet), lever: await read(() => sluice.game.byId.lever2.on) };
      check(
        'walked into, the shallows do not float the player: they sink through to the low floor, and the second lever was passed over',
        wading && wade.onGround && wade.x < farBank && wade.feet === low && wade.wet < 0.72 && !wade.lever,
        `wet at most ${f2(wade.wet)} (afloat from 0.72); feet at ${f2(wade.feet)}; the second lever ${wade.lever ? 'on' : 'off'}`,
      );
      await shot('7-fell-through');
      // Back along the low floor, over the wall beside the nozzle, and up the fountain again.
      await fly('back over the wall beside the nozzle', [{ x: AT.nozzle.x * TILE + 24, feet: low - 14, tol: 6 }, { x: (AT.nozzle.x - 3) * TILE, feet: low - 14, tol: 6 }, { x: (AT.nozzle.x - 3) * TILE, land: true, tol: 6 }], 14);
      const rideBack = await ride();
      console.log(`     RIDE: up the fountain again on walk-in ${tries.length} of 3 ${JSON.stringify(tries)}`);
      const offAgain = rideBack && (await offColumn());
      check('fallen through, the player walks back along the low floor and, within three walk-ins, the fountain carries them up again', offAgain, `the player at ${await read(() => `${sluice.game.player.x.toFixed(1)},${(sluice.game.player.y + 14).toFixed(1)}`)}; the tries ${JSON.stringify(tries)}`);
      // ---- The second lever, on the near bank: it sends the stream on to the tipper.
      const throw2 = await walk({ right: true }, () => sluice.game.byId.lever2.on, 3);
      // When it was thrown, by the game's clock, from the step record: the step it last came on.
      const lever2T = await read(() => window.__rec.findLast((s, i, r) => s[7] && i > 0 && !r[i - 1][7])?.[0] ?? null);
      check(
        'walked into, the second lever is thrown on and the second flap swings',
        throw2 && lever2T !== null && (await waitFor(() => sluice.game.byId.flap2.at === 6, 2)),
        `the player at ${await read(() => `${sluice.game.player.x.toFixed(1)},${(sluice.game.player.y + 14).toFixed(1)}`)}`,
      );
      await shot('6-lever2');

      // Across on frost: out over the water, a drop with the flame off and a press on the way down,
      // onto the ice; again; and onto the far bank (see `crossShallows`).
      await waitCharges(3);
      const crossing = await crossShallows({ read, fly, frostIn, player, onFrost });
      const { a1, a2, first, second } = crossing;
      // Standing on the frost is feet within six pixels of the surface: the ice forms with the feet a
      // pixel or two over the water, from four pixels under them, so the player stands a little under it.
      const shallowsSaid = (await said('freeze', 'frost')).slice(-2).map((e) => e.cells);
      console.log(`     PRESSES: the shallows ${shallowsSaid.join(' and ')} cells said, ${crossing.presses.map((p) => p.n).join(" and ")} under the feet, formed ${crossing.presses.map((p) => p.late).join(" and ")} steps after the press`);
      await shot('8-shallows-frozen');
      const a3 = await fly('onto the far bank', [{ x: farBank + 20, feet: surface - 10, tol: 6 }, { x: farBank + 20, land: true, tol: 6 }], 8);
      const across = await player();
      const farT = await gameTime();
      check(
        'the shallows crossed on frost: two pulses out over the water, each stood on, and the far bank reached',
        a1 && a2 && a3 && first.frost && second.frost && Math.abs(first.feet - surface) <= 6 && across.x >= farBank && across.onGround,
        `stood at ${f2(first.x)},${f2(first.feet)} and ${f2(second.x)},${f2(second.feet)} on frost, ${crossing.presses.map((p) => p.n).join(' and ')} cells under the feet; now at ${f2(across.x)},${f2(across.feet)}`,
      );
      await shot('8-far-bank');

      // ---- Beat five: the tipper, the wheel and the last door.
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
      const gapSeen = `(() => { const s = g.byId.tipper.state; if (s === 'open') arg.open = true; if (arg.open && s === 'back') { arg.open = false; arg.gaps++; } return arg.gaps === 2; })()`;
      const [gapAt, downAt] = await steer.chain(steer.spec.drive({}, gapSeen, 25, { open: false, gaps: 0 }), steer.spec.fly([{ x: tipX + 14, feet: 270, tol: 10 }, { x: tipX + 50, land: true, tol: 12 }], 8));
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
      const door = await waitFor(() => sluice.game.byId.door.open >= 1, 60);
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
      console.log(`     DOOR: open ${f2(doorAt - lever2T)}s after the second lever; far bank at ${f2(farT - lever2T)}s, at the door ${f2(atDoorT - lever2T)}s, waited ${f2(waited)}s`);
      const bloomed = await waitFor(() => sluice.game.byId.sprout3.open && sluice.game.byId.sprout4.open, 30);
      check('what the tipper spills waters the sprout behind it, and only a throw reaches the one beyond the wheel', bloomed, await read(() => ['sprout3', 'sprout4'].map((id) => `${id} ${sluice.game.byId[id].water.toFixed(2)}`).join(', ')));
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
      const { read, waitGame, waitFor, gameTime, check, shot, f2, ensure, steer, fly, player, waitCharges, onFrost, walk, said, surface, nearBank, farBank, head, low, frostIn, ride, tries, offColumn } = kit;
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
