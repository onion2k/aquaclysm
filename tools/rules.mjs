// Checks the rules for gems, sprouts and rafts, with no page and no GPU: the game is stepped in
// Node with made-up sensor readings, the way tools/reach.mjs steps it. A gem is taken once, by
// touch, and says so once; a sprout flowers only after enough water, once; a raft rises and
// falls with what its sensor reads, carries the player, and never shakes or crushes them; and
// the level's own gems, sprouts and raft are somewhere a player and a sensor can get at. And
// every particle is laid knowing which tank or pool it came from.
//
//   node tools/rules.mjs
import * as levelModule from '../src/level.js';
import { buildLevel, seedParticles, TILE, CELL, CPT, W, H, GW, GH, EMPTY, GRATE, FLAP, SOLID_WATER, SOLID_PLAYER } from '../src/level.js';
import { createGame, step, probeRects, hits, floatRaft, PROBE, PROBES } from '../src/game.js';
import { T } from '../src/tuning.js';

const dt = T.step;
const real = buildLevel();
let failed = 0;
const check = (name, ok, detail = '') => {
  if (!ok) failed++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail ? '   (' + detail + ')' : ''}`);
};

// A game on the real level with its gems and sprouts swapped for the ones a check needs, and
// the sensors it will be fed. The player stands at the start unless a check moves them.
function rig(gems, sprouts) {
  const g = createGame({ ...real, gems, sprouts });
  const sensors = new Float32Array(PROBES * 4);
  const seen = new Float32Array(PROBES * 4);
  const log = [];
  const run = (steps, input = {}) => {
    for (let i = 0; i < steps; i++) {
      step(g, input, sensors, seen, dt);
      log.push(...g.events.filter((e) => e.type === 'gem' || e.type === 'bloom').map((e) => ({ ...e })));
    }
  };
  const water = (index, n) => (sensors[(PROBE.SPROUT + index) * 4] = n);
  const put = (x, y) => Object.assign(g.player, { x: x - T.playerW / 2, y: y - T.playerH / 2, vx: 0, vy: 0 });
  return { g, log, run, water, put };
}
const start = { x: real.start.x + T.playerW / 2, y: real.start.y + T.playerH / 2 };
// Open floor to the right of the start, where a made-up gem is walked into.
const near = { x: start.x + 40, y: start.y };
const far = { x: start.x + 90, y: start.y };

{
  const { g, log, run } = rig([near, far], []);
  check('a game counts the gems it was given', g.gems.total === 2 && g.gems.got === 0 && g.gems.list.every((m) => !m.taken));
  run(30);
  check('a gem out of reach is left alone', g.gems.got === 0 && log.length === 0);
  run(30, { right: true });
  const first = log[0];
  check('touching a gem takes it', g.gems.list[0].taken && g.gems.got === 1, `got ${g.gems.got}`);
  check('and says so once, with where and how many', log.length === 1 && first?.type === 'gem' && first.x === near.x && first.y === near.y && first.got === 1, JSON.stringify(log));
  run(20, { left: true });
  run(20, { right: true });
  check('a gem taken is not taken again', g.gems.got === 1 && log.length === 1, `got ${g.gems.got}, ${log.length} events`);
  run(60, { right: true });
  check('the count climbs with each gem', g.gems.got === 2 && log.length === 2 && log[1].got === 2 && log[1].x === far.x, JSON.stringify(log.slice(1)));
}

{
  // The reach is the edge of it: a pixel outside is a miss, a pixel inside is a take.
  const gem = { x: 200, y: 300 };
  const miss = rig([gem], []);
  miss.put(gem.x + T.gemReach + T.playerW / 2 + 1, gem.y);
  miss.g.player.onGround = false;
  step(miss.g, {}, new Float32Array(PROBES * 4), new Float32Array(PROBES * 4), 1e-6);
  const hit = rig([gem], []);
  hit.put(gem.x + T.gemReach + T.playerW / 2 - 1, gem.y);
  step(hit.g, {}, new Float32Array(PROBES * 4), new Float32Array(PROBES * 4), 1e-6);
  check('a gem is taken by touch and not from a distance', !miss.g.gems.list[0].taken && hit.g.gems.list[0].taken);
}

{
  const { g, log, run, water } = rig([], [near, far]);
  check('a game counts the sprouts it was given', g.blooms.total === 2 && g.blooms.got === 0 && g.blooms.list.every((s) => s.water === 0 && !s.open));
  run(600);
  check('a dry sprout stays shut', g.blooms.got === 0 && g.blooms.list[0].water === 0 && log.length === 0);
  water(0, T.sproutSip - 1);
  run(600);
  check('a stray drop is not enough to drink', g.blooms.list[0].water === 0 && log.length === 0, `water ${g.blooms.list[0].water}`);

  // A flood: far more than a gulp. It must still take thirst / gulp seconds, and no less.
  water(0, 5000);
  const least = T.sproutThirst / T.sproutGulp;
  run(Math.floor(least / dt) - 2);
  const part = g.blooms.list[0].water;
  check('a flood does not flower it at once', !g.blooms.list[0].open && part > 0.8 && part < 1 && log.length === 0, `water ${part.toFixed(3)} after ${(least - 2 * dt).toFixed(2)}s`);
  water(0, 0);
  run(300);
  check('what it has drunk is kept while it waits', g.blooms.list[0].water === part && !g.blooms.list[0].open);
  water(0, 5000);
  run(10);
  const e = log[0];
  check('enough water flowers it', g.blooms.list[0].open && g.blooms.list[0].water === 1 && g.blooms.got === 1);
  check('and says so once, with where and which', log.length === 1 && e?.type === 'bloom' && e.x === near.x && e.y === near.y && e.index === 0, JSON.stringify(log));
  check('each sprout drinks from its own sensor', g.blooms.list[1].water === 0 && !g.blooms.list[1].open);
  run(600);
  check('a flower does not flower again', g.blooms.got === 1 && log.length === 1 && g.blooms.list[0].water === 1);

  // A trickle, just over a sip, gets there in the time the sum says and not before.
  water(1, T.sproutSip);
  const slow = T.sproutThirst / T.sproutSip;
  run(Math.floor((slow * 0.9) / dt));
  const before = g.blooms.list[1].open;
  run(Math.ceil((slow * 0.2) / dt));
  check('a trickle flowers it in the end', !before && g.blooms.list[1].open && g.blooms.got === 2 && log.length === 2 && log[1].index === 1, `${slow.toFixed(0)}s of it`);
}

{
  // After the exit nothing more is counted, so the end screen and the saved best are the same run.
  const { g, log, run, water, put } = rig([near], [far]);
  put(real.exit.x + real.exit.w / 2, real.exit.y + real.exit.h - T.playerH / 2);
  run(2);
  const wonAt = g.wonAt;
  put(near.x, near.y);
  water(0, 5000);
  run(300);
  check('nothing is counted after the exit', g.won && g.wonAt === wonAt && g.gems.got === 0 && g.blooms.got === 0 && log.length === 0, `gems ${g.gems.got}, blooms ${g.blooms.got}`);
}

{
  // The boxes the liquid is asked to count in: each sprout has its own, around it and on its ground.
  const g = createGame(real);
  const rects = probeRects(g, new Float32Array(PROBES * 4));
  const box = (i) => [...rects.slice(i * 4, i * 4 + 4)];
  check('there is a sensor for every sprout', real.sprouts.length >= 3 && real.sprouts.length <= 4 && PROBE.SPROUT + real.sprouts.length <= PROBES, `${real.sprouts.length} sprouts from slot ${PROBE.SPROUT} of ${PROBES}`);
  const taken = new Set(Object.entries(PROBE).filter(([k]) => k !== 'SPROUT').map(([, v]) => v));
  check('and none shares a slot with a mechanism', real.sprouts.every((_, i) => !taken.has(PROBE.SPROUT + i)));
  const solid = (px, py) => (real.base[Math.floor(py / CELL) * GW + Math.floor(px / CELL)] & 1) !== 0;
  real.sprouts.forEach((s, i) => {
    const [x0, y0, x1, y1] = box(PROBE.SPROUT + i);
    const foot = s.y + T.sproutH / 2;
    const around = x0 * CELL <= s.x - 8 && x1 * CELL >= s.x + 8 && y1 * CELL === foot && y0 * CELL < s.y;
    const inside = x0 >= 0 && y0 >= 0 && x1 <= GW && y1 <= GH && x1 > x0 && y1 > y0;
    check(`sprout ${i + 1} stands on ground with its sensor around it`, around && inside && solid(s.x, foot + 1) && !solid(s.x, foot - 1), `box ${[x0, y0, x1, y1].map((v) => v * CELL).join(',')}px, foot at ${foot}`);
  });
  const open = (m) => {
    const t = real.tiles[Math.floor(m.y / TILE) * W + Math.floor(m.x / TILE)];
    return m.x > 0 && m.y > 0 && m.x < W * TILE && m.y < H * TILE && (t === EMPTY || t === GRATE);
  };
  check('about a dozen gems and a cache, each in open air', real.gems.length >= 14 && real.gems.length <= 18 && real.gems.every(open), `${real.gems.length} gems`);
  check('and one of them is the golden one', real.gems.filter((m) => m.gold).length === 1 && g.gems.list.filter((m) => m.gold).length === 1 && g.gems.total === real.gems.length);
  const fresh = createGame(real);
  step(fresh, {}, new Float32Array(PROBES * 4), new Float32Array(PROBES * 4), dt);
  check('nothing is picked up or flowered by standing at the start', fresh.gems.got === 0 && fresh.blooms.got === 0);
  check('the level has a valve for every plug', real.valves.length === real.plugs.length, `${real.valves.length} valves, ${real.plugs.length} plugs`);
}

// A raft, with the readings its sensor would give made up. The first is the level's own, in its
// shaft; `fill` sets how full its vessel reads, from 0 to 1, and `aboard` stands the player on it.
function afloat(level = real) {
  const g = createGame({ ...level, gems: [], sprouts: [] });
  const sensors = new Float32Array(PROBES * 4);
  const seen = new Float32Array(PROBES * 4);
  const r = g.rafts[0];
  const rest = level.rafts[0];
  const p = g.player;
  const trace = { moves: 0, fastest: 0, inside: 0, offDeck: 0, events: 0 };
  let noise = () => 0;
  let reading = 0;
  const fill = (f, wobble = () => 0) => {
    reading = T.raftEmpty + f * (T.raftFull - T.raftEmpty);
    noise = wobble;
  };
  // `riding` says the player is meant to be on the deck for all of it, and counts the steps they are not.
  const run = (steps, input = {}, riding = false) => {
    for (let i = 0; i < steps; i++) {
      sensors[PROBE.RAFT * 4] = Math.max(0, reading + noise(i));
      const was = { y: r.y, rise: r.rise };
      step(g, input, sensors, seen, dt);
      if (r.y !== was.y) trace.moves++;
      trace.fastest = Math.max(trace.fastest, Math.abs(r.rise - was.rise) / dt);
      if (hits(g, p.x, p.y)) trace.inside++;
      if (riding && Math.abs(p.y + T.playerH - r.y) > CELL) trace.offDeck++;
      trace.events += g.events.filter((e) => !['land', 'valve', 'jetOn', 'jetOff'].includes(e.type)).length;
    }
  };
  const aboard = () => Object.assign(p, { x: r.x + (r.w - T.playerW) / 2, y: r.y - T.playerH, vx: 0, vy: 0, onGround: true });
  return { g, r, rest, p, trace, fill, run, aboard };
}

{
  const { g, r, rest, p, trace, fill, run, aboard } = afloat();
  const cell = (x, y) => g.mask[Math.floor(y / CELL) * GW + Math.floor(x / CELL)];
  const onFloor = (real.base[Math.floor((rest.y + rest.h) / CELL) * GW + Math.floor(rest.x / CELL)] & SOLID_PLAYER) !== 0;
  check('the level has a raft, at rest on a floor', real.rafts.length === 1 && r.x === rest.x && r.y === rest.y && r.w === rest.w && r.h === rest.h && onFloor, JSON.stringify(rest));
  check('a raft is solid to the player and not to the water', cell(r.x + 1, r.y + 1) === SOLID_PLAYER && cell(r.x + r.w - 1, r.y + r.h - 1) === SOLID_PLAYER, `mask ${cell(r.x + 1, r.y + 1)}`);
  const rects = probeRects(g, new Float32Array(PROBES * 4));
  const v = rest.vessel;
  const box = [...rects.slice(PROBE.RAFT * 4, PROBE.RAFT * 4 + 4)].map((c) => c * CELL);
  const slots = new Set([...Object.entries(PROBE).filter(([k]) => k !== 'SPROUT' && k !== 'RAFT').map(([, s]) => s), ...real.sprouts.map((_, i) => PROBE.SPROUT + i)]);
  const whole = box[0] === v.x * TILE && box[1] === v.y * TILE && box[2] === (v.x + v.w) * TILE && box[3] === (v.y + v.h) * TILE;
  check('its sensor is all of its vessel, in a slot of its own', PROBE.RAFT + real.rafts.length <= PROBES && !slots.has(PROBE.RAFT) && whole && box[0] <= rest.x && box[2] >= rest.x + rest.w && box[3] === rest.y + rest.h, `box ${box.join(',')}px`);

  run(120);
  check('a raft on a dry floor stays there', r.rise === 0 && r.y === rest.y && trace.moves === 0);
  aboard();
  fill(1);
  run(30, {}, true);
  const early = r.rise;
  run(600, {}, true);
  const top = Math.round((rest.y - rest.travel) / CELL) * CELL;
  check('it rises as its vessel fills, to the top of its travel', early > 0 && early < rest.travel / 2 && r.rise === rest.travel && r.y === top, `rise ${early.toFixed(1)} after half a second, ${r.rise} at the end, deck at ${r.y}`);
  check('at its own pace, however sudden the reading', trace.fastest <= T.raftUp + 1e-6, `${trace.fastest.toFixed(1)}px/s at most, ${T.raftUp} allowed`);
  check('and carries the player up on its deck', trace.offDeck === 0 && trace.inside === 0 && p.onGround && p.y + T.playerH === r.y, `feet at ${p.y + T.playerH}, deck at ${r.y}, ${trace.offDeck} steps off it`);
  fill(0.5);
  run(600, {}, true);
  const half = r.rise;
  check('it falls as the water does, and the player with it', Math.abs(half - rest.travel / 2) <= T.raftSlack && trace.offDeck === 0 && trace.inside === 0 && p.y + T.playerH === r.y, `rise ${half.toFixed(1)} of ${rest.travel}`);

  // The reading flickers by a splash's worth: the deck must not move at all.
  trace.moves = 0;
  fill(0.5, (i) => Math.sin(i * 1.7) * 12 + (i % 7) - 3);
  run(900, {}, true);
  check('a flickering reading does not shake it', trace.moves === 0 && trace.offDeck === 0, `${trace.moves} moves in fifteen seconds`);
  fill(0);
  run(600, {}, true);
  check('with the water gone it is back on the floor', r.rise === 0 && r.y === rest.y && p.y + T.playerH === r.y);
  check('and none of it is said as an event', trace.events === 0, `${trace.events} events`);
}

{
  // The water comes in as the real liquid has it: a steady rise over nine seconds, read 2 to 12
  // steps late and a splash either way. The deck must only ever go up, and the rider with it.
  const { r, rest, p, trace, fill, run, aboard } = afloat();
  aboard();
  const late = [];
  let worst = 0;
  let down = 0;
  let last = r.y;
  for (let i = 0; i < 900; i++) {
    late.push(Math.min(1, i / 540));
    const age = 2 + ((i * 7) % 11);
    fill(late[Math.max(0, late.length - 1 - age)], () => Math.sin(i * 2.3) * 20);
    run(1, {}, true);
    if (r.y > last) down++;
    last = r.y;
    worst = Math.max(worst, Math.abs(p.y + T.playerH - r.y));
  }
  check('a late and splashy rise never steps back, and keeps its rider', down === 0 && r.rise === rest.travel && trace.offDeck === 0 && trace.inside === 0, `${down} steps down, feet off the deck by ${worst}px at most, rise ${r.rise}`);
}

{
  // The rule stands by itself, for the pass that makes each mechanism a module: handed a raft, its
  // rest, a count, a player and a test of room, it moves that raft and touches nothing else.
  const rest = { x: 100, y: 200, w: 24, h: 4, travel: 40 };
  const raft = { x: 100, y: 200, w: 24, h: 4, rise: 0, fill: 0, moving: false };
  const player = Object.freeze({ x: 300, y: 100 });
  for (let i = 0; i < 300; i++) floatRaft(raft, Object.freeze(rest), T.raftFull, player, () => true, dt);
  const keys = Object.keys(raft).sort().join(',');
  check('the raft rule needs only what it is handed', raft.rise === 40 && raft.y === 160 && keys === 'fill,h,moving,rise,w,x,y', `rise ${raft.rise}, deck ${raft.y}, keys ${keys}`);
  const blocked = { ...raft, y: 200, rise: 0, fill: 0 };
  const under = Object.freeze({ x: 104, y: 186 });
  for (let i = 0; i < 300; i++) floatRaft(blocked, rest, T.raftFull, under, () => false, dt);
  // What is solid is the deck on its cell; the rise may creep up to the edge of the next cell.
  check('and with no room over its rider it waits', blocked.y === 200 && blocked.rise < CELL && blocked.moving, `deck ${blocked.y}, rise ${blocked.rise}`);
}

{
  // Under it: the water has gone and the player is where the raft would come down.
  const { r, rest, p, trace, fill, run } = afloat();
  fill(1);
  run(600);
  Object.assign(p, { x: r.x + 6, y: rest.y + rest.h - T.playerH, vx: 0, vy: 0 });
  fill(0);
  run(600);
  const held = r.y;
  check('a raft does not come down onto a player under it', trace.inside === 0 && r.y + r.h <= p.y && r.rise > 0 && p.onGround, `raft's foot at ${r.y + r.h}, head at ${p.y}`);
  // They walk out from under it, and it comes the rest of the way down.
  run(60, { right: true });
  run(600);
  check('and comes down when they have gone', r.rise === 0 && r.y === rest.y && held < rest.y && trace.inside === 0, `player at ${p.x.toFixed(0)}`);
}

