// Level one, played through by tools/play.mjs: every mechanism still works, the bucket and gate,
// the well and lift, the wheel and door, and the flooded pit, ending at the exit; the secret
// shaft flooded by its own valve, its raft carrying the player up to the cache; and on the way
// that a gem is taken by touch, that the real liquid waters the sprouts it should and leaves
// alone the one it should, and that the run is kept as the best. It moves the player to each
// valve rather than flying there (tools/reach.mjs is what shows the flights are possible), then
// lets the liquid do the rest and holds the real controls to swim, jet out and walk to the exit.
// Every part is found by its id in level one, in the page as `sluice.game.byId`.
//
// Every control it holds is held by the plays' pilot (tools/plays/pilot.js), which decides them once
// every step of the game, in the page, and what it watches it watches every step, by the pilot's
// record: so a burn is as long at four times speed as at one, and a ride is seen whole. Until
// 2026-11-21 it held them from the tool and waited, and looked at the raft every 150 milliseconds.
//
// It is a set-up and then beats, each begun at a stage of the level (tools/beats.js): a beat leans on
// nothing an earlier one left in a variable, only on the page, so that it can be begun from what was
// kept at its stage (`node tools/play.mjs --from "<stage>"`).
import { TILE } from '../../src/level.js';
import { T } from '../../src/tuning.js';
import { pilotFor } from './pilot.js';
import { boxesOf } from '../water/boxes.js';

// The burns in the trough: the jet off for half a second and on for a third, sixteen at the most.
const HOP = { off: 0.5, on: 0.35, most: 16 };
// The fewest steps of the raft's ride that must have been seen: four seconds of them. It was 515 to 561
// in seven plays on the GPU and 541 on the CPU adapter (2026-11-21); a record that kept nothing fails.
const RIDE = 240;

export function setup({ read, teleport, parts, byId }) {
  const kind = (k) => parts.filter((p) => p.kind === k);
  const valves = kind('valve');
  const gems = kind('gem');
  const { lift, pit, raft, trough } = byId;
  // The sprouts by name, each its id in the level, and what one's sensor reads now and how far it has drunk.
  const SPROUT = { overflow: 'sprout1', trough: 'sprout2', bank: 'sprout3', culvert: 'sprout4' };
  const sprout = (id) => read((id) => ({ ...sluice.game.byId[id], n: Math.round(sluice.sensors[sluice.game.byId[id].slot * 4]) }), id);
  const drunk = (s) => `sensor ${s.n}, drunk ${s.water.toFixed(2)}`;
  const intoValve = (i) => teleport(valves[i].x + 3, valves[i].y + 1);
  const steer = pilotFor({ read });
  return { kind, valves, gems, lift, pit, raft, trough, SPROUT, sprout, drunk, intoValve, steer };
}

export async function opening({ read, waitGame, shot }) {
  console.log(`particles: ${await read(() => sluice.particles)}, post pass: ${await read(() => sluice.posted)}`);
  await waitGame(1);
  await shot('0-start');
}

