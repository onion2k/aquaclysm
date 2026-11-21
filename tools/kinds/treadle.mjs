// The treadle's own check, in Node: a plate in the floor that is pressed by the player standing on
// it and by anything that stops the player and is not the level's own tiles resting on it (a crate,
// ice, a lift, a pan), and not by a block, which stops water alone. Its `out` eases to 1 as it is
// pressed and holds a moment when it is let go, so that a hop does not chatter the board it drives,
// and the plate itself goes down a cell when `out` passes a half and comes up when it goes back
// under. A board wired from it (a `bars`) is as far open as `out`. All of it is on the part, so
// that it is kept and put back (`snapshot` and `restore`). On the real liquid, a crate left on its
// plate by a draining trough is tools/kinds/crate/liquid.mjs.
//
//   node tools/kinds/treadle.mjs
import '../steady.mjs';
import { sheet, maskOf, TILE, CELL, CPT, GW, W, H, ROCK, EMPTY, SOLID_WATER, SOLID_PLAYER } from '../../src/level.js';
import { createGame, step, snapshot, restore, hits, listEvents, PROBES } from '../../src/game.js';
import * as KINDS from '../../src/parts/index.js';
import { TREADLE } from '../../src/parts/treadle.js';
import PICTURE from '../../src/pictures/treadle.js';
import { placeOf } from '../../src/pictures/place.js';
import { T } from '../../src/tuning.js';
import { check, done, play } from './routing/kit.mjs';
import { drawnRight } from './drawn.js';

const secs = (s) => Math.round(s / T.step);
// The plate: three tiles wide at tile 30 of row 56, in a notch cut into the floor, whose top is row
// 56's top (448 pixels). A board two tiles wide and two tall stands wired from it further along.
const PLATE = { x: 30, y: 56, w: 3 };
const TOP = PLATE.y * TILE;
const LEFT = PLATE.x * TILE;
const RIGHT = (PLATE.x + PLATE.w) * TILE;

function room({ ceiling = false, extra = [], plate = {} } = {}) {
  const { tiles, fill } = sheet();
  fill(0, 0, W - 1, H - 1, ROCK);
  fill(2, 30, 70, 55, EMPTY);
  fill(PLATE.x, PLATE.y, PLATE.x + PLATE.w - 1, PLATE.y, EMPTY);
  // A shelf of the level's own tiles over the plate, as high as a crate on it would be, for what the
  // level's own tiles are not to do.
  if (ceiling) fill(PLATE.x, PLATE.y - 1, PLATE.x + PLATE.w - 1, PLATE.y - 1, ROCK);
  const parts = [
    { kind: 'treadle', id: 'plate', ...PLATE, ...plate },
    { kind: 'bars', id: 'board', flavour: 'door', from: 'plate', x: 40, y: 53, w: 2, h: 2 },
    ...extra,
  ];
  return { id: 'treadle-room', tiles, base: maskOf(tiles), start: { x: 10 * TILE, y: 56 * TILE - T.playerH }, parts, stages: [], medals: [], splits: [] };
}
const standOn = (g, x = LEFT + 7) => Object.assign(g.player, { x, y: TOP - T.playerH, vx: 0, vy: 0, onGround: true });
const away = (g) => Object.assign(g.player, { x: 20 * TILE, y: TOP - T.playerH, vx: 0, vy: 0, onGround: true });
const solidAt = (g, cx, cy) => (g.mask[cy * GW + cx] & SOLID_PLAYER) !== 0;
// Whether the plate is down: its top cell is open to the player and the one under it is not.
const down = (g) => !solidAt(g, PLATE.x * CPT + 1, PLATE.y * CPT) && solidAt(g, PLATE.x * CPT + 1, PLATE.y * CPT + 1);
const up = (g) => solidAt(g, PLATE.x * CPT + 1, PLATE.y * CPT);
// A crate set on the plate, at rest, and its twin set off it.
const crateOn = { kind: 'crate', id: 'crate', x: LEFT + 6, y: TOP - 8 };
const crateOff = { kind: 'crate', id: 'crate', x: 20 * TILE, y: TOP - 8 };

