// The down burn, in Node, with no liquid: the jetpack turned over (`down` held, the jet not), its
// own check. Standing, it moves the player nowhere and drains the tank at the jet's rate; in the
// air it brings the fall to the fastest fall and no faster; in still water (the made-up liquid of
// the kinds' checks, tools/kinds/rig.js, read late as the real one is) the player sinks while it is
// held and rises once it is let go, and with the tank dry they rise though it is still held; wholly
// under water a tank burnt downward lasts `T.diveLasts` times as long as in the air, so a dive goes
// at least 1.8 times as deep as it did, and in the air the burn costs exactly what it did; its
// button is wanted in water, over ice it can reach and while it burns, and nowhere else; the search
// of tools/reach.mjs dives for a gem at the foot of a lake too deep to float or plunge to, and finds
// it, and does not with the dive's thrust taken away (so it is the dive that finds it), and in a
// deeper lake keeps every place it dived to with what was left in the tank, never full (so it dives
// no deeper than the game lets a player); the jet
// and down held together are the jet, to the pixel; and with `down` never pressed a made-up flight,
// over water and ice, is step for step what it was before the rule came in: src/game.js as it was
// in the commit before the one that brought `burnOn` into it (the working tree's last commit, while
// the rule is not yet committed), read from git and run beside today's.
//
//   node tools/down.mjs
import './steady.mjs';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { sheet, maskOf, TILE, W, H, ROCK, mulberry32 } from '../src/level.js';
import { createGame, step, PROBES } from '../src/game.js';
import { T } from '../src/tuning.js';
import { rig } from './kinds/rig.js';
import * as KINDS from '../src/parts/index.js';
import { explore, met } from './reach.mjs';

