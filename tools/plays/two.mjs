// Level two, Coldstore, played through by tools/play.mjs on the real liquid: each of its five beats
// worked in order, and the meltwater seen to go where each beat says it goes.
//
//   1. the thin ice is walked on and holds, is burnt through by hovering over the gem under it, and
//      its water runs to the first sprout by where the player lands
//   2. the valve lets the tank out onto the frozen store, where the water lies; the store burnt over
//      the near grate sends it the long way round to the third sprout and not into the bucket, and
//      burnt over the far grate, one hole is enough to fill the bucket, which opens the gate
//   3. the chimney is too tall for the plain pack before the gate opens, with the jet held, which
//      is the best way up there is (tapped, it rises less), falling well short of the hall floor;
//      and once the twin burner is taken from behind it, the jet held straight up from its foot
//      comes well over the floor
//   4. the magnet is taken at the chimney's mouth, and walking the hall draws its gems in
//   5. the frozen fall is burnt from the top, the reservoir runs over it, the wheel turns, the door
//      opens within thirty seconds of the first water reaching the wheel, the wheel's water waters
//      the second sprout, and the exit is walked to
//
// and off the main line, the golden gem under its lid, and the route for the quick (a flight from
// the middle ledge of the fall straight onto its top). The real controls are held for every walk,
// burn and flight that can be scripted from where the player stands: the walk onto the thin ice
// and the burn through it, the climb into the valve, the burns down through the store, the hop
// into the niche, both tries at the chimney, the walk through the hall, the burns through the lid
// and the fall, the quick flight, and the walk to the exit. Between the beats the player is
// moved (`teleport`), since tools/reach.mjs is what shows the way between them can be flown; each
// such move is said in a comment where it is made.
//
// It is a set-up and then beats, each begun at a stage of the level (tools/beats.js): a beat leans on
// nothing an earlier one left in a variable, only on the page, so that it can be begun from what was
// kept at its stage (`node tools/play.mjs --from "<stage>"`).
import { TILE, CPT } from '../../src/level.js';
import { T } from '../../src/tuning.js';
import { pilotFor } from './pilot.js';
import { boxesOf } from '../water/boxes.js';

export function setup({ read, teleport, parts, byId }) {
  const { thin, store, fall, lid, exit } = byId;
  const gems = parts.filter((p) => p.kind === 'gem');
  const gem = (n) => gems[n - 1];
  const sensor = (id) => read((id) => Math.round(sluice.sensors[sluice.game.byId[id].slot * 4]), id);
  const feetAt = (x, feet) => teleport(x - T.playerW / 2, feet - T.playerH);
  const f1 = (v) => v.toFixed(1);
  // The chimney's foot is where its gem is, and the hall floor is where the magnet's plinth stands,
  // both read from the level so that a chimney made shorter or taller is tried as it is.
  const foot = { x: gem(6).x, feet: 56 * TILE };
  const hallFloor = byId.magnet.y + 14;

  // Every control is the plays' pilot's (tools/plays/pilot.js): decided once every step of the game, in the page, so that a burn is feathered,
  // a flight steered and a thing first seen on its own step at four times speed as at one. `body` is the text of what gives the controls for a
  // step, from `g` the game, `t` the seconds since it began, `arg`, and `k` the steps since it began; it goes on until `until` (the text of an
  // expression of the same) holds or `most` seconds of the game's clock have gone, and gives back how long it took, where the player is, and
  // `arg`, which `body` may keep things in. The burn is feathered as a player feathers it, the jet held `on` steps in twenty, since a held jet
  // lifts the player off the ice before the flame has done its work.
  //
  // It was steered once a frame until 2026-11-20, as level five's play was, and what a frame sees is late by as many steps as the frame is long:
  // in a slow frame the magnet was seen "taken" at x 831 to 845, where it stands at 770 to 786, and the quick flight missed the fall. Counted
  // turn about on the GPU at four times speed, the old play held 11 of 18 and this one 18 of 18, the magnet at 770 to 772 every time.
  const steer = pilotFor({ read });
  const drive = (body, until, most, arg = null) => steer.drive(body, until, most, arg);
  const burn = (until, most, on = 8) => drive(`return { jet: k % 20 < ${on} };`, until, most);
  // Whether the ice of a field is gone right through a column of cells anywhere between two x, in
  // level pixels: a hole the water can fall through.
  const through = (id, x0, x1) => `(() => { const f = g.byId['${id}'].f; for (let cx = Math.floor(${x0} / 2); cx < Math.ceil(${x1} / 2); cx++) { let open = true; for (let cy = f.y; cy < f.y + f.h; cy++) if (f.cells[(cy - f.y) * f.w + (cx - f.x)]) { open = false; break; } if (open) return true; } return false; })()`;
  return { thin, store, fall, lid, exit, gems, gem, sensor, feetAt, f1, foot, hallFloor, drive, burn, through };
}

