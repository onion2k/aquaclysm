// The keel's own check, in Node: the gift (src/parts/upgrade.js) that lets a stream carry a body standing in it. Held, with no
// direction pressed and the body wet, the ground and the air hold it less the wetter it is, to nothing at `T.keelWet` of wetness
// (`pack.grip` of the game's pack, which the gift multiplies by nothing, read in `stepPlayer`, src/game.js). Stepped with no liquid and
// readings made by hand, the way the player's own are laid (tools/down.mjs does the same for the down burn).
//
//   node tools/kinds/keel.mjs
//
// It holds that: without the keel the game is step for step what it was (src/game.js as it was before the rule, read from git and run
// beside today's), dry and wet and with a direction held; with it, a body standing half under in water at 100 pixels a second goes 35 or
// more with the stream, where without it it goes nowhere; standing dry a body let go stops in the very distance it stops in without it;
// a walk held against the fastest stream there is (280, wholly under) still makes headway upstream; the pack's other numbers, the jet
// and the fuel are what they were with the keel held; it is kept in a snapshot and put back, and a restart has not got it; and
// picking it up from its plinth gives it.
import '../steady.mjs';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { TILE, sheet, maskOf, ROCK, EMPTY, W, H } from '../../src/level.js';
import { createGame, step, snapshot, restore, PROBES, PROBE, PACK } from '../../src/game.js';
import { GIFTS } from '../../src/parts/upgrade.js';
import { PLINTH_FOOT } from '../../src/pictures/upgrade.js';
import { T } from '../../src/tuning.js';