let failed = 0;
const check = (name, ok, detail = '') => {
  if (!ok) failed++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail ? '   (' + detail + ')' : ''}`);
};
const dt = T.step;
const f1 = (v) => v.toFixed(1);
const blank = () => [new Float32Array(PROBES * 4), new Float32Array(PROBES * 4)];

// A tall empty room, the player standing on its floor, with a slab of ice laid on the floor to the
// right for the made-up flight to cross.
const FLOOR = 56 * TILE;
const room = (withIce = false) => {
  const { tiles, fill } = sheet();
  fill(0, 0, W - 1, 1, ROCK);
  fill(0, 56, W - 1, H - 1, ROCK);
  fill(0, 0, 1, H - 1, ROCK);
  fill(60, 0, W - 1, H - 1, ROCK);
  const parts = withIce ? [{ kind: 'ice', id: 'slab', x: 36, y: 52, w: 12, h: 4 }] : [];
  if (withIce) fill(36, 52, 47, 55, 0);
  return { id: 'down', tiles, base: maskOf(tiles), start: { x: 20 * TILE, y: FLOOR - T.playerH }, parts };
};

console.log('-- standing');
{
  const g = createGame(room());
  const [s, seen] = blank();
  for (let i = 0; i < 20; i++) step(g, {}, s, seen, dt);
  const p = g.player;
  const at = { x: p.x, y: p.y };
  let moved = 0;
  let lit = 0;
  const n = 30;
  for (let i = 0; i < n; i++) {
    step(g, { down: true }, s, seen, dt);
    if (p.x !== at.x || p.y !== at.y || !p.onGround) moved++;
    if (p.burning) lit++;
  }
  const burnt = 1 - p.fuel;
  // The jet's rate, from mid-air where nothing fills the tank: the same number of steps held.
  const h = createGame(room());
  Object.assign(h.player, { y: FLOOR - 300, onGround: false, vy: 0 });
  const was = h.player.fuel;
  for (let i = 0; i < n; i++) step(h, { jet: true }, s, seen, dt);
  const jet = was - h.player.fuel;
  check('standing, the down burn is lit and moves the player nowhere', moved === 0 && lit === n, `${moved} steps moved of ${n}, lit ${lit}`);
  check("and it drains the tank at the jet's rate, filling none of it back", Math.abs(burnt - jet) < 1e-9 && Math.abs(burnt - (n * dt) / T.fuelSeconds) < 1e-9, `${burnt.toFixed(4)} burnt, the jet ${jet.toFixed(4)} in as many steps`);
  // Held on until the tank is dry: it stays dry while it is held, and fills once let go.
  for (let i = 0; i < 60; i++) step(g, { down: true }, s, seen, dt);
  const dry = p.fuel;
  const out = !p.burning;
  for (let i = 0; i < 10; i++) step(g, {}, s, seen, dt);
  check('held until the tank is dry, it goes out and the tank stays dry while it is held; let go, it fills as before', dry === 0 && out && p.fuel > 0, `${dry} left while held, ${p.fuel.toFixed(3)} ten steps after`);
}

console.log('-- in the air');
{
  // Dropped from high up with nothing pressed, and with the burn held: the fastest each falls, and
  // how soon it gets there.
  const drop = (input) => {
    const g = createGame(room());
    const [s, seen] = blank();
    Object.assign(g.player, { y: FLOOR - 400, onGround: false, vy: 0 });
    let most = 0;
    let at = -1;
    for (let i = 0; i < 200 && !g.player.onGround; i++) {
      step(g, input, s, seen, dt);
      if (g.player.vy > most) most = g.player.vy;
      if (at < 0 && g.player.vy >= T.maxFall) at = i;
    }
    return { most, at };
  };
  const plain = drop({});
  const burn = drop({ down: true });
  check('in the air, the burn brings the fall to the fastest fall, and no faster', burn.most === T.maxFall && burn.at >= 0, `${f1(burn.most)} px/s at most, the fastest fall ${T.maxFall}`);
  check('and gets there sooner than a fall left alone', plain.at > burn.at, `at step ${burn.at} against ${plain.at}`);
}

console.log('-- in still water');
{
  // Water from a little under the ceiling to the floor: the player floats up to its surface, then
  // dives, lets go, and dives again until the tank is dry.
  const r = rig(room());
  r.water.surface = 10 * TILE;
  const p = r.g.player;
  Object.assign(p, { y: 30 * TILE, onGround: false });
  for (let i = 0; i < 400; i++) r.tick({});
  const top = p.y;
  // A dive for as long as a tank lasts, less a little.
  const steps = Math.floor((T.fuelSeconds / dt) * 0.9);
  let sank = 0;
  for (let i = 0; i < steps; i++) {
    r.tick({ down: true });
    sank = Math.max(sank, p.vy);
  }
  const deep = p.y;
  // Let go: the float takes them up again.
  let rose = 0;
  let turned = -1;
  for (let i = 0; i < 120; i++) {
    r.tick({});
    if (turned < 0 && p.vy < 0) turned = i;
    rose = Math.min(rose, p.vy);
  }
  check('in still water, the player sinks while the burn is held', deep - top > 2 * TILE && sank > 0, `down ${f1(deep - top)}px in ${f1(steps * dt)}s, at ${f1(sank)} px/s at the most`);
  check('and rises once it is let go', turned >= 0 && p.y < deep - TILE, `rising ${turned} steps after, at ${f1(-rose)} px/s at the most; ${f1(deep - p.y)}px back up in two seconds`);
  // Floating at the surface again, the burn held for longer than the tank lasts: past the last of
  // the fuel they rise, with it still held, and the tank fills none while it is held.
  for (let i = 0; i < 300; i++) r.tick({});
  let low = -Infinity;
  let dryAt = -1;
  let yDry = 0;
  for (let i = 0; i < 400; i++) {
    r.tick({ down: true });
    low = Math.max(low, p.y);
    if (dryAt < 0 && p.fuel <= 0) {
      dryAt = i;
      yDry = p.y;
    }
  }
  check('with the tank dry they rise, though the burn is still held', dryAt >= 0 && p.fuel === 0 && !p.burning && p.y < low - TILE && p.y < yDry, `dry at step ${dryAt}, ${f1(low - p.y)}px back up from the deepest with it held, the tank at ${p.fuel}`);
}

console.log('-- a dive lasts longer');
{
  // Under water the down burn spends the tank more slowly: wholly under, a tank burnt downward lasts
  // `T.diveLasts` times as long as it does in the air, and in the air it costs what it always did.
  // Counted in steps lit, for the plain pack and the twin burner: falling from high in the dry room,
  // and from deep in still water, wholly under. Then a dive from afloat at the surface held to the
  // last drop, against the same dive with the tank spent as the air spends it (`diveLasts` of 1, as
  // it was before): how deep the feet go, and for how long it burns.
  const packs = { plain: {}, twin: { fuelSeconds: 1.6, thrust: 1.1, maxRise: 1.15 } };
  const steps = (lit) => {
    let n = 0;
    for (let i = 0; i < 600; i++) {
      lit();
      if (!lit.burning()) break;
      n++;
    }
    return n;
  };
  const inAir = (pack) => {
    const g = createGame(room());
    Object.assign(g.pack, pack);
    const [s, seen] = blank();
    Object.assign(g.player, { y: FLOOR - 420, onGround: false, vy: 0 });
    const lit = () => step(g, { down: true }, s, seen, dt);
    lit.burning = () => g.player.burning;
    return steps(lit);
  };
  const under = (pack) => {
    const r = rig(room());
    Object.assign(r.g.pack, pack);
    r.water.surface = 10 * TILE;
    Object.assign(r.g.player, { y: 15 * TILE, onGround: false, vy: 0 });
    const wet = [];
    const lit = () => {
      r.tick({ down: true });
      if (r.g.player.burning) wet.push(r.g.player.wet);
    };
    lit.burning = () => r.g.player.burning;
    return { n: steps(lit), least: Math.min(...wet) };
  };
  const dive = (pack, lasts = T.diveLasts) => {
    const was = T.diveLasts;
    T.diveLasts = lasts;
    try {
      const r = rig(room());
      Object.assign(r.g.pack, pack);
      r.water.surface = 10 * TILE;
      const p = r.g.player;
      Object.assign(p, { y: 30 * TILE, onGround: false });
      for (let i = 0; i < 400; i++) r.tick({});
      const top = p.y;
      let deepest = top;
      let n = 0;
      for (let i = 0; i < 600; i++) {
        r.tick({ down: true });
        deepest = Math.max(deepest, p.y);
        if (!p.burning) break;
        n++;
      }
      return { px: deepest - top, s: n * dt };
    } finally {
      T.diveLasts = was;
    }
  };
  const said = [];
  let lasts = true;
  let deeper = true;
  for (const [name, pack] of Object.entries(packs)) {
    const air = inAir(pack);
    const wet = under(pack);
    const tank = (T.fuelSeconds * (pack.fuelSeconds ?? 1)) / dt;
    lasts &&= Math.abs(air - Math.round(tank)) <= 1 && wet.least > 0.99 && Math.abs(wet.n / air - T.diveLasts) < 0.03;
    const now = dive(pack);
    const was = dive(pack, 1);
    deeper &&= now.px >= 1.8 * was.px;
    said.push(`${name}: ${air} steps in the air, ${wet.n} under (${f1(wet.n / air)} times); a dive from afloat ${f1(now.px)}px in ${f1(now.s)}s, against ${f1(was.px)}px in ${f1(was.s)}s (${(now.px / was.px).toFixed(2)} times)`);
  }
  check(`wholly under water, a tank burnt downward lasts ${T.diveLasts} times as long as in the air, with either pack`, lasts && Number.isFinite(T.diveLasts) && T.diveLasts > 1, said.join('; '));
  check('and a dive from afloat held to the last drop takes the feet at least 1.8 times as deep as it did', deeper, said.map((t) => t.split('; ')[0]).join('; '));
  // In the air it costs what it always did: the tank burnt as the jet burns it, step for step, and a
  // made-up flight with down pressed, over no water, is the same step for step whatever `diveLasts` is.
  const g = createGame(room());
  const [s, seen] = blank();
  Object.assign(g.player, { y: FLOOR - 420, onGround: false, vy: 0 });
  let fuel = g.player.fuel;
  let same = 0;
  for (let i = 0; i < 30; i++) {
    step(g, { down: true }, s, seen, dt);
    fuel = Math.max(0, fuel - dt / (T.fuelSeconds * g.pack.fuelSeconds));
    if (g.player.fuel === fuel && g.player.burning) same++;
  }
  // Runs of the controls from a seeded chance, as the flights below draw them, with down among them.
  const rnd = mulberry32(7);
  const runs = [];
  for (let i = 0, hold = 0, input = {}; i < 1500; i++) {
    if (hold-- <= 0) {
      hold = 4 + Math.floor(rnd() * 40);
      const d = rnd();
      const up = rnd() < 0.4;
      input = { left: d < 0.35, right: d > 0.55, jet: up, down: !up && rnd() < 0.6 };
    }
    runs.push(input);
  }
  const dry = (i) => runs[i];
  const firstOf = (a, b) => a.findIndex((v, i) => v !== b[i]);
  const drawn = (lasts) => {
    const was = T.diveLasts;
    T.diveLasts = lasts;
    try {
      const h = createGame(room(true));
      const [s2, seen2] = blank();
      const out = [];
      for (let i = 0; i < 1500; i++) {
        step(h, dry(i), s2, seen2, dt);
        out.push([h.player.x, h.player.y, h.player.vy, h.player.fuel, h.player.burning].join(' '));
      }
      return out;
    } finally {
      T.diveLasts = was;
    }
  };
  const base = drawn(T.diveLasts);
  const off = [1, 5].map((v) => firstOf(base, drawn(v)));
  const burnt = base.filter((l) => l.endsWith('true')).length;
  check('in the air the burn costs what it did: the tank spent at the jet\'s rate, and a dry flight with down pressed is the same whatever diveLasts is', same === 30 && off.every((k) => k < 0) && burnt > 100, `${same} of 30 steps at the jet's rate; ${burnt} steps lit in 1500, first difference at ${off.join(' and ')}`);
}