{
  // A made-up raft under the low ledge by the start, with travel enough to press a rider into it.
  const ledge = { x: 12 * TILE, foot: 51 * TILE };
  const low = { ...real, rafts: [{ x: ledge.x + 8, y: 56 * TILE - 4, w: 24, h: 4, travel: 40, vessel: real.rafts[0].vessel }] };
  const { r, p, trace, fill, run, aboard } = afloat(low);
  aboard();
  fill(1);
  run(600, {}, true);
  const room = p.y - ledge.foot;
  check('a raft does not crush its rider against a roof', trace.inside === 0 && room >= 0 && room < CELL * 2 && r.rise < 40 && p.y + T.playerH === r.y, `head ${room}px under the ledge, raft stopped at ${r.rise.toFixed(1)} of 40`);
  run(90, { right: true });
  run(600);
  check('and goes on up when they step off', r.rise === 40 && trace.inside === 0, `rise ${r.rise}`);
}

{
  // The level's own: room to come up past the raft, a flap that holds water and not the player, and the golden gem.
  const g = createGame(real);
  const rest = real.rafts[0];
  const v = rest.vessel;
  const gapLeft = rest.x - v.x * TILE;
  const gapRight = (v.x + v.w) * TILE - (rest.x + rest.w);
  check('there is room in the shaft to come up past the raft', Math.max(gapLeft, gapRight) >= T.playerW + CELL * 2 && Math.min(gapLeft, gapRight) === 0, `${gapLeft}px one side, ${gapRight}px the other, player ${T.playerW}px`);
  const flaps = [...real.tiles.keys()].filter((i) => real.tiles[i] === FLAP);
  const watertight = flaps.every((i) => real.base[Math.floor(i / W) * CPT * GW + (i % W) * CPT] === SOLID_WATER);
  check('a flap holds water and lets the player through', flaps.length >= 2 && watertight, `${flaps.length} tiles of it`);
  const sensors = new Float32Array(PROBES * 4);
  const seen = new Float32Array(PROBES * 4);
  const gold = g.gems.list.find((m) => m.gold);
  let said = 0;
  const run = (steps, input = {}) => {
    for (let i = 0; i < steps; i++) {
      step(g, input, sensors, seen, dt);
      said += g.events.filter((e) => e.type === 'gem' && e.x === gold.x && e.y === gold.y).length;
    }
  };
  // The player is stood on the shelf beside it and walks over it, back, and over it again.
  Object.assign(g.player, { x: gold.x + 16, y: 10 * TILE - T.playerH, vx: 0, vy: 0 });
  run(5);
  const before = g.gems.got;
  run(25, { left: true });
  run(25, { right: true });
  run(25, { left: true });
  check('the golden gem is counted once, as a gem, and said once', gold.taken && g.gems.got - before === 1 && said === 1 && g.gems.total === real.gems.length, `got ${g.gems.got - before}, said ${said}`);
}

