// Holding the jet is the best way up: the jetpack's own check, in Node, with no liquid. Letting go
// of the jet while climbing cuts the climb to `T.letGo` of the pack's full climbing speed
// (src/game.js), so that no way of tapping the jet lifts the player higher than holding it. This
// holds it for the plain pack and for every pack the kit's gifts can make, each read from the kit
// and never named here: that a held burn from standing rises what it did before the cut, and that
// no tapping rises higher, searched three ways (feathered under every share of full speed, tapped
// regularly at every pair of on and off lengths, and a seeded hill-climb over runs of on and off).
// And that what never met the cut is as it was: a fall caught by the jet, and tapping to hover.
// And that mixing the down burn into a climb, searched two ways as well, rises no higher.
//
//   node tools/jet.mjs                 the check
//   node tools/jet.mjs --letgo 0.6     the same with T.letGo set to this, to see where it breaks
import './steady.mjs';
import { sheet, maskOf, TILE, W, H, ROCK, mulberry32 } from '../src/level.js';
import { createGame, step, PROBES, PACK } from '../src/game.js';
import * as KINDS from '../src/parts/index.js';
import { T } from '../src/tuning.js';

let failed = 0;
const check = (name, ok, detail = '') => {
  if (!ok) failed++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail ? '   (' + detail + ')' : ''}`);
};
const at = process.argv.indexOf('--letgo');
if (at > 0) T.letGo = Number(process.argv[at + 1]);
const LETGO = T.letGo;
const dt = T.step;
const sensors = new Float32Array(PROBES * 4);
const seen = new Float32Array(PROBES * 4);

// What a held burn from standing rose before the cut, to a tenth: the plain pack first, then each
// other pack in the order the kit's gifts make them. The cut must leave these alone.
const WAS = [85.1, 158.4];

// A tall empty room, the player standing on its floor.
const FLOOR = 56 * TILE;
const ROOM = (() => {
  const { tiles, fill } = sheet();
  fill(0, 0, W - 1, 1, ROCK);
  fill(0, 56, W - 1, H - 1, ROCK);
  fill(0, 0, 1, H - 1, ROCK);
  fill(W - 2, 0, W - 1, H - 1, ROCK);
  return { id: 'jet', tiles, base: maskOf(tiles), start: { x: 20 * TILE, y: FLOOR - T.playerH }, parts: [] };
})();

// Every pack a gift can make: each set of the kit's gifts, given to a pack by the kit's own rule
// (the kind that lends `gifts` to the panel), and the packs that come out the same counted once.
function packs() {
  const giver = Object.values(KINDS).find((k) => k?.knobs?.gifts);
  const gifts = Object.keys(giver.knobs.gifts);
  const out = new Map();
  for (let m = 0; m < 1 << gifts.length; m++) {
    const kit = new Set(gifts.filter((_, i) => m & (1 << i)));
    const pack = { ...PACK };
    giver.begin({ kit, pack, parts: [] });
    const key = JSON.stringify(pack);
    if (!out.has(key)) out.set(key, { name: kit.size ? [...kit].join('+') : 'plain', pack });
  }
  return [...out.values()];
}

// A flight: the game made afresh with this pack, the player standing (or put in mid-air at `from`
// pixels over the floor, still), then stepped with the jet as `jet(player, i)` says, until they
// land again or `steps` pass. Says how high they rose over where they began, how low they sank
// under it, and how many steps they were up.
function fly(pack, jet, { from = 0, steps = 900, settle = 10, until = null } = {}) {
  const g = createGame(ROOM);
  Object.assign(g.pack, pack);
  for (let i = 0; i < settle; i++) step(g, {}, sensors, seen, dt);
  const p = g.player;
  if (from) Object.assign(p, { y: FLOOR - T.playerH - from, vx: 0, vy: 0, onGround: false });
  const y0 = p.y;
  let top = y0;
  let low = y0;
  let up = 0;
  let lets = 0;
  let i = 0;
  for (; i < steps; i++) {
    // A press is the jet held or not, or { jet, down } where the down burn may be mixed in.
    const press = jet(p, i);
    const input = press && typeof press === 'object' ? { jet: !!press.jet, down: !!press.down } : { jet: !!press };
    if (p.thrusting && !input.jet && p.fuel > 0 && !p.onGround) lets++;
    step(g, input, sensors, seen, dt);
    top = Math.min(top, p.y);
    low = Math.max(low, p.y);
    if (!p.onGround) up = i + 1;
    if (until?.(p, y0)) break;
    if (p.onGround && i > 2) break;
  }
  return { rise: y0 - top, sink: low - y0, up: i, lets };
}

// The jet pressed for the frames a list of runs says: on for the first, off for the next, and so
// on; let go once the list is done.
const runs = (list) => {
  const on = [];
  list.forEach((n, k) => {
    for (let j = 0; j < n; j++) on.push(k % 2 === 0);
  });
  return (_, i) => on[i] ?? false;
};

const held = (pack) => fly(pack, () => true).rise;

// The best a hand could tap, searched three ways, each way's best kept apart with how it was
// flown. A flight that never let go of the jet in the air with fuel in the tank is a held one,
// and is not counted. Every flight's presses are written down, as runs of on and off, so the
// best of the first two ways start the hill-climb as well as random ones.
function tapped(pack) {
  const full = T.maxRise * pack.maxRise;
  const ways = { feathered: { rise: -Infinity }, regular: { rise: -Infinity }, climbed: { rise: -Infinity } };
  let flights = 0;
  const take = (way, jet, how) => {
    const pressed = [];
    const f = fly(pack, (p, i) => {
      const on = !!jet(p, i);
      pressed.push(on);
      return on;
    });
    flights++;
    if (f.lets > 0 && f.rise > ways[way].rise) ways[way] = { rise: f.rise, how, list: asRuns(pressed) };
  };
  // (a) Feathered: the jet held while the rise is under a share of full speed, let go over it;
  // every share from 0.1 to 1 by twentieths, and just under the cut and just over it.
  const shares = [];
  for (let s = 2; s <= 20; s++) shares.push(s / 20);
  shares.push(LETGO - 0.001, LETGO - 0.01, LETGO + 0.001);
  for (const s of shares) take('feathered', (p) => -p.vy < s * full, `held while under ${s.toFixed(3)} of full speed`);
  // And feathered by what the next step will make it: let go before the step that would carry
  // the rise over the share, so the cut is never met when the share is under it.
  const gain = (T.thrust * pack.thrust - T.gravity) * dt;
  for (const s of shares) take('feathered', (p) => -p.vy + gain <= s * full, `kept under ${s.toFixed(3)} of full speed`);
  // (b) Tapped regularly, on for `a` frames and off for `b`, from standing and once full speed
  // is reached with the jet held.
  for (let a = 1; a <= 20; a++)
    for (let b = 1; b <= 20; b++) {
      take('regular', (_, i) => i % (a + b) < a, `${a} on, ${b} off, from standing`);
      let from = -1;
      const jet = (p, i) => {
        if (from < 0) {
          if (-p.vy < full - 1e-9) return true;
          from = i;
        }
        return (i - from) % (a + b) < a;
      };
      take('regular', jet, `${a} on, ${b} off, once at full speed`);
    }
  // (c) A seeded hill-climb over runs of on and off: from the best of (a) and (b) and from random
  // starts, a run lengthened, shortened, split or three joined, kept when it rises no lower.
  const rnd = mulberry32(0x1e7);
  const pick = (n) => Math.floor(rnd() * n);
  // A list scores its height if it lets go in the air, and nothing if it is a held burn.
  const height = (list) => {
    const f = fly(pack, runs(list), { steps: 400 });
    flights++;
    return f.lets ? f.rise : -1;
  };
  const starts = [ways.feathered.list, ways.regular.list];
  for (let k = 0; k < 10; k++) starts.push(Array.from({ length: 2 + pick(16) }, () => 1 + pick(k % 2 ? 6 : 20)));
  for (let list of starts) {
    let h = height(list);
    for (let k = 0; k < 1000; k++) {
      const next = list.slice();
      const r = pick(next.length);
      const kind = pick(4);
      if (kind === 0) next[r] += 1 + pick(3);
      else if (kind === 1) next[r] = Math.max(1, next[r] - 1 - pick(3));
      else if (kind === 2 && next[r] > 2) {
        const cut = 1 + pick(next[r] - 2);
        next.splice(r, 1, cut, 1, next[r] - cut - 1);
      } else if (next.length > 3 && r + 2 < next.length) next.splice(r, 3, next[r] + next[r + 1] + next[r + 2]);
      const hn = height(next);
      if (hn >= h) [list, h] = [next, hn];
    }
    if (h > ways.climbed.rise) ways.climbed = { rise: h, how: `runs ${list.join(',')}` };
  }
  const best = Object.values(ways).reduce((a, b) => (b.rise > a.rise ? b : a));
  return { ways, best, flights };
}

// A list of presses as runs: on for the first, off for the next, and so on.
function asRuns(pressed) {
  const out = [];
  let on = true;
  let n = 0;
  for (const p of pressed) {
    if (p === on) n++;
    else {
      out.push(n);
      on = p;
      n = 1;
    }
  }
  out.push(n);
  return out;
}

// The best climb with the down burn mixed in, searched two ways: regular cycles of the jet, the
// burn and nothing, for every length of each up to twelve steps, from standing and once at full
// speed; and a seeded hill-climb over runs, each run the jet, the burn or nothing for so many
// steps, a run lengthened, shortened, split, its press changed, or three joined. A flight that
// never lets go of the jet in the air with fuel in the tank is a held one, and is not counted, as
// in the tapping; nor is one that never presses the burn, which the tapping has searched already.
const PRESS = [{}, { jet: true }, { down: true }];
const pressRuns = (list) => {
  const on = [];
  for (const [k, n] of list) for (let j = 0; j < n; j++) on.push(PRESS[k]);
  return (_, i) => on[i] ?? {};
};
function mixed(pack) {
  const full = T.maxRise * pack.maxRise;
  let best = { rise: -Infinity, how: 'none' };
  let flights = 0;
  const score = (jet, how) => {
    let burnt = false;
    const f = fly(pack, (p, i) => {
      const k = jet(p, i);
      burnt ||= !!k.down && !k.jet;
      return k;
    });
    flights++;
    const rise = f.lets && burnt ? f.rise : -1;
    if (rise > best.rise) best = { rise, how };
    return rise;
  };
  for (let a = 1; a <= 12; a++)
    for (let b = 1; b <= 12; b++)
      for (let c = 0; c <= 12; c += 3) {
        const cycle = (i) => (i % (a + b + c) < a ? PRESS[1] : i % (a + b + c) < a + b ? PRESS[2] : PRESS[0]);
        score((_, i) => cycle(i), `${a} jet, ${b} down, ${c} off, from standing`);
        let from = -1;
        score((p, i) => {
          if (from < 0) {
            if (-p.vy < full - 1e-9) return PRESS[1];
            from = i;
          }
          return cycle(i - from);
        }, `${a} jet, ${b} down, ${c} off, once at full speed`);
      }
  const rnd = mulberry32(0xd0e);
  const pick = (n) => Math.floor(rnd() * n);
  const starts = [];
  for (let k = 0; k < 8; k++) starts.push(Array.from({ length: 2 + pick(14) }, (_, j) => [j % 2 ? 1 + pick(2) : 1, 1 + pick(k % 2 ? 6 : 20)]));
  for (let list of starts) {
    const how = (l) => `runs ${l.map(([k, n]) => `${['off', 'jet', 'down'][k]} ${n}`).join(', ')}`;
    let h = score(pressRuns(list), how(list));
    for (let k = 0; k < 600; k++) {
      const next = list.map((r) => r.slice());
      const r = pick(next.length);
      const kind = pick(5);
      if (kind === 0) next[r][1] += 1 + pick(3);
      else if (kind === 1) next[r][1] = Math.max(1, next[r][1] - 1 - pick(3));
      else if (kind === 2 && next[r][1] > 2) {
        const cut = 1 + pick(next[r][1] - 2);
        next.splice(r, 1, [next[r][0], cut], [pick(3), 1], [next[r][0], next[r][1] - cut - 1]);
      } else if (kind === 3) next[r][0] = pick(3);
      else if (next.length > 3 && r + 2 < next.length) next.splice(r, 3, [next[r][0], next[r][1] + next[r + 1][1] + next[r + 2][1]]);
      const hn = score(pressRuns(next), how(next));
      if (hn >= h) [list, h] = [next, hn];
    }
  }
  return { best, flights };
}

const round = (x) => Math.round(x * 10) / 10;
const withLetGo = (v, fn) => {
  const was = T.letGo;
  T.letGo = v;
  try {
    return fn();
  } finally {
    T.letGo = was;
  }
};

console.log(`-- holding against the best tapping, for every pack a gift makes (letGo ${LETGO})`);
const all = packs();
check('the kit makes the plain pack and at least one other', all.length >= 2 && all[0].name === 'plain', all.map((p) => p.name).join(', '));
const table = [];
all.forEach(({ name, pack }, k) => {
  const h = held(pack);
  const before = withLetGo(1, () => held(pack));
  const t = tapped(pack);
  const { ways, best } = t;
  table.push(`${name.padEnd(8)} ${h.toFixed(1).padStart(6)} ${['feathered', 'regular', 'climbed'].map((w) => ways[w].rise.toFixed(1).padStart(10)).join('')}   best: ${best.how}`);
  check(`${name}: a held burn from standing rises what it did before the cut`, round(h) === round(before) && (k >= WAS.length || round(h) === WAS[k]), `${h.toFixed(2)}, ${before.toFixed(2)} uncut${k < WAS.length ? `, was ${WAS[k]}` : ''}`);
  check(`${name}: no way of tapping rises higher than holding`, best.rise < h, `held ${h.toFixed(2)}, tapped ${best.rise.toFixed(2)}: ${best.how}; ${t.flights} flights`);
});
console.log(`pack       held  feathered   regular   climbed\n${table.join('\n')}`);

console.log('-- the down burn mixed into a climb');
for (const { name, pack } of all) {
  const h = held(pack);
  const { best, flights } = mixed(pack);
  check(`${name}: no way of mixing the down burn into a climb rises higher than a held jet`, best.rise < h, `held ${h.toFixed(2)}, mixed ${best.rise.toFixed(2)}: ${best.how}; ${flights} flights`);
}

console.log('-- what never meets the cut is as it was');
for (const { name, pack } of all) {
  // A fall caught: falling from rest for so many frames, then the jet held until the fall stops,
  // then let go. How far under the press they sank, with the cut and with none (letGo 1).
  const caught = (n) => {
    let pressed = null;
    let stopped = false;
    return fly(
      pack,
      (p, i) => {
        if (i < n) return false;
        pressed ??= p.y;
        if (p.vy <= 0) stopped = true;
        return !stopped;
      },
      { from: 300, until: (p) => stopped && p.vy > 0 },
    ).sink;
  };
  const falls = [5, 10, 15, 20, 30, 40];
  const cut = falls.map((n) => round(caught(n)));
  const uncut = withLetGo(1, () => falls.map((n) => round(caught(n))));
  check(`${name}: a fall caught by the jet sinks as deep as it did`, cut.join() === uncut.join(), `${cut.join(', ')} against ${uncut.join(', ')}`);

  // Tapped to hover about a height from mid-air: how long it stays within a tile and a half of it.
  const stay = (lead) => {
    let y0 = null;
    const jet = (p) => {
      y0 ??= p.y;
      return p.y + p.vy * lead > y0;
    };
    return fly(pack, jet, { from: 200, steps: 3000, until: (p, y) => p.y > y + 12 }).up;
  };
  for (const lead of [0, 0.05, 0.1]) {
    const a = stay(lead);
    const b = withLetGo(1, () => stay(lead));
    check(`${name}: tapping to hover (looking ${lead} s ahead) stays up as long as it did`, Math.abs(a - b) <= b / 20, `${a} steps, ${b} uncut`);
  }
}

console.log(failed ? `\n${failed} failed` : '\nall passed');
process.exit(failed ? 1 : 0);