console.log('-- what the game wants shown');
{
  // The button is wanted in water, over ice the burn can reach, and while it burns; not on bare
  // rock, nor over ice with rock between it and the feet, nor over ice further down than the flame.
  const { tiles, fill } = sheet();
  fill(0, 0, W - 1, H - 1, ROCK);
  fill(2, 10, 57, 55, 0);
  // A shelf of rock two tiles thick with ice laid under it, in the flame's reach but for the rock.
  fill(44, 44, 50, 45, ROCK);
  const lv = { id: 'wants', tiles, base: maskOf(tiles), start: { x: 6 * TILE, y: 56 * TILE - T.playerH }, parts: [{ kind: 'ice', id: 'pane', x: 30, y: 40, w: 11, h: 2 }, { kind: 'ice', id: 'deep', x: 44, y: 46, w: 7, h: 2 }] };
  const wants = (at, input = {}, water = null) => {
    const r = rig(lv);
    Object.assign(r.g.player, at, { vx: 0, vy: 0 });
    if (water !== null) r.water.surface = water;
    let n = 0;
    for (let i = 0; i < 30; i++) {
      r.tick(input);
      if (r.g.wants.down) n++;
    }
    return n === 30 ? 'always' : n === 0 ? 'never' : `${n} of 30`;
  };
  const said = {
    rock: wants({ x: 6 * TILE, y: 56 * TILE - T.playerH }),
    ice: wants({ x: 35 * TILE, y: 40 * TILE - T.playerH }),
    over: wants({ x: 35 * TILE, y: 40 * TILE - T.playerH - 12 }),
    roofed: wants({ x: 47 * TILE, y: 44 * TILE - T.playerH }),
    water: wants({ x: 6 * TILE, y: 50 * TILE }, {}, 40 * TILE),
    burning: wants({ x: 6 * TILE, y: 20 * TILE }, { down: true }),
  };
  check(
    'the down burn is wanted in water, over ice in its reach, and while it burns; not on rock, nor over ice under rock',
    said.rock === 'never' && said.ice === 'always' && said.over === 'always' && said.roofed === 'never' && said.water === 'always' && said.burning !== 'never',
    Object.entries(said).map(([k, v]) => `${k} ${v}`).join(', '),
  );
}