{
  // Every particle carries where it was laid: its last float is its source's index plus one, the
  // tanks first in order and then the pools, and `sources(level)` says which index is which. The
  // shaders read anything of a half or more as alive, so every particle is still alive.
  const sources = levelModule.sources;
  const list = typeof sources === 'function' ? sources(real) : [];
  const parts = seedParticles(real, 1);
  const n = parts.length / 6;
  const counts = new Array(list.length).fill(0);
  let bad = '';
  for (let i = 0; i < n; i++) {
    const tag = parts[i * 6 + 5];
    const s = list[tag - 1];
    const [x, y] = [parts[i * 6], parts[i * 6 + 1]];
    if (!s || !Number.isInteger(tag)) bad ||= `particle ${i} says ${tag}`;
    else if (x < s.x * TILE - 1 || x > (s.x + s.w) * TILE + 1 || y < s.y * TILE - 1 || y > (s.y + s.h) * TILE + 1) bad ||= `particle ${i} at ${x.toFixed(1)},${y.toFixed(1)} is not in source ${tag - 1}`;
    else counts[tag - 1]++;
  }
  const order = list.map((s) => s.kind + s.index).join();
  const want = [...real.tanks.map((_, i) => 'tank' + i), ...real.pools.map((_, i) => 'pool' + i)].join();
  check('the level says how many sources there are and which is which', list.length === real.tanks.length + real.pools.length && order === want && list.every((s, i) => s.source === i), order);
  check('every particle is laid in the source its last float names, and every source has some', !bad && counts.every((c) => c > 0), bad || counts.join(','));
  check('and every one is still alive to the shaders', [...Array(n).keys()].every((i) => parts[i * 6 + 5] >= 0.5));
}

console.log(failed ? `\n${failed} failed` : '\nall rules hold');
process.exit(failed ? 1 : 0);
