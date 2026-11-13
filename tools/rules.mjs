// Checks the rules for gems, sprouts and rafts, with no page and no GPU: the game is stepped in
// Node with made-up sensor readings, the way tools/reach.mjs steps it. A gem is taken once, by
// touch, and says so once; a sprout flowers only after enough water, once; a raft rises and
// falls with what its sensor reads, carries the player, and never shakes or crushes them; and
// the level's own gems, sprouts and raft are somewhere a player and a sensor can get at. And
// every particle is laid knowing which tank or pool it came from. And the kit of parts: a
// made-up level with two of each, and a kind made up here, each worked alone without moving
// any other; a level that cannot be wired refused by name. And what holds the kit together:
// no part is found by an old one-of-a-kind name, nothing outside the kit's folders names a kind,
// the win says which exit was reached, and every level in the registry gives back all of what
// a level is, or is refused by name.
//
//   node tools/rules.mjs
import * as levelModule from '../src/level.js';
import { buildLevel, seedParticles, sheet, maskOf, TILE, CELL, CPT, W, H, GW, GH, EMPTY, ROCK, GRATE, FLAP, SOLID_WATER, SOLID_PLAYER } from '../src/level.js';
import { createGame, step, probeRects, hits, floatRaft, PROBE, PROBES } from '../src/game.js';
import * as kinds from '../src/parts/index.js';
import { LEVELS, LEVEL_HAS, checkLevel } from '../src/levels/index.js';
import { SAVE } from '../src/save.js';
import { T } from '../src/tuning.js';
import { readFileSync, readdirSync } from 'node:fs';

const dt = T.step;
const real = buildLevel();

// Level one's entry in the registry, and how many splits it has.
const one_ = LEVELS.find((l) => l.id === 'one');
const splitsOf = (entry) => entry.build().splits.length;

// The parts of a level, or of a game, of one kind, in the level's order, and the first of them.
const all = (where, kind) => where.parts.filter((p) => p.kind === kind);
const one = (where, kind) => where.parts.find((p) => p.kind === kind);