console.log('-- the proof dives');
{
  // A lake in a room, with a shelf at its rim to jump in from and a gem on its bed. Its water is
  // still water as the proof stands it in for, held by a made-up part. Ten tiles deep, the gem is
  // past what a plunge from the top of a jump reaches (seven) and in reach of a dive; sixteen deep,
  // it is past what one dive reaches, and the places dived to on the way are kept with what was left
  // in the tank.
  const lakeOf = (bed) => {
    const top = 30;
    const { tiles, fill } = sheet();
    fill(0, 0, W - 1, H - 1, ROCK);
    fill(2, 10, 57, 29, 0);
    fill(20, top, 39, bed - 1, 0);
    const lake = { water: () => ({ x0: 20 * TILE, x1: 40 * TILE, bed: bed * TILE, surface: top * TILE + 4 }) };
    const lv = { id: 'lake', tiles, base: maskOf(tiles), start: { x: 6 * TILE, y: top * TILE - T.playerH }, parts: [{ kind: 'lake', id: 'lake' }, { kind: 'gem', id: 'gem', x: 30 * TILE, y: bed * TILE - 6 }] };
    return (thrust = T.downThrust) => {
      const was = T.downThrust;
      T.downThrust = thrust;
      try {
        return explore(lv, { worked: [], reach: ['gem'], not: [] }, { ...KINDS, lake });
      } finally {
        T.downThrust = was;
      }
    };
  };
  const ten = lakeOf(40);
  const found = ten();
  const without = ten(0);
  const deep = lakeOf(46)();
  const said = (f) => `${met('gem', f) ? 'reached' : 'not reached'} over ${f.rests} resting places, ${f.stuck.length} stuck`;
  check('the proof dives for a gem on the bed of a lake ten tiles deep, too deep to plunge to, and finds it; with no thrust to the dive, it does not', met('gem', found) && !met('gem', without) && !found.stuck.length, `with the dive ${said(found)}; without, ${said(without)}`);
  // Since a dive lasts `diveLasts` times as long, diving again from where the float caught the player
  // goes deeper each time in the game itself: a tank under water takes the feet down further than the
  // float carries them up while it fills. So a lake is no longer too deep for the proof because it is
  // deeper than one tank, and what is held is that the proof dives no deeper than the game does: a
  // place in the water that it came to by diving is kept with what was left in the tank, never full.
  // Between what a plunge reaches and two tiles over the bed (where a player who stood on it, and
  // filled the tank there, may be kept full as they leave it), every place was come to by diving.
  const surface = 30 * TILE + 4;
  const sunk = deep.rested.filter((p) => !p.onGround && p.wet > 0.4 && p.y + T.playerH > surface + 7 * TILE && p.y + T.playerH < 44 * TILE);
  const full = sunk.filter((p) => p.fuel >= 1);
  check('and in a lake sixteen tiles deep, every place under the water it dived to is kept with what was left in the tank, never full', sunk.length >= 10 && !full.length && !deep.stuck.length, `${sunk.length} places kept between seven tiles under and two over the bed, ${full.length} of them with a full tank; ${said(deep)}`);
}