let failed = 0;
const check = (name, ok, detail = '') => {
  if (!ok) failed++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail ? '   (' + detail + ')' : ''}`);
};
const dt = T.step;
const f2 = (v) => v.toFixed(2);
const FLOOR = 56 * TILE;

// A long hall: a floor at row 56, rock round it, the player standing on it at tile 8.
function hall(parts = [], extra = {}) {
  const { tiles, fill } = sheet();
  fill(0, 0, W - 1, H - 1, ROCK);
  fill(3, 40, 60, 55, EMPTY);
  return { id: 'keel', tiles, base: maskOf(tiles), start: { x: 8 * TILE, y: FLOOR - T.playerH }, parts, ...extra };
}

// A reading of the player's box `wet` full of water going `wvx` sideways, as the game reads one (tools/down.mjs and the kinds' checks make
// them so), laid where the player is now.
const full = (T.playerW / 2) * (T.playerH / 2) * T.rest * 0.9;
function read(g, wet, wvx, wvy = 0) {
  const s = new Float32Array(PROBES * 4);
  const seen = new Float32Array(PROBES * 4);
  if (wet > 0) {
    s[PROBE.PLAYER * 4] = full * wet;
    s[PROBE.PLAYER * 4 + 1] = full * wet * wvx;
    s[PROBE.PLAYER * 4 + 2] = full * wet * wvy;
  }
  seen[PROBE.PLAYER * 4 + 1] = g.player.y / 2;
  return [s, seen];
}
const go = (g, input, wet, wvx, seconds) => {
  const n = Math.round(seconds / dt);
  for (let i = 0; i < n; i++) {
    const [s, seen] = read(g, wet, wvx);
    step(g, input, s, seen, dt);
  }
};
const mk = (held = []) => createGame(hall([], { assumes: held }));

console.log('-- the gift');
{
  check('the keel is a gift, the fourth, and it takes the ground and the air\'s grip off the pack and nothing else', Object.keys(GIFTS).join() === 'twin,magnet,ember,keel' && JSON.stringify(GIFTS.keel) === '{"grip":0}');
  const a = mk();
  const b = mk(['keel']);
  const diff = Object.keys(b.pack).filter((k) => b.pack[k] !== a.pack[k]);
  check('held, the keel changes the pack\'s grip alone, from one to nothing', a.pack.grip === 1 && b.pack.grip === 0 && diff.join() === 'grip' && JSON.stringify(a.pack) === JSON.stringify(PACK), diff.join());
  check('the wetness at which the grip is gone is a number of the tuning, a share', T.keelWet > 0 && T.keelWet <= 1, `${T.keelWet}`);
}

console.log('-- without the keel, the game is what it was');
{
  // src/game.js from before the rule, from git, its imports pointed at today's files.
  const git = (...a) => execFileSync('git', a, { cwd: new URL('../..', import.meta.url), encoding: 'utf8' }).trim();
  const brought = git('log', '-S', 'pack.grip', '--format=%H', '--', 'src/game.js').split('\n').filter(Boolean).pop();
  const before = brought ? `${brought}^` : 'HEAD';
  const text = git('show', `${before}:src/game.js`);
  const src = new URL('../../src/', import.meta.url);
  const pointed = text.replace(/from '\.\/([^']+)'/g, (_, f) => `from '${new URL(f, src).href}'`);
  const dir = mkdtempSync(join(tmpdir(), 'sluice-keel-'));
  const file = join(dir, 'game-before.mjs');
  writeFileSync(file, pointed);
  const old = await import(pathToFileURL(file).href);
  rmSync(dir, { recursive: true, force: true });
  check('the game from before the rule has no grip in it', !/grip/.test(text), `src/game.js at ${before.slice(0, 12)}`);
  // Made-up flights: walking, letting go, jetting, diving, dry and in water of every wetness, still, fast and the wrong way.
  const wets = [0, 0, 0.2, 0.5, 0.5, 0.8, 1, 1, 0.3, 0];
  const speeds = [0, 0, 100, 100, -140, 280, 60, -280, 0, 0];
  const inputs = [{}, { right: true }, {}, { left: true }, {}, { jet: true }, {}, { down: true }, { right: true, jet: true }, {}];
  const flight = (make, stepIt) => {
    const g = make(hall());
    const out = [];
    for (let i = 0; i < 1500; i++) {
      const k = Math.floor(i / 150);
      const [s, seen] = read(g, wets[k], speeds[k], k % 3 === 2 ? 40 : 0);
      stepIt(g, inputs[k], s, seen, dt);
      const p = g.player;
      out.push(`${p.x},${p.y},${p.vx},${p.vy},${p.fuel},${p.wet},${p.onGround}`);
    }
    return out;
  };
  const now = flight(createGame, step);
  const was = flight(old.createGame, old.step);
  const k = now.findIndex((v, i) => v !== was[i]);
  check('a made-up flight of fifteen hundred steps, dry and wet, walking, floating and burning, is step for step what it was', k < 0 && now.length === 1500, k < 0 ? '1500 steps' : `step ${k}: ${now[k]} against ${was[k]}`);
  // And a body that stands in a stream, held by the ground as it always was.
  const g = mk();
  go(g, {}, 0.5, 100, 3);
  check('half under in water at 100 a second a standing body is held still, as it was', Math.abs(g.player.vx) < 5 && g.player.x - 8 * TILE < 6, `${f2(g.player.vx)} px/s, ${f2(g.player.x - 8 * TILE)} px along`);
}

console.log('-- held, a stream carries a body that stands in it');
{
  const g = mk(['keel']);
  go(g, {}, 0.5, 100, 3);
  check('half under in water at 100 a second a standing body goes 35 a second or more with the stream', g.player.vx >= 35 && g.player.onGround, `${f2(g.player.vx)} px/s, ${f2(g.player.x - 8 * TILE)} px along`);
  const h = mk(['keel']);
  Object.assign(h.player, { x: 40 * TILE });
  go(h, {}, 0.5, -100, 3);
  check('and the other way with a stream the other way', h.player.vx <= -35, `${f2(h.player.vx)} px/s`);
  // Less wet, less carried; with a share of wetness under `keelWet` the ground holds in part.
  const light = mk(['keel']);
  go(light, {}, 0.15, 100, 3);
  const more = mk(['keel']);
  go(more, {}, 0.3, 100, 3);
  check('the less wet, the less it carries: a body a sixth under goes slower than one a third under, and both go', light.player.vx > 0 && light.player.vx < more.player.vx, `${f2(light.player.vx)} against ${f2(more.player.vx)}`);
  // A float, wholly under, in the air of the water: the same.
  const fl = mk(['keel']);
  Object.assign(fl.player, { y: FLOOR - 120, onGround: false });
  go(fl, {}, 1, 100, 2);
  const plain = mk();
  Object.assign(plain.player, { y: FLOOR - 120, onGround: false });
  go(plain, {}, 1, 100, 2);
  check('wholly under and afloat it goes with the stream faster than a body without the keel does', fl.player.vx > plain.player.vx + 5 && fl.player.vx > 35, `${f2(fl.player.vx)} against ${f2(plain.player.vx)} px/s`);
}

console.log('-- held, nothing else is changed');
{
  // Dry: let go of a walk and stop in the same distance, and with a direction held, the same walk.
  const stop = (held) => {
    const g = mk(held);
    go(g, { right: true }, 0, 0, 1);
    const at = g.player.x;
    go(g, {}, 0, 0, 1);
    return { run: at - 8 * TILE, stops: g.player.x - at, vx: g.player.vx };
  };
  const a = stop([]);
  const b = stop(['keel']);
  check('standing dry, a walking body let go stops in the same distance with the keel as without it', a.stops === b.stops && b.vx === 0 && b.stops > 0 && a.run === b.run, `${f2(a.stops)} px against ${f2(b.stops)}`);
  // The jet and the fuel.
  const fly = (held) => {
    const g = mk(held);
    const out = [];
    for (let i = 0; i < 120; i++) {
      const [s, seen] = read(g, 0, 0);
      step(g, { jet: i < 70, right: i % 40 < 20 }, s, seen, dt);
      out.push(`${g.player.x},${g.player.y},${g.player.fuel}`);
    }
    return out.join(';');
  };
  check('held, the keel changes nothing about the dry flight, the jet or the fuel', fly([]) === fly(['keel']));
  // Walking, a direction held in a stream: the same as without the keel, to the pixel.
  const walk = (held, input, wet, v) => {
    const g = mk(held);
    go(g, input, wet, v, 2);
    return `${g.player.x},${g.player.vx}`;
  };
  check('with a direction held, in a stream, the keel changes nothing: the same walk to the pixel', walk([], { right: true }, 0.7, 100) === walk(['keel'], { right: true }, 0.7, 100) && walk([], { left: true }, 1, -200) === walk(['keel'], { left: true }, 1, -200));
}

console.log('-- held, a walk against the fastest stream there is makes headway');
{
  // The fastest fall is 280; a stream no faster goes sideways, so this is the worst there is, wholly under, held against.
  const head = (held, wet) => {
    const g = mk(held);
    Object.assign(g.player, { x: 58 * TILE });
    const x0 = g.player.x;
    go(g, { left: true }, wet, 280, 4);
    return g.player.x - x0;
  };
  const was = head([], 1);
  const now = head(['keel'], 1);
  check('walking upstream against water at 280 a second, wholly under, still gets somewhere', now < -50 && now === was, `${f2(now)} px in 4 s, ${f2(was)} without the keel`);
  const half = head(['keel'], 0.5);
  check('and half under', half < -50, `${f2(half)} px in 4 s`);
}

console.log('-- kept, put back, and made again');
{
  const g = mk(['keel']);
  go(g, {}, 0.5, 100, 1);
  const kept = snapshot(g);
  const h = createGame(hall());
  check('a game made without it is not holding it', !h.kit.has('keel') && h.pack.grip === 1);
  restore(h, kept);
  check('a game kept with the keel is put back holding it, with the grip gone', h.kit.has('keel') && h.pack.grip === 0 && JSON.stringify(h.pack) === JSON.stringify(g.pack));
  go(g, {}, 0.5, 100, 2);
  go(h, {}, 0.5, 100, 2);
  check('and played on, goes the way the first went', g.player.x === h.player.x && g.player.vx === h.player.vx, `${f2(g.player.x)} and ${f2(h.player.x)}`);
  const plinth = { kind: 'upgrade', id: 'gift', gift: 'keel', x: 8 * TILE + 3, y: FLOOR - PLINTH_FOOT };
  const lv = hall([plinth]);
  const p = createGame(lv);
  check('the keel on its plinth is not held at the start', !p.kit.has('keel') && p.byId.gift.taken === false && p.pack.grip === 1);
  const [s, seen] = read(p, 0, 0);
  step(p, {}, s, seen, dt);
  const e = p.events.find((x) => x.type === 'upgrade');
  check('walking into it picks it up, once, says `upgrade`, and the grip is gone', p.kit.has('keel') && e?.gift === 'keel' && p.pack.grip === 0 && p.byId.gift.out === 1);
  const q = createGame(lv);
  check('a restart is the game made again: the keel is on its plinth and the grip is back', !q.kit.has('keel') && q.pack.grip === 1 && q.byId.gift.taken === false);
  go(p, {}, 0.5, 100, 2);
  check('and a body that took the keel from the plinth is carried', p.player.vx >= 35, `${f2(p.player.vx)} px/s`);
}

console.log(failed ? `\n${failed} failed` : '\nthe keel holds');
process.exit(failed ? 1 : 0);