export const beats = [
  {
    stage: 'start',
    async run({ read, teleport, waitFor, check, shot, valves, gems, SPROUT, sprout, drunk, intoValve }) {
      const gem = gems[0];
      await teleport(gem.x - T.playerW / 2, gem.y - T.playerH / 2);
      await waitFor(() => sluice.game.tally.gems.got > 0, 1);
      const took = await read(() => ({ got: sluice.game.tally.gems.got, total: sluice.game.tally.gems.total, said: sluice.log.filter((e) => e.type === 'gem') }));
      check('a gem is taken by touch, and said once', took.got === 1 && took.said.length === 1 && took.said[0].got === 1 && took.said[0].x === gem.x, `${took.got} of ${took.total}`);

      await intoValve(0);
      const gate = await waitFor(() => sluice.game.byId.gate.open >= 1, 12);
      check('valve 1 fills the bucket and the gate opens', gate, `bucket ${Math.round(await read(() => sluice.sensors[sluice.game.byId.bucket.slot * 4]))} of ${T.bucketNeed}`);
      await shot('1-gate');
      const first = await waitFor(() => sluice.game.byId.sprout1.open, 15);
      check("the bucket's overflow waters the first sprout into flower", first && (await read(() => sluice.log.filter((e) => e.type === 'bloom' && e.id === 'sprout1').length)) === 1, drunk(await sprout(SPROUT.overflow)));
      await shot('1-bloom');

      // The gem in the bucket is under water now. The player cannot dive, only fall, so a drop from the tank's floor has to carry them down to it.
      const sunk = gems[2];
      await teleport(sunk.x - T.playerW / 2, valves[0].y);
      const dived = await waitFor(() => sluice.game.byId.gem3.taken, 3);
      check('a drop into the full bucket reaches the gem in it', sunk.id === 'gem3' && dived, `feet at ${Math.round(await read(() => sluice.game.player.y + sluice.tuning.playerH))}, gem at ${sunk.y}`);
      // The gate has been open since the first valve; said here, once its bloom and its gem are seen.
    },
  },
  {
    stage: 'gate open',
    async run({ read, teleport, waitFor, check, shot, lift, trough, SPROUT, sprout, drunk, intoValve, steer }) {
      await intoValve(1);
      const charged = await waitFor(() => sluice.game.byId.lift.charge >= 1, 12);
      check('valve 2 fills the well', charged, `well ${Math.round(await read(() => sluice.sensors[sluice.game.byId.well.slot * 4]))} of ${T.wellFull}`);
      await shot('2-well');
      await teleport((lift.x + lift.w / 2) * TILE - T.playerW / 2, lift.y * TILE - T.playerH);
      const top = await waitFor(() => sluice.game.byId.lift.rise >= sluice.game.byId.lift.travel, 8);
      const rode = await read(() => sluice.game.player.y + sluice.tuning.playerH);
      check('the lift carries the player to the top', top && Math.abs(rode - (lift.y * TILE - lift.travel)) <= 3, `feet at ${Math.round(rode)}`);
      await shot('3-lift');

      // By now two tanks have emptied beside it, and the trough's sprout must still be dry: its water
      // is the trough's, and only the jetpack sends that anywhere.
      const aside = await sprout(SPROUT.trough);
      check('nothing waters the sprout under the trough by itself', aside.water === 0 && !aside.open, drunk(aside));

      // Then the player drops into the trough, at the end away from its lip, and lifts off in short
      // burns, as someone playing in a puddle would, until the wash has thrown enough over the lip.
      await teleport((trough.x + trough.w) * TILE - T.playerW - 1, trough.y * TILE - T.playerH - 2);
      // The burns are counted as each begins; the play stops after the third for its picture.
      const cycle = HOP.off + HOP.on;
      const burns = (n) => steer.drive(`const jet = t % ${cycle} >= ${HOP.off}; if (jet && !arg.jet) arg.hops++; arg.jet = jet; return { jet };`, 'g.byId.sprout2.open', n * cycle, { jet: false, hops: 0 });
      const first = await burns(3);
      let hops = first.arg.hops;
      let thrown = first.met;
      if (!thrown) {
        await shot('3-trough');
        const rest = await burns(HOP.most - 3);
        hops += rest.arg.hops;
        thrown = rest.met;
      }
      if (!thrown) thrown = (await steer.wait('g.byId.sprout2.open', 3)).met;
      check("the jetpack's wash throws the trough's water onto its sprout", thrown, `${hops} burns, ${drunk(await sprout(SPROUT.trough))}`);
      // The well has been full since the second valve; said here, once the lift and the trough are seen.
    },
  },
  {
    stage: 'well full',
    async run({ read, waitFor, check, shot, intoValve }) {
      await intoValve(2);
      const door = await waitFor(() => sluice.game.byId.door.open >= 1, 12);
      check('valve 3 turns the wheel and the door opens', door, `wheel ${(await read(() => sluice.game.byId.wheel.progress)).toFixed(2)}`);
      await shot('4-wheel');
    },
  },
  {
    stage: 'door open, pit dry',
    async run({ read, waitGame, waitFor, check, pit, SPROUT, sprout, drunk }) {
      await waitGame(10);
      const flood = await read(() => sluice.sensors[sluice.game.byId.pit.slot * 4]);
      check('the pit floods', flood > 4200, `${Math.round(flood)} particles`);
      const under = await waitFor(() => sluice.game.byId.sprout4.open, 4);
      check('the culvert carries water over the sprout under the grate', under, drunk(await sprout(SPROUT.culvert)));
    },
  },
  {
    stage: 'pit flooded, shaft dry',
    async run({ read, waitGame, waitFor, gameTime, check, shot, valves, gems, raft, SPROUT, sprout, drunk, intoValve, steer }) {
      await intoValve(3);
      const last = await waitFor(() => sluice.game.byId.sprout3.open, 12);
      check('the little tank on the far bank waters the sprout by the exit', last, drunk(await sprout(SPROUT.bank)));
      await shot('4-bank');

      // The secret shaft: its valve is a short burn over the raft, so the player comes down aboard,
      // and stands there while the shaft floods. The ride is watched the whole way up: the raft must
      // rise, the player must stay on its deck, and nothing may put them inside a wall.
      // The cache is the gems over the shelf, which runs from the shaft's brim out over the pit.
      const brim = raft.y - raft.travel + T.playerH;
      const cache = gems.filter((m) => m.y < brim && m.x < raft.x && m.x > raft.x - 8 * TILE).map((m) => m.id);
      const gold = gems.find((m) => m.gold).id;
      // Every step of the ride is kept in the page: the clock, the deck, how far it has risen, the player's
      // feet, whether they stand, and where they are across.
      await steer.record('__ride', `(g) => [g.time, g.byId.raft.y, g.byId.raft.rise, g.player.y + ${T.playerH}, g.player.onGround ? 1 : 0, g.player.x]`);
      const t0 = await gameTime();
      await intoValve(valves.length - 1);
      const half = await steer.wait(`g.byId.raft.rise > ${raft.travel / 2}`, 25);
      if (half.met) await shot('5-shaft-filling');
      const up = await steer.wait(`g.byId.raft.rise >= ${raft.travel}`, Math.max(0.1, 25 - half.t));
      // From the first step they stand on the deck, they are counted as aboard while their feet are on
      // it. A teleport leaves `onGround` as it was, so the fall onto it is not counted.
      const ride = await read(
        ([t0, t1, deck0, x0, x1, w]) => {
          const out = { samples: 0, aboard: 0, worst: 0, back: 0 };
          let deck = deck0;
          for (const [t, y, , feet, on, x] of window.__ride) {
            if (t < t0 || t > t1) continue;
            const aboard = on && Math.abs(feet - y) < 1 && x + w > x0 && x < x1;
            if (aboard || out.samples) {
              out.samples++;
              if (aboard) out.aboard++;
              out.worst = Math.max(out.worst, Math.abs(feet - y));
            }
            if (y > deck) out.back++;
            deck = y;
          }
          return out;
        },
        [t0, up.at, raft.y, raft.x, raft.x + raft.w, T.playerW],
      );
      // Each part's sensors are where the game handed them out, from its `slot`: the raft's is all of its shaft.
      const atTop = await read(() => {
        const r = sluice.game.byId.raft;
        return { rise: r.rise, y: r.y, feet: sluice.game.player.y + sluice.tuning.playerH, n: Math.round(sluice.sensors[r.slot * 4]) };
      });
      check('the secret valve floods the shaft and the raft rises to the top', atTop.rise >= raft.travel, `rise ${atTop.rise.toFixed(1)} of ${raft.travel}, shaft ${atTop.n} of ${T.raftFull}`);
      check('carrying the player on its deck the whole way, never stepping back', atTop.feet === atTop.y && ride.samples >= RIDE && ride.aboard >= ride.samples * 0.95 && ride.worst <= 2 * 2 && ride.back === 0, `${ride.aboard} of ${ride.samples} steps aboard, feet off the deck by ${ride.worst.toFixed(1)}px at most, ${ride.back} steps down`);
      await shot('5-shaft-top');
      await waitGame(3);
      const held = await read(() => ({ y: sluice.game.byId.raft.y, n: Math.round(sluice.sensors[sluice.game.byId.raft.slot * 4]) }));
      check('the shaft holds its water and the raft stays up', held.y === atTop.y && held.n > T.raftFull, `deck at ${held.y}, shaft ${held.n}`);

      // The cache is on the shelf beside the brim: walk off the raft onto it and along it.
      const before = await read(() => sluice.log.filter((e) => e.type === 'gem').length);
      await steer.holdUntil({ left: true }, `${JSON.stringify(cache)}.every((id) => g.byId[id].taken)`, 4);
      const took2 = await read(([list, before]) => ({ taken: list.map((id) => sluice.game.byId[id].taken), said: sluice.log.filter((e) => e.type === 'gem').slice(before) }), [cache, before]);
      check(
        'walking onto the shelf takes the cache and the golden gem, each once',
        cache.length === 4 && cache.includes(gold) && took2.taken.every(Boolean) && took2.said.length === 4,
        `${took2.taken.filter(Boolean).length} of ${cache.length} taken, ${took2.said.length} said`,
      );
      await shot('5-shelf');
      // The shaft has been flooded since the raft reached the top; said here, once its cache is taken.
    },
  },
  {
    stage: 'shaft flooded',
    async run({ read, teleport, waitGame, check, shot, byId, pit, steer }) {
      // The level's last three stages are never come to by this play, and are not said: the shelf with
      // the shaft dry (the shelf is got to only on the raft, and the water does not leave the shaft),
      // under the raft at the top, and beside the raft in the dry shaft (the player comes down onto the
      // raft from the secret valve, and is never beside it or under it).

      await teleport((pit.x + 10) * TILE, pit.y * TILE - 24);
      await waitGame(4);
      const floating = await read(() => ({ y: sluice.game.player.y, wet: sluice.game.player.wet }));
      const surface = pit.y * TILE;
      check('the player floats at the surface', floating.wet > 0.2 && Math.abs(floating.y + T.playerH - surface) < 20, `feet at ${Math.round(floating.y + T.playerH)}, surface near ${surface}`);
      await shot('5-float');

      // Two seconds' swim, a burn of 1.2, and on to the exit, with no step lost between them.
      const [, , out] = await steer.chain(steer.spec.drive({ right: true }, 't >= 2', 3), steer.spec.drive({ right: true, jet: true }, 't >= 1.2', 2), steer.spec.drive({ right: true }, 'g.won', 6));
      const won = out.met;
      check('swimming across and jetting out reaches the exit', won);
      // The win is said by the exit that was reached, where it is.
      const win = await read(() => sluice.log.filter((e) => e.type === 'win'));
      check('and the win names that exit, at its middle', win.length === 1 && win[0].id === 'exit' && win[0].x === byId.exit.x + byId.exit.w / 2 && win[0].y === byId.exit.y + byId.exit.h / 2, JSON.stringify(win));
      await waitGame(0.3);
      await shot('6-exit');
      const end = await read(() => ({ best: sluice.best, at: sluice.game.wonAt, gems: sluice.game.tally.gems.got, blooms: sluice.game.tally.blooms.got }));
      check('the run is kept as the best', end.best.time !== null && end.best.time <= end.at && end.best.gems >= end.gems && end.best.blooms >= end.blooms && end.blooms >= 3, `${end.at.toFixed(1)}s, ${end.gems} gems, ${end.blooms} blooms; best ${JSON.stringify(end.best)}`);
    },
  },
];

// Where the water of the level is counted (tools/water.mjs): a box round each vessel, then the level in bands of columns
// (tools/water/boxes.js, plans/meantime.md part 3).
export const rooms = boxesOf('one', [['west, the bucket and gate', 0, 47], ['the well', 48, 77], ['the lift and the wheel', 78, 111], ['the pit', 112, 145], ['east, the raft and the exit', 146, 179]]);