// A made-up flight: runs of the controls drawn from a seeded chance, over water and over a slab of
// ice, as `input(i)` gives them, stepped by `stepWith`, and the player's state and events kept.
function flight(createWith, stepWith, input, n = 1500) {
  const g = createWith(room(true));
  const [s, seen] = blank();
  const out = [];
  for (let i = 0; i < n; i++) {
    // Still water over the left of the room, read at once.
    const p = g.player;
    const wet = p.x < 14 * TILE ? Math.max(0, Math.min(1, (p.y + T.playerH - 40 * TILE) / T.playerH)) : 0;
    s[0] = wet * 70;
    s[4] = s[0];
    s[8] = s[0];
    seen[1] = Math.floor(p.y / 2);
    stepWith(g, input(i), s, seen, dt);
    out.push([p.x, p.y, p.vx, p.vy, p.fuel, p.thrusting, g.events.map((e) => e.type).join()].join(' '));
  }
  return out;
}
const script = (seed) => {
  const rnd = mulberry32(seed);
  const list = [];
  let input = {};
  for (let i = 0, hold = 0; i < 1500; i++) {
    if (hold-- <= 0) {
      hold = 4 + Math.floor(rnd() * 40);
      const d = rnd();
      input = { left: d < 0.35, right: d > 0.55, jet: rnd() < 0.5 };
    }
    list.push(input);
  }
  return (i) => list[i];
};
const first = (a, b) => a.findIndex((v, i) => v !== b[i]);