export async function opening({ read, waitGame, shot }) {
  console.log(`particles: ${await read(() => sluice.particles)}, post pass: ${await read(() => sluice.posted)}`);
  await waitGame(1);
  await shot('0-start');
}

export const beats = [
  {
    stage: 'start',
    async run({ read, waitGame, waitFor, check, shot, byId, thin, store, gem, sensor, feetAt, f1, foot, hallFloor, drive, burn, through }) {
      // Beat 1, the thin ice. Walked onto, it holds; hovered over, it opens.
      const left0 = await read(() => sluice.game.byId.thin.f.left);
      const over = gem(1).x;
      const walked = await drive('return { right: true };', `g.player.x + 5 >= ${over}`, 6);
      await waitGame(1);
      const stood = await read(() => ({ left: sluice.game.byId.thin.f.left, on: sluice.game.player.onGround, feet: sluice.game.player.y + sluice.tuning.playerH }));
      check('the thin ice is walked onto from the start and holds the player', walked.met && stood.on && stood.feet === thin.y * TILE && stood.left === left0, `feet at ${stood.feet}, ${left0 - stood.left} cells melted by walking`);
      await shot('1-on-ice');
      check('before it is melted, no water has reached the first sprout', (await sensor('sprout1')) === 0);
      const fell = await burn(`g.player.y > ${(thin.y + thin.h) * TILE}`, 15);
      check('hovering over the gem burns through the ice, and the player falls', fell.met, `through in ${f1(fell.t)}s`);
      const bait = await waitFor(() => sluice.game.byId.gem1.taken, 2);
      check('and takes the gem that was under it on the way down', bait);
      await waitGame(0.6);
      await shot('1-through');
      const landed = await read(() => ({ x: sluice.game.player.x, feet: sluice.game.player.y + sluice.tuning.playerH }));
      const sprout1 = byId.sprout1;
      check('they land by the first sprout', landed.feet <= 37 * TILE && Math.abs(landed.x + 5 - sprout1.x) < 12 * TILE, `${Math.round(Math.abs(landed.x + 5 - sprout1.x))}px from it`);
      const bloom1 = await waitFor(() => sluice.game.byId.sprout1.open, 12);
      check("the ice's meltwater runs to the first sprout and waters it into flower", bloom1, `sensor ${await sensor('sprout1')}`);
      await shot('1-bloom');

      // Beat 3 first tried, as a player exploring would: the chimney with the plain pack. Moved to its
      // foot, by the way under the niche that tools/reach.mjs proves is open before the gate.
      await feetAt(foot.x, foot.feet);
      await waitGame(0.5);
      // The tank burnt with the jet held, which is the best way up there is (tools/jet.mjs holds that
      // no tapping rises higher), and steered for the hall floor once the climb runs out.
      const tried = await drive(`arg.top = Math.min(arg.top ?? 1e9, g.player.y + 14); return { jet: true, right: t > 0.5 && g.player.vy > -30 };`, 'false', 4, {});
      const where = await read(() => ({ feet: sluice.game.player.y + sluice.tuning.playerH, on: sluice.game.player.onGround }));
      // And tapped, as a player who has not learnt that would: the jet let go whenever the climb is
      // near full speed. Letting go mid-climb cuts the climb, so it rises less than holding.
      await feetAt(foot.x, foot.feet);
      await waitGame(1);
      const tapped = await drive(`arg.top = Math.min(arg.top ?? 1e9, g.player.y + 14); return { jet: g.player.vy > -95, right: t > 0.5 && g.player.vy > -30 };`, 'false', 4, {});
      const plain = !(await read(() => sluice.game.kit.has('twin')));
      check(
        'with the plain pack and the jet held, the chimney is too tall: the feet never come up to the hall floor',
        tried.arg.top > hallFloor && where.feet > hallFloor && plain,
        `feet as high as ${f1(tried.arg.top)}, the hall floor at ${hallFloor}, ${f1(foot.feet - tried.arg.top)}px climbed`,
      );
      check('and well short of it: the feet come no nearer the hall floor than 40 pixels', tried.arg.top - hallFloor >= 40 && plain, `${f1(tried.arg.top - hallFloor)}px short`);
      check('and tapped, it rises less than held', tapped.arg.top > tried.arg.top && plain, `${f1(foot.feet - tapped.arg.top)}px climbed tapped, ${f1(foot.feet - tried.arg.top)}px held`);
      await shot('3-too-tall');

      // Beat 2, the frozen store. Moved to the store room's door (the walk from room B is a step up).
      await feetAt(43 * TILE, 35 * TILE);
      await waitGame(0.5);
      const turned = await drive('return { jet: true };', "g.byId.valve.open", 3);
      check('the valve over the door is flown into from the floor under it, and opens', turned.met);
      await waitGame(6);
      await shot('2-water-on-ice');
      const lying = { bucket: await sensor('bucket'), gutter: await sensor('sprout3') };
      check("the tank's water lies on the frozen store and goes nowhere", lying.bucket === 0 && lying.gutter === 0 && (await read(() => sluice.game.byId.store.f.left)) === store.w * store.h * CPT * CPT, `bucket ${lying.bucket}, gutter ${lying.gutter}`);

      // Burnt over the near grate, the water goes the long way round, to the third sprout, and none to the bucket.
      await feetAt(49.5 * TILE, 36 * TILE);
      const near = await burn(through('store', 45 * TILE, 57 * TILE), 25);
      check('the store is burnt through over the near grate', near.met, `in ${f1(near.t)}s`);
      await shot('2-near');
      const long = await waitFor(() => sluice.game.byId.sprout3.open, 25);
      const most = await sensor('bucket');
      check('its water runs the long way round and waters the third sprout into flower', long, `sensor ${await sensor('sprout3')}`);
      check('and none of it goes into the bucket', most === 0 && !(await read(() => sluice.game.byId.bucket.full)), `bucket ${most}`);
      await shot('2-long-way');

      // Burnt over the far grate, the water falls into the bucket, and the gate opens.
      await feetAt(66.5 * TILE, 36 * TILE);
      const far = await burn(through('store', 59 * TILE, 75 * TILE), 25);
      check('the store is burnt through over the far grate', far.met, `in ${f1(far.t)}s`);
      // One hole is enough: nothing more is burnt, and what that hole lets through fills the bucket.
      // How much it holds is watched every step for as long as the gate takes, or would have taken.
      const need = byId.bucket.need ?? T.bucketNeed;
      const one = await drive("const n = sluice.sensors[g.byId.bucket.slot * 4]; arg.most = Math.max(arg.most, n); arg.at = n; return {};", 'g.byId.gate.open >= 1', 30, { most: 0, at: 0 });
      check('one hole burnt over the far grate fills the bucket, and the gate opens', one.met, `the bucket held as many as ${Math.round(one.arg.most)} (${Math.round(one.arg.at)} at the end) of the ${need} it needs, gate open ${f1(one.t)}s after the hole`);
      // Should it not, a player who sees the bucket fill and stop goes on burning over the far grate,
      // a spot at a time, as long as the gate is shut, so that the rest of the level is still played.
      let spots = 1;
      for (const x of one.met ? [] : [62, 71, 60, 73]) {
        if (await waitFor(() => sluice.game.byId.gate.open >= 1, 12)) break;
        await feetAt(x * TILE, 36 * TILE);
        await burn(through('store', (x - 1) * TILE, (x + 1) * TILE), 12);
        spots++;
      }
      const opened = await waitFor(() => sluice.game.byId.gate.open >= 1, 40);
      if (!one.met) check('its water fills the bucket, and the gate opens', opened, `bucket ${await sensor('bucket')} of ${need}, ${spots} spots burnt over the far grate`);
      await shot('2-gate');
    },
  },
  {
    stage: 'gate open',
    async run({ read, waitGame, check, shot, feetAt, drive }) {
      // Beat 3, the twin burner: from the lowest ledge of the bucket's room, a level hop across into
      // the niche the gate opened, the jet held just enough to keep the feet up.
      await feetAt(75 * TILE, 49 * TILE);
      await waitGame(0.3);
      const hop = await drive('return { right: true, jet: g.player.y + 14 > 394 };', "g.kit.has('twin')", 4);
      check('the twin burner is taken from its plinth behind the gate, by a hop into the niche', hop.met && (await read(() => sluice.log.some((e) => e.type === 'upgrade' && e.id === 'twin'))));
      await shot('3-twin');
    },
  },
  {
    stage: 'the twin burner held',
    async run({ read, waitGame, check, shot, gems, gem, feetAt, f1, foot, hallFloor, drive, burn, through }) {
      // Moved back to the chimney's foot, under the niche; then flown up it with the real controls.
      await feetAt(foot.x, foot.feet);
      await waitGame(0.5);
      // The jet held, which is the best way up, straight up the middle under the gem over the mouth,
      // and the head takes the gem as it passes. The climb comes well over the hall floor, so nothing
      // is asked of the hand but what a player does without thinking: once the feet are over the
      // floor, go right, onto it. Going sideways does not change how high the burn rises.
      const up = await drive(
        `arg.top = Math.min(arg.top ?? 1e9, g.player.y + 14); return { jet: true, right: g.player.y + 14 < ${hallFloor - 4} };`,
        `g.player.onGround && g.player.y + 14 <= ${hallFloor}`,
        5,
        {},
      );
      check('with the twin burner the chimney is flown up, onto the hall floor', up.met, `feet at ${f1(up.feet)}`);
      check('held straight up from the foot, the feet peak at least 24 pixels over the hall floor', hallFloor - up.arg.top >= 24, `${f1(hallFloor - up.arg.top)}px over it, ${f1(foot.feet - up.arg.top)}px climbed`);

      // Beat 4, the magnet, at the mouth of the hall: walked into, and the hall walked through. Each
      // gem of the cloud is watched every step of the walk, from the step off the chimney's lip, for
      // whether the magnet has it: nothing else is done between, since the gems come while it is. One
      // may be walked into before the magnet is seen to have it, and one hangs out of its reach.
      const cloud = gems.slice(8, 13).map((m) => m.id);
      const walk = await drive(
        "arg.magnet ||= g.kit.has('magnet') && g.player.x; for (const id of arg.ids) if (g.byId[id].drifting) arg.drifted[id] = true; return { right: true };",
        `g.player.x > ${128 * TILE}`,
        8,
        { ids: cloud, drifted: {}, magnet: 0 },
      );
      check('the magnet is taken at the top of the chimney', walk.arg.magnet > 0 && walk.arg.magnet < 100 * TILE, `taken at x ${Math.round(walk.arg.magnet)}`);
      check('and the gem over the chimney mouth is taken on the way up', await read(() => sluice.game.byId.gem8.taken));
      await waitGame(0.5);
      const hall = { taken: await read((ids) => ids.filter((id) => sluice.game.byId[id].taken).length, cloud), drifted: Object.keys(walk.arg.drifted).length };
      check('walking the hall floor, its gems drift to the player and are taken', hall.taken >= cloud.length - 1 && hall.drifted >= hall.taken - 1, `${hall.taken} of ${cloud.length} taken, ${hall.drifted} seen drifting`);
      await shot('4-hall');
      // The magnet has been held since the chimney's mouth; said here, once the hall's gems are seen to come.
    },
  },
  {
    stage: 'the magnet held',
    async run({ read, waitGame, waitFor, check, shot, fall, lid, gems, gem, feetAt, f1, drive, burn, through }) {
      // Off the main line: the golden gem under its lid. Moved onto the lid, it is burnt through.
      const gold = gems.find((m) => m.gold);
      await feetAt(gold.x, lid.y * TILE);
      await waitGame(0.3);
      const dropped = await burn(`g.player.y + 14 > ${(lid.y + 1) * TILE}`, 12);
      const golden = await waitFor(() => sluice.game.byId[sluice.game.parts.find((p) => p.gold).id].taken, 4);
      check('the lid of ice is burnt through, and the golden gem in the water under it is taken', dropped.met && golden, `through in ${f1(dropped.t)}s`);
      await shot('5-golden');

      // Before the fall is touched, the wheel is still and the door shut: the ice is all that holds the reservoir.
      check('before the fall is touched, the wheel is still and the door shut', (await read(() => sluice.game.byId.wheel.progress)) === 0 && (await read(() => sluice.game.byId.door.open)) === 0);

      // The route for the quick: from the middle ledge of the fall, one flight straight onto its top,
      // past the top ledge and over the wall beside the fall, the jet held to the last drop and steered
      // for the fall as soon as the feet are over the top ledge (row 18).
      await feetAt(139 * TILE, 25 * TILE);
      await waitGame(0.5);
      const quick = await drive(
        `arg.landed ||= g.player.onGround && t > 0.3 && g.player.y + 14 < ${25 * TILE - 4}; return { jet: !arg.landed, right: g.player.y + 14 < ${18 * TILE - 4} && g.player.x + 5 < ${(fall.x + 1) * TILE - 4}, left: g.player.x + 5 > ${(fall.x + 1) * TILE + 4} };`,
        `arg.landed`,
        4,
        {},
      );
      const onTop = await read(() => ({ x: sluice.game.player.x + 5, feet: sluice.game.player.y + sluice.tuning.playerH }));
      check('the route for the quick: one flight from the middle ledge lands on the frozen fall', quick.met && onTop.feet === fall.y * TILE && onTop.x > fall.x * TILE && onTop.x < (fall.x + fall.w) * TILE, `feet at ${onTop.feet}, x ${Math.round(onTop.x)}`);
    },
  },
  {
    stage: 'the route for the quick',
    async run({ read, waitFor, check, shot, byId, fall, feetAt, f1, burn, through }) {
      // Beat 5, the frozen fall. The door is shut, the wheel still; burnt from the top, the
      // reservoir runs over, the wheel turns and the door opens.
      await feetAt((fall.x + fall.w / 2) * TILE, fall.y * TILE);
      await shot('5-fall-top');
      // The clock of the game when water first reaches the wheel, and when the door is all the way
      // open, kept by the page every step from here on (a watcher of the pilot's), whatever the script is waiting on.
      await read(async () => {
        const m = await import('/tools/plays/pilot.js');
        const k = (sluice.wheelClock = { first: null, open: null, wound: [] });
        m.watch('wheelClock', (g) => {
          if (k.first === null && sluice.sensors[g.byId.wheel.slot * 4] > 0) k.first = g.time;
          if (k.first !== null && k.wound.length < 200 && g.time - k.first >= k.wound.length) k.wound.push(+g.byId.wheel.progress.toFixed(3));
          if (k.open === null && g.byId.door.open >= 1) k.open = g.time;
          if (k.open !== null) m.unwatch('wheelClock');
        });
      });
      const cut = await burn(`g.byId.wheel.progress > 0.02`, 40);
      check('burnt from the top, the frozen fall lets the reservoir run over it, through the wheel', cut.met, `in ${f1(cut.t)}s, ${await read(() => sluice.game.byId.fall.f.total - sluice.game.byId.fall.f.left)} cells melted`);
      await shot('5-running');
      // A player who sees the water run goes on burning down, a little at a time, for as long as the
      // wheel is slow: the lower the fall is cut, the more of the reservoir comes over at once.
      await burn(`g.byId.wheel.progress > 0.5`, 40);
      const wound = await waitFor(() => sluice.game.byId.door.open >= 1, 90);
      check('the wheel turns, and the door opens', wound, `wheel ${f1(await read(() => sluice.game.byId.wheel.progress))}`);
      // The watcher notes the door on the step after the one that opens it: at real time, a step a frame, the script can be here before that step.
      await waitFor(() => sluice.wheelClock.open !== null, 5);
      const clock = await read(() => sluice.wheelClock);
      const took = clock.open !== null && clock.first !== null ? clock.open - clock.first : Infinity;
      check(
        'the door is all the way open within 30 seconds of the first water reaching the wheel',
        took <= 30,
        `${f1(took)}s, need ${byId.wheel.need ?? T.wheelNeed}; wound each second: ${clock.wound.join(' ')}`,
      );
      await shot('5-door');
    },
  },
  {
    stage: 'the fall melted, the door open',
    async run({ read, waitGame, waitFor, check, shot, store, fall, exit, gems, sensor, feetAt, f1, drive, through }) {
      const bloom2 = await waitFor(() => sluice.game.byId.sprout2.open, 30);
      check("the wheel's water, running to the drain, waters the second sprout into flower", bloom2, `sensor ${await sensor('sprout2')}`);

      // The exit: moved to the floor at the foot of the fall, and walked out through the door.
      await feetAt(136 * TILE, 54 * TILE);
      await waitGame(0.5);
      const out = await drive('return { left: true };', 'g.won', 8);
      check('walking through the door reaches the exit', out.met);
      const win = await read(() => sluice.log.filter((e) => e.type === 'win'));
      check('and the win names that exit', win.length === 1 && win[0].id === exit.id);
      await waitGame(0.3);
      await shot('6-exit');
      // The record is read back from the store itself, under level two's own id.
      const end = await read(() => ({ best: sluice.best, at: sluice.game.wonAt, gems: sluice.game.tally.gems.got, blooms: sluice.game.tally.blooms.got, kept: JSON.parse(localStorage.getItem('sluice.save.v2'))?.levels?.two ?? null }));
      check(
        "the run is kept as level two's best",
        end.best.time !== null && end.best.time <= end.at && end.best.gems >= end.gems && end.blooms === 3 && end.kept?.time === end.best.time,
        `${f1(end.at)}s, ${end.gems} gems, ${end.blooms} blooms; best ${JSON.stringify({ time: end.best.time, gems: end.best.gems, blooms: end.best.blooms, gold: end.best.gold, splits: end.best.splits })}`,
      );
    },
  },
];

// Where the water of the level is counted (tools/water.mjs): a box round each vessel, then the level in bands of columns
// (tools/water/boxes.js, plans/meantime.md part 3).
export const rooms = boxesOf('two', [['west, the thin ice', 0, 43], ['the store and the bucket', 44, 79], ['past the gate', 80, 129], ['the door and the fall', 130, 147], ['east, the pond and the exit', 148, 179]]);
