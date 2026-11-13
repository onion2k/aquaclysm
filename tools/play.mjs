// Plays the level through in a real browser with the real liquid, and says whether every
// mechanism still works: the bucket and gate, the well and lift, the wheel and door, and the
// flooded pit, ending at the exit; the secret shaft flooded by its own valve, its raft carrying
// the player up to the cache; and on the way that a gem is taken by touch, that the real
// liquid waters the sprouts it should and leaves alone the one it should, and that the run is
// kept as the best. It moves the player to each valve rather than flying
// there (tools/reach.mjs is what shows the flights are possible), then lets the liquid do
// the rest and holds the real controls to swim, jet out and walk to the exit.
//
//   node tools/play.mjs                on the CPU adapter, about four minutes
//   node tools/play.mjs --shots dir    and a picture at each stage
//   node tools/play.mjs --gpu          on the machine's GPU, in real time
import { mkdirSync } from 'node:fs';
import { open } from './browser.mjs';
import { TILE } from '../src/level.js';
import { T } from '../src/tuning.js';

const arg = (name) => {
  const i = process.argv.indexOf(name);
  return i < 0 ? null : (process.argv[i + 1] ?? '');
};
const shots = arg('--shots');
if (shots) mkdirSync(shots, { recursive: true });
const game = await open({ mode: process.argv.includes('--gpu') ? 'gpu' : 'soft' });
const { read, teleport, hold, waitGame, waitFor } = game;