console.log('-- the plate at rest, and the player on it');
{
  const s = play(room());
  const g = s.g;
  const t = g.byId.plate;
  away(g);
  s.run(secs(1));
  check('left alone it is up: out 0, the plate flush with the floor, its board shut, and nothing said', t.out === 0 && up(g) && !down(g) && g.byId.board.open === 0 && s.said.length === 0, `out ${t.out}`);
  check('the plate is solid to the player and to water, a tile thick, as the floor is', (g.mask[PLATE.y * CPT * GW + PLATE.x * CPT + 1] & (SOLID_WATER | SOLID_PLAYER)) === (SOLID_WATER | SOLID_PLAYER) && solidAt(g, PLATE.x * CPT + 1, PLATE.y * CPT + CPT - 1));

  standOn(g);
  let first = 0;
  let half = 0;
  let steps = 0;
  const log = [];
  s.run(secs(1.5), {}, () => {
    steps++;
    log.push(t.out);
    if (!half && t.out >= 0.5) half = steps;
    if (!first && t.out >= 1) first = steps;
  });
  const downs = s.said.filter((e) => e.type === 'treadleDown');
  check('stood on, out eases to 1 and no faster than it should', first > 0 && first * T.step >= TREADLE.rise * 0.9 && first * T.step <= TREADLE.rise + 0.1, `1 reached after ${(first * T.step).toFixed(2)} s, half after ${(half * T.step).toFixed(2)} s`);
  check('the plate goes down a cell when out passes a half, once, and the player goes down with it, standing', down(g) && downs.length === 1 && Math.abs(g.player.y + T.playerH - (TOP + CELL)) < 1e-6, `${downs.length} treadleDown; feet at ${g.player.y + T.playerH}, the floor at ${TOP}`);
  check('the event comes from the middle of the plate, at its top', Math.abs(downs[0].x - (PLATE.x + PLATE.w / 2) * TILE) < 1e-6 && downs[0].y === TOP && downs[0].id === 'plate');
  check('the board is as far open as out', g.byId.board.open === 1 && !solidAt(g, 40 * CPT + 1, 53 * CPT + 1));
  check('no step of the ease goes back while the player stays', log.every((v, i) => !i || v >= log[i - 1]), 'monotonic');
  check('the player is never inside anything', !hits(g, g.player.x, g.player.y));

  // Walked off: the plate holds, then eases up, and says treadleUp once.
  s.said.length = 0;
  away(g);
  let let_go = 0;
  let shut = 0;
  let n = 0;
  s.run(secs(3), {}, () => {
    n++;
    if (!let_go && t.out < 1) let_go = n;
    if (!shut && t.out === 0) shut = n;
  });
  const ups = s.said.filter((e) => e.type === 'treadleUp');
  check('let go, out holds, then falls to 0, the plate comes up and says so once', t.out === 0 && up(g) && ups.length === 1, `${ups.length} treadleUp`);
  check('it holds a moment before it falls, and is shut within the time the knobs give', let_go * T.step >= TREADLE.linger * 0.9 && shut * T.step <= TREADLE.linger + TREADLE.fall + 0.1, `it began to fall after ${(let_go * T.step).toFixed(2)} s and was shut after ${(shut * T.step).toFixed(2)} s`);
}

console.log('-- a hop does not chatter the board');
{
  const s = play(room());
  const g = s.g;
  const t = g.byId.plate;
  standOn(g);
  s.run(secs(1));
  s.said.length = 0;
  // A hop: the jet held for a moment and let go, back on the plate by itself.
  let low = 1;
  let off = 0;
  s.run(secs(1.5), (i) => ({ jet: i < 12 }), () => {
    low = Math.min(low, t.out);
    if (g.player.y + T.playerH < g.byId.plate.y * TILE - 6) off++;
  });
  const treadleSaid = (s) => s.said.filter((e) => /^treadle/.test(e.type));
  check('a hop with the jet, off the plate for half a second and back, leaves the plate down, its board at least four fifths open, and says nothing of the treadle', off > 0 && low >= 0.8 && treadleSaid(s).length === 0, `off the plate for ${off} steps, out low ${low.toFixed(2)}, ${treadleSaid(s).length} treadle events said`);
  // A longer hop than the hold: it dips a little and comes back, the plate never up.
  const long = play(room());
  const lg = long.g;
  standOn(lg);
  long.run(secs(1));
  long.said.length = 0;
  let floor = 1;
  long.run(secs(2), (i) => ({ jet: i < secs(0.2) }), () => (floor = Math.min(floor, lg.byId.plate.out)));
  check('even a longer hop leaves the plate down and the board mostly open', floor >= 0.5 && !treadleSaid(long).some((e) => e.type === 'treadleUp'), `out low ${floor.toFixed(2)}`);
}

