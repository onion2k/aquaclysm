// Level three, Floodgate, played through by tools/play.mjs on the real liquid: the frost coil taken
// and the stream's cup frozen into a block and stood on; the gold stair climbed on two frozen troughs;
// the tub frozen and the gate held open, once too slowly and once through, and shut behind; the
// lift ridden on the well's water; the first lever thrown both ways and the fountain carrying the
// player up; the shallows waded into (and fallen through) and then crossed on frost; the tipper
// winding the wheel and the last door; the exit; and the run kept as level three's best.
//
// Flights are flown with the real controls, held by a pilot that runs in the page every frame and
// steers to a list of points as a player would (see `pilot` below): every flight in the run is
// flown, and nothing is teleported. The freeze is pressed as a player presses it, for a step, while
// the pilot holds the player where it is to be thrown. What the pilot cannot show is that a person
// can fly as steadily; tools/reach.mjs is what shows each flight is within the jetpack's reach.
//
// It is played at real time, `--speed 1`, and fails at four times: the pilot steers once a frame, so
// at four steps a frame a press timed to a landing loses its aim. `npm run plays` plays it at 1, and
// so does tools/wander.mjs along it unless told otherwise, by `speed` below.
import { TILE } from '../../src/level.js';
import { AT } from '../../src/levels/three.js';

// The speed this play is played at, for a tool that would otherwise play it at its own (SPEED in
// tools/browser.mjs): the pilot is steered once a frame.
export const speed = 1;

const H = 14;
const W = 10;