// A level with its parts of one kind swapped for these, each given that kind and an id: put where
// the first of the kind was, or before the exit if the level had none, so that they are stepped
// in the same place among the parts and before the step that the exit ends.
function withKind(level, kind, defs) {
  const ids = new Set(level.parts.filter((p) => p.kind !== kind).map((p) => p.id));
  const mine = defs.map((d, i) => {
    let id = d.id ?? `${kind}${i + 1}`;
    while (ids.has(id)) id += "'";
    ids.add(id);
    return { ...d, kind, id };
  });
  const at = level.parts.findIndex((p) => p.kind === kind);
  const others = level.parts.filter((p) => p.kind !== kind);
  const exit = others.findIndex((p) => p.kind === 'exit');
  const place = at >= 0 ? level.parts.slice(0, at).filter((p) => p.kind !== kind).length : exit >= 0 ? exit : others.length;
  return { ...level, parts: [...others.slice(0, place), ...mine, ...others.slice(place)] };
}
let failed = 0;
const check = (name, ok, detail = '') => {
  if (!ok) failed++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail ? '   (' + detail + ')' : ''}`);
};

// A game on the real level with its gems and sprouts swapped for the ones a check needs, and
// the sensors it will be fed. The player stands at the start unless a check moves them.
function rig(gems, sprouts) {
  const g = createGame(withKind(withKind(real, 'gem', gems), 'sprout', sprouts));
  const sensors = new Float32Array(PROBES * 4);
  const seen = new Float32Array(PROBES * 4);
  const log = [];
  const run = (steps, input = {}) => {
    for (let i = 0; i < steps; i++) {
      step(g, input, sensors, seen, dt);
      log.push(...g.events.filter((e) => e.type === 'gem' || e.type === 'bloom').map((e) => ({ ...e })));
    }
  };
  const water = (index, n) => (sensors[all(g, 'sprout')[index].slot * 4] = n);
  const put = (x, y) => Object.assign(g.player, { x: x - T.playerW / 2, y: y - T.playerH / 2, vx: 0, vy: 0 });
  return { g, log, run, water, put };
}
const start = { x: real.start.x + T.playerW / 2, y: real.start.y + T.playerH / 2 };
// Open floor to the right of the start, where a made-up gem is walked into.
const near = { x: start.x + 40, y: start.y };
const far = { x: start.x + 90, y: start.y };

{
  const { g, log, run } = rig([near, far], []);
  check('a game counts the gems it was given', g.tally.gems.total === 2 && g.tally.gems.got === 0 && all(g, 'gem').every((m) => !m.taken));
  run(30);
  check('a gem out of reach is left alone', g.tally.gems.got === 0 && log.length === 0);
  run(30, { right: true });
  const first = log[0];
  check('touching a gem takes it', all(g, 'gem')[0].taken && g.tally.gems.got === 1, `got ${g.tally.gems.got}`);
  check('and says so once, with where and how many', log.length === 1 && first?.type === 'gem' && first.x === near.x && first.y === near.y && first.got === 1, JSON.stringify(log));
  run(20, { left: true });
  run(20, { right: true });
  check('a gem taken is not taken again', g.tally.gems.got === 1 && log.length === 1, `got ${g.tally.gems.got}, ${log.length} events`);
  run(60, { right: true });
  check('the count climbs with each gem', g.tally.gems.got === 2 && log.length === 2 && log[1].got === 2 && log[1].x === far.x, JSON.stringify(log.slice(1)));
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
  check('a gem is taken by touch and not from a distance', !all(miss.g, 'gem')[0].taken && all(hit.g, 'gem')[0].taken);
}

{
  const { g, log, run, water } = rig([], [near, far]);
  check('a game counts the sprouts it was given', g.tally.blooms.total === 2 && g.tally.blooms.got === 0 && all(g, 'sprout').every((s) => s.water === 0 && !s.open));
  run(600);
  check('a dry sprout stays shut', g.tally.blooms.got === 0 && all(g, 'sprout')[0].water === 0 && log.length === 0);
  water(0, T.sproutSip - 1);
  run(600);
  check('a stray drop is not enough to drink', all(g, 'sprout')[0].water === 0 && log.length === 0, `water ${all(g, 'sprout')[0].water}`);

  // A flood: far more than a gulp. It must still take thirst / gulp seconds, and no less.
  water(0, 5000);
  const least = T.sproutThirst / T.sproutGulp;
  run(Math.floor(least / dt) - 2);
  const part = all(g, 'sprout')[0].water;
  check('a flood does not flower it at once', !all(g, 'sprout')[0].open && part > 0.8 && part < 1 && log.length === 0, `water ${part.toFixed(3)} after ${(least - 2 * dt).toFixed(2)}s`);
  water(0, 0);
  run(300);
  check('what it has drunk is kept while it waits', all(g, 'sprout')[0].water === part && !all(g, 'sprout')[0].open);
  water(0, 5000);
  run(10);
  const e = log[0];
  check('enough water flowers it', all(g, 'sprout')[0].open && all(g, 'sprout')[0].water === 1 && g.tally.blooms.got === 1);
  check('and says so once, with where and which', log.length === 1 && e?.type === 'bloom' && e.x === near.x && e.y === near.y && e.index === 0, JSON.stringify(log));
  check('each sprout drinks from its own sensor', all(g, 'sprout')[1].water === 0 && !all(g, 'sprout')[1].open);
  run(600);
  check('a flower does not flower again', g.tally.blooms.got === 1 && log.length === 1 && all(g, 'sprout')[0].water === 1);

  // A trickle, just over a sip, gets there in the time the sum says and not before.
  water(1, T.sproutSip);
  const slow = T.sproutThirst / T.sproutSip;
  run(Math.floor((slow * 0.9) / dt));
  const before = all(g, 'sprout')[1].open;
  run(Math.ceil((slow * 0.2) / dt));
  check('a trickle flowers it in the end', !before && all(g, 'sprout')[1].open && g.tally.blooms.got === 2 && log.length === 2 && log[1].index === 1, `${slow.toFixed(0)}s of it`);
}

{
  // After the exit nothing more is counted, so the end screen and the saved best are the same run.
  const { g, log, run, water, put } = rig([near], [far]);
  const exit = one(real, 'exit');
  put(exit.x + exit.w / 2, exit.y + exit.h - T.playerH / 2);
  run(2);
  const wonAt = g.wonAt;
  put(near.x, near.y);
  water(0, 5000);
  run(300);
  check('nothing is counted after the exit', g.won && g.wonAt === wonAt && g.tally.gems.got === 0 && g.tally.blooms.got === 0 && log.length === 0, `gems ${g.tally.gems.got}, blooms ${g.tally.blooms.got}`);
}

{
  // The boxes the liquid is asked to count in: each sprout has its own, around it and on its ground.
  const g = createGame(real);
  const rects = probeRects(g, new Float32Array(PROBES * 4));
  const box = (i) => [...rects.slice(i * 4, i * 4 + 4)];
  const slots = all(g, 'sprout').map((s) => s.slot);
  check('there is a sensor for every sprout', all(real, 'sprout').length >= 3 && all(real, 'sprout').length <= 4 && slots.every((s) => s >= 3 && s < PROBES), `${all(real, 'sprout').length} sprouts in slots ${slots.join(',')} of ${PROBES}`);
  const taken = new Set(g.parts.filter((p) => p.kind !== 'sprout' && p.slot !== undefined).map((p) => p.slot));
  check('and none shares a slot with a mechanism or the player', slots.every((s) => !taken.has(s) && s > PROBE.BELOW) && new Set(slots).size === slots.length);
  const solid = (px, py) => (real.base[Math.floor(py / CELL) * GW + Math.floor(px / CELL)] & 1) !== 0;
  all(real, 'sprout').forEach((s, i) => {
    const [x0, y0, x1, y1] = box(all(g, 'sprout')[i].slot);
    const foot = s.y + T.sproutH / 2;
    const around = x0 * CELL <= s.x - 8 && x1 * CELL >= s.x + 8 && y1 * CELL === foot && y0 * CELL < s.y;
    const inside = x0 >= 0 && y0 >= 0 && x1 <= GW && y1 <= GH && x1 > x0 && y1 > y0;
    check(`sprout ${i + 1} stands on ground with its sensor around it`, around && inside && solid(s.x, foot + 1) && !solid(s.x, foot - 1), `box ${[x0, y0, x1, y1].map((v) => v * CELL).join(',')}px, foot at ${foot}`);
  });
  const open = (m) => {
    const t = real.tiles[Math.floor(m.y / TILE) * W + Math.floor(m.x / TILE)];
    return m.x > 0 && m.y > 0 && m.x < W * TILE && m.y < H * TILE && (t === EMPTY || t === GRATE);
  };
  check('about a dozen gems and a cache, each in open air', all(real, 'gem').length >= 14 && all(real, 'gem').length <= 18 && all(real, 'gem').every(open), `${all(real, 'gem').length} gems`);
  check('and one of them is the golden one', all(real, 'gem').filter((m) => m.gold).length === 1 && all(g, 'gem').filter((m) => m.gold).length === 1 && g.tally.gems.total === all(real, 'gem').length);
  const fresh = createGame(real);
  step(fresh, {}, new Float32Array(PROBES * 4), new Float32Array(PROBES * 4), dt);
  check('nothing is picked up or flowered by standing at the start', fresh.tally.gems.got === 0 && fresh.tally.blooms.got === 0);
  const plugs = all(real, 'tank').filter((t) => t.plug);
  check('the level has a valve for every plug', all(real, 'valve').length === plugs.length, `${all(real, 'valve').length} valves, ${plugs.length} plugs`);
}

// A raft, with the readings its sensor would give made up. The first is the level's own, in its
// shaft; `fill` sets how full its vessel reads, from 0 to 1, and `aboard` stands the player on it.
function afloat(level = real) {
  const g = createGame(withKind(withKind(level, 'gem', []), 'sprout', []));
  const sensors = new Float32Array(PROBES * 4);
  const seen = new Float32Array(PROBES * 4);
  const r = one(g, 'raft');
  const rest = one(level, 'raft');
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
      sensors[r.slot * 4] = Math.max(0, reading + noise(i));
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
  check('the level has a raft, at rest on a floor', all(real, 'raft').length === 1 && r.x === rest.x && r.y === rest.y && r.w === rest.w && r.h === rest.h && onFloor, JSON.stringify(rest));
  check('a raft is solid to the player and not to the water', cell(r.x + 1, r.y + 1) === SOLID_PLAYER && cell(r.x + r.w - 1, r.y + r.h - 1) === SOLID_PLAYER, `mask ${cell(r.x + 1, r.y + 1)}`);
  const rects = probeRects(g, new Float32Array(PROBES * 4));
  const v = rest.vessel;
  const box = [...rects.slice(r.slot * 4, r.slot * 4 + 4)].map((c) => c * CELL);
  const slots = new Set(g.parts.filter((p) => p !== r && p.slot !== undefined).map((p) => p.slot));
  const whole = box[0] === v.x * TILE && box[1] === v.y * TILE && box[2] === (v.x + v.w) * TILE && box[3] === (v.y + v.h) * TILE;
  check('its sensor is all of its vessel, in a slot of its own', r.slot > PROBE.BELOW && r.slot < PROBES && !slots.has(r.slot) && whole && box[0] <= rest.x && box[2] >= rest.x + rest.w && box[3] === rest.y + rest.h, `slot ${r.slot}, box ${box.join(',')}px`);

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
  const low = withKind(real, 'raft', [{ x: ledge.x + 8, y: 56 * TILE - 4, w: 24, h: 4, travel: 40, vessel: one(real, 'raft').vessel }]);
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
  const rest = one(real, 'raft');
  const v = rest.vessel;
  const gapLeft = rest.x - v.x * TILE;
  const gapRight = (v.x + v.w) * TILE - (rest.x + rest.w);
  check('there is room in the shaft to come up past the raft', Math.max(gapLeft, gapRight) >= T.playerW + CELL * 2 && Math.min(gapLeft, gapRight) === 0, `${gapLeft}px one side, ${gapRight}px the other, player ${T.playerW}px`);
  const flaps = [...real.tiles.keys()].filter((i) => real.tiles[i] === FLAP);
  const watertight = flaps.every((i) => real.base[Math.floor(i / W) * CPT * GW + (i % W) * CPT] === SOLID_WATER);
  check('a flap holds water and lets the player through', flaps.length >= 2 && watertight, `${flaps.length} tiles of it`);
  const sensors = new Float32Array(PROBES * 4);
  const seen = new Float32Array(PROBES * 4);
  const gold = all(g, 'gem').find((m) => m.gold);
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
  const before = g.tally.gems.got;
  run(25, { left: true });
  run(25, { right: true });
  run(25, { left: true });
  check('the golden gem is counted once, as a gem, and said once', gold.taken && g.tally.gems.got - before === 1 && said === 1 && g.tally.gems.total === all(real, 'gem').length, `got ${g.tally.gems.got - before}, said ${said}`);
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
  const want = [...all(real, 'tank').map((_, i) => 'tank' + i), ...all(real, 'pool').map((_, i) => 'pool' + i)].join();
  check('the level says how many sources there are and which is which', list.length === all(real, 'tank').length + all(real, 'pool').length && order === want && list.every((s, i) => s.source === i), order);
  check('every particle is laid in the source its last float names, and every source has some', !bad && counts.every((c) => c > 0), bad || counts.join(','));
  check('and every one is still alive to the shaders', [...Array(n).keys()].every((i) => parts[i * 6 + 5] >= 0.5));
}

// The kit. A made-up level that level one could never be: two buckets each hauling its own gate,
// two wells each driving its own lift, a valve opening a tank, and a kind that is not in
// src/parts at all, defined here, wired to a gate of the kinds that are. Each is worked alone,
// by its own sensors, and everything else is seen not to have moved.
//
// The made-up kind is a beacon: two boxes of water side by side, solid to the player until it
// is lit, and lit by more water in its left box than its right. It is counted each step the
// player is in it, which shows `touch`; it is read by a gate, which shows that a new kind wires
// to an old one through `out` and nothing else.
const beacon = {
  create: (def) => ({ ...def, touched: 0 }),
  probes: (b) => [
    [b.x * CPT, b.y * CPT, (b.x + 2) * CPT, (b.y + 2) * CPT],
    [(b.x + 2) * CPT, b.y * CPT, (b.x + 4) * CPT, (b.y + 2) * CPT],
  ],
  step(b, ctx) {
    b.out = ctx.readings[0][0] > ctx.readings[1][0] + 50 ? 1 : 0;
  },
  solids: (b, put) => put(b.x * CPT, (b.y + 6) * CPT, 4 * CPT, b.out ? 0 : 2 * CPT, SOLID_PLAYER),
  box: (b) => ({ x: b.x * TILE, y: (b.y + 6) * TILE - 40, w: 4 * TILE, h: 40 }),
  touch(b) {
    b.touched++;
  },
};
const withBeacon = { ...kinds, beacon };

function twinLevel(extra = []) {
  const { tiles, fill, tank } = sheet();
  fill(0, 0, W - 1, 1, ROCK);
  fill(0, 56, W - 1, H - 1, ROCK);
  fill(0, 0, 1, H - 1, ROCK);
  fill(W - 2, 0, W - 1, H - 1, ROCK);
  // Each lift rests in a gap in the floor, as level one's does.
  fill(80, 56, 85, 56, EMPTY);
  fill(105, 56, 110, 56, EMPTY);
  const held = tank(160, 20, 170, 30, 164, 165);
  const parts = [
    { kind: 'valve', id: 'tap', x: 150 * TILE, y: 50 * TILE, w: 16, h: 16 },
    { kind: 'tank', id: 'store', from: 'tap', ...held },
    { kind: 'bucket', id: 'bucketA', x: 10, y: 40, w: 10, h: 8, drop: 3 * TILE },
    { kind: 'bars', id: 'gateA', flavour: 'gate', from: 'bucketA', x: 30, y: 48, w: 2, h: 8 },
    { kind: 'bucket', id: 'bucketB', x: 40, y: 40, w: 10, h: 8, drop: 2 * TILE },
    { kind: 'bars', id: 'gateB', flavour: 'gate', from: 'bucketB', x: 60, y: 48, w: 2, h: 8 },
    { kind: 'well', id: 'wellA', x: 66, y: 30, w: 5, h: 10 },
    { kind: 'lift', id: 'liftA', from: 'wellA', x: 80, y: 56, w: 6, travel: 5 * TILE },
    { kind: 'well', id: 'wellB', x: 90, y: 30, w: 5, h: 10 },
    { kind: 'lift', id: 'liftB', from: 'wellB', x: 105, y: 56, w: 6, travel: 7 * TILE },
    { kind: 'beacon', id: 'beacon', x: 120, y: 48 },
    { kind: 'bars', id: 'gateC', flavour: 'door', from: 'beacon', x: 140, y: 48, w: 2, h: 8 },
    ...extra,
  ];
  return { id: 'twins', tiles, base: maskOf(tiles), start: { x: 4 * TILE, y: 56 * TILE - T.playerH }, parts };
}

function twins() {
  const g = createGame(twinLevel(), withBeacon);
  const sensors = new Float32Array(PROBES * 4);
  const seen = new Float32Array(PROBES * 4);
  const said = [];
  const run = (steps, input = {}) => {
    for (let i = 0; i < steps; i++) {
      step(g, input, sensors, seen, dt);
      said.push(...g.events.filter((e) => !['land', 'jetOn', 'jetOff'].includes(e.type)).map((e) => e.type));
    }
  };
  // `pour(id, n, j)` makes a part's j-th box read n particles, in the slot it was handed.
  const pour = (id, n, j = 0) => (sensors[(g.byId[id].slot + j) * 4] = n);
  const solid = (tx, ty) => (g.mask[(ty * CPT + 1) * GW + tx * CPT + 1] & SOLID_PLAYER) !== 0;
  const shut = (id) => solid(g.byId[id].x, g.byId[id].y + g.byId[id].h - 1);
  // A part as data, without what is meant to change, to see that it has not.
  const still = (...ids) => JSON.stringify(ids.map((id) => g.byId[id]));
  const ride = (id) => Object.assign(g.player, { x: (g.byId[id].x + 3) * TILE - T.playerW / 2, y: g.byId[id].y * TILE - T.playerH, vx: 0, vy: 0, onGround: true });
  return { g, sensors, run, pour, shut, still, said, ride };
}

{
  const { g } = twins();
  const slots = g.parts.filter((p) => p.slot !== undefined).map((p) => `${p.id}@${p.slot}`);
  const want = 'bucketA@3,bucketB@4,wellA@5,wellB@6,beacon@7';
  check('a made-up level has two of a kind as easily as one, each given its own sensors in the order it asks', slots.join() === want && g.byId.beacon.slot === 7, slots.join());
  check("and the beacon's two boxes are both its own", probeRects(g, new Float32Array(PROBES * 4))[8 * 4] === 122 * CPT);
  check('each part is found by its id, and knows its place among its kind', g.byId.bucketB.index === 1 && g.byId.liftA.index === 0 && g.byId.gateC.index === 2 && g.parts.length === 12);
  check('every gate starts shut, and nothing is said standing still', g.parts.every((p) => p.kind !== 'bars' || p.open === 0) && ['gateA', 'gateB', 'gateC'].every((id) => twins().shut(id)));
}

{
  const { g, run, pour, shut, still, said } = twins();
  const others = still('bucketB', 'gateB', 'wellA', 'liftA', 'wellB', 'liftB', 'beacon', 'gateC', 'tap', 'store');
  pour('bucketA', T.bucketNeed + 10);
  run(60 * 3);
  const a = g.byId.bucketA;
  check('the first bucket fills and sinks, and its own gate opens', a.full && a.dy === a.drop && a.out === 1 && g.byId.gateA.open === 1 && !shut('gateA'), `dy ${a.dy}, gate ${g.byId.gateA.open}`);
  check('and nothing else moves', still('bucketB', 'gateB', 'wellA', 'liftA', 'wellB', 'liftB', 'beacon', 'gateC', 'tap', 'store') === others && shut('gateB') && shut('gateC'));
  check('it is said once each', said.join() === 'bucketFull,gateOpen', said.join());
  pour('bucketA', 0);
  pour('bucketB', T.bucketNeed + 10);
  run(60 * 3);
  const b = g.byId.bucketB;
  check('then the second, by its own sensor, sinks its own drop and opens its own gate', b.full && b.dy === b.drop && b.drop === 2 * TILE && g.byId.gateB.open === 1 && !shut('gateB') && !shut('gateA'), `dy ${b.dy}, gate ${g.byId.gateB.open}`);
  check('and the first stays where it is', a.dy === a.drop && g.byId.gateA.open === 1 && said.join() === 'bucketFull,gateOpen,bucketFull,gateOpen', said.join());
}

{
  const { g, run, pour, still, said, ride } = twins();
  ride('liftA');
  pour('wellA', T.wellFull);
  const others = still('liftB', 'wellB', 'bucketA', 'gateA', 'bucketB', 'gateB', 'beacon', 'gateC');
  run(60 * 3);
  const [a, b] = [g.byId.liftA, g.byId.liftB];
  check('the first well, full, sends its own lift to the top with the player on it', a.charge === 1 && a.rise === a.travel && g.player.y + T.playerH === g.byId.liftA.y * TILE - a.travel && said.includes('liftTop'), `rise ${a.rise} of ${a.travel}, feet at ${g.player.y + T.playerH}`);
  check('and the other lift and well do not move', b.rise === 0 && b.charge === 0 && g.byId.wellB.out === 0 && still('liftB', 'wellB', 'bucketA', 'gateA', 'bucketB', 'gateB', 'beacon', 'gateC') === others);
  ride('liftB');
  run(60 * 3);
  check("a full well does not lift a lift that is not wired to it", b.rise === 0 && b.charge === 0 && a.rise === 0, `liftB ${b.rise}, liftA back to ${a.rise}`);
  pour('wellB', (T.wellEmpty + T.wellFull) / 2);
  run(60 * 5);
  check('the second, half full, takes its own lift half its own way', b.charge === 0.5 && b.rise === b.travel / 2 && a.rise === 0, `charge ${b.charge}, rise ${b.rise} of ${b.travel}`);
}

{
  const { g, run, pour, shut, still } = twins();
  const others = still('bucketA', 'gateA', 'bucketB', 'gateB', 'liftA', 'liftB');
  pour('beacon', 300, 1);
  run(30);
  check('the made-up kind reads its boxes in the order it asked for them', g.byId.beacon.out === 0 && shut('gateC'));
  pour('beacon', 300, 0);
  pour('beacon', 0, 1);
  run(60 * 2);
  check('lit, its `out` opens a gate of a kind that has never heard of it', g.byId.beacon.out === 1 && g.byId.gateC.open === 1 && !shut('gateC') && g.events.length === 0);
  check('and the mask is changed where its solids say', (g.mask[((48 + 6) * CPT + 1) * GW + 120 * CPT + 1] & SOLID_PLAYER) === 0 && still('bucketA', 'gateA', 'bucketB', 'gateB', 'liftA', 'liftB') === others);
  pour('beacon', 0, 0);
  run(5);
  check("it goes out again and the gate follows, as `from` says, and nothing else does", g.byId.beacon.out === 0 && g.byId.gateC.open === 0 && shut('gateC'));
  const before = g.byId.beacon.touched;
  Object.assign(g.player, { x: 121 * TILE, y: 54 * TILE - T.playerH, vx: 0, vy: 0 });
  run(10);
  const during = g.byId.beacon.touched - before;
  Object.assign(g.player, { x: 20 * TILE, y: 56 * TILE - T.playerH, vx: 0, vy: 0 });
  run(10);
  check('it is touched on the steps the player is in its box, and not otherwise', during === 10 && g.byId.beacon.touched - before === 10, `${during} steps in, ${g.byId.beacon.touched - before - during} out`);
}

{
  // A valve opens the tank it is wired to in the same step as it is flown into, in any level.
  const { g, run, shut } = twins();
  const plug = g.byId.store.plug;
  const plugged = () => (g.mask[(plug.y * CPT + 1) * GW + plug.x * CPT + 1] & SOLID_WATER) !== 0;
  run(5);
  const before = plugged() && !g.byId.store.open;
  Object.assign(g.player, { x: 150 * TILE + 3, y: 50 * TILE + 1, vx: 0, vy: 0 });
  run(1);
  check("a valve flown into opens its tank's plug in the same step, and says so with its place", before && !plugged() && g.byId.tap.out === 1 && g.events.some((e) => e.type === 'valve' && e.index === 0) && shut('gateA'));
}

{
  // Refused by name: a level that cannot be wired is not quietly cut short.
  const refused = (level, k = withBeacon) => {
    try {
      createGame(level, k);
      return '';
    } catch (e) {
      return e.message;
    }
  };
  // The twins take nine sensors; eleven more beacons of two and a well of one take the rest.
  const full = [...Array.from({ length: 11 }, (_, i) => ({ kind: 'beacon', id: `more${i + 1}`, x: 10 + i * 5, y: 10 })), { kind: 'well', id: 'last', x: 1, y: 1, w: 1, h: 1 }];
  const many = refused(twinLevel([...full, { kind: 'beacon', id: 'over', x: 100, y: 10 }]));
  check('a level that asks for more sensors than there are is refused, naming the part that does not fit', many.includes('"twins"') && many.includes('"over"') && many.includes(`${PROBES}`), many);
  check('one that asks for exactly as many is not', refused(twinLevel(full)) === '' && createGame(twinLevel(full), withBeacon).byId.last.slot === PROBES - 1);
  const strange = refused(twinLevel(), kinds);
  check('a kind that is not there is refused by its name', strange.includes('"beacon"') && strange.includes('no such kind'), strange);
  const loose = refused(twinLevel([{ kind: 'bars', id: 'gateD', flavour: 'gate', from: 'bucketZ', x: 1, y: 1, w: 1, h: 1 }]));
  check('a part wired from one that is not there is refused, by both names', loose.includes('"gateD"') && loose.includes('"bucketZ"'), loose);
  const twice = refused(twinLevel([{ kind: 'well', id: 'wellA', x: 1, y: 1, w: 1, h: 1 }]));
  check('two parts with one id are refused', twice.includes('"wellA"'), twice);
}

{
  // Level one's sensors are handed out in the order its parts ask for them, after the player's
  // three, and every other part is found by its id or its kind: the old one-of-a-kind names are gone.
  const g = createGame(real);
  const at = (id) => g.byId[id].slot;
  const sprouts = all(g, 'sprout').map((s) => s.slot).join();
  check(
    "level one's sensors are handed out in its order, the player's three first",
    at('bucket') === 3 && at('well') === 4 && at('wheel') === 5 && at('pit') === 6 && at('raft') === 11 && sprouts === '7,8,9,10' && PROBE.PLAYER === 0 && PROBE.ABOVE === 1 && PROBE.BELOW === 2,
    `bucket ${at('bucket')}, well ${at('well')}, wheel ${at('wheel')}, pit ${at('pit')}, sprouts ${sprouts}, raft ${at('raft')}`,
  );
  const OLD = { game: ['valves', 'bucket', 'gate', 'lift', 'wheel', 'door', 'gems', 'blooms', 'rafts'], level: ['tanks', 'plugs', 'pools', 'valves', 'bucket', 'gate', 'well', 'lift', 'wheel', 'door', 'pit', 'exit', 'gems', 'sprouts', 'rafts'] };
  const left = [...OLD.game.filter((k) => k in g).map((k) => `game.${k}`), ...OLD.level.filter((k) => k in real).map((k) => `level.${k}`), ...Object.keys(PROBE).filter((k) => !['PLAYER', 'ABOVE', 'BELOW'].includes(k)).map((k) => `PROBE.${k}`), ...('partsOf' in levelModule ? ['partsOf'] : [])];
  check('no old one-of-a-kind name is left on the game, the level, PROBE or src/level.js', left.length === 0, left.join(', '));
  // A tool that lists more of a kind in a level of its own changes its parts, and the game takes them as they are.
  const crowd = createGame(withKind(real, 'gem', [{ x: 100, y: 100 }, { x: 200, y: 100 }]));
  check('a level with its gems swapped is a game of those gems', all(crowd, 'gem').length === 2 && crowd.tally.gems.total === 2 && crowd.parts.indexOf(one(crowd, 'gem')) < crowd.parts.indexOf(one(crowd, 'exit')));
  check('and every part of level one is a kind there is, wired from a part there is', real.parts.every((p) => kinds[p.kind] && (!p.from || real.parts.some((q) => q.id === p.from))) && LEVELS[0].id === 'one');
  // A level is refused as it is made into a game; every one in the registry is made into one here.
  const built = LEVELS.map((l) => {
    try {
      return createGame(buildLevel(l.id)).parts.length > 0;
    } catch (e) {
      return console.log(`     ${e.message}`), false;
    }
  });
  check('every level in the registry builds into a game', built.every(Boolean), LEVELS.map((l) => l.id).join(', '));
}

{
  // The win is said by the exit that was reached, with its id and the middle of its box, so that a
  // level with two ways out is answered at the one the player came to.
  const exit = one(real, 'exit');
  const twoWays = withKind(real, 'exit', [{ ...exit, id: 'west', x: exit.x - 60 * TILE }, { ...exit, id: 'east' }]);
  const reach = (id) => {
    const g = createGame(twoWays);
    const e = g.byId[id];
    Object.assign(g.player, { x: e.x + 4, y: e.y + 10, vx: 0, vy: 0 });
    step(g, {}, new Float32Array(PROBES * 4), new Float32Array(PROBES * 4), dt);
    return { g, e, said: g.events.filter((x) => x.type === 'win') };
  };
  const results = ['west', 'east'].map(reach);
  check(
    'the win names the exit reached, at the middle of its box, of two ways out',
    results.every(({ g, e, said }) => g.won && said.length === 1 && said[0].id === e.id && said[0].x === e.x + e.w / 2 && said[0].y === e.y + e.h / 2 && Object.keys(said[0]).sort().join() === 'id,type,x,y'),
    results.map(({ said }) => JSON.stringify(said)).join(' and '),
  );
}

{
  // Nothing outside the kit's own folders names a kind of part: not as a quoted string, not as a
  // property read, and not as a key. The kinds are read from src/parts/index.js, so a new one is
  // looked for without this file being told; comments are left out, since saying what a thing is
  // for in words is not reaching for it.
  const src = new URL('../src/', import.meta.url);
  const KIT = ['parts', 'pictures', 'effects', 'levels'];
  const files = readdirSync(src, { recursive: true })
    .filter((f) => f.endsWith('.js') && !KIT.includes(f.split('/')[0]))
    .sort();
  const names = Object.keys(kinds);
  const found = [];
  for (const f of files) {
    const lines = readFileSync(new URL(f, src), 'utf8')
      .replace(/\/\*[\s\S]*?\*\//g, (c) => c.replace(/[^\n]/g, ' '))
      .split('\n')
      .map((l) => l.replace(/(^|\s)\/\/.*$/, ''));
    lines.forEach((line, i) => {
      for (const k of names) {
        const said = new RegExp(`(['"\`])${k}\\1|\\.${k}\\b|(^|[{,\\s])${k}\\s*:(?!:)`).exec(line);
        if (said) found.push(`src/${f}:${i + 1} names "${k}": ${line.trim().slice(0, 80)}`);
      }
    });
  }
  check(`nothing outside src/${KIT.join(', src/')} names a kind of part`, files.length >= 15 && names.length >= 14 && found.length === 0, found.slice(0, 6).join('; ') || `${files.length} files, ${names.length} kinds`);
}