let failed = 0;
const check = (name, ok, detail = '') => {
  if (!ok) failed++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail ? '   (' + detail + ')' : ''}`);
};
const shot = async (name) => shots && game.shot(`${shots}/${name}.png`);
const level = await read(() => {
  const L = sluice.game.level;
  return { valves: L.valves, lift: L.lift, pit: L.pit, exit: L.exit, gems: L.gems, pools: L.pools, sprouts: L.sprouts, rafts: L.rafts };
});
// The sprouts in the level's order, and what each one's sensor reads now and how far it has drunk.
const SPROUT = { overflow: 0, trough: 1, bank: 2, culvert: 3 };
const sprout = (i) => read((i) => ({ ...sluice.game.blooms.list[i], n: Math.round(sluice.sensors[sluice.game.blooms.list[i].slot * 4]) }), i);
const drunk = (s) => `sensor ${s.n}, drunk ${s.water.toFixed(2)}`;
const intoValve = (i) => teleport(level.valves[i].x + 3, level.valves[i].y + 1);

console.log(`particles: ${await read(() => sluice.particles)}, post pass: ${await read(() => sluice.posted)}`);
await waitGame(1);
await shot('0-start');

const gem = level.gems[0];
await teleport(gem.x - T.playerW / 2, gem.y - T.playerH / 2);
await waitFor(() => sluice.game.gems.got > 0, 1);
const took = await read(() => ({ got: sluice.game.gems.got, total: sluice.game.gems.total, said: sluice.log.filter((e) => e.type === 'gem') }));
check('a gem is taken by touch, and said once', took.got === 1 && took.said.length === 1 && took.said[0].got === 1 && took.said[0].x === gem.x, `${took.got} of ${took.total}`);

await intoValve(0);
const gate = await waitFor(() => sluice.game.gate.open >= 1, 12);
check('valve 1 fills the bucket and the gate opens', gate, `bucket ${Math.round(await read(() => sluice.sensors[sluice.game.byId.bucket.slot * 4]))} of ${T.bucketNeed}`);
await shot('1-gate');
const first = await waitFor(() => sluice.game.blooms.list[0].open, 15);
check("the bucket's overflow waters the first sprout into flower", first && (await read(() => sluice.log.filter((e) => e.type === 'bloom' && e.index === 0).length)) === 1, drunk(await sprout(SPROUT.overflow)));
await shot('1-bloom');

// The gem in the bucket is under water now. The player cannot dive, only fall, so a drop from the tank's floor has to carry them down to it.
const sunk = level.gems[2];
await teleport(sunk.x - T.playerW / 2, level.valves[0].y);
const dived = await waitFor(() => sluice.game.gems.list[2].taken, 3);
check('a drop into the full bucket reaches the gem in it', dived, `feet at ${Math.round(await read(() => sluice.game.player.y + sluice.tuning.playerH))}, gem at ${sunk.y}`);

await intoValve(1);
const charged = await waitFor(() => sluice.game.lift.charge >= 1, 12);
check('valve 2 fills the well', charged, `well ${Math.round(await read(() => sluice.sensors[sluice.game.byId.well.slot * 4]))} of ${T.wellFull}`);
await shot('2-well');
await teleport((level.lift.x + level.lift.w / 2) * TILE - T.playerW / 2, level.lift.y * TILE - T.playerH);
const top = await waitFor(() => sluice.game.lift.rise >= sluice.game.level.lift.travel, 8);
const rode = await read(() => sluice.game.player.y + sluice.tuning.playerH);
check('the lift carries the player to the top', top && Math.abs(rode - (level.lift.y * TILE - level.lift.travel)) <= 3, `feet at ${Math.round(rode)}`);
await shot('3-lift');

// By now two tanks have emptied beside it, and the trough's sprout must still be dry: its water
// is the trough's, and only the jetpack sends that anywhere.
const aside = await sprout(SPROUT.trough);
check('nothing waters the sprout under the trough by itself', aside.water === 0 && !aside.open, drunk(aside));

// Then the player drops into the trough, at the end away from its lip, and lifts off in short
// burns, as someone playing in a puddle would, until the wash has thrown enough over the lip.
const pool = level.pools[0];
await teleport((pool.x + pool.w) * TILE - T.playerW - 1, pool.y * TILE - T.playerH - 2);
let hops = 0;
let thrown = false;
while (!thrown && hops < 16) {
  await hold({ jet: false });
  await waitGame(0.5);
  await hold({ jet: true });
  thrown = await waitFor(() => sluice.game.blooms.list[1].open, 0.35);
  hops++;
  if (hops === 3) await shot('3-trough');
}
await hold({ jet: false });
if (!thrown) thrown = await waitFor(() => sluice.game.blooms.list[1].open, 3);
check("the jetpack's wash throws the trough's water onto its sprout", thrown, `${hops} burns, ${drunk(await sprout(SPROUT.trough))}`);

await intoValve(2);
const door = await waitFor(() => sluice.game.door.open >= 1, 12);
check('valve 3 turns the wheel and the door opens', door, `wheel ${(await read(() => sluice.game.wheel.progress)).toFixed(2)}`);
await shot('4-wheel');
await waitGame(10);
const pit = await read(() => sluice.sensors[sluice.game.byId.pit.slot * 4]);
check('the pit floods', pit > 4200, `${Math.round(pit)} particles`);
const under = await waitFor(() => sluice.game.blooms.list[3].open, 4);
check('the culvert carries water over the sprout under the grate', under, drunk(await sprout(SPROUT.culvert)));

await intoValve(3);
const last = await waitFor(() => sluice.game.blooms.list[2].open, 12);
check('the little tank on the far bank waters the sprout by the exit', last, drunk(await sprout(SPROUT.bank)));
await shot('4-bank');

// The secret shaft: its valve is a short burn over the raft, so the player comes down aboard,
// and stands there while the shaft floods. The ride is watched the whole way up: the raft must
// rise, the player must stay on its deck, and nothing may put them inside a wall.
const raft = level.rafts[0];
// The cache is the gems over the shelf, which runs from the shaft's brim out over the pit.
const brim = raft.y - raft.travel + T.playerH;
const cache = level.gems.flatMap((m, i) => (m.y < brim && m.x < raft.x && m.x > raft.x - 8 * TILE ? [i] : []));
const gold = level.gems.findIndex((m) => m.gold);
await intoValve(level.valves.length - 1);
const ride = { samples: 0, aboard: 0, worst: 0, back: 0, filling: false };
let deck = raft.y;
const until = (await game.gameTime()) + 25;
while ((await game.gameTime()) < until) {
  const s = await read(() => {
    const g = sluice.game;
    const r = g.rafts[0];
    const p = g.player;
    return { y: r.y, rise: r.rise, feet: p.y + sluice.tuning.playerH, on: p.onGround, x: p.x };
  });
  // From the first look at them standing on the deck, they are counted as aboard while their
  // feet are on it. A teleport leaves `onGround` as it was, so the fall onto it is not counted.
  const aboard = s.on && Math.abs(s.feet - s.y) < 1 && s.x + T.playerW > raft.x && s.x < raft.x + raft.w;
  if (aboard || ride.samples) {
    ride.samples++;
    if (aboard) ride.aboard++;
    ride.worst = Math.max(ride.worst, Math.abs(s.feet - s.y));
  }
  if (s.y > deck) ride.back++;
  deck = s.y;
  if (!ride.filling && s.rise > raft.travel / 2) {
    ride.filling = true;
    await shot('5-shaft-filling');
  }
  if (s.rise >= raft.travel) break;
  await game.page.waitForTimeout(150);
}
// Each part's sensors are where the game handed them out, from its `slot`: the raft's is all of its shaft.
const atTop = await read(() => ({ rise: sluice.game.rafts[0].rise, y: sluice.game.rafts[0].y, feet: sluice.game.player.y + sluice.tuning.playerH, n: Math.round(sluice.sensors[sluice.game.rafts[0].slot * 4]) }));
check('the secret valve floods the shaft and the raft rises to the top', atTop.rise >= raft.travel, `rise ${atTop.rise.toFixed(1)} of ${raft.travel}, shaft ${atTop.n} of ${T.raftFull}`);
check('carrying the player on its deck the whole way, never stepping back', atTop.feet === atTop.y && ride.samples >= 5 && ride.aboard >= ride.samples * 0.95 && ride.worst <= 2 * 2 && ride.back === 0, `${ride.aboard} of ${ride.samples} looks aboard, feet off the deck by ${ride.worst.toFixed(1)}px at most, ${ride.back} steps down`);
await shot('5-shaft-top');
await waitGame(3);
const held = await read(() => ({ y: sluice.game.rafts[0].y, n: Math.round(sluice.sensors[sluice.game.rafts[0].slot * 4]) }));
check('the shaft holds its water and the raft stays up', held.y === atTop.y && held.n > T.raftFull, `deck at ${held.y}, shaft ${held.n}`);

// The cache is on the shelf beside the brim: walk off the raft onto it and along it.
const before = await read(() => sluice.log.filter((e) => e.type === 'gem').length);
const cacheTaken = (list) => read((list) => list.every((i) => sluice.game.gems.list[i].taken), list);
await hold({ left: true });
const walkEnd = (await game.gameTime()) + 4;
while (!(await cacheTaken(cache)) && (await game.gameTime()) < walkEnd) await game.page.waitForTimeout(150);
await hold({ left: false });
const took2 = await read(
  ([list, before]) => ({ taken: list.map((i) => sluice.game.gems.list[i].taken), said: sluice.log.filter((e) => e.type === 'gem').slice(before) }),
  [cache, before],
);
check(
  'walking onto the shelf takes the cache and the golden gem, each once',
  cache.length === 4 && cache.includes(gold) && took2.taken.every(Boolean) && took2.said.length === 4,
  `${took2.taken.filter(Boolean).length} of ${cache.length} taken, ${took2.said.length} said`,
);
await shot('5-shelf');

await teleport((level.pit.x + 10) * TILE, level.pit.y * TILE - 24);
await waitGame(4);
const floating = await read(() => ({ y: sluice.game.player.y, wet: sluice.game.player.wet }));
const surface = level.pit.y * TILE;
check('the player floats at the surface', floating.wet > 0.2 && Math.abs(floating.y + T.playerH - surface) < 20, `feet at ${Math.round(floating.y + T.playerH)}, surface near ${surface}`);
await shot('5-float');

await hold({ right: true });
await waitGame(2);
await hold({ right: true, jet: true });
await waitGame(1.2);
await hold({ right: true, jet: false });
const won = await waitFor(() => sluice.game.won, 6);
await hold({ right: false });
check('swimming across and jetting out reaches the exit', won);
await waitGame(0.3);
await shot('6-exit');
const end = await read(() => ({ best: sluice.best, at: sluice.game.wonAt, gems: sluice.game.gems.got, blooms: sluice.game.blooms.got }));
check('the run is kept as the best', end.best.time !== null && end.best.time <= end.at && end.best.gems >= end.gems && end.best.blooms >= end.blooms && end.blooms >= 3, `${end.at.toFixed(1)}s, ${end.gems} gems, ${end.blooms} blooms; best ${JSON.stringify(end.best)}`);

check('no errors on the console', game.errors.length === 0, [...new Set(game.errors)].slice(0, 5).join(' | '));
await game.close();
process.exit(failed ? 1 : 0);