console.log('-- the jet and the burn together');
{
  let wrong = 0;
  let at = '';
  for (const seed of [1, 2, 3, 4, 5]) {
    const go = script(seed);
    const jet = flight(createGame, step, go);
    // Down held with the jet whenever the jet is held.
    const both = flight(createGame, step, (i) => (go(i).jet ? { ...go(i), down: true } : go(i)));
    const k = first(jet, both);
    if (k >= 0) {
      wrong++;
      at ||= `seed ${seed}, step ${k}: ${jet[k]} against ${both[k]}`;
    }
  }
  check('the jet and down held together are the jet, to the pixel, through five made-up flights', wrong === 0, at || '1500 steps each');
}

console.log('-- with down never pressed');
{
  // The game as it was before the rule: src/game.js from git, its imports pointed at today's files.
  const git = (...a) => execFileSync('git', a, { cwd: new URL('..', import.meta.url), encoding: 'utf8' }).trim();
  const brought = git('log', '-S', 'burnOn', '--format=%H', '--', 'src/game.js').split('\n').filter(Boolean).pop();
  const before = brought ? `${brought}^` : 'HEAD';
  const text = git('show', `${before}:src/game.js`);
  const src = new URL('../src/', import.meta.url);
  const pointed = text.replace(/from '\.\/([^']+)'/g, (_, f) => `from '${new URL(f, src).href}'`);
  const dir = mkdtempSync(join(tmpdir(), 'sluice-down-'));
  const file = join(dir, 'game-before.mjs');
  writeFileSync(file, pointed);
  const old = await import(pathToFileURL(file).href);
  rmSync(dir, { recursive: true, force: true });
  check('the game from before the rule has no down burn in it', !/burning/.test(text), `src/game.js at ${before.slice(0, 12)}`);
  let wrong = 0;
  let at = '';
  for (const seed of [1, 2, 3, 4, 5]) {
    const go = script(seed);
    const now = flight(createGame, step, go);
    const was = flight(old.createGame, old.step, go);
    const k = first(now, was);
    if (k >= 0) {
      wrong++;
      at ||= `seed ${seed}, step ${k}: ${now[k]} against ${was[k]}`;
    }
  }
  check('with down never pressed, a made-up flight over water and ice is step for step what it was', wrong === 0, at || '5 flights of 1500 steps');
}

console.log(failed ? `\n${failed} failed` : '\nall passed');
process.exit(failed ? 1 : 0);
