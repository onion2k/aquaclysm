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
// a level is, or is refused by name. And the sockets a new kind is built on, each worked by a
// kind made up here: ice in the mask, the controls a part reads, a window of the liquid, what the
// player holds, sources with inlets of their own, and events said where they are made.
//
//   node tools/rules.mjs
import './steady.mjs';
import * as levelModule from '../src/level.js';
import { buildLevel, seedParticles, sources, sheet, maskOf, TILE, CELL, CPT, W, H, GW, GH, sizeOf, EMPTY, ROCK, GRATE, HATCH, SOLID_WATER, SOLID_PLAYER, DRAIN, ICE } from '../src/level.js';
import { createGame, step, relay, snapshot, restore, ruleKnobs, listEvents, EVENTS, PACK, probeRects, hits, floatRaft, PROBE, PROBES, TINT } from '../src/game.js';
import { returnTable, band } from '../src/returns.js';
import { CONTROLS } from '../src/input.js';
import { explore, met } from './reach.mjs';
import * as kinds from '../src/parts/index.js';
import { LEVELS, EVERY, LEVEL_HAS, checkLevel, levelById } from '../src/levels/index.js';
import { SAVE } from '../src/save.js';
import { loadFound, loadSave } from './bound.js';
import { cleanSettings, cleanKeys, CONTROLS as KEPT_CONTROLS } from '../src/settings.js';
import { readSaved, listKnobs } from '../src/panel.js';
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
  // The level's own: room to come up past the raft, a hatch that holds water and not the player, and the golden gem.
  const g = createGame(real);
  const rest = one(real, 'raft');
  const v = rest.vessel;
  const gapLeft = rest.x - v.x * TILE;
  const gapRight = (v.x + v.w) * TILE - (rest.x + rest.w);
  check('there is room in the shaft to come up past the raft', Math.max(gapLeft, gapRight) >= T.playerW + CELL * 2 && Math.min(gapLeft, gapRight) === 0, `${gapLeft}px one side, ${gapRight}px the other, player ${T.playerW}px`);
  const hatches = [...real.tiles.keys()].filter((i) => real.tiles[i] === HATCH);
  const watertight = hatches.every((i) => real.base[Math.floor(i / W) * CPT * GW + (i % W) * CPT] === SOLID_WATER);
  check('a hatch holds water and lets the player through', hatches.length >= 2 && watertight, `${hatches.length} tiles of it`);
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
  const built = EVERY.map((l) => {
    try {
      return createGame(buildLevel(l.id)).parts.length > 0;
    } catch (e) {
      return console.log(`     ${e.message}`), false;
    }
  });
  check('every level in the registry builds into a game', built.every(Boolean), EVERY.map((l) => l.id).join(', '));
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

  // No part imports another kind's file: parts speak only through `out`, and what they share is in files that are no kind
  // (`liquids.js`, `icefield.js`). Comments are left out.
  const imported = [];
  for (const f of readdirSync(new URL('parts/', src)).filter((f) => f.endsWith('.js') && f !== 'index.js')) {
    const code = readFileSync(new URL(`parts/${f}`, src), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').split('\n').map((l) => l.replace(/(^|\s)\/\/.*$/, '')).join('\n');
    for (const m of code.matchAll(/from\s+'\.\/(\w+)\.js'/g)) if (names.includes(m[1]) && m[1] !== f.replace(/\.js$/, '')) imported.push(`src/parts/${f} imports ${m[1]}.js`);
  }
  check('no part imports the file of another kind of part', imported.length === 0, imported.join('; ') || `${names.length} kinds`);

  // Where a level is open to the sky is the picture's alone: the game, the parts and the proof
  // never read a level's `sky` or ask src/places.js, so that daylight can never change what
  // happens. Comments are left out, as above.
  const blind = [
    ...['game.js', 'level.js', 'returns.js', 'tuning.js'].map((f) => new URL(f, src)),
    ...readdirSync(new URL('parts/', src)).map((f) => new URL(`parts/${f}`, src)),
    new URL('./reach.mjs', import.meta.url),
    ...readdirSync(new URL('./wander/', import.meta.url)).map((f) => new URL(`./wander/${f}`, import.meta.url)),
  ];
  const looked = [];
  for (const u of blind) {
    readFileSync(u, 'utf8')
      .replace(/\/\*[\s\S]*?\*\//g, (c) => c.replace(/[^\n]/g, ' '))
      .split('\n')
      .map((l) => l.replace(/(^|\s)\/\/.*$/, ''))
      .forEach((line, i) => {
        if (/\.sky\b|\bsky\s*[:\]]|places\.js|\bdaylight/i.test(line)) looked.push(`${u.pathname.split('/').slice(-2).join('/')}:${i + 1}: ${line.trim().slice(0, 80)}`);
      });
  }
  check('the game, the parts and the proof never read where a level is open to the sky', blind.length >= 25 && looked.length === 0, looked.slice(0, 6).join('; ') || `${blind.length} files`);

  // Where a level's ending comes to rest is the picture's alone, as the sky is: a level's `curtain` is read by the page (src/main.js) and the
  // lint, never by the game, the parts or the proof, so that an ending can never change what happens in a level.
  const ended = [];
  for (const u of blind) {
    readFileSync(u, 'utf8')
      .replace(/\/\*[\s\S]*?\*\//g, (c) => c.replace(/[^\n]/g, ' '))
      .split('\n')
      .map((l) => l.replace(/(^|\s)\/\/.*$/, ''))
      .forEach((line, i) => {
        if (/\.curtain\b|\bcurtain\s*[:\]]|curtain\.js/i.test(line)) ended.push(`${u.pathname.split('/').slice(-2).join('/')}:${i + 1}: ${line.trim().slice(0, 80)}`);
      });
  }
  check('the game, the parts and the proof never read where a level\'s ending comes to rest', blind.length >= 25 && ended.length === 0, ended.slice(0, 6).join('; ') || `${blind.length} files`);

  // A hint is the page's alone, as a curtain is: which room a game has come to and what it wants next is read from the game by src/hints.js and the page,
  // never by the game, the parts or the proof, so that a hint can never change what happens in a level. (`HINTS` in the panel's own file is another thing.)
  const hinted = [];
  for (const u of blind) {
    readFileSync(u, 'utf8')
      .replace(/\/\*[\s\S]*?\*\//g, (c) => c.replace(/[^\n]/g, ' '))
      .split('\n')
      .map((l) => l.replace(/(^|\s)\/\/.*$/, ''))
      .forEach((line, i) => {
        if (/\.hint\b|\bhint\s*[:\]]|hints\.js/.test(line)) hinted.push(`${u.pathname.split('/').slice(-2).join('/')}:${i + 1}: ${line.trim().slice(0, 80)}`);
      });
  }
  check('the game, the parts and the proof never read a hint', blind.length >= 25 && hinted.length === 0, hinted.slice(0, 6).join('; ') || `${blind.length} files`);

  // How a level is scored, and whether its spilled water comes back, are the page's alone as the ending is: a level's `score` and `spilled` are read
  // by src/main.js (the readouts, the save, the table of inlets) and the lint, never by the game, the parts or the proof, so that a bonus level's score
  // can never change what happens in it. A part's own `ctx.score()` (the gems' count) is a call, and is not this.
  const scored = [];
  for (const u of blind) {
    readFileSync(u, 'utf8')
      .replace(/\/\*[\s\S]*?\*\//g, (c) => c.replace(/[^\n]/g, ' '))
      .split('\n')
      .map((l) => l.replace(/(^|\s)\/\/.*$/, ''))
      .forEach((line, i) => {
        if (/\.score\b(?!\s*\()|\bscore\s*[:\]]|\bspilled\b/.test(line)) scored.push(`${u.pathname.split('/').slice(-2).join('/')}:${i + 1}: ${line.trim().slice(0, 80)}`);
      });
  }
  check("the game, the parts and the proof never read how a level is scored or whether its spilled water is lost", blind.length >= 25 && scored.length === 0, scored.slice(0, 6).join('; ') || `${blind.length} files`);

  // keeps state of its own in a WeakMap, where a copy of the game would not reach it.
  const kept = readdirSync(new URL('parts/', src)).filter((f) => /new WeakMap/.test(readFileSync(new URL(`parts/${f}`, src), 'utf8')));
  check('no rule keeps a part\'s state off the part, where a copy of the game would not reach it', !kept.length, kept.join(', ') || `${readdirSync(new URL('parts/', src)).length} files`);

  // A play steers and watches once a step of the game, through the pilot, never once a frame: what a frame sees is as late as the frame is long,
  // and the plays of levels two and five, steered by the frame, failed in spells (a frame of twelve steps where four was meant).
  const plays = readdirSync(new URL('./plays/', import.meta.url)).filter((f) => f.endsWith('.mjs'));
  const byFrame = plays.filter((f) => /requestAnimationFrame/.test(readFileSync(new URL(`./plays/${f}`, import.meta.url), 'utf8')));
  check('no play asks the page for a frame: it steers and watches once a step, through the pilot', plays.length > 0 && !byFrame.length, byFrame.join(', ') || `${plays.length} plays`);
  // Nor does one hold a control itself and wait, or wait by the wall's clock: a control held from the tool is let go a frame or more
  // after the wait is over, and a look every so many milliseconds sees a quarter as much of the game at four times speed. Level one's
  // play was the last worked so.
  const byHand = plays.filter((f) => /\bhold\(|\bhold\b\s*[,}]|waitForTimeout/.test(readFileSync(new URL(`./plays/${f}`, import.meta.url), 'utf8').replace(/\/\/.*$/gm, '')));
  check('no play holds a control itself or waits by the wall: every control is the pilot\'s, and every wait the game\'s clock', !byHand.length, byHand.join(', ') || `${plays.length} plays`);

  // One name, one thing: no tile is called what a kind is called, in the grid or anywhere that
  // reads it, so that a hatch the player walks through is never taken for the flap at a fork.
  const tiles = Object.keys(levelModule).filter((k) => /^[A-Z]+$/.test(k) && Number.isInteger(levelModule[k]) && levelModule[k] <= 16 && !['TILE', 'CELL', 'CPT', 'W', 'H', 'GW', 'GH'].includes(k) && !/^SOLID|DRAIN$|^ICE$/.test(k));
  const clash = tiles.filter((t) => names.includes(t.toLowerCase()));
  const everywhere = ['../src/', './'].flatMap((dir) => readdirSync(new URL(dir, import.meta.url), { recursive: true }).filter((f) => /\.(m?js)$/.test(f)).map((f) => new URL(dir + f, import.meta.url)));
  // The old name is spelt in two halves here, so that this file is not found saying it.
  const was = new RegExp(`\\b${'FL'}${'AP'}\\b`);
  const old = everywhere.filter((u) => was.test(readFileSync(u, 'utf8'))).map((u) => u.pathname.split('/').slice(-2).join('/'));
  check('no tile is named as a kind is, and the hatch tile is called a hatch everywhere', !clash.length && levelModule.HATCH === 7 && !old.length, `tiles ${tiles.join(', ')}${clash.length ? `; named as kinds: ${clash.join(', ')}` : ''}${old.length ? `; the old name still in ${old.join(', ')}` : ''}`);
}

{
  // The freeze tool is gone from the game, and so are its words: `freeze` (the tool, not Object.freeze),
  // `frost` and `coil` are nowhere in src/, tools/, index.html, README.md or CLAUDE.md, but in the
  // places that must keep them to read what was written while it was there: the settings' migration,
  // the recording's spare bit and its corpus, and the saves, settings and panel records that the
  // checks hold up as old data. Each place is named here with what it is for, and a place that no
  // longer has one of the words is refused as well, so the list cannot grow stale.
  const root = new URL('../', import.meta.url);
  const KEPT_WORDS = {
    'src/settings.js': 'the migration: a record kept with a freeze key keeps its others',
    'src/record.js': "the recording's spare bit, once the freeze's",
    'tools/rules.mjs': 'this rule, and the old shapes it holds up below',
    'tools/settings.mjs': 'a settings record kept with the freeze key, read back',
    'tools/panel.mjs': 'a panel record kept with the freeze knobs, read back',
    'tools/house.mjs': 'a save that lists the frost gift, loaded',
    'tools/kinds/upgrade.mjs': 'a save that lists the frost gift, read by the title and the kit',
    'tools/watch/check.mjs': "the recording's spare bit, and the corpus that has it set",
  };
  const TEXT = /\.(m?js|json|html|css|md)$/;
  const listed = [];
  const walk = (dir) => {
    for (const e of readdirSync(new URL(dir, root), { withFileTypes: true })) {
      if (e.isDirectory()) walk(`${dir}${e.name}/`);
      else if (TEXT.test(e.name)) listed.push(`${dir}${e.name}`);
    }
  };
  walk('src/');
  walk('tools/');
  listed.push('index.html', 'README.md', 'CLAUDE.md');
  const WORDS = /(?<!Object\.)\bfreeze\b|\bfrost|\bcoil/i;
  const strays = [];
  const where = new Set();
  for (const f of listed) {
    if (f.startsWith('tools/watch/corpus/')) continue;
    const hits = readFileSync(new URL(f, root), 'utf8')
      .split('\n')
      .map((l, i) => [i + 1, l])
      .filter(([, l]) => WORDS.test(l));
    if (!hits.length) continue;
    where.add(f);
    if (!Object.hasOwn(KEPT_WORDS, f)) strays.push(`${f}:${hits[0][0]}${hits.length > 1 ? ` (${hits.length} lines)` : ''}`);
  }
  check('the freeze tool is named nowhere but where old data is read', listed.length > 150 && strays.length === 0, strays.length ? `${strays.length} files: ${strays.join(', ')}` : `${listed.length} files looked at, ${where.size} keep a word`);
  const idle = Object.keys(KEPT_WORDS).filter((f) => !where.has(f));
  check('and every place allowed the words still has one', idle.length === 0, idle.join(', '));
}

{
  // Every level in the registry gives back all of what a level is, and one that leaves anything
  // out, or splits at a part it does not have, is refused by its name and what it lacks.
  const problems = EVERY.flatMap((l) => checkLevel(l, SAVE.splits));
  check('every level in the registry gives back all of what a level is', EVERY.length >= 1 && problems.length === 0, problems.join('; ') || `${EVERY.map((l) => l.id).join(', ')}: ${LEVEL_HAS.join(', ')}`);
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

// The sockets: what a kind can reach without cutting into a shared file. Each is worked by a
// kind made up here, in a small made-up level of its own, with made-up values for whatever
// the liquid would give, and with no page.
console.log('-- the sockets, each worked by a kind made up here');

// A room of floor and walls, ten tiles high and forty across, for a made-up kind to be put in.
function room(parts, more = {}) {
  const { tiles, fill } = sheet();
  fill(0, 0, W - 1, 1, ROCK);
  fill(0, 56, W - 1, H - 1, ROCK);
  fill(0, 0, 1, H - 1, ROCK);
  fill(40, 0, W - 1, H - 1, ROCK);
  return { id: 'room', tiles, base: maskOf(tiles), start: { x: 4 * TILE, y: 56 * TILE - T.playerH }, parts, ...more };
}
const nothing = () => new Float32Array(PROBES * 4);
const stepped = (g, n = 1, input = {}, window) => {
  const sensors = nothing();
  const seen = nothing();
  for (let i = 0; i < n; i++) window === undefined ? step(g, input, sensors, seen, dt) : step(g, input, sensors, seen, dt, window);
};
const cellAt = (g, x, y) => g.mask[y * GW + x];

{
  // 1. Ice in the mask: a field of cells, stamped once and again only when its part says so.
  // `rime` is a block of ice a part's own size; `melt` names cells to melt, one a step.
  const rime = {
    create: (def) => ({ ...def, f: { x: def.x, y: def.y, w: def.w, h: def.h, cells: new Uint8Array(def.w * def.h).fill(ICE | SOLID_WATER | SOLID_PLAYER), stamp: 0 }, melt: [], counted: -1, asked: 0 }),
    field(p) {
      p.asked++;
      return p.f;
    },
    step(p, ctx) {
      const k = p.melt.shift();
      if (k !== undefined) {
        p.f.cells[k] = 0;
        p.f.stamp++;
      }
      p.counted = ctx.ice([p.x - 4, p.y - 4, p.x + p.w + 4, p.y + p.h + 4]);
    },
  };
  // A slab: a solid box, put where it is told, or nowhere.
  const slab = { solids: (s, put) => put(s.x, s.y, s.on ? s.w : 0, s.h, SOLID_WATER | SOLID_PLAYER) };
  const withIce = { ...kinds, rime, slab };
  const g = createGame(room([
    { kind: 'rime', id: 'ice', x: 40, y: 200, w: 20, h: 6 },
    { kind: 'slab', id: 'slab', x: 50, y: 198, w: 20, h: 4, on: true },
  ]), withIce);
  const ice = g.byId.ice;
  const slabbed = g.byId.slab;
  const iceCells = () => {
    let n = 0;
    for (const v of g.mask) if (v & ICE) n++;
    return n;
  };
  check('ICE is the mask bit the liquid holds still, 8, beside the others', ICE === 8 && levelModule.ICE === 8 && (ICE & (SOLID_WATER | SOLID_PLAYER | DRAIN)) === 0);
  check('a field of ice is in the mask from the first step, and nowhere else', iceCells() === 120 && cellAt(g, 40, 200) === (ICE | SOLID_WATER | SOLID_PLAYER) && !(cellAt(g, 39, 200) & ICE), `${iceCells()} cells of ice`);
  check('where the slab lies over it, a cell is both: neither erases the other', cellAt(g, 55, 200) === (ICE | SOLID_WATER | SOLID_PLAYER) && cellAt(g, 55, 198) === (SOLID_WATER | SOLID_PLAYER));
  stepped(g);
  check('ctx.ice counts the cells of ice in a box of cells', ice.counted === 120, `${ice.counted}`);
  g.maskDirty = false;
  stepped(g, 5);
  check('a field that has not changed is not stamped again', g.maskDirty === false && ice.asked >= 6);
  ice.melt.push(0, 21);
  stepped(g, 1);
  check('a cell melted is stamped out at once, and only it', g.maskDirty === true && cellAt(g, 40, 200) === 0 && cellAt(g, 41, 200) === (ICE | SOLID_WATER | SOLID_PLAYER) && iceCells() === 119);
  stepped(g, 1);
  // A part counts the mask as its step found it, before what the machines did in that step is stamped.
  check('and the next, a step later, as its part counts it a step after', cellAt(g, 41, 201) === 0 && iceCells() === 118 && ice.counted === 119, `${ice.counted}`);
  stepped(g, 1);
  check('ctx.ice follows the melting', ice.counted === 118, `${ice.counted}`);
  slabbed.on = false;
  stepped(g, 1);
  check('the slab gone, the ice under it is still ice, and the cells above it are bare again', cellAt(g, 55, 200) === (ICE | SOLID_WATER | SOLID_PLAYER) && cellAt(g, 55, 198) === 0 && iceCells() === 118);
  slabbed.on = true;
  ice.melt.push(15);
  stepped(g, 1);
  check('a cell melted under the slab is the slab alone, and the slab back over the ice is both', cellAt(g, 55, 200) === (SOLID_WATER | SOLID_PLAYER) && cellAt(g, 56, 200) === (ICE | SOLID_WATER | SOLID_PLAYER) && cellAt(g, 55, 198) === (SOLID_WATER | SOLID_PLAYER));
  // A field moved takes its cells with it, and gives back where it was.
  ice.f.x = 80;
  stepped(g, 1);
  check('a field moved leaves the level as it was where it stood', cellAt(g, 41, 200) === 0 && !(cellAt(g, 42, 200) & ICE) && cellAt(g, 82, 200) === (ICE | SOLID_WATER | SOLID_PLAYER) && cellAt(g, 55, 198) === (SOLID_WATER | SOLID_PLAYER));
  // Two fields over one another: each one's ice is there for as long as either holds it.
  const two = createGame(room([
    { kind: 'rime', id: 'a', x: 40, y: 200, w: 10, h: 2 },
    { kind: 'rime', id: 'b', x: 45, y: 200, w: 10, h: 2 },
  ]), withIce);
  two.byId.a.melt.push(7);
  stepped(two, 1);
  check('a cell two fields share stays ice while the other still holds it', (two.mask[200 * GW + 47] & ICE) !== 0 && (two.mask[200 * GW + 42] & ICE) !== 0);
}

{
  // 2. The controls: a part reads what is held this step from ctx.input, and writes none of it.
  const ear = {
    create: (def) => ({ ...def, heard: [] }),
    step(p, ctx) {
      p.heard.push(!!ctx.input.down);
    },
  };
  const g = createGame(room([{ kind: 'ear', id: 'ear' }]), { ...kinds, ear });
  const start = createGame(real);
  stepped(start, 120, { right: true });
  check('the game wants only its down burn and its placing control shown, and neither in a level with no block, before the player is by water or ice', Object.keys(g.wants).join() === 'down,place' && g.wants.down === false && g.wants.place === false && Object.keys(start.wants).join() === 'down,place' && !start.wants.down && !start.wants.place, `${Object.keys(g.wants).join()}; level one after 120 steps: ${JSON.stringify(start.wants)}`);
  stepped(g, 1, {});
  stepped(g, 2, { down: true });
  stepped(g, 1, { jet: true });
  check('a part reads the down burn held, step by step, and nothing else as it', g.byId.ear.heard.join() === 'false,true,true,false', g.byId.ear.heard.join());
  const plain = createGame(real);
  const held = createGame(real);
  stepped(plain, 120, { right: true, jet: true });
  stepped(held, 120, { right: true, jet: true, freeze: true });
  check('a control the game no longer has, held, changes nothing of the player', JSON.stringify(plain.player) === JSON.stringify(held.player));
  // The placing control, held through the first steps of level one, which has no block to set: nothing of the game changes, as the
  // recorded trace held with it (tools/golden.mjs --check) says for all four thousand steps.
  const placed = createGame(real);
  stepped(placed, 120, { right: true, jet: true, place: true });
  check('the placing control, held through level one where there is no block, changes nothing of the game', JSON.stringify(plain.player) === JSON.stringify(placed.player) && placed.events.length === plain.events.length && Buffer.from(placed.mask).equals(Buffer.from(plain.mask)) && !placed.wants.place);
}

{
  // 3. Asking where water is: a part looks, and reads whatever window it is handed, by its box.
  const eye = {
    create: (def) => ({ ...def, read: null, stamps: [] }),
    step(p, ctx) {
      ctx.look(p.x, p.y);
      const w = ctx.window;
      p.stamps.push(w ? w.stamp : null);
      // What is at its own point, read through the window's own box, if the point is in it.
      const cx = Math.floor(p.x / CELL) - (w?.x0 ?? 0);
      const cy = Math.floor(p.y / CELL) - (w?.y0 ?? 0);
      p.read = w && cx >= 0 && cy >= 0 && cx < w.w && cy < w.h ? w.cells[cy * w.w + cx] : null;
    },
  };
  const g = createGame(room([{ kind: 'eye', id: 'eye', x: 100, y: 300 }]), { ...kinds, eye });
  stepped(g, 1);
  check('a part asks to look, and the game keeps where until it is handed on', g.looking?.x === 100 && g.looking?.y === 300 && g.byId.eye.read === null && g.byId.eye.stamps[0] === null);
  const asked = [];
  const liquid = { look: (x, y) => asked.push([x, y]), source: () => asked.push('source') };
  relay(g, liquid);
  relay(g, liquid);
  check('relay hands the asking to the liquid once, and lets go of it', asked.length === 1 && asked[0].join() === '100,300' && g.looking === null, JSON.stringify(asked));
  const cells = new Float32Array(64 * 64);
  const window = { x0: 20, y0: 120, w: 64, h: 64, cells, stamp: 3 };
  cells[(150 - 120) * 64 + (50 - 20)] = 2.5;
  stepped(g, 1, {}, window);
  check('handed a made-up window, the part reads it where its own box puts its point', g.byId.eye.read === 2.5 && g.byId.eye.stamps.at(-1) === 3, `${g.byId.eye.read}`);
  stepped(g, 1, {}, { ...window, x0: 200 });
  check('a window of somewhere else is not read as if it were here', g.byId.eye.read === null);
  stepped(g, 1);
  check('with no liquid there is no window, and the part copes', g.byId.eye.read === null && g.byId.eye.stamps.at(-1) === null);
}

{
  // 4. What the player holds: a kind that doubles the tank, assumed by a level that has no part of it.
  const boon = {
    begin(game) {
      game.started = (game.started ?? 0) + 1;
      if (game.kit.has('boon')) game.pack.fuelSeconds *= 2;
    },
  };
  const withBoon = { ...kinds, boon };
  const burn = (g) => {
    let n = 0;
    while (g.player.fuel > 0 && n < 1000) stepped(g, 1, { jet: true }), n++;
    return n;
  };
  const plain = createGame(room([]), withBoon);
  const held = createGame(room([], { assumes: ['boon'] }), withBoon);
  check("a level's assumes are held from the first step, and a kind with no part in it is begun once", held.kit.has('boon') && held.kit.size === 1 && plain.kit.size === 0 && held.started === 1 && plain.started === 1);
  check('the pack starts as T, all ones, and the gift is what changes it', Object.values(plain.pack).every((v) => v === 1) && Object.keys(plain.pack).join() === Object.keys(PACK).join() && held.pack.fuelSeconds === 2);
  const a = burn(plain);
  const b = burn(held);
  check('the player burns twice as long with the gift, and the rule read the pack to know it', b === a * 2 || Math.abs(b - a * 2) <= 1, `${a} steps plain, ${b} with it`);
  // The panel changes T while a run is going: ten steps into a burn, the tank is made half as
  // long again, and the rest of the burn is half as long again with it.
  const was = T.fuelSeconds;
  const live = createGame(room([], { assumes: ['boon'] }), withBoon);
  stepped(live, 10, { jet: true });
  T.fuelSeconds = was * 1.5;
  const c = 10 + burn(live);
  T.fuelSeconds = was;
  check('a change to T reaches a run with the gift at once, since the pack is multiples of T', Math.abs(c - (10 + (b - 10) * 1.5)) <= 1, `${c} steps with T's tank made half as long again ten steps in`);
  check('the kit prints as a list, so the game is still plain data', JSON.stringify({ kit: held.kit }) === '{"kit":["boon"]}');

  // And tools/reach.mjs searches a stage holding what it says: a ledge out of reach of one tank
  // is reached with two. It is proved by playing, as every stage is.
  const climb = { ...kinds, boon: { begin: (game) => game.kit.has('boon') && (game.pack.fuelSeconds *= 3) } };
  const { tiles, fill } = sheet();
  fill(0, 0, W - 1, 1, ROCK);
  fill(0, 56, W - 1, H - 1, ROCK);
  fill(0, 0, 1, H - 1, ROCK);
  fill(28, 0, W - 1, H - 1, ROCK);
  fill(16, 40, 27, 40, ROCK);
  const ledgeLevel = { id: 'ledge', tiles, base: maskOf(tiles), start: { x: 4 * TILE, y: 56 * TILE - T.playerH }, parts: [] };
  const ledge = { rest: [16 * TILE, 40 * TILE - 4, 27 * TILE, 40 * TILE], say: 'the ledge' };
  const without = explore(ledgeLevel, { worked: [], reach: [], not: [] }, climb);
  const withIt = explore(ledgeLevel, { worked: [], reach: [], not: [], holds: ['boon'] }, climb);
  check("a stage's holds are held while it is searched: the ledge is out of reach without, in reach with", !met(ledge, without) && met(ledge, withIt), `${without.rests} resting places without, ${withIt.rests} with`);
}

// 5. Readouts from pictures are held in tools/drawn.mjs, which has a canvas to draw them on.

{
  // 6. Sources from parts: a spring whose inlet is a nozzle that it turns on while the game runs.
  const nozzle = (p, vy) => ({ x: p.x, y: p.y, w: 8, h: 4, vx: 0, vy, back: true });
  const spring = {
    source: true,
    lay: (p, rnd, put) => put(p.x, p.y),
    inlet: (p) => nozzle(p, 0),
    create: (def) => ({ ...def, on: false }),
    step(p, ctx) {
      if (p.on || ctx.time < 0.1) return;
      p.on = true;
      ctx.inlet(nozzle(p, -300));
    },
  };
  const withSpring = { ...kinds, spring };
  // A part that is no source comes first, so a source's place among the parts is not its place in the table.
  const level = room([
    { kind: 'gem', id: 'first', x: 50, y: 400 },
    { kind: 'pool', id: 'basin', x: 10, y: 50, w: 6, h: 4 },
    { kind: 'spring', id: 'jet', x: 200, y: 400 },
  ]);
  const table = returnTable(level, withSpring);
  check("a source's kind gives its inlet; one that says nothing has the band along its top", JSON.stringify(table[1]) === JSON.stringify(nozzle(level.parts[2], 0)) && JSON.stringify(table[0]) === JSON.stringify(band(sources(level)[0])), JSON.stringify(table));
  check('the table is in the order the particles are told their source in', sources(level, withSpring).map((s) => s.id).join() === 'basin,jet' && seedParticles(level, 1, withSpring).at(-1) === 2);
  const one_table = returnTable(real);
  check("level one's table is the band along each source's top, as it was", one_table.length === 6 && one_table.every((e, i) => JSON.stringify(e) === JSON.stringify(band(sources(real)[i]))));
  const g = createGame(level, withSpring);
  const sent = [];
  const liquid = { look: () => {}, source: (i, e) => sent.push([i, e]) };
  for (let i = 0; i < 10; i++) {
    stepped(g, 1);
    if (g.inlets.length) relay(g, liquid);
  }
  check('a part that changes its inlet is noted with its place in the table, and handed on once', sent.length === 1 && sent[0][0] === 1 && sent[0][1].vy === -300 && g.inlets.length === 0, JSON.stringify(sent));
  const quiet = createGame(level, withSpring);
  const none = [];
  for (let i = 0; i < 10; i++) {
    stepped(quiet, 1);
    relay(quiet, { look: () => {}, source: (i, e) => none.push(i) }, false);
  }
  check('with no table of inlets (?noreturn), a changed inlet is not handed on', none.length === 0);
  let refused = '';
  try {
    const odd = createGame(room([{ kind: 'liar', id: 'liar' }]), { ...kinds, liar: { step: (p, ctx) => ctx.inlet(null) } });
    stepped(odd, 1);
  } catch (e) {
    refused = e.message;
  }
  check('a part that is no source and changes its inlet is refused by name', refused.includes('"liar"'), refused);
}

{
  // 7. Events said where they are made: a kind's `events` is gathered with the game's own.
  const chirp = { events: { chirp: '{x, y, pitch} a chirp, from a made-up kind' } };
  const gathered = listEvents({ ...kinds, chirp });
  const said = gathered.find((e) => e.name === 'chirp');
  check('a made-up kind with an event of its own is in the list tools/hear.mjs gathers', said?.fields.join() === 'x,y,pitch' && said.from.join() === 'chirp' && said.says === 'a chirp, from a made-up kind');
  const real_ = listEvents();
  check("and the real list is every kind's and the game's, each once", !real_.some((e) => e.name === 'chirp') && new Set(real_.map((e) => e.name)).size === real_.length && Object.keys(EVENTS).every((n) => real_.some((e) => e.name === n && e.from.includes('game'))), real_.map((e) => e.name).join(' '));
  let clash = '';
  try {
    listEvents({ ...kinds, chirp, cheep: { events: { chirp: '{x} another chirp' } } });
  } catch (e) {
    clash = e.message;
  }
  check('one event said with two shapes is refused, naming both', clash.includes('"chirp"') && clash.includes('cheep'), clash);
  const twice = listEvents({ ...kinds, chirp, cheep: { events: { chirp: '{x, y, pitch} the same chirp' } } }).find((e) => e.name === 'chirp');
  check('one said by two kinds with one shape is listed once, from both', twice.from.join() === 'chirp,cheep');
}

console.log('-- the sockets the tidy before levels added, each worked by a kind made up here');
{
  // A source is a part's to say: a made-up kind whose parts are sources only when their entry says
  // so, and the real ice, which is a source only when it is wet.
  const well_ = { source: (def) => !!def.full, lay: (p, rnd, put) => put(p.x * TILE + 4, p.y * TILE + 4) };
  const lv = room([
    { kind: 'well_', id: 'dry', x: 6, y: 50, w: 2, h: 2 },
    { kind: 'well_', id: 'full', x: 10, y: 50, w: 2, h: 2, full: true },
    { kind: 'ice', id: 'cold', x: 20, y: 50, w: 2, h: 2 },
    { kind: 'ice', id: 'wet', x: 24, y: 50, w: 2, h: 2, wet: true },
  ]);
  const ks = { ...kinds, well_ };
  const list = sources(lv, ks).map((s) => s.id).join();
  const laid = seedParticles(lv, 1, ks);
  const tags = new Set();
  for (let i = 5; i < laid.length; i += 6) tags.add(laid[i]);
  check('a kind says of each part whether it is a source, and a part that is not takes none of the sixteen', list === 'full,wet' && [...tags].join() === '1,2' && returnTable(lv, ks).length === 2, `${list}; particles tagged ${[...tags].join(',')}`);
  const g = createGame(lv, ks);
  const relayed = [];
  stepped(g, 1);
  relay(g, { look() {}, source: (i) => relayed.push(i) });
  check('and the game numbers the sources as the liquid does, so dry ice is no source to change', sources(lv, ks).every((s, i) => s.source === i) && relayed.length === 0);
}
{
  // ctx.solid: a part asks whether a cell is solid now, and is told what the mask says after the
  // last step's machines: a slab stamped there, the slab gone, the rock, a field of ice, off the grid.
  const slab = { solids: (p, put) => p.at && put(p.at[0], p.at[1], 2, 2, SOLID_PLAYER) };
  const feeler = { create: (def) => ({ ...def, felt: [] }), step: (p, ctx) => p.felt.push(p.cells.map(([x, y]) => (ctx.solid(x, y) ? 1 : 0)).join('')) };
  const rime = { create: (def) => ({ ...def, f: { x: 60, y: 200, w: 2, h: 2, cells: new Uint8Array(4).fill(ICE | SOLID_WATER | SOLID_PLAYER), stamp: 0 } }), field: (p) => p.f };
  const g = createGame(room([
    { kind: 'feeler', id: 'f', cells: [[50, 200], [0, 0], [60, 200], [-1, 5], [GW, 5], [50, 190]] },
    { kind: 'slab', id: 's', at: null },
    { kind: 'rime', id: 'r' },
  ]), { ...kinds, slab, feeler, rime });
  stepped(g, 1);
  g.byId.s.at = [50, 200];
  stepped(g, 2);
  g.byId.s.at = null;
  stepped(g, 2);
  const felt = g.byId.f.felt;
  check('ctx.solid says what is solid now: a solid as it was last stamped, the rock, ice, and off the grid', felt.join(' ') === '011110 011110 111110 111110 011110', felt.join(' '));
}

{
  // ctx.carry: a made-up belt, a slab on the floor that says it carries whoever stands on it a
  // pixel a step to the right. Standing on it they go with it, stopped by the wall at its end, and
  // their own speed is theirs; off it, nothing carries them.
  const belt = {
    solids: (p, put) => put(p.x * CPT, p.y * CPT, p.w * CPT, CPT, SOLID_PLAYER),
    step(p, ctx) {
      const pl = ctx.player;
      if (pl.y + T.playerH === p.y * TILE && pl.x + T.playerW > p.x * TILE && pl.x < (p.x + p.w) * TILE) ctx.carry(1);
    },
  };
  const lv = room([{ kind: 'belt', id: 'belt', x: 10, y: 55, w: 20 }]);
  const g = createGame(lv, { ...kinds, belt });
  Object.assign(g.player, { x: 12 * TILE, y: 55 * TILE - T.playerH, vx: 0, vy: 0 });
  stepped(g, 2);
  const x0 = g.player.x;
  stepped(g, 60);
  const carried = g.player.x - x0;
  const vx = g.player.vx;
  Object.assign(g.player, { x: 33 * TILE, y: 56 * TILE - T.playerH, vx: 0, vy: 0, onGround: true });
  stepped(g, 30);
  check('a part carries the player across as it says, a step at a time, and their own speed is left as it was', carried === 60 && vx === 0 && g.player.x === 33 * TILE, `carried ${carried}px in 60 steps; off it, at ${g.player.x}`);
  Object.assign(g.player, { x: 29 * TILE - T.playerW - 1, y: 55 * TILE - T.playerH });
  g.mask.fill(SOLID_WATER | SOLID_PLAYER, 54 * CPT * GW + 29 * CPT, 54 * CPT * GW + 29 * CPT + 2);
  const before = g.player.x;
  stepped(g, 10);
  check('and is stopped by what stops them', g.player.x <= 29 * TILE - T.playerW && g.player.x >= before && !hits(g, g.player.x, g.player.y), `at ${g.player.x.toFixed(1)}`);
}
{
  // A rule lends its numbers to the panel under a name of its own: two made-up kinds, one lending
  // the same object as the other under the same name, gathered once; a third lending another under
  // that name, refused by both names.
  const NUMBERS = { pace: 3 };
  const a = { knobs: { pace: NUMBERS } };
  const b = { knobs: { pace: NUMBERS, other: { far: 9 } } };
  const c = { knobs: { pace: { pace: 4 } } };
  const lent = ruleKnobs({ a, b });
  let clash = '';
  try {
    ruleKnobs({ a, c });
  } catch (e) {
    clash = e.message;
  }
  check('a kind lends its rule numbers to the panel by name, the very object, and a name lent twice for two objects is refused', lent.pace === NUMBERS && lent.other.far === 9 && clash.includes('"pace"') && clash.includes('a') && clash.includes('c'), clash);
  const real_ = ruleKnobs();
  check('the real rules lend the melting, the tipper, the flap, the gifts and the magnet', ['heat', 'tip', 'swing', 'gifts', 'magnet'].every((n) => real_[n]), Object.keys(real_).join(', '));
}

console.log('-- the search keeps the whole of the game with each place it rests');

// A game played from a snapshot plays on exactly as it did the first time: the same player, the
// same events, the same mask and the same parts, step for step, and as many times as it is put
// back. The controls are made up and seeded, the down burn among them, with the player now and then put
// at one of the parts, so that each is worked; the readings are made up and seeded, so that what
// weighs water fills and what floats rises; and a window of water everywhere is handed in, so that
// a part that asks to look is answered. Everything a part is must be put back for this to hold.
function playsOnAsItDid(level, kinds_ = kinds) {
  const g = createGame(level, kinds_);
  const rnd = levelModule.mulberry32(11);
  const spots = g.parts.filter((p) => Number.isFinite(p.x) && Number.isFinite(p.y)).map((p) => (p.x < W ? { x: p.x * TILE, y: p.y * TILE - T.playerH } : { x: p.x - T.playerW / 2, y: p.y - T.playerH }));
  const script = Array.from({ length: 900 }, (_, i) => {
    const d = rnd();
    const sensors = new Float32Array(PROBES * 4);
    for (let k = 3; k < PROBES; k++) sensors.set([rnd() * 900, (rnd() - 0.5) * 9000, rnd() * 30000], k * 4);
    return { input: { left: d < 0.3, right: d > 0.6, jet: rnd() < 0.5, down: rnd() < 0.05 }, sensors, at: i % 90 === 0 && spots.length ? spots[Math.floor(rnd() * spots.length)] : null };
  });
  const cells = new Uint8Array(GW * GH).fill(T.rest * 2);
  const seen = new Float32Array(PROBES * 4);
  let stamp = 0;
  const play = (from, to) => {
    const trace = [];
    for (let i = from; i < to; i++) {
      const { input, sensors, at } = script[i];
      if (at) Object.assign(g.player, at, { vx: 0, vy: 0 });
      // Read where the boxes are now, as the liquid would have read them.
      step(g, input, sensors, probeRects(g, seen), dt, { x0: 0, y0: 0, w: GW, h: GH, cells, stamp: ++stamp });
      // The mask is summed now and then and at the end, which is enough to see it go astray.
      let sum = 0;
      if (i % 30 === 0 || i === to - 1) for (let k = 0; k < g.mask.length; k++) if (g.mask[k]) sum = (sum + g.mask[k] * (k + 1)) % 1000000007;
      // A typed array is summed, but for the level's own mask, which parts share and never write.
      const summed = (k, v) => (v === level.base ? 'the level' : ArrayBuffer.isView(v) ? Array.prototype.reduce.call(v, (a, b, j) => (a * 7 + b * (j + 1)) % 1e9, 0) : v);
      trace.push(JSON.stringify([g.player, g.events, sum, g.parts, g.kit, g.pack, g.tally], summed));
    }
    return trace;
  };
  play(0, 300);
  const s = snapshot(g);
  const mask = g.mask.slice();
  const first = play(300, 900);
  restore(g, s);
  const same = g.mask.every((v, k) => v === mask[k]);
  stamp = 300;
  const second = play(300, 900);
  restore(g, s);
  stamp = 300;
  const third = play(300, 900);
  const at = second.findIndex((t, i) => t !== first[i]);
  const again = third.findIndex((t, i) => t !== first[i]);
  return { same, at, again, events: first.filter((t) => !t.includes('"events":[]')).length, changed: new Set(first).size };
}
{
  const icy = (await import('./kinds/ice/scenes.mjs')).default;
  const routing = (await import('./kinds/routing/level.js')).default;
  const gauge = (await import('./kinds/ice/gauge.mjs')).default;
  const { LABS } = await import('./kinds/water.js');
  const levels = [['level one', real], ['the ice scenes', { id: icy.id, ...icy.build() }], ['the routing level', { id: routing.id, ...routing.build() }], ...LABS.map((l) => [`the ${l.id}`, { id: l.id, ...l.build() }])];
  for (const [name, level] of levels) {
    const r = playsOnAsItDid(level, { ...kinds, gauge });
    check(`${name}, put back as it was, plays on exactly as it did, and again`, r.same && r.at < 0 && r.again < 0, `the mask ${r.same ? 'as it was' : 'not as it was'}; first step to differ ${r.at}, then ${r.again}; ${r.changed} states in 600 steps`);
  }
}
{
  // Two trials from one place that each melt two cells of a field, different cells, leave it with
  // the same stamp. A place kept after the first, put back after the second, must have the first's
  // cells in the mask: the stamp alone cannot say so, and the field is stamped again whatever it says.
  const rime = {
    create: (def) => ({ ...def, f: { x: def.x, y: def.y, w: def.w, h: def.h, cells: new Uint8Array(def.w * def.h).fill(ICE | SOLID_WATER | SOLID_PLAYER), stamp: 0 }, melt: [] }),
    field: (p) => p.f,
    step(p) {
      const k = p.melt.shift();
      if (k === undefined) return;
      p.f.cells[k] = 0;
      p.f.stamp++;
    },
  };
  const g = createGame(room([{ kind: 'rime', id: 'rime', x: 40, y: 200, w: 8, h: 1 }]), { ...kinds, rime });
  stepped(g, 2);
  const a = snapshot(g);
  g.byId.rime.melt = [0, 1];
  stepped(g, 3);
  const b = snapshot(g);
  const mask = g.mask.slice();
  restore(g, a);
  g.byId.rime.melt = [5, 6];
  stepped(g, 3);
  const second = g.byId.rime.f.stamp === b.parts[0].f.stamp;
  restore(g, b);
  const same = g.mask.every((v, k) => v === mask[k]);
  check('a place put back after another trial that left its field with the same stamp has its own cells in the mask', second && same && !(g.mask[200 * GW + 40] & ICE) && g.mask[200 * GW + 45] & ICE, `stamps ${b.parts[0].f.stamp} both; the mask ${same ? 'as it was' : 'not as it was'}`);
  check('and the count of ice follows it', (() => {
    let n = -1;
    const counter = { step: (p, ctx) => (n = ctx.ice([0, 0, GW, GH])) };
    const h = createGame(room([{ kind: 'rime', id: 'rime', x: 40, y: 200, w: 8, h: 1 }, { kind: 'counter', id: 'c' }]), { ...kinds, rime, counter });
    stepped(h, 2);
    const s = snapshot(h);
    h.byId.rime.melt = [0, 1, 2];
    stepped(h, 5);
    const melted = n;
    restore(h, s);
    stepped(h, 1);
    return melted === 5 && n === 8;
  })());
}
{
  // A deep shaft beside the start with a lift at its foot, wired from a lever on the other side of
  // the start: thrown on, the lift carries a player up out of the shaft; off, as it starts, nothing
  // does, and a player who drops in is stuck. A search that let a lever thrown in one trial flight
  // stay thrown in the next said there was nowhere to be stuck here.
  const { tiles, fill } = sheet();
  fill(0, 0, W - 1, 1, ROCK);
  fill(0, 40, W - 1, H - 1, ROCK);
  fill(0, 0, 1, H - 1, ROCK);
  fill(40, 0, W - 1, H - 1, ROCK);
  fill(24, 40, 29, 55, EMPTY);
  const level = {
    id: 'shaft',
    tiles,
    base: maskOf(tiles),
    start: { x: 14 * TILE, y: 40 * TILE - T.playerH },
    parts: [
      { kind: 'lever', id: 'lever', x: 4, y: 38 },
      { kind: 'lift', id: 'lift', from: 'lever', x: 24, y: 56, w: 6, travel: 16 * TILE },
    ],
  };
  const f = explore(level, { worked: [], reach: ['lever'], not: [] });
  const below = f.stuck.filter((p) => p.y + T.playerH === 56 * TILE && p.x >= 24 * TILE && p.x < 30 * TILE);
  check('a shaft that only a lever thrown elsewhere lets the player out of is found to be somewhere to be stuck', below.length > 0 && below.length === f.stuck.length && f.lost.every((l) => l.lost.join() === 'lever'), `${f.stuck.length} places stuck, ${below.length} at the foot of the shaft, of ${f.rests}`);
  const thrown = explore(level, { worked: ['lever'], reach: [], not: [] });
  check('and with the lever thrown, the lift carries the player out and nowhere is stuck', thrown.stuck.length === 0 && thrown.rested.some((p) => p.y + T.playerH === 56 * TILE), `${thrown.rests} resting places`);
}

console.log('-- what was kept while the game had a freeze tool still reads');
{
  // Four controls, in four places, and what each of the player's records looked like before: read
  // back as if anyone had written it, and none of them thrown away for naming a control that is gone.
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  check('there are five controls: left, right, jet, down and place, the placing control the last', same(KEPT_CONTROLS, ['left', 'right', 'jet', 'down', 'place']) && same(CONTROLS, KEPT_CONTROLS), KEPT_CONTROLS.join());
  const four = { left: ['KeyJ'], right: ['KeyL'], jet: ['KeyI', 'Space'], down: ['KeyK'] };
  const mine = { ...four, place: ['KeyU'] };
  check('a map of the five controls is kept as it is', same(cleanKeys(mine), mine) && same(cleanSettings({ v: 1, keys: mine }).keys, mine));
  const gone = cleanSettings({ v: 1, motion: 'less', picture: 'high', keys: { ...four, freeze: ['KeyX', 'ShiftLeft'] } });
  check('a settings record kept with a freeze key keeps every other key and choice, and the placing control has the keys the freeze gave up', same(gone.keys, { ...four, place: ['KeyX', 'ShiftLeft'] }) && gone.motion === 'less' && gone.picture === 'high', JSON.stringify(gone.keys));
  const before = cleanSettings({ v: 1, keys: four });
  check('and one kept before the placing control, with the four, keeps them and is given whichever of its keys are free', same(before.keys, { ...four, place: ['KeyX', 'ShiftLeft'] }), JSON.stringify(before.keys));
  const taken = cleanSettings({ v: 1, keys: { left: ['KeyJ'], right: ['KeyL'], jet: ['KeyX', 'Space'], down: ['KeyK'] } });
  check('with one of them kept by another control, it is given the other', same(taken.keys?.place, ['ShiftLeft']) && same(taken.keys?.jet, ['KeyX', 'Space']), JSON.stringify(taken.keys));
  check('with both of its keys kept by others, the four are no map', cleanKeys({ left: ['KeyX'], right: ['ShiftLeft'], jet: ['KeyI'], down: ['KeyK'] }) === null);
  const ancient = cleanSettings({ v: 1, keys: { left: ['KeyJ'], right: ['KeyL'], jet: ['KeyI'], freeze: ['KeyX'] } });
  check('and one kept before the down burn, which had the freeze and no down, keeps its three and is given down and the placing control', same(ancient.keys, { left: ['KeyJ'], right: ['KeyL'], jet: ['KeyI'], down: ['ArrowDown', 'KeyS'], place: ['KeyX', 'ShiftLeft'] }), JSON.stringify(ancient.keys));
  check('the three of that age with no freeze are given both the same', same(cleanKeys({ left: ['KeyJ'], right: ['KeyL'], jet: ['KeyI'] }), { left: ['KeyJ'], right: ['KeyL'], jet: ['KeyI'], down: ['ArrowDown', 'KeyS'], place: ['KeyX', 'ShiftLeft'] }));
  check('a map that lacks the down burn and has the placing control is no map, and one that lacks a control of the first three is none', cleanKeys({ left: ['KeyJ'], right: ['KeyL'], jet: ['KeyI'], place: ['KeyU'] }) === null && cleanKeys({ right: ['KeyL'], jet: ['KeyI'], down: ['KeyK'], place: ['KeyU'] }) === null);
  check('an unknown control that is not the freeze still refuses the whole map', cleanKeys({ ...mine, fly: ['KeyF'] }) === null && cleanKeys({ ...mine, freeze: ['KeyX'], fly: ['KeyF'] }) === null);
  const store = (record) => ({ getItem: () => JSON.stringify(record), setItem() {} });
  const old = store({ v: 2, levels: { one: { time: 61.5, gems: 3 } }, found: ['frost', 'twin', 'magnet'] });
  check('a save that lists the frost gift loads, with its runs and the other gifts', loadSave('one', old).best.time === 61.5 && loadFound(old).includes('twin') && loadFound(old).includes('magnet'), loadFound(old).join());
  const leaves = listKnobs({ rules: ruleKnobs(), game: T });
  const heat = leaves.find((l) => l.id === 'rules.heat.near');
  const record = JSON.stringify({ v: 1, set: { 'rules.freeze.charges': 2, 'rules.freeze.lasts': 30, 'rules.heat.near': heat.file + 1 } });
  const got = readSaved(record, leaves);
  check('a panel record kept with the freeze knobs opens the panel, keeping the knobs that are there and dropping the rest', got.kept.size === 1 && got.kept.get('rules.heat.near') === heat.file + 1 && got.dropped === 2, `${got.kept.size} kept, ${got.dropped} dropped`);
}

console.log("-- a level's size is the level's own");
{
  // The six constants of src/levels/grid.js are the size a level has when it says nothing. No other
  // file under src/ imports one, statically, dynamically or through a namespace: what a file needs
  // of the size it takes from the level or the game it is handed. Comments are left out.
  const SIX = ['W', 'H', 'PX_W', 'PX_H', 'GW', 'GH'];
  const src = new URL('../src/', import.meta.url);
  const found = [];
  for (const f of readdirSync(src, { recursive: true }).filter((f) => f.endsWith('.js') && f !== 'levels/grid.js').sort()) {
    const text = readFileSync(new URL(f, src), 'utf8')
      .replace(/\/\*[\s\S]*?\*\//g, (c) => c.replace(/[^\n]/g, ' '))
      .split('\n')
      .map((l) => l.replace(/(^|\s)\/\/.*$/, ''))
      .join('\n');
    const names = (list) => list.split(',').map((n) => n.trim().split(/\s+as\s+/)[0]).filter((n) => SIX.includes(n));
    const said = [];
    for (const m of text.matchAll(/import\s*\{([^}]*)\}\s*from\s*'([^']*)'/g)) if (/(^|\/)(level|grid)\.js$/.test(m[2])) said.push(...names(m[1]));
    for (const m of text.matchAll(/import\s*\*\s*as\s+\w+\s+from\s*'([^']*)'/g)) if (/(^|\/)(level|grid)\.js$/.test(m[1])) said.push(`* from ${m[1]}`);
    for (const m of text.matchAll(/\{([^}]*)\}\s*=\s*await\s+import\(\s*'([^']*)'/g)) if (/(^|\/)(level|grid)\.js$/.test(m[2])) said.push(...names(m[1]));
    for (const m of text.matchAll(/import\(\s*'([^']*(?:level|grid)\.js)'\s*\)\s*\.then\(\s*\(?\s*\{([^}]*)\}/g)) said.push(...names(m[2]));
    if (said.length) found.push(`src/${f}: ${said.join(', ')}`);
  }
  check("no file under src/ but src/levels/grid.js takes one of the six size constants", !found.length, found.length ? `${found.length} files: ${found.join('; ')}` : 'none');
  // What is kept of a run (the save, the ghost, the recording) is held to the size of the level it belongs to, which each is handed
  // by its caller as `sizes`, a function from a level's id: none of the three imports the registry, or `src/level.js`, which brings
  // it in. Only the grid (`src/levels/grid.js`) may be named. The wiring in `src/main.js` is the one place that hands the registry in.
  const keeping = [];
  for (const f of ['save.js', 'record.js', 'ghost.js']) {
    const text = readFileSync(new URL(f, src), 'utf8').replace(/\/\*[\s\S]*?\*\//g, (c) => c.replace(/[^\n]/g, ' ')).split('\n').map((l) => l.replace(/(^|\s)\/\/.*$/, '')).join('\n');
    const named = [...text.matchAll(/(?:from\s*|import\(\s*)'([^']*)'/g)].map((m) => m[1]).filter((m) => (/(^|\/)levels\//.test(m) && !/(^|\/)grid\.js$/.test(m)) || /(^|\/)level\.js$/.test(m));
    if (named.length) keeping.push(`src/${f}: ${named.join(', ')}`);
  }
  check('the save, the ghost and the recording import nothing of the registry: only the grid, and a size handed in', !keeping.length, keeping.join('; ') || 'none');
  // A level says its size, and `checkLevel` refuses one whose tiles or mask are not that long, by name.
  const asked = { id: 'long', name: 'Long', build: () => ({ ...levelById('one').build(), size: sizeOf(100, 64) }) };
  const said = checkLevel(asked);
  check('a level whose tiles and mask are not as long as its size says is refused by name', said.length === 2 && said.every((w) => w.startsWith('level "long"')) && /tiles/.test(said[0]) && /mask/.test(said[1]), said.join(' | '));
  // The tall levels say 64 by 180 (level six is the first); every other is the size a level has when it says nothing.
  const TALL_LEVELS = ['six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'seventeen', 'cascade', 'downpour', 'twinfall', 'sluicegate', 'flapper', 'thaw', 'catapult', 'deadweight', 'balance', 'waterworks'];
  check('and every level there is says its size: 180 by 64, the size a level has when it says nothing, or 64 by 180 for a tall one', EVERY.every((l) => JSON.stringify(l.build().size) === JSON.stringify(TALL_LEVELS.includes(l.id) ? sizeOf(64, 180) : sizeOf())), EVERY.map((l) => `${l.id} ${l.build().size?.w} by ${l.build().size?.h}`).join(', '));
}

console.log('-- the liquids: a tag says a source and a liquid, a source names its own, and a reading has five numbers');
{
  const { LIQUIDS, tagOf, sourceOf: sourceOfTag, liquidOf, TAG_SPAN } = levelModule;
  const every = [];
  for (let source = 0; source < 16; source++) for (const liquid of Object.values(LIQUIDS)) every.push([source, liquid]);
  check(
    'a tag is its source and liquid and gives them both back, alive or waiting, and a particle gone is neither',
    every.every(([s, l]) => sourceOfTag(tagOf(s, l)) === s && liquidOf(tagOf(s, l)) === l && sourceOfTag(-tagOf(s, l)) === s && liquidOf(-tagOf(s, l)) === l) && sourceOfTag(0) === -1 && liquidOf(0) === -1,
    `${every.length} tags`,
  );
  check('water\'s tag is what it was: its source plus one', every.filter(([, l]) => l === LIQUIDS.water).every(([s, l]) => tagOf(s, l) === s + 1) && TAG_SPAN >= 16 && Object.keys(LIQUIDS).join() === 'water,yellow,green');
  // The numbers themselves, written by hand: a mistake that goes both ways through `tagOf` and back is not seen by the round trip above.
  check(
    'and the tags are these numbers: yellow of the first source 33, green of it 65, green of the sixteenth 80, water of the fourth 4',
    tagOf(0, 1) === 33 && tagOf(0, 2) === 65 && tagOf(15, 2) === 80 && tagOf(3, 0) === 4 && sourceOfTag(-80) === 15 && liquidOf(-80) === 2 && sourceOfTag(33) === 0 && liquidOf(33) === 1 && TAG_SPAN === 32,
    [tagOf(0, 1), tagOf(0, 2), tagOf(15, 2), tagOf(3, 0), sourceOfTag(-80), liquidOf(-80)].join(),
  );
  // Level one's first tank says it pours yellow: its particles are tagged so, and no other's, and its entry in the table says so and no other's.
  const lv = { ...real, parts: real.parts.map((p, i) => (i === real.parts.findIndex((q) => levelModule.isSource(kinds[q.kind], q)) ? { ...p, liquid: 'yellow' } : p)) };
  const first = sources(lv)[0];
  const laid = seedParticles(lv, 1);
  const was = seedParticles(real, 1);
  let wrong = 0;
  for (let i = 0; i < laid.length / 6; i++) {
    const tag = laid[i * 6 + 5];
    const want = was[i * 6 + 5] === 1 ? tagOf(0, LIQUIDS.yellow) : was[i * 6 + 5];
    if (tag !== want) wrong++;
  }
  const table = returnTable(lv);
  check('a source that says yellow lays yellow particles and no other source does', first.liquid === LIQUIDS.yellow && wrong === 0 && laid.length === was.length && sources(lv).slice(1).every((s) => s.liquid === 0), `${wrong} wrong of ${was.length / 6}`);
  check('and its entry in the table says yellow, where water\'s entries say nothing, as they did', table[0].liquid === LIQUIDS.yellow && table.slice(1).every((e) => e === null || !('liquid' in e)), JSON.stringify(table.map((e) => e?.liquid ?? null)));
  const bad = checkLevel({ id: 'purple', name: 'Purple', build: () => ({ ...real, parts: real.parts.map((p, i) => (i === 0 ? { ...p, liquid: 'purple' } : p)) }) });
  check('a liquid that is not one of the three is refused by name', bad.length === 1 && bad[0].includes('"purple"') && bad[0].includes(real.parts[0].id), bad.join(' | '));
  const notSource = real.parts.findIndex((q) => !levelModule.isSource(kinds[q.kind], q));
  const odd = checkLevel({ id: 'odd', name: 'Odd', build: () => ({ ...real, parts: real.parts.map((p, i) => (i === notSource ? { ...p, liquid: 'yellow' } : p)) }) });
  check('and one said of a part that is no source is refused too', odd.length === 1 && odd[0].includes('not a source'), odd.join(' | '));
  check('a level with a yellow tank is whole', checkLevel({ id: 'lemon', name: 'Lemon', build: () => lv }).length === 0);
  // A reading is five numbers, the last two kept beside the others in a longer array of sensors, and nought when the array is not long enough.
  const seer = { probes: () => [[0, 0, 1, 1]], step(p, ctx) { p.saw = Array.from(ctx.readings[0]); } };
  const g = createGame(room([{ kind: 'seer', id: 'eye', x: 4, y: 4, w: 1, h: 1 }]), { ...kinds, seer });
  const slot = g.byId.eye.slot;
  const plain = nothing();
  plain.set([5, 6, 7, 8], slot * 4);
  step(g, {}, plain, nothing(), dt);
  const bare = g.byId.eye.saw.join();
  const long = new Float32Array(PROBES * 6);
  long.set([5, 6, 7, 8], slot * 4);
  long[TINT + slot * 2] = 3;
  long[TINT + slot * 2 + 1] = 2;
  step(g, {}, long, nothing(), dt);
  const full = g.byId.eye.saw.join();
  long[TINT + slot * 2] = 1;
  step(g, {}, long, nothing(), dt);
  check('a reading is [count, vx, vy, yellow, green], the last two nought for sensors that are four floats each, and live as the sensors change', bare === '5,6,7,0,0' && full === '5,6,7,3,2' && g.byId.eye.saw.join() === '5,6,7,1,2', `${bare}; ${full}; ${g.byId.eye.saw.join()}`);
  // A part changing its inlet says its liquid on the way to the liquid.
  const spigot = { source: true, lay: () => {}, step(p, ctx) { ctx.inlet({ x: 1, y: 2, w: 3, h: 4, vx: 0, vy: 0 }); } };
  const sg = createGame(room([{ kind: 'spigot', id: 'tap', x: 4, y: 4, w: 1, h: 1, liquid: 'yellow' }]), { ...kinds, spigot });
  const told = [];
  stepped(sg, 1);
  relay(sg, { look() {}, source: (i, e) => told.push([i, e.liquid]) });
  check('and a part that changes its inlet hands on the liquid it pours with it', JSON.stringify(told) === '[[0,1]]', JSON.stringify(told));
}

console.log(failed ? `\n${failed} failed` : '\nall rules hold');
process.exit(failed ? 1 : 0);
