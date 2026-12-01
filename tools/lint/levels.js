// The made-up levels the kit's lessons are broken in, for tools/lint.mjs: for each rule, a level
// built to break it and the same level put right, made by one function told which. Each is a level
// as `lintLevel` in src/levels/index.js takes it, cut out of solid rock room by room. None is a real
// level, and none is kept. Not a check, which is why it is not an .mjs.
//
// Each case is { rule, holder, broke, says, make(broken) }: the lesson, the kind (or 'the level')
// whose rule holds it, what was done to break it, a pattern the sentence it gives must match, and
// the level, broken or put right.
import { sheet, maskOf, TILE, W, H, ROCK, METAL, GRATE, GLASS, HATCH, EMPTY } from '../../src/levels/grid.js';
import { T } from '../../src/tuning.js';
import { PIPE_CASES } from './pipe.js';
import { CARRY_CASES } from './carry.js';
import { SCALES_CASES } from './scales.js';
import { RAFT_CASES } from './raft.js';
import { VINE_CASES } from './vine.js';
import { BLOCK_CASES } from './block.js';
import { FALSEWALL_CASES } from './falsewall.js';
import { TREADLE_CASES } from './treadle.js';
import { WIRING_CASES } from './wiring.js';
import { LIQUID_CASES } from './liquids.js';
import { FLOAT_CASES } from './float.js';
import { EMBER_CASES } from './ember.js';
import { FILM_CASES } from './film.js';

// A level of rock with one room cut out of it, x 2 to 60 and rows 2 to 55, its floor the top of row
// 56; `paint` lays the rest. The player stands at its left.
function level(id, paint) {
  const s = sheet();
  s.fill(0, 0, W - 1, H - 1, ROCK);
  s.fill(2, 2, 60, 55, EMPTY);
  const parts = paint(s) ?? [];
  return { id, tiles: s.tiles, base: maskOf(s.tiles), start: { x: 3 * TILE, y: 56 * TILE - T.playerH }, parts, stages: [], medals: [], splits: [] };
}
const tap = { kind: 'lever', id: 'tap', x: 4, y: 54, on: true };

// A tank and a store of ice it pours onto, over a floor that is grate over a drain or bare metal.
// `deep` is the tank's height inside, in tiles.
const store = (id, { drained = true, deep = 2, wet = false } = {}) =>
  level(id, ({ fill, tank, drain }) => {
    fill(20, 30, 20, 38, METAL);
    fill(40, 30, 40, 38, METAL);
    fill(20, 38, 40, 38, METAL);
    if (drained) drain(21, 39, 38);
    const feed = { kind: 'tank', id: 'feed', from: 'tap', ...tank(24, 20 - deep, 36, 21, 29, 31) };
    return [tap, feed, { kind: 'ice', id: 'store', x: 21, y: 36, w: 19, h: 2, ...(wet ? { wet } : {}) }];
  });

// A fountain at tile 30 on row 55, rising 13, on a floor that is drain from wall to wall, with a
// wall against its nozzle's left and a ledge at row 43; each made wrong by what `wrong` names.
const fountainRoom = (id, wrong = '') =>
  level(id, ({ fill, drain }) => {
    drain(2, 60, 55);
    if (wrong === 'floor') {
      fill(2, 55, 60, 56, ROCK);
      drain(30, 30, 55);
    }
    if (wrong === 'drain') fill(30, 55, 30, 56, ROCK);
    if (wrong !== 'wall') fill(29, 53, 29, 54, ROCK);
    if (wrong !== 'ledge') fill(32, 43, 36, 43, GRATE);
    // The shaft about it, seven tiles wide inside where it should be nine or more.
    if (wrong === 'shaft') {
      fill(26, 30, 26, 52, ROCK);
      fill(34, 30, 34, 52, ROCK);
    }
    return [{ kind: 'fountain', id: 'fountain', x: 30, y: 55, rise: 13 }];
  });

// A tipper on a ledge, tipping right over the ledge's edge into the room below.
const tipperRoom = (id, wrong = '') =>
  level(id, ({ fill, drain }) => {
    drain(2, 60, 55);
    // Wrong, the floor is rock but for a drain at the ledge's foot, walled off from where it throws.
    if (wrong === 'floor') {
      fill(2, 55, 60, 56, ROCK);
      drain(14, 16, 55);
      fill(18, 50, 18, 54, ROCK);
    }
    fill(2, 45, 13, 55, ROCK);
    if (wrong === 'air') fill(14, 45, 30, 46, ROCK);
    return [{ kind: 'tipper', id: 'tipper', x: 10, y: 40, w: 4, h: 5, side: 1 }];
  });