console.log('-- what presses it and what does not');
{
  // A crate on it.
  const s = play(room({ extra: [crateOn] }));
  const g = s.g;
  away(g);
  s.run(secs(1.5));
  check('a crate resting on it presses it: out 1, the plate down, the crate on it, the player nowhere near', g.byId.plate.out === 1 && down(g) && Math.round(g.byId.crate.y / CELL) * CELL + 8 === TOP + CELL, `out ${g.byId.plate.out}, the crate's bottom at ${Math.round(g.byId.crate.y / CELL) * CELL + 8}`);
  const off = play(room({ extra: [crateOff] }));
  away(off.g);
  off.run(secs(1.5));
  check('a crate beside it does not', off.g.byId.plate.out === 0 && up(off.g));

  // Shoved off: the player pushes it from the plate's side, off the end; the plate comes up.
  const shove = play(room({ extra: [crateOn] }));
  const sg = shove.g;
  shove.run(secs(1.5));
  const c = sg.byId.crate;
  // The player stands at the plate's left, on the floor beside it, and walks right into the crate.
  Object.assign(sg.player, { x: c.x - T.playerW, y: TOP - T.playerH, vx: 0, vy: 0, onGround: true });
  let x0 = c.x;
  shove.run(secs(4), { right: true });
  shove.run(secs(3));
  check('shoved along the plate and off its end, the crate leaves it and the plate comes up', c.x > RIGHT - 8 && sg.byId.plate.out === 0 && up(sg), `the crate at ${c.x}, from ${x0}; out ${sg.byId.plate.out}`);
  check('and the player is never inside it', !hits(sg, sg.player.x, sg.player.y));

  // A block, which stops water alone, set over the plate (as `sample.move` of the block sets one).
  const b = play(room({ extra: [{ kind: 'block', id: 'blocks', count: 2, plan: [[[PLATE.x, PLATE.y - 2]]] }] }));
  const bg = b.g;
  bg.byId.blocks.set = [{ tx: PLATE.x, ty: PLATE.y - 2, at: 0, armed: true }];
  away(bg);
  b.run(secs(1.5));
  const blocked = [];
  for (let cy = PLATE.y * CPT - 4; cy < PLATE.y * CPT; cy++) for (let cx = PLATE.x * CPT; cx < (PLATE.x + PLATE.w) * CPT; cx++) if (bg.mask[cy * GW + cx] === SOLID_WATER) blocked.push([cx, cy]);
  check('a block set over the plate, which stops water and not the player, does not press it', blocked.length > 0 && bg.byId.plate.out === 0 && up(bg), `${blocked.length} cells of block over the plate; out ${bg.byId.plate.out}`);

  // The level's own tiles over it, a cell from it, do not.
  const r = play(room({ ceiling: true }));
  away(r.g);
  r.run(secs(1.5));
  check('the level\'s own tiles over it do not press it', r.g.byId.plate.out === 0 && up(r.g));

  // A lift's slab resting on it, in its seat the row over the plate.
  const l = play(room({ extra: [{ kind: 'lift', id: 'lift', from: 'plate', x: PLATE.x, y: PLATE.y - 1, w: PLATE.w, travel: 40 }] }));
  away(l.g);
  l.run(secs(1.5));
  check('a lift\'s slab resting on it presses it', l.g.byId.plate.out === 1 && down(l.g), `out ${l.g.byId.plate.out}`);

  // Ice over it, and melted off.
  const ice = play(room({ extra: [{ kind: 'ice', id: 'rime', x: PLATE.x, y: PLATE.y - 1, w: PLATE.w, h: 1 }] }));
  away(ice.g);
  ice.run(secs(1.5));
  const pressed = ice.g.byId.plate.out === 1 && down(ice.g);
  KINDS.ice.work(ice.g.byId.rime);
  ice.run(secs(3));
  check('ice over it presses it, and melted off it lets it up', pressed && ice.g.byId.plate.out === 0 && up(ice.g), `pressed ${pressed}, then out ${ice.g.byId.plate.out}`);

  // A stand-in for a pan: anything that stops the player and is the part's own, set over the plate.
  const pan = { solids: (p, put) => put(PLATE.x * CPT + 2, PLATE.y * CPT - 2, 8, 2, SOLID_PLAYER), create: () => ({}) };
  const kinds = { ...KINDS, pan };
  const pg = createGame(room({ extra: [{ kind: 'pan', id: 'pan' }] }), kinds);
  const sensors = new Float32Array(PROBES * 4);
  for (let i = 0; i < secs(1.5); i++) step(pg, {}, sensors, sensors, T.step);
  check('a solid of another part, whatever it is, resting on it presses it', pg.byId.plate.out === 1);

  // The edge: a body with a pixel of itself over the plate, and one a pixel clear.
  const edge = (dx) => {
    const e = play(room());
    Object.assign(e.g.player, { x: LEFT - T.playerW + dx, y: TOP - T.playerH, vx: 0, vy: 0, onGround: true });
    e.run(secs(1));
    return e.g.byId.plate.out;
  };
  check('a body with a pixel of itself over the plate presses it, and one clear of it does not', edge(1) === 1 && edge(0) === 0, `${edge(1)} and ${edge(0)}`);
}

