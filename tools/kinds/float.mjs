// The float valve's own check, in Node, with made-up readings: a float says 1 or 0 by how full its box
// reads, with a gap between its two lines. `calls: 'fill'` (the default) is 1 from when the count falls
// under `low` until it passes `high`; `calls: 'drain'` is 1 from when it passes `high` until it falls under
// `low`. A count is smoothed, so a spike of one step turns nothing; a reading that comes late turns it
// late and no other way; a tank wired from it opens and shuts by it; it says its turns once each, with
// where and which way; it is kept and put back whole, and made again by a restart; `wants` counts one
// liquid only and the ice in its box counts for a float that wants nothing; a `wants` that is none of
// the three is refused by name; and the proof has it worked, full, with water to float in.
//
//   node tools/kinds/float.mjs
import '../steady.mjs';
import { createGame, step, snapshot, restore, listEvents, PROBES, TINT } from '../../src/game.js';
import { sheet, maskOf, TILE, W, H, ROCK, EMPTY } from '../../src/level.js';
import { T } from '../../src/tuning.js';
import * as KINDS from '../../src/parts/index.js';
import { FLOAT, capacity } from '../../src/parts/float.js';

let failed = 0;
const check = (name, ok, detail = '') => {
  if (!ok) failed++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail ? '   (' + detail + ')' : ''}`);
};

// A room with a float in it, and a tank over it wired from the float; whatever else the float's entry
// says is beside its place, `ice` lays a block of ice over the lower half of its box.
function room(extra = {}, ice = false) {
  const { tiles, fill, tank } = sheet();
  fill(0, 0, W - 1, H - 1, ROCK);
  fill(2, 2, W - 3, 50, EMPTY);
  const t = tank(20, 4, 30, 12, 24, 25);
  const parts = [
    { kind: 'float', id: 'float', x: 20, y: 30, w: 8, h: 12, ...extra },
    { kind: 'tank', id: 'tank', from: 'float', ...t },
  ];
  if (ice) parts.push({ kind: 'ice', id: 'ice', x: 20, y: 36, w: 8, h: 6 });
  return { id: 'floatroom', tiles, base: maskOf(tiles), start: { x: 60 * TILE, y: 51 * TILE - T.playerH }, parts, stages: [], medals: [], splits: [] };
}

// A game of it, stepped with the box reading what `at(step)` says as a share of what the box holds at rest,
// the first `late` steps reading nothing (a reading is steps old); every event kept. `run(n, share)` steps
// that many steps reading that share. `yellow` and `green` are shares of the count.
function play(level, { late = 0, yellow = 0, green = 0 } = {}) {
  const g = createGame(level);
  const sensors = new Float32Array(PROBES * 6);
  const seen = new Float32Array(PROBES * 4);
  const f = g.byId.float;
  const said = [];
  const queue = [];
  let n = 0;
  const one = (share) => {
    queue.push(share);
    const now = queue.length > late ? queue.shift() : 0;
    const count = now * capacity(f);
    sensors.set([count, 0, 0], f.slot * 4);
    sensors.set([count * yellow, count * green], TINT + f.slot * 2);
    step(g, {}, sensors, seen, T.step);
    n++;
    for (const e of g.events) said.push({ ...e, n });
  };
  return {
    g,
    f,
    tank: g.byId.tank,
    said,
    one,
    run: (steps, share) => {
      for (let i = 0; i < steps; i++) one(share);
    },
    // Settled: a second at that share.
    to: (share) => {
      for (let i = 0; i < 60; i++) one(share);
      return f.out;
    },
    turns: () => said.filter((e) => e.type === 'floatTurned'),
    steps: () => n,
  };
}

console.log('-- calls fill: 1 from under low until over high');
{
  const s = play(room());
  const { f, tank } = s;
  check('it says nothing until it has been stepped, and starts calling (an empty basin is under low)', f.out === 1 && f.calling && f.calls === 'fill' && f.high === FLOAT.high && f.low === FLOAT.low);
  const path = [0, 0.5, 0.78, 0.85, 0.5, 0.3, 0.2, 0.5, 0.95, 0.5];
  const want = [1, 1, 1, 0, 0, 0, 1, 1, 0, 0];
  const got = path.map((share) => s.to(share));
  check('rising it calls until it passes high, falling it stays off until it is under low, and between the lines it keeps what it had', JSON.stringify(got) === JSON.stringify(want), `shares ${path.join(' ')} gave ${got.join(' ')}`);
  check("the tank wired from it is open exactly while it calls (the tank's own signal)", (s.to(0.9), !tank.open) && (s.to(0.1), tank.open));
  const turned = s.turns();
  check('and each turn is said once, with its way: 1 for calling, 0 for not', turned.map((e) => e.calling).join('') === '0101' && turned.every((e) => e.id === 'float' && Number.isFinite(e.x) && Number.isFinite(e.y)), turned.map((e) => e.calling).join(''));
  check('a turn is said where the float is: its middle across, at its line', Math.abs(turned[0].x - 24 * TILE) < 1 && Math.abs(turned[0].y - (30 + 12 - FLOAT.high * 12) * TILE) < 1, `${turned[0].x}, ${turned[0].y}`);
}
console.log("-- calls: 'drain': 1 from over high until under low");
{
  const s = play(room({ calls: 'drain' }));
  const { f } = s;
  check('it starts not calling', f.out === 0 && !f.calling);
  const path = [0, 0.5, 0.78, 0.85, 0.5, 0.3, 0.2, 0.5, 0.95, 0.5];
  const want = [0, 0, 0, 1, 1, 1, 0, 0, 1, 1];
  const got = path.map((share) => s.to(share));
  check('rising it stays off until it passes high, falling it calls until it is under low', JSON.stringify(got) === JSON.stringify(want), `shares ${path.join(' ')} gave ${got.join(' ')}`);
  check('and says each turn once', s.turns().map((e) => e.calling).join('') === '101', s.turns().map((e) => e.calling).join(''));
  const own = play(room({ calls: 'drain', high: 0.6, low: 0.4 }));
  const mine = [0.5, 0.7, 0.5, 0.3].map((share) => own.to(share));
  check('and says its own lines when the entry does', JSON.stringify(mine) === '[0,1,1,0]', mine.join(' '));
}
console.log('-- the count is smoothed, and a reading comes late');
{
  const s = play(room());
  s.to(0.5);
  s.one(3);
  s.run(30, 0.5);
  check('a spike of one step, however big, turns nothing', s.turns().length === 0 && s.f.out === 1, `count ${(s.f.level).toFixed(2)} of its box`);
  const slow = play(room());
  slow.to(0.5);
  let steps = 0;
  while (slow.f.out === 1 && steps < 600) (slow.one(0.95), steps++);
  check('a steady reading over high turns it within a few tenths of a second, not at once', steps > 4 && steps < 40, `${steps} steps (${(steps * T.step).toFixed(2)} s)`);
  const base = play(room());
  const lag = play(room(), { late: 12 });
  const a = (base.to(0.5), base.run(0, 0), (() => { let n = 0; while (base.f.out === 1 && n < 600) (base.one(0.95), n++); return n; })());
  const b = (lag.to(0.5), (() => { let n = 0; while (lag.f.out === 1 && n < 600) (lag.one(0.95), n++); return n; })());
  check('a reading 12 steps old turns it 12 steps later and no other way', b - a === 12 || (b - a >= 11 && b - a <= 13), `${a} steps on time, ${b} steps 12 late`);
}
console.log('-- kept and put back, and made again');
{
  const s = play(room());
  s.to(0.9);
  const kept = snapshot(s.g);
  const was = { out: s.f.out, count: s.f.count, calling: s.f.calling };
  s.to(0.1);
  check('the float turned on after that', s.f.out === 1);
  restore(s.g, kept);
  check('put back, it is as it was, count and latch', s.f.out === was.out && s.f.count === was.count && s.f.calling === was.calling, `out ${s.f.out}, count ${s.f.count.toFixed(1)}`);
  // And it goes on the same way from there as a copy that was never put away.
  const again = play(room());
  again.to(0.9);
  const ahead = [0.5, 0.1, 0.5, 0.9].map((share) => again.to(share));
  const back = [0.5, 0.1, 0.5, 0.9].map((share) => s.to(share));
  check('and goes on as it did the first time', JSON.stringify(ahead) === JSON.stringify(back), `${ahead} and ${back}`);
  const fresh = play(room());
  check('a restart is the game made again: the float is as new', fresh.f.count === 0 && fresh.f.out === 1 && fresh.f.calling && fresh.turns().length === 0);
}
console.log('-- wants, ice and refusal');
{
  const n = 0.95;
  const g = (extra, mix) => play(room(extra), mix).to(n);
  check('a float that wants green is not filled to its line by water, and is by as much green', g({ wants: 'green' }, {}) === 1 && g({ wants: 'green' }, { green: 1 }) === 0);
  check('nor by yellow', g({ wants: 'green' }, { yellow: 1 }) === 1);
  check('one that wants yellow is shut by yellow and by no other', g({ wants: 'yellow' }, { yellow: 1 }) === 0 && g({ wants: 'yellow' }, { green: 1 }) === 1 && g({ wants: 'yellow' }, {}) === 1);
  check('one that wants water is shut by water that is neither, and not by green', g({ wants: 'water' }, {}) === 0 && g({ wants: 'water' }, { green: 1 }) === 1);
  // Ice over the lower half of a float's box is half a box of water, for a float that wants nothing.
  const iced = play(room({}, true));
  iced.run(60, 0);
  const lvl = iced.f.level;
  check('the ice in its box counts for a float that wants nothing: half full of it, over its low line', lvl > 0.3 && lvl < 0.6 && iced.f.out === 1, `${lvl.toFixed(2)} full of ice alone`);
  const none = play(room({ wants: 'green' }, true));
  none.run(60, 0);
  check('and for none that wants a liquid', none.f.level === 0);
  let said = '';
  try {
    createGame(room({ wants: 'purple' }));
  } catch (e) {
    said = e.message;
  }
  check('a float that wants a liquid there is not is refused, by its name', said.includes('float') && said.includes('"float"') && said.includes('purple'), said || 'not refused');
}
console.log('-- what the proof and the tools are told');
{
  const lv = room();
  const g = createGame(lv);
  const w = KINDS.float.work(g.byId.float);
  check('worked, it is full, reads full, and leaves still water standing in its box to the player', w.readings[0][0] === capacity(g.byId.float) && w.water.x0 === 20 * TILE && w.water.x1 === 28 * TILE && w.water.surface === 30 * TILE && w.water.bed === 42 * TILE);
  const d = createGame(room({ calls: 'drain' }));
  KINDS.float.work(d.byId.float);
  check("and a tide's float, worked, is calling", d.byId.float.out === 1);
  check('it has an event with a shape, which the hearing and the sparks are held to', Object.hasOwn(KINDS.float.events, 'floatTurned') && listEvents().some((e) => /floatTurned/.test(JSON.stringify(e))));
  const f = { ...g.byId.float };
  KINDS.float.sample.move(f, 1);
  check("a made-up one 'moved' all the way is full and shut", f.out === 0 && f.level === 1);
  check('it costs one sensor', KINDS.float.probes(g.byId.float).length === 1);
}

console.log(failed ? `\n${failed} failed` : '\nthe float holds');
process.exit(failed ? 1 : 0);
