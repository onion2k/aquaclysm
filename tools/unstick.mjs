// Where a player is put when a solid that moved comes into them (`unstick` in src/game.js), in Node
// with no liquid, the solids moved by the kit's own parts: a lift put part way up by its sample's
// `move`, and a bucket filled by its sample's `move` and sinking by its own rule. A lift's platform
// coming into a player who stands against a wall a tile thick, glass or ice, with open space
// behind it, does not put them behind the wall; a lift rising under a rider still carries them up;
// a bucket sinking onto a player with open floor beside it, on their side of every wall, still puts
// them there; a player boxed in by walls with open space behind them, or against the level's edge,
// stays where they are and nothing throws; a player a tool sets down part way into rock is put out
// of it on the near side, as before; and with nothing moved into them, made-up flights about
// a lift and a bucket are step for step what they were with the game from before the rule: src/game.js
// as it was in the commit before the one that brought `walled` into it (the working tree's last
// commit, while the rule is not yet committed), read from git and run beside today's.
//
//   node tools/unstick.mjs
import './steady.mjs';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { sheet, maskOf, TILE, W, H, ROCK, GLASS, EMPTY, mulberry32 } from '../src/level.js';
import { createGame, step, hits, PROBES } from '../src/game.js';
import * as KINDS from '../src/parts/index.js';
import { T } from '../src/tuning.js';

let failed = 0;
const check = (name, ok, detail = '') => {
  if (!ok) failed++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail ? '   (' + detail + ')' : ''}`);
};
const dt = T.step;
const blank = () => [new Float32Array(PROBES * 4), new Float32Array(PROBES * 4)];
const at = (p) => `${p.x.toFixed(1)}, ${p.y.toFixed(1)}`;
const level = (id, tiles, parts, start) => ({ id, tiles, base: maskOf(tiles), start, parts, stages: [], medals: [], splits: [] });

// A lift's shaft, tiles 30 to 35, open from row 30 down to its seat at row 56, with rock to its
// left. To its right a wall one tile thick (column 36) of `wall`, glass or a pane of ice, and
// behind that a sealed well, tiles 37 to 41, rows 40 to 55: open, and nothing can get a player out
// of it. The lift is wired from a lamp whose `out` is set, which is how far it may rise.
const LIFT = { x: 30, y: 56, w: 6, travel: 16 * TILE };
function shaft(wall) {
  const { tiles, fill } = sheet();
  fill(0, 0, W - 1, H - 1, ROCK);
  fill(LIFT.x, 30, LIFT.x + LIFT.w - 1, 56, EMPTY);
  fill(37, 40, 41, 55, EMPTY);
  if (wall === 'glass') fill(36, 40, 36, 55, GLASS);
  const parts = [
    { kind: 'lamp', id: 'key', x: 32 * TILE, y: 34 * TILE },
    { kind: 'lift', id: 'lift', from: 'key', ...LIFT },
  ];
  if (wall === 'ice') {
    fill(36, 40, 36, 55, EMPTY);
    parts.push({ kind: 'ice', id: 'pane', x: 36, y: 40, w: 1, h: 16 });
  }
  return level('shaft', tiles, parts, { x: 32 * TILE, y: 56 * TILE - T.playerH });
}

console.log('-- a lift coming into a player against a thin wall');
for (const wall of ['glass', 'ice']) {
  // The lift put half way up its travel by its sample, and the player set down in the shaft
  // against its right wall with their head flush with the platform's top: up is the platform, and
  // left is the platform and then rock, for further than the search goes. The only open space in
  // reach to the side is the well behind the wall.
  const g = createGame(shaft(wall));
  const [s, seen] = blank();
  const l = g.byId.lift;
  KINDS.lift.sample.move(l, 1);
  const top = LIFT.y * TILE - l.rise;
  Object.assign(g.player, { x: (LIFT.x + LIFT.w) * TILE - T.playerW, y: top, vx: 0, vy: 0, onGround: false });
  let threw = null;
  let behind = 0;
  try {
    for (let i = 0; i < 60; i++) {
      step(g, {}, s, seen, dt);
      if (g.player.x >= 37 * TILE) behind++;
    }
  } catch (e) {
    threw = e;
  }
  check(`a lift's platform coming into a player against a wall of ${wall} a tile thick does not put them behind it`, !threw && behind === 0, threw ? `threw: ${threw.message}` : `behind the wall on ${behind} of 60 steps, at ${at(g.player)}; the shaft is x ${LIFT.x * TILE} to ${(LIFT.x + LIFT.w) * TILE}`);
}