console.log('-- a board wired from it, kept and put back, and the worked proof');
{
  const s = play(room());
  const g = s.g;
  standOn(g);
  s.run(secs(0.15));
  const snap = snapshot(g);
  const at = JSON.stringify(g.byId.plate);
  const trace = [];
  s.run(secs(3), {}, () => trace.push(g.byId.plate.out));
  away(g);
  s.run(secs(3));
  restore(g, snap);
  check('put back, it is as it was and the plate is stamped as it was', JSON.stringify(g.byId.plate) === at && up(g) === (g.byId.plate.out < 0.5));
  const again = [];
  standOn(g);
  s.run(secs(3), {}, () => again.push(g.byId.plate.out));
  check('and it goes on as it went', again.length === trace.length && again.every((v, i) => v === trace[i]), `${again.length} steps compared`);

  const closed = play(room());
  standOn(closed.g);
  closed.run(secs(1));
  const open = closed.g.byId.board;
  const wasOpen = open.open === 1;
  away(closed.g);
  closed.run(secs(3));
  check('the board it drives is open while it is pressed and shut again after', wasOpen && open.open === 0 && solidAt(closed.g, 40 * CPT + 1, 53 * CPT + 1));

  // A restart is a game made again: up, out 0, the plate flush.
  const fresh = createGame(room());
  check('a game made again has it up and out at 0', fresh.byId.plate.out === 0 && up(fresh));

  const w = createGame(room());
  KINDS.treadle.work(w.byId.plate);
  check('the proof puts it pressed: `work` gives out 1 and the plate down', w.byId.plate.out === 1 && w.byId.plate.down === true);
}

console.log('-- its words, its picture and what the kit asks of every kind');
{
  const events = listEvents();
  check('it says treadleDown and treadleUp, each with its shape', ['treadleDown', 'treadleUp'].every((n) => events.find((e) => e.name === n)?.fields.join() === 'x,y'), events.filter((e) => /treadle/.test(e.name)).map((e) => e.name).join(', ') || 'neither said');
  check('it has a sample, a rule for the panel and a lint', !!KINDS.treadle.sample && !!KINDS.treadle.knobs && !!KINDS.treadle.lint);
  check('it needs no sensor and no source', !KINDS.treadle.probes && !KINDS.treadle.source);
  const place = placeOf(room());
  check('a tank it opens draws no rod to it, its box being in tiles and no valve\'s in pixels', place.rods('plate') === false && place.rods('board') === true, `the plate ${place.rods('plate')}, the board ${place.rods('board')}`);
  drawnRight(check, 'treadle', PICTURE, (g) => g.byId.plate, room(), [(p) => p, (p) => Object.assign(p, { out: 0.5 }), (p) => Object.assign(p, { out: 1, down: true })]);
}

done('the treadle holds');