// A tank over a bucket that hauls a gate, as level one's first room has it: the beam under the
// tank's floor, the gate in the wall to the right. `need` is the bucket's.
const bucketRoom = (id, { wrong = '', need } = {}) =>
  level(id, ({ fill, tank, drain }) => {
    drain(44, 46, 55);
    fill(48, 2, 49, 47, ROCK);
    const feed = wrong === 'fed' ? [] : [{ kind: 'tank', id: 'feed', from: 'tap', ...tank(29, 25, 42, 36, 37, 38) }];
    if (wrong === 'beam') fill(45, 37, 45, 37, ROCK);
    const gate = wrong === 'side' ? { x: 26, y: 48 } : { x: 48, y: 48 };
    if (wrong === 'side') fill(26, 2, 27, 47, ROCK);
    return [tap, ...feed, { kind: 'bucket', id: 'bucket', x: 33, y: 44, w: 10, h: 8, drop: 24, ...(need ? { need } : {}) }, { kind: 'bars', id: 'gate', flavour: 'gate', from: 'bucket', ...gate, w: 2, h: 8 }];
  });

// A tank over a wheel, as level one's upper room has it, its stream to a drain. `need` is the wheel's.
const wheelRoom = (id, { need, fed = true } = {}) =>
  level(id, ({ tank, drain }) => {
    drain(2, 60, 55);
    const feed = fed ? [{ kind: 'tank', id: 'feed', from: 'tap', ...tank(20, 5, 41, 18, 36, 38) }] : [];
    return [tap, ...feed, { kind: 'wheel', id: 'wheel', cx: 39 * TILE, cy: 25 * TILE, r: 22, zone: { x: 35, y: 21, w: 5, h: 9 }, ...(need ? { need } : {}) }];
  });

// A well and the lift it drives, the lift's seat sunk a tile into the floor: as wide as the lift, or
// run on two tiles to its left, as level one's is.
const liftRoom = (id, shut) =>
  level(id, ({ fill }) => {
    fill(shut ? 30 : 28, 56, 35, 56, EMPTY);
    return [
      { kind: 'well', id: 'well', x: 20, y: 40, w: 5, h: 16 },
      { kind: 'lift', id: 'lift', from: 'well', x: 30, y: 56, w: 6, travel: 120 },
    ];
  });

// A chimney from row 56 to a floor at row `to`, the twin burner at its foot to carry the player up it.
const climbRoom = (id, to, carries = { from: 56, to }) =>
  level(id, ({ fill }) => {
    fill(2, to, 40, 55, ROCK);
    fill(42, to, 60, 55, ROCK);
    fill(41, to, 41, 55, EMPTY);
    return [{ kind: 'upgrade', id: 'twin', gift: 'twin', x: 30 * TILE, y: to * TILE - 14, carries }];
  });

// Pools in a row along the floor, `n` of them, each `deep` tiles deep and ten wide in a basin.
const pools = (id, n, deep = 1) =>
  level(id, ({ fill }) => {
    fill(2, 2, 178, 55, EMPTY);
    const out = [];
    for (let i = 0; i < n; i++) {
      const x = 3 + i * 10;
      out.push({ kind: 'pool', id: `pool${i}`, x, y: 56 - deep, w: 9, h: deep });
      if (i) fill(x - 1, 56 - deep, x - 1, 55, ROCK);
    }
    return out;
  });

// Wells along the floor, one sensor each.
const wells = (id, n) =>
  level(id, ({ fill }) => {
    fill(2, 2, 178, 55, EMPTY);
    return Array.from({ length: n }, (_, i) => ({ kind: 'well', id: `well${i}`, x: 3 + i * 5, y: 46, w: 4, h: 10 }));
  });

// A glass wall with a door of hatch hung in its foot, `tall` tiles of it, and a floor of hatch (one
// tile tall, which is no door) running off it. Broken, the door is three tiles; a door is two.
const doorRoom = (id, tall) =>
  level(id, ({ fill }) => {
    fill(30, 30, 30, 55 - tall, GLASS);
    fill(30, 56 - tall, 30, 55, HATCH);
    fill(31, 55, 40, 55, HATCH);
    return [];
  });