console.log('-- a floor rising under a rider');
{
  // In the same shaft, the player stands on the lift with the lamp lit: it rises its whole travel
  // and they go up with it, standing on it, never inside it.
  const g = createGame(shaft('glass'));
  const [s, seen] = blank();
  g.byId.key.out = 1;
  const l = g.byId.lift;
  let inside = 0;
  let off = 0;
  for (let i = 0; i < 400; i++) {
    step(g, {}, s, seen, dt);
    if (hits(g, g.player.x, g.player.y)) inside++;
    if (Math.abs(g.player.y + T.playerH - (LIFT.y * TILE - l.rise)) > 4) off++;
  }
  check('a lift rising under a rider carries them up to the top of its travel, standing on it', l.rise === LIFT.travel && inside === 0 && off === 0, `risen ${l.rise.toFixed(1)}px of ${LIFT.travel}, feet off its top on ${off} steps, inside it on ${inside}`);
}

// A room with a floor at row 56 and a bucket over it, hung at row `y`, filled by its sample so it
// sinks by its own rule. `walls` are columns of rock a tile thick from row 44 to the floor.
function room(bucket, walls = []) {
  const { tiles, fill } = sheet();
  fill(0, 0, W - 1, H - 1, ROCK);
  fill(2, 20, 100, 55, EMPTY);
  for (const x of walls) fill(x, 44, x, 55, ROCK);
  return level('room', tiles, [{ kind: 'bucket', id: 'bucket', ...bucket }], { x: 4 * TILE, y: 56 * TILE - T.playerH });
}
// A game of a room, the bucket filled and at `dy`, the player standing on the floor at `x`; and
// what the step that brings the bucket into them does.
function sink(lv, dy, x) {
  const g = createGame(lv);
  const [s, seen] = blank();
  const b = g.byId.bucket;
  KINDS.bucket.sample.move(b, 1);
  b.dy = dy;
  Object.assign(g.player, { x, y: 56 * TILE - T.playerH, vx: 0, vy: 0, onGround: true });
  const was = { x: g.player.x, y: g.player.y };
  let threw = null;
  try {
    step(g, {}, s, seen, dt);
  } catch (e) {
    threw = e;
  }
  return { g, was, threw, inside: hits(g, g.player.x, g.player.y) };
}

console.log('-- a bucket sinking onto a player with open floor beside them');
{
  // A bucket ten tiles wide (pixels 160 to 240), its floor (row 53 hung, eight tiles tall) let
  // down into the head of a player under it, a little right of its middle, with a wall a tile
  // thick to the bucket's left and open space behind that. The nearest open floor is past the
  // bucket's right side, with no wall between: they are put there, as they always were.
  const B = { x: 20, y: 46, w: 10, h: 8, drop: 2 * TILE };
  const r = sink(room(B, [17]), TILE, 196);
  const p = r.g.player;
  check('a bucket sinking onto a player with open floor beside them, no wall between, puts them there', !r.threw && !r.inside && p.x === 240 && p.y === r.was.y, r.threw ? `threw: ${r.threw.message}` : `from ${at(r.was)} to ${at(p)}`);
}

console.log('-- a player boxed in');
{
  // Where they were, but for the step's own walk: a move of nothing made by a player inside a
  // solid is snapped to the next cell edge to the right (`moveX`), as it always was.
  const stayed = (r) => r.g.player.y === r.was.y && r.g.player.x >= r.was.x && r.g.player.x - r.was.x <= 2;
  // The same bucket let down onto a player in a pit two tiles wide, walled by rock a tile thick
  // either side with open floor behind each: there is nowhere in reach that is not through a wall.
  const B = { x: 20, y: 46, w: 10, h: 8, drop: 2 * TILE };
  const r = sink(room(B, [23, 26]), TILE, 24 * TILE + 3);
  const p = r.g.player;
  check('a player boxed in by walls a tile thick, with open floor behind them, stays where they are', !r.threw && stayed(r), r.threw ? `threw: ${r.threw.message}` : `from ${at(r.was)} to ${at(p)}`);
  // And against the level's left edge: a bucket over the corner, the player in it at x 0.
  const { tiles, fill } = sheet();
  fill(0, 0, W - 1, H - 1, ROCK);
  fill(0, 50, 1, 55, EMPTY);
  const e = sink(level('edge', tiles, [{ kind: 'bucket', id: 'bucket', x: 0, y: 46, w: 4, h: 8, drop: 2 * TILE }], { x: 0, y: 56 * TILE - T.playerH }), TILE, 0);
  check('and one against the level\'s edge stays where they are, and nothing throws', !e.threw && stayed(e), e.threw ? `threw: ${e.threw.message}` : `from ${at(e.was)} to ${at(e.g.player)}`);
}

