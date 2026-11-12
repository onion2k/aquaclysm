// Checks the rules for gems and sprouts, with no page and no GPU: the game is stepped in Node
// with made-up sensor readings, the way tools/reach.mjs steps it. A gem is taken once, by
// touch, and says so once; a sprout flowers only after enough water, once; and the level's
// own gems and sprouts are somewhere a player and a sensor can get at.
//
//   node tools/rules.mjs
import { buildLevel, TILE, CELL, W, H, GW, GH, EMPTY, GRATE } from '../src/level.js';
import { createGame, step, probeRects, PROBE, PROBES } from '../src/game.js';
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
  check('about a dozen gems, each in open air', real.gems.length >= 10 && real.gems.length <= 14 && real.gems.every(open), `${real.gems.length} gems`);
  const fresh = createGame(real);
  step(fresh, {}, new Float32Array(PROBES * 4), new Float32Array(PROBES * 4), dt);
  check('nothing is picked up or flowered by standing at the start', fresh.gems.got === 0 && fresh.blooms.got === 0);
  check('the level has a valve for every plug', real.valves.length === real.plugs.length, `${real.valves.length} valves, ${real.plugs.length} plugs`);
}

console.log(failed ? `\n${failed} failed` : '\nall rules hold');
process.exit(failed ? 1 : 0);