// A plain room that says where it is open to the sky.
const open = (id, sky) => ({ ...level(id, () => []), sky });
// A plain room that says where its ending's view is to end, in tiles.
const ends = (id, curtain) => ({ ...level(id, () => []), curtain });
// A plain room with a lamp in it that says how its runs are scored, and whether its spilled water comes back.
const scored = (id, extra) => ({ ...level(id, () => [{ kind: 'lamp', id: 'lamp1', x: 100, y: 400 }]), ...extra });
const boxes = (n) => Array.from({ length: n }, (_, i) => ({ x: 2 + i * 6, y: 2, w: 5, h: 10 }));

// A bare room of rock, w tiles by h, the player on its floor: a level of a size of its own, and nothing in it.
const sized = (id, w, h) => {
  const s = sheet(w, h);
  s.fill(0, 0, w - 1, h - 1, ROCK);
  s.fill(2, 2, w - 3, h - 3, EMPTY);
  return { id, size: s.size, tiles: s.tiles, base: maskOf(s.tiles, w, h), start: { x: 3 * TILE, y: (h - 2) * TILE - T.playerH }, parts: [], stages: [], medals: [], splits: [] };
};

export const CASES = [
  { rule: 'no more tiles than level one has (11,520), in whatever shape', holder: 'the level', broke: 'a level 120 tiles by 100', says: /is 120 by 100 tiles, which is 12000, and a level is held to 11520/, make: (b) => (b ? sized('size-tiles', 120, 100) : sized('size-tiles', 64, 180)) },
  { rule: 'no side of a level longer than 255 tiles', holder: 'the level', broke: 'a level 256 tiles by 40', says: /is 256 by 40 tiles, and no side may be longer than 255/, make: (b) => (b ? sized('size-side', 256, 40) : sized('size-side', 255, 40)) },
  { rule: 'a box open to the sky lies inside the level', holder: 'the level', broke: 'a box that runs off the level\'s right side', says: /sky box 0 \(170, 2, 20 by 10\) does not lie inside the level/, make: (b) => open('sky-inside', [{ x: 170, y: 2, w: b ? 20 : 10, h: 10 }]) },
  { rule: 'eight boxes open to the sky at most', holder: 'the level', broke: 'nine boxes', says: /has 9 boxes open to the sky, and the light takes 8/, make: (b) => open('sky-count', boxes(b ? 9 : 8)) },
  { rule: 'a sky box\'s light is from 0 to 1', holder: 'the level', broke: 'a light of 1.5', says: /sky box 0 has a light of 1\.5, and it is from 0 to 1/, make: (b) => open('sky-light', [{ x: 2, y: 2, w: 20, h: 10, light: b ? 1.5 : 0.5 }]) },
  { rule: 'the point an ending\'s view ends on lies inside the level', holder: 'the level', broke: 'a point under the level\'s foot', says: /curtain \(30, 70\) does not lie inside the level, which is 180 tiles by 64/, make: (b) => ends('curtain-inside', { x: 30, y: b ? 70 : 20 }) },
  { rule: 'the point an ending\'s view ends on is two whole numbers', holder: 'the level', broke: 'a point of 1.5', says: /curtain \(1\.5, 20\) does not lie inside the level/, make: (b) => ends('curtain-whole', { x: b ? 1.5 : 2, y: 20 }) },
  { rule: 'the part a level is scored by is one of its parts', holder: 'the level', broke: 'a score by a part it does not have', says: /score is by "vessel", which is not one of its parts/, make: (b) => scored('score-part', { score: { part: b ? 'vessel' : 'lamp1', medals: [{ name: 'gold', score: 0.9 }] } }) },
  { rule: 'a score\'s medals are each a score from 0 to 1', holder: 'the level', broke: 'a medal of 90', says: /score medal 1 \("silver"\) has a score of 90, and it is from 0 to 1/, make: (b) => scored('score-medal', { score: { part: 'lamp1', medals: [{ name: 'gold', score: 0.9 }, { name: 'silver', score: b ? 90 : 0.5 }] } }) },
  { rule: 'a score\'s medals are a list, each with a name', holder: 'the level', broke: 'a medal with no name', says: /score medal 0 has no name/, make: (b) => scored('score-name', { score: { part: 'lamp1', medals: [b ? { score: 0.5 } : { name: 'gold', score: 0.5 }] } }) },
  { rule: 'a level that is scored says its medals as a list', holder: 'the level', broke: 'medals that are no list', says: /score gives medals that are not a list/, make: (b) => scored('score-list', { score: { part: 'lamp1', medals: b ? 'gold' : [] } }) },
  { rule: 'spilled water is lost or says nothing', holder: 'the level', broke: '`spilled: \'back\'`', says: /says `spilled: "back"`, and spilled water is lost with `'lost'` or comes back when it says nothing/, make: (b) => scored('spilled-word', b ? { spilled: 'back' } : { spilled: 'lost' }) },
  { rule: 'a tank laid in rock that is not carved for it', holder: 'tank', broke: 'its inside left as rock', says: /tank "feed" is laid in rock at tile 25, 11/, make: (b) => level('tank-rock', ({ fill, tank }) => (b && fill(24, 10, 37, 21, ROCK), [tap, { kind: 'tank', id: 'feed', from: 'tap', ...tank(24, 10, 37, 21, 30, 31) }])) },
  { rule: 'a tank meant to run from the start, wired to nothing that starts on', holder: 'tank', broke: 'no `from`', says: /tank "feed" at tile 25, 11 is wired to nothing/, make: (b) => level('tank-wired', ({ tank }) => [tap, { kind: 'tank', id: 'feed', ...(b ? {} : { from: 'tap' }), ...tank(24, 10, 37, 21, 30, 31) }]) },
  { rule: 'water under melting ice must lead to a drain', holder: 'ice', broke: 'the store floored with metal, no drain', says: /floor under the ice "store" leads its water to no drain from tile 21 to 39/, make: (b) => store('ice-drain', { drained: !b }) },
  { rule: 'water on ice deep enough to float the player who burns it', holder: 'ice', broke: 'a tank ten tiles deep over the store', says: /stands \d+\.\d pixels deep on the ice "store".*floated off/, make: (b) => store('ice-float', { deep: b ? 10 : 2 }) },
  { rule: 'a fountain stands on a drain', holder: 'fountain', broke: 'rock under the nozzle', says: /fountain "fountain" at tile 30, 55 stands on no drain/, make: (b) => fountainRoom('fountain-drain', b ? 'drain' : '') },
  { rule: 'a wall against one side of a fountain\'s nozzle', holder: 'fountain', broke: 'the wall left out', says: /fountain "fountain" .* has no wall against a side of its nozzle/, make: (b) => fountainRoom('fountain-wall', b ? 'wall' : '') },
  { rule: 'a fountain\'s shaft nine tiles wide or more', holder: 'fountain', broke: 'a shaft seven tiles wide', says: /rises in a shaft 7 tiles wide at row 39/, make: (b) => fountainRoom('fountain-shaft', b ? 'shaft' : '') },
  { rule: 'a ledge to step off a tile under where a fountain holds the feet', holder: 'fountain', broke: 'the ledge left out', says: /holds the player's feet at row 42 and has no ledge/, make: (b) => fountainRoom('fountain-ledge', b ? 'ledge' : '') },
  { rule: 'a fountain\'s water falls onto floor that leads to a drain', holder: 'fountain', broke: 'a rock floor, drained only under the nozzle', says: /throws water that falls about tile 26, 40 and comes to lie still/, make: (b) => fountainRoom('fountain-floor', b ? 'floor' : '') },
  { rule: 'a tipper has clear air to swing into', holder: 'tipper', broke: 'its ledge run on past its pivot', says: /tipper "tipper" .* has no clear air to swing into: going over, at 105 degrees/, make: (b) => tipperRoom('tipper-air', b ? 'air' : '') },
  { rule: 'a tipper throws onto floor that leads to a drain', holder: 'tipper', broke: 'a rock floor where it throws, a drain only at the ledge\'s foot', says: /lets water go where it throws, about tile 20, 44, onto a floor that leads to no drain/, make: (b) => tipperRoom('tipper-floor', b ? 'floor' : '') },
  { rule: 'a bucket\'s beam runs level to its gate', holder: 'bucket', broke: 'a block of rock under the roof between them', says: /beam under row 36, and the beam's run to "gate" is shut by rock at tile 45, 37/, make: (b) => bucketRoom('bucket-beam', { wrong: b ? 'beam' : '' }) },
  { rule: 'a bucket\'s gate is to its right', holder: 'bucket', broke: 'the gate to its left', says: /hauls "gate" at tile 26, which is not to its right/, make: (b) => bucketRoom('bucket-side', { wrong: b ? 'side' : '' }) },
  { rule: 'a bucket is fed', holder: 'bucket', broke: 'no tank over it', says: /bucket "bucket" at tile 33, 44 is fed by nothing/, make: (b) => bucketRoom('bucket-fed', { wrong: b ? 'fed' : '' }) },
  { rule: 'a bucket needs no more than what feeds it holds', holder: 'bucket', broke: 'a need of 5000 under a tank of 3744', says: /needs 5000 particles, and what feeds it \("feed"\) holds 3744/, make: (b) => bucketRoom('bucket-holds', { need: b ? 5000 : 1150 }) },
  { rule: 'a bucket needs no more than its feed gives in thirty seconds', holder: 'bucket', broke: 'a need of 3700, over what the tank gives less its film', says: /needs 3700 particles, and what feeds it \("feed"\) gives 3650 in thirty seconds/, make: (b) => bucketRoom('bucket-gives', { need: b ? 3700 : 3600 }) },
  { rule: 'a wheel is fed', holder: 'wheel', broke: 'no tank over it', says: /wheel "wheel" at tile 35, 21 is fed by nothing/, make: (b) => wheelRoom('wheel-fed', { fed: !b }) },
  { rule: 'a wheel needs no more than what feeds it holds', holder: 'wheel', broke: 'a need of 9000 under a tank of 7502', says: /needs 9000 particles through it, and what feeds it \("feed"\) holds 7502/, make: (b) => wheelRoom('wheel-holds', { need: b ? 9000 : 4000 }) },
  { rule: 'a wheel needs no more than its feed gives in thirty seconds', holder: 'wheel', broke: 'a need of 7400, over what the tank gives less its film', says: /needs 7400 particles through it, and what feeds it \("feed"\) gives 7314 in thirty seconds/, make: (b) => wheelRoom('wheel-gives', { need: b ? 7400 : 7000 }) },
  { rule: 'a lift\'s seat a player can get out of', holder: 'lift', broke: 'the seat no wider than the lift', says: /lift "lift" at tile 30, 56 has a seat a player cannot get out of/, make: (b) => liftRoom('lift-seat', b) },
  { rule: 'a climb a gift carries: held, it clears by 24 pixels', holder: 'upgrade', broke: 'a chimney of eighteen tiles for the twin burner', says: /held its pack climbs 158\.4, 14\.4 over it where it wants 24/, make: (b) => climbRoom('climb-clears', b ? 38 : 40) },
  { rule: 'a climb a gift carries: without it, the pack stops 40 pixels short', holder: 'upgrade', broke: 'a chimney of twelve tiles', says: /without it the pack climbs 85\.1, 10\.9 under it where it must stop 40 short/, make: (b) => climbRoom('climb-short', b ? 44 : 40) },
  { rule: 'a climb a gift carries is said as { from, to }', holder: 'upgrade', broke: 'rows the wrong way round', says: /carries \{"from":40,"to":56\}, and a climb it carries is \{ from, to \}/, make: (b) => climbRoom('climb-said', 40, b ? { from: 40, to: 56 } : { from: 56, to: 40 }) },
  { rule: 'sixteen sources at most', holder: 'the level', broke: 'seventeen pools', says: /has 17 sources of water, and the liquid takes 16/, make: (b) => pools('budget-sources', b ? 17 : 16) },
  { rule: 'particles near what has held a frame', holder: 'the level', broke: 'sixteen pools five tiles deep', says: /lays \d+ particles, and a level is held to 20000/, make: (b) => pools('budget-particles', 16, b ? 5 : 4) },
  { rule: 'thirty-two sensors at most', holder: 'the level', broke: 'thirty wells', says: /asks for 33 sensors, three of them the player's, and the liquid counts in 32/, make: (b) => wells('budget-sensors', b ? 30 : 29) },
  { rule: 'a run of hatch up a wall is a door, two tiles tall at most', holder: 'the level', broke: 'a door of hatch three tiles tall', says: /a door of hatch at tile 30, 53 is 3 tiles tall/, make: (b) => doorRoom('door-tall', b ? 3 : 2) },
  ...PIPE_CASES,
  ...CARRY_CASES,
  ...SCALES_CASES,
  ...RAFT_CASES,
  ...VINE_CASES,
  ...FLOAT_CASES,
  ...BLOCK_CASES,
  ...FALSEWALL_CASES,
  ...TREADLE_CASES,
  ...WIRING_CASES,
  ...LIQUID_CASES,
  ...EMBER_CASES,
  ...FILM_CASES,
];