console.log('-- a player set down in a wall');
{
  // A tool's set-down (the golden trace's, in level one's culvert) can
  // put a player part way into a wall, which nothing in the game does. The search takes them out of
  // it, to the near side, as it always did: walls stop it only for a player who is clear of them.
  const { tiles, fill } = sheet();
  fill(0, 0, W - 1, H - 1, ROCK);
  fill(2, 20, 100, 55, EMPTY);
  fill(17, 44, 17, 55, ROCK);
  const g = createGame(level('setdown', tiles, [], { x: 4 * TILE, y: 56 * TILE - T.playerH }));
  const [s, seen] = blank();
  Object.assign(g.player, { x: 18 * TILE - 4, y: 56 * TILE - T.playerH, vx: 0, vy: 0, onGround: true });
  step(g, {}, s, seen, dt);
  check('a player set down part way into a wall is put out of it on the near side', g.player.x === 18 * TILE && !hits(g, g.player.x, g.player.y), `at ${at(g.player)}, the wall's right face at ${18 * TILE}`);
}

console.log('-- with nothing moved into them');
{
  // The game as it was before the rule: src/game.js from git, its imports pointed at today's files.
  const git = (...a) => execFileSync('git', a, { cwd: new URL('..', import.meta.url), encoding: 'utf8' }).trim();
  const brought = git('log', '-S', 'function walled', '--format=%H', '--', 'src/game.js').split('\n').filter(Boolean).pop();
  const before = brought ? `${brought}^` : 'HEAD';
  const text = git('show', `${before}:src/game.js`);
  const src = new URL('../src/', import.meta.url);
  // That game is older than a level's size, and asks after ice in reach with none: it is handed the size a level says, or 180 by 64.
  const pointed = text.replace(/from '\.\/([^']+)'/g, (_, f) => `from '${new URL(f, src).href}'`).replace('iceInReach(g.mask, g.level.base, p)', 'iceInReach(g.mask, g.level.base, p, g.level.size ?? { gw: 720, gh: 256 })');
  const dir = mkdtempSync(join(tmpdir(), 'sluice-unstick-'));
  const file = join(dir, 'game-before.mjs');
  writeFileSync(file, pointed);
  const old = await import(pathToFileURL(file).href);
  rmSync(dir, { recursive: true, force: true });
  check('the game from before the rule has no wall in its search', !/function walled/.test(text), `src/game.js at ${before.slice(0, 12)}`);
  // A room with a lift wired from a lamp (lit or not) and a bucket hung over the floor (filled and
  // sinking, or not), and runs of the controls drawn from a seeded chance.
  const lv = () => {
    const { tiles, fill } = sheet();
    fill(0, 0, W - 1, H - 1, ROCK);
    fill(2, 20, 100, 55, EMPTY);
    fill(40, 56, 45, 56, EMPTY);
    return level('flights', tiles, [
      { kind: 'lamp', id: 'key', x: 10 * TILE, y: 30 * TILE },
      { kind: 'lift', id: 'lift', from: 'key', x: 40, y: 56, w: 6, travel: 12 * TILE },
      { kind: 'bucket', id: 'bucket', x: 60, y: 40, w: 10, h: 8, drop: 4 * TILE },
    ], { x: 30 * TILE, y: 56 * TILE - T.playerH });
  };
  const flight = (make, stepWith, seed, lit, full) => {
    const g = make(lv());
    const [s, seen] = blank();
    g.byId.key.out = lit ? 1 : 0;
    if (full) KINDS.bucket.sample.move(g.byId.bucket, 0);
    if (full) g.byId.bucket.full = true;
    const rnd = mulberry32(seed);
    const out = [];
    let input = {};
    for (let i = 0, hold = 0; i < 1500; i++) {
      if (hold-- <= 0) {
        hold = 4 + Math.floor(rnd() * 40);
        const d = rnd();
        input = { left: d < 0.4, right: d > 0.6, jet: rnd() < 0.5 };
      }
      stepWith(g, input, s, seen, dt);
      const p = g.player;
      out.push([p.x, p.y, p.vx, p.vy, p.fuel, g.byId.lift.rise, g.byId.bucket.dy, g.events.map((e) => e.type).join()].join(' '));
    }
    return out;
  };
  let wrong = 0;
  let where = '';
  let runs = 0;
  for (const seed of [1, 2, 3, 4, 5])
    for (const lit of [false, true])
      for (const full of [false, true]) {
        runs++;
        const now = flight(createGame, step, seed, lit, full);
        const was = flight(old.createGame, old.step, seed, lit, full);
        const k = now.findIndex((v, i) => v !== was[i]);
        if (k >= 0) {
          wrong++;
          where ||= `seed ${seed}, lamp ${lit ? 'lit' : 'dark'}, bucket ${full ? 'sinking' : 'hung'}, step ${k}: ${now[k]} against ${was[k]}`;
        }
      }
  check('with nothing moved into them but a lift they ride and a bucket, made-up flights are step for step what they were', wrong === 0, where || `${runs} flights of 1500 steps`);
}

console.log(failed ? `\n${failed} failed` : '\nall passed');
process.exit(failed ? 1 : 0);