// The tub's press, as the play makes it, for the play and for a harness that makes it from fresh
// games: the sump at the leak end, the hover over it, the press, and the way out sideways. The
// press is made as the feet come onto the tub's floor over the sump's mouth, the flame off: the
// frost reaches the sump's water from four pixels under the feet to thirteen.
const leakX = (AT.leak.x + AT.leak.w / 2) * TILE;
const tubFloor = (AT.tub.y + AT.tub.h) * TILE;
// The middle of the player over the sump's mouth, with their box two pixels or more clear of the
// tub's far wall at the pilot's closest: at a pixel, coming down from the ledge, it was seen to
// catch the wall's top and stand there, over the tub and out of it.
const overLeakX = (AT.leak.x + AT.leak.w) * TILE - W / 2 - 3;
export const TUB = {
  bottom: AT.sump.y + AT.sump.h,
  overLeak: overLeakX,
  top: tubFloor - 30,
  // A hover over the tub's rim, and a drop with the flame off, pressed as the feet come down onto the
  // tub's floor: walked to from the floor beside the tub, a landing over the sump was seen to be
  // taken on the top of the tub's wall, a pixel of the player over it, and the press froze nothing.
  press: [{ x: overLeakX, feet: tubFloor - 40, tol: 2 }, { x: overLeakX, feet: tubFloor, drop: true, freeze: true }],
  approach: [{ x: overLeakX, feet: tubFloor - 40, tol: 2 }, { x: overLeakX, land: true, tol: 2 }],
  hold: { x: overLeakX - W / 2, y: tubFloor - H },
  // Out along the tub's floor first, the flame off, so as not to burn the plug away, and then up.
  out: [{ x: leakX - 28, coast: true, tol: 4 }, { x: leakX - 28, feet: tubFloor - 30, tol: 5 }],
  down: [{ x: 216, feet: AT.floor * TILE - 16, tol: 4 }, { x: 216, land: true, tol: 3 }],
};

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
export async function crossShallows({ fly, frostIn, player, onFrost }) {
  const surface = AT.shallows.y * TILE;
  const presses = [];
  const hop = async (name, x) => {
    const ok = await fly(name, [{ x, feet: surface - SHALLOWS.hover, tol: 2 }, { x, feet: surface - SHALLOWS.press, drop: true, freeze: true }, { x, land: true, tol: 3 }], 8);
    presses.push({ x, n: (await frostIn([x - 14, surface - 4, x + 14, surface + 10])).n });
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
export function setup({ read, hold, waitFor, gameTime }) {
  const f2 = (v) => (typeof v === 'number' ? v.toFixed(2) : String(v));
  const ensure = async () => {
    if (await read(() => !!window.__rec && !!window.__pilot)) return;

    // Every step of the game, what the timed beat and the tipper need, kept in the page: a record of
    // the gate, the tub and the player, and the frames on which the tipper changed state.
    await read(() => {
      const rec = (window.__rec = []);
      let last = -1;
      const keep = () => {
        const g = sluice.game;
        if (g.time !== last) {
          last = g.time;
          const p = g.player;
          rec.push([g.time, g.byId.gate.open, p.x, p.y + 14, g.byId.tipper.state, g.byId.door.open, g.byId.wheel.omega, g.byId.lever2.on]);
          if (rec.length > 40000) rec.splice(0, 10000);
        }
        requestAnimationFrame(keep);
      };
      keep();
    });

    // The pilot: in the page, every step of the game, it holds left, right and the jet to bring the
    // player to each point of a flight in turn, as a player steering would, and presses the freeze
    // for a step where a point asks for it. A point is { x, feet } (the middle of the feet, in level
    // pixels) to hover at, { x, land: true } to come down at, or { x, feet, drop: true } to let fall
    // past, the jet off; `freeze` presses there once the player is steady (or, dropping, as the feet
    // pass, or the player is as wet as `wet`), and waits for the pulse to be said; `tol` is how near
    // is near enough, and `pass` takes a point as soon as it is near enough, without settling there;
    // { x, coast: true } is a move across with the jet off, swimming or walking.
    await read(() => {
      window.__pilot = (points, limit) =>
        new Promise((done) => {
          const g = sluice.game;
          const t0 = g.time;
          let i = 0;
          let last = -1;
          let steady = 0;
          let pressed = null;
          const said = () => sluice.log.filter((e) => (e.type === 'freeze' || e.type === 'noCharge') && e.id === 'frost').length;
          const finish = (ok, why) => {
            sluice.hold({ left: false, right: false, jet: false, freeze: false });
            done({ ok, why, i, x: g.player.x, feet: g.player.y + 14, t: g.time - t0 });
          };
          const tick = () => {
            if (g.time === last) return requestAnimationFrame(tick);
            last = g.time;
            if (g.time - t0 > limit) return finish(false, 'out of time');
            const pt = points[i];
            const p = g.player;
            const cx = p.x + 5;
            const feet = p.y + 14;
            const tol = pt.tol ?? 3;
            const dx = pt.x - cx;
            const input = { left: false, right: false, jet: false, freeze: false };
            // Across: towards a speed that falls off as the point nears, holding the other way to brake.
            const want = Math.max(-85, Math.min(85, dx * 5));
            if (p.vx < want - 6) input.right = true;
            else if (p.vx > want + 6) input.left = true;
            let there;
            // Coming down: held at `feet`, if it is given, until over the point, and then let fall.
            const falling = pt.land && (pt.feet === undefined || Math.abs(dx) <= tol);
            if (pt.coast) {
              // Coasting: the jet off, steered across only, until over the point.
              there = Math.abs(dx) <= tol;
            } else if (pt.drop) {
              // Dropping: the jet off and the flame with it, steered across, until the feet fall past `feet`.
              there = feet >= pt.feet || (pt.wet !== undefined && p.wet >= pt.wet);
            } else if (falling) {
              // Landed, and the tank full again before setting off, as a player waits a moment.
              there = p.onGround && Math.abs(dx) <= tol + 2 && p.fuel >= 0.99;
            } else {
              // Up and down: towards a speed that falls off as the height nears; the jet when slower than that.
              const wantVy = Math.max(-115, Math.min(140, (feet - pt.feet) * -5));
              input.jet = p.vy > wantVy && p.fuel > 0;
              steady = Math.abs(dx) <= tol && Math.abs(feet - pt.feet) <= tol && Math.abs(p.vy) < 40 ? steady + 1 : 0;
              there = !pt.land && (steady >= 3 || (pt.pass && Math.abs(dx) <= tol && Math.abs(feet - pt.feet) <= tol));
            }
            if (there && pt.freeze && pressed === null) {
              pressed = { at: g.time, n: said() };
              input.freeze = true;
            } else if (pressed !== null) {
              input.freeze = false;
              if (said() > pressed.n || g.time - pressed.at > 1) {
                pressed = null;
                i++;
              }
            } else if (there) i++;
            sluice.hold(input);
            if (i >= points.length) return finish(true, 'arrived');
            requestAnimationFrame(tick);
          };
          tick();
        });
    });
  };
  const pilot = (points, limit = 12) => read(([points, limit]) => window.__pilot(points, limit), [points, limit]);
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
  // Walks with a control held until a condition in the page holds, or the game's clock runs out.
  const walk = async (controls, until, seconds) => {
    await hold(controls);
    const ok = await waitFor(until, seconds);
    await hold({ left: false, right: false, jet: false });
    return ok;
  };
  const said = (type, id) => read(([type, id]) => sluice.log.filter((e) => e.type === type && (!id || e.id === id)).map((e) => ({ ...e })), [type, id]);

  // Where things are, in level pixels.
  const stream = AT.upper.mouth * TILE;
  const ledge = AT.ledge * TILE;
  const tubFloor = (AT.tub.y + AT.tub.h) * TILE;
  const gateX = (AT.gate.x + AT.gate.w) * TILE;
  const surface = AT.shallows.y * TILE;
  const nearBank = AT.shallows.x0 * TILE;
  const farBank = (AT.shallows.x1 + 1) * TILE;
  const head = AT.head * TILE;
  const low = AT.low * TILE;
  // The way from the frozen cup to the ledge: out from under the upper tank, up the gap beside it,
  // and down onto the ledge.
  const toLedge = (top) => [{ x: stream + 26, feet: top - 4, tol: 4 }, { x: stream + 44, feet: ledge - 10, tol: 5 }, { x: 236, feet: ledge - 8, land: true, tol: 6 }];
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
  // The doorway is three tiles high, and the bars rise from its foot as far as the gate is open:
  // the player, fourteen pixels tall, is through only at seven twelfths open or more.
  const PASS = 7 / 12;
  return { f2, ensure, pilot, fly, player, charges, waitCharges, onFrost, walk, said, stream, ledge, tubFloor, gateX, surface, nearBank, farBank, head, low, toLedge, frostIn, ride, tries, offColumn, PASS };
}

export async function opening({ read, waitGame, shot }) {
  console.log(`particles: ${await read(() => sluice.particles)}, post pass: ${await read(() => sluice.posted)}`);
  await waitGame(1);
  await shot('0-start');
}

// One beat for each stage the play comes to, in the order it comes to them. Not come to by the play,
// and so begun at by no beat: 'frost stood' (the dash stands it only in passing), 'on the ledge, the
// gate shut, no frost' (the slow try waits on the coil room's floor), 'fallen through the shallows,
// the fountain off' (the play falls through with the fountain running), 'the quick: the tub and the
// cup in one trip' (the play takes the long way, the ledge first), and 'the far bank, the door wound'
// (the player is on the far bank before the door is wound, and at the door after).
export const beats = [
  {
    stage: 'start',
    async run(kit) {
      const { read, hold, waitGame, waitFor, gameTime, check, shot, byId, f2, ensure, pilot, fly, player, charges, waitCharges, onFrost, walk, said, stream, ledge, tubFloor, gateX, surface, nearBank, farBank, head, low, toLedge, frostIn, ride, tries, offColumn, PASS } = kit;
      await ensure();
      check('the coil is on its plinth and the freeze is not wanted yet', !(await read(() => sluice.game.kit.has('frost'))) && !(await read(() => sluice.game.wants.freeze)));

      // ---- Beat one: the coil, and the cup under the stream frozen into a block.
      console.log('-- beat one: the frost coil and the cup');
      // Out of the alcove the player starts in, to the left, onto the plinth just outside it.
      const took = await walk({ left: true }, () => sluice.game.kit.has('frost'), 6);
      await waitGame(0.1);
      check('walked to the plinth, the coil is taken and the freeze is wanted', took && (await read(() => sluice.game.wants.freeze)), JSON.stringify(await said('upgrade')));
      await shot('1-coil');
    },
  },
  {
    stage: 'the coil held, no frost',
    async run(kit) {
      const { read, hold, waitGame, waitFor, gameTime, check, shot, byId, f2, ensure, pilot, fly, player, charges, waitCharges, onFrost, walk, said, stream, ledge, tubFloor, gateX, surface, nearBank, farBank, head, low, toLedge, frostIn, ride, tries, offColumn, PASS } = kit;
      await ensure();
      // The cup under the stream: a hover six pixels over its water, over its right end and clear of the
      // stream; one press; then up and over onto the block the frost makes, at its left end, away from
      // the hollow the pulse leaves where the player was.
      const cupBox = [AT.cup.x0 * TILE, AT.cup.y * TILE - 24, (AT.cup.x1 + 1) * TILE, (AT.cup.y + 2) * TILE];
      const overCup = { x: (AT.cup.x1 - 1) * TILE, feet: AT.cup.y * TILE - 6, freeze: true };
      const freezeCup = async () => {
        const ok = await fly('to over the cup, and the freeze', [overCup], 8);
        const block = await frostIn(cupBox);
        const landed = ok && (await fly('onto the block', [{ x: overCup.x, feet: block.top - 4, tol: 2 }, { x: block.left + 5, feet: block.top - 4, land: true, tol: 2 }], 6));
        return { block, landed };
      };
      const cup1 = await freezeCup();
      const pulse = (await said('freeze', 'frost')).at(-1);
      check('one press over the cup freezes its water into a block', !!pulse && cup1.block.n >= 20, `${pulse?.cells} cells said, ${cup1.block.n} in the cup, from ${cup1.block.left} to ${cup1.block.right} across, its top at ${cup1.block.top}`);
      await shot('1-cup-frozen');
      await waitGame(0.4);
      const stood = await player();
      const frostUnder = await onFrost();
      check('the player lands on the block and their tank fills there', cup1.landed && stood.onGround && frostUnder && stood.fuel === 1, `feet at ${f2(stood.feet)}, the block's top at ${cup1.block.top}, on frost ${frostUnder}, fuel ${f2(stood.fuel)}`);
      await shot('1-on-block');
      const up = await fly('to the ledge', toLedge(cup1.block.top), 6);
      await waitGame(0.4);
      const onLedge = await player();
      check('from the block the player flies to the ledge the floor could not reach', up && onLedge.onGround && onLedge.feet === ledge && AT.floor * TILE - ledge > 158, `feet at ${f2(onLedge.feet)}, the ledge ${AT.floor * TILE - ledge}px over the floor, which one tank lifts 158`);
      await shot('1-ledge');

      // ---- Off the main line: the gold stair, up two frozen troughs to the gold tank.
      console.log('-- the gold stair');
      const mid = { x: ((AT.mid.x0 + AT.mid.x1) / 2) * TILE, feet: AT.mid.y * TILE };
      // The high trough is stood on at its right end, clear of the gold tank's stream and as near as it can
      // be to the gap that climbs to the rim: the held burn from there has the climb and little more.
      const high = { right: AT.high.x1 * TILE, feet: AT.high.y * TILE };
      await waitCharges(2);
      const s1 = await fly('to over the middle trough, frozen, and onto it', [{ x: mid.x, feet: mid.feet - 6, freeze: true }, { x: mid.x, land: true }], 8);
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

      // ---- Beat two: the leaking tub and the gate.
      console.log('-- beat two: the tub and the gate');
      const twitch = await read(async () => {
        const r = window.__rec;
        const t0 = sluice.game.time;
        await new Promise((d) => {
          const w = () => (sluice.game.time - t0 >= 5 ? d() : requestAnimationFrame(w));
          w();
        });
        const span = r.filter((s) => s[0] >= t0);
        return Math.max(...span.map((s) => s[1]));
      });
      // Leaking, it twitches no more than four tenths open, well short of what the player passes.
      check('leaking, the tub never fills its top row: the gate only twitches, too low to pass', twitch <= 0.4, `open at most ${f2(twitch)} over five seconds, against 0.40; the player passes at ${f2(PASS)}`);
      // The tub frozen over its sump: down into the tub at its leak end, onto its floor over the sump's
      // mouth, and one press standing there (see TUB), and a wait in the tub for the gate. One press is
      // all it takes, and all the play makes: `spare` is the charges kept back for after.
      const freezeTub = async (name, spare = 0) => {
        await waitCharges(1 + spare);
        const flew = await fly(name, TUB.press, 10);
        const at = await gameTime();
        const cells = (await said('freeze', 'frost')).at(-1)?.cells ?? 0;
        const open = flew && (await waitFor(new Function(`return sluice.game.byId.gate.open >= ${PASS};`), 4));
        return { open, at, cells };
      };
      // The slow try: the tub frozen, and the player waits on the floor of the coil room.
      await waitCharges(2);
      const slowTub = await freezeTub('down into the tub');
      const slowAt = await read(() => sluice.log.filter((e) => e.type === 'freeze').at(-1)?.x ?? null);
      const slowT = slowTub.at;
      const opened = slowTub.open;
      await fly('out of the tub and onto the floor beside it', [...TUB.out, ...TUB.down], 10);
      check('frozen over its sump with one press, the tub fills and the gate opens', opened, `${slowTub.cells} cells frozen, thrown at ${f2(slowAt)}, the gate at ${f2(await read(() => sluice.game.byId.gate.open))}`);
      await shot('3-gate-held');
      const shut = await waitFor(new Function(`return sluice.game.time > ${slowT + 20} && sluice.game.byId.gate.open < ${PASS};`), 40);
      const slow = await read(([t0, pass]) => {
        const r = window.__rec.filter((s) => s[0] >= t0);
        const first = r.find((s) => s[1] >= pass);
        const lastOpen = [...r].reverse().find((s) => s[1] >= pass);
        return { open: first ? first[0] - t0 : null, shut: lastOpen ? lastOpen[0] - t0 : null };
      }, [slowT, PASS]);
      // The tub is brim-full two or three seconds after the press, and its top row sloshes for a few
      // seconds after: from four seconds on it was seen as low as 0.89 open, and from six as low as 0.87
      // once in some forty presses, and from eight once at 0.88. So the gate is held to eight tenths
      // from eight seconds: well clear of the 0.58 the player passes at, and of the twitch while the tub
      // leaks, held above to 0.40 (0.19 to 0.32 seen), so that only a tub that stands full meets it.
      const held = await read((t0) => Math.min(...window.__rec.filter((s) => s[0] >= t0 + 8 && s[0] <= t0 + 20).map((s) => s[1])), slowT);
      check('frozen, the tub stands full and the gate stands open, eight tenths or more, from eight seconds after the press to twenty', held >= 0.8, `at least ${f2(held)} open, against 0.80; the player passes at ${f2(PASS)}`);
      const after = await player();
      check('too slow: the frost thaws, the tub leaks and the gate shuts, with the player on the near side', shut && after.x < gateX, `passable from ${f2(slow.open)}s to ${f2(slow.shut)}s after the freeze; the player at ${f2(after.x)}`);
      await waitCharges(2);
      const back = await read(() => ({ charges: 3 - sluice.game.byId.frost.spent.length, tub: sluice.game.byId.tub.out }));
      check('and nothing is lost: the charges come back and the stream still runs', back.charges >= 2, `${back.charges} charges`);
      await shot('3-gate-shut');
      // The dash: the tub frozen, the stream frozen, up and through at a run. First the last of the
      // slow try's frost is let thaw, as a player waits for the tub to be water again.
      await waitCharges(3);
      const tubBox = [AT.tub.x * TILE, AT.tub.y * TILE - 8, (AT.tub.x + AT.tub.w + 4) * TILE, (AT.sump.y + AT.sump.h) * TILE];
      await waitFor(new Function(`const m = sluice.game.mask; for (let cy = ${tubBox[1] / 2}; cy < ${tubBox[3] / 2}; cy++) for (let cx = ${tubBox[0] / 2}; cx < ${tubBox[2] / 2}; cx++) if (m[cy * 720 + cx] & 8) return false; return true;`), 15);
      const dashTub = await freezeTub('back into the tub', 1);
      const dashT = dashTub.at;
      // Out along the tub's floor first, so as not to burn the plug away with the flame, then up over the cup.
      const out1 = await fly('out of the tub', TUB.out, 6);
      const again = out1 && (await freezeCup());
      const dash = !!again && again.landed && (await fly('up to the ledge', toLedge(again.block.top), 8));
      const through = await walk({ right: true }, new Function(`return sluice.game.player.x > ${gateX + 4};`), 4);
      const throughT = await gameTime();
      await waitGame(0.5);
      await shot('3-through');
      const shutBehind = await waitFor(new Function(`return sluice.game.time > ${dashT + 20} && sluice.game.byId.gate.open < ${PASS};`), 40);
      const win = await read(([t0, pass]) => {
        const r = window.__rec.filter((s) => s[0] >= t0);
        const first = r.find((s) => s[1] >= pass);
        const lastOpen = [...r].reverse().find((s) => s[1] >= pass);
        return { open: first ? first[0] - t0 : null, shut: lastOpen ? lastOpen[0] - t0 : null };
      }, [dashT, PASS]);
      const dashTook = throughT - dashT;
      check(
        'the dash: from the freeze in the tub, the cup frozen again and through the gate before it shuts, with seconds to spare',
        dash && through && win.shut !== null && dashTook < win.shut - 5,
        `one press in the tub, ${dashTub.cells} cells; through ${f2(dashTook)}s after the freeze; the gate passable from ${f2(win.open)}s to ${f2(win.shut)}s, so ${f2(win.shut - dashTook)}s to spare`,
      );
      check('and the gate shuts behind the player', shutBehind && (await player()).x > gateX, `the player at ${f2((await player()).x)}`);
      console.log(`     PRESSES: the tub ${slowTub.cells} cells (the slow try) and ${dashTub.cells} (the dash); the cup ${cup1.block.n} and ${again ? again.block.n : "none"} in it`);
      console.log(`     TIMED: freeze to through ${f2(dashTook)}s; passable ${f2(win.open)}s to ${f2(win.shut)}s after the freeze (the slow try: ${f2(slow.open)}s to ${f2(slow.shut)}s)`);
      await shot('3-shut-behind');
      // The play stands frost as stage 2 does only in passing: the tub and the cup are frozen together
      // in the dash, but the gold stair's troughs have thawed by then, and the shut gate is behind the
      // player. Past the gate with the gate shut is stage 7's place, nearly: the cup's block may still
      // stand for a second or two.
    },
  },
  {
    stage: 'past the gate, the gate shut, no frost',
    async run(kit) {
      const { read, hold, waitGame, waitFor, gameTime, check, shot, byId, f2, ensure, pilot, fly, player, charges, waitCharges, onFrost, walk, said, stream, ledge, tubFloor, gateX, surface, nearBank, farBank, head, low, toLedge, frostIn, ride, tries, offColumn, PASS } = kit;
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
      const { read, hold, waitGame, waitFor, gameTime, check, shot, byId, f2, ensure, pilot, fly, player, charges, waitCharges, onFrost, walk, said, stream, ledge, tubFloor, gateX, surface, nearBank, farBank, head, low, toLedge, frostIn, ride, tries, offColumn, PASS } = kit;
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
      const { read, hold, waitGame, waitFor, gameTime, check, shot, byId, f2, ensure, pilot, fly, player, charges, waitCharges, onFrost, walk, said, stream, ledge, tubFloor, gateX, surface, nearBank, farBank, head, low, toLedge, frostIn, ride, tries, offColumn, PASS } = kit;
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
      // between the lever and the crate, and there let fall into the water.
      const notch = (AT.roof - 2) * TILE;
      const wading = await fly(
        'over the second lever and into the shallows',
        [
          { x: nearBank - 40, feet: notch + 18, tol: 4 },
          { x: nearBank - 8, feet: notch + 18, tol: 3 },
          { x: nearBank + 10, feet: notch + 18, tol: 2 },
          { x: nearBank + 10, land: true, tol: 2 },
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
      const crossing = await crossShallows({ fly, frostIn, player, onFrost });
      const { a1, a2, first, second } = crossing;
      // Standing on the frost is feet within six pixels of the surface: the ice forms with the feet a
      // pixel or two over the water, from four pixels under them, so the player stands a little under it.
      const shallowsSaid = (await said('freeze', 'frost')).slice(-2).map((e) => e.cells);
      console.log(`     PRESSES: the shallows ${shallowsSaid.join(' and ')} cells said, ${crossing.presses.map((p) => p.n).join(' and ')} under the feet`);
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
      // second sees it, was once too short to walk under the arc in.
      const gap = await read(
        () =>
          new Promise((done) => {
            const g = sluice.game;
            const t0 = g.time;
            let open = false;
            let gaps = 0;
            const w = () => {
              const s = g.byId.tipper.state;
              if (s === 'open') open = true;
              if (open && s === 'back') {
                open = false;
                if (++gaps === 2) return done(true);
              }
              if (g.time - t0 > 25) return done(false);
              requestAnimationFrame(w);
            };
            w();
          }),
      );
      const crossT = await gameTime();
      const down = await fly('down past the tipper to the hall floor', [{ x: tipX + 14, feet: 270, tol: 10 }, { x: tipX + 50, land: true, tol: 12 }], 8);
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
      const { read, hold, waitGame, waitFor, gameTime, check, shot, byId, f2, ensure, pilot, fly, player, charges, waitCharges, onFrost, walk, said, stream, ledge, tubFloor, gateX, surface, nearBank, farBank, head, low, toLedge, frostIn, ride, tries, offColumn, PASS } = kit;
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