{
  // Every level in the registry gives back all of what a level is, and one that leaves anything
  // out, or splits at a part it does not have, is refused by its name and what it lacks.
  const problems = LEVELS.flatMap((l) => checkLevel(l, SAVE.splits));
  check('every level in the registry gives back all of what a level is', LEVELS.length >= 1 && problems.length === 0, problems.join('; ') || `${LEVELS.map((l) => l.id).join(', ')}: ${LEVEL_HAS.join(', ')}`);
  const without = LEVEL_HAS.map((k) => {
    const said = checkLevel({ id: 'short', name: 'Short', build: () => ({ ...one_.build(), [k]: undefined }) }, SAVE.splits);
    return said.length === 1 && said[0].includes('"short"') && said[0].includes(` no ${k}`) ? '' : `${k}: ${said.join(' / ') || 'not refused'}`;
  });
  check(`a level that leaves out any of ${LEVEL_HAS.join(', ')} is refused, by its name and what it left out`, without.every((w) => !w), without.filter(Boolean).join('; '));
  const odd = (splits) => checkLevel({ id: 'odd', name: 'Odd', build: () => ({ ...one_.build(), splits }) }, SAVE.splits);
  const nowhere = odd([{ event: 'win', id: 'nowhere', say: 'EXIT' }]);
  check('a split at a part the level does not have is refused by both names', nowhere.length === 1 && nowhere[0].includes('"odd"') && nowhere[0].includes('"nowhere"'), nowhere.join(' / '));
  const many = odd(Array.from({ length: SAVE.splits + 1 }, (_, i) => ({ event: 'gem', id: `gem${(i % 16) + 1}`, say: `G${i}` })));
  check(`a level with more splits than the record keeps (${SAVE.splits}) is refused`, many.some((m) => m.includes(`${SAVE.splits + 1} splits`)), many.join(' / '));
  check('a level with no splits is a level', odd([]).length === 0 && splitsOf(one_) === 5);
}

console.log(failed ? `\n${failed} failed` : '\nall rules hold');
process.exit(failed ? 1 : 0);
