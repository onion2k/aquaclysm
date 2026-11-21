// The ice's water on the real liquid, in its made-up level (./scenes.mjs) served to the page for
// the length of the check, with its made-up gauges among the kinds: no water is let go before the
// flame is on the ice, the water frozen in each scene comes out where it was melted and nowhere
// else, the melting is heard, a restart puts it all back again, and no particle held in ice is
// drawn as a drop of water. And in a level of its own the shape of level two's frozen fall
// (`dam` in ./scenes.mjs), burnt off centre as the user burnt it: the strip the flame leaves on the
// reservoir's side crumbles, nothing is left standing in the rows burnt a second after, and the
// reservoir runs over, every particle still there.
//
//   node tools/kinds/ice/liquid.mjs           on Chromium's CPU adapter
//   node tools/kinds/ice/liquid.mjs --gpu     on the machine's GPU
//
// It is not in `npm run check`, which is Node only; `npm run full` runs it.
import '../../steady.mjs';
import { CPT, TILE } from '../../../src/level.js';
import { T } from '../../../src/tuning.js';
import { openLab } from '../lab.js';
import { readPng } from '../png.js';
import scenes, { SPOTS, DAM, BURN, EMBER } from './scenes.mjs';

let failed = 0;
const check = (name, ok, detail = '') => {
  if (!ok) failed++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail ? '   (' + detail + ')' : ''}`);
};
const f2 = (v) => v.toFixed(2);
const gpu = process.argv.includes('--gpu');
const level = { id: scenes.id, ...scenes.build() };
const lab = (query = '') => openLab({ levels: [{ from: 'tools/kinds/ice/scenes.mjs' }], kinds: { gauge: 'tools/kinds/ice/gauge.mjs' }, level: 'icecheck', mode: gpu ? 'gpu' : 'soft', query });

// Burns from a spot as a player feathers the jet: held 8 steps in 20, until `until` (a line of
// script about `g`, the game) holds or the clock has run `most` seconds. Gives back how long it
// took and where the player is.
const burner = (tool) => (spot, until, most) =>
  tool.read(
    ([spot, until, most]) =>
      new Promise((done) => {
        if (spot) sluice.teleport(spot.x, spot.y);
        const t0 = sluice.game.time;
        const step = sluice.tuning.step;
        const test = new Function('g', `return ${until}`);
        const tick = () => {
          const g = sluice.game;
          const t = g.time - t0;
          if (test(g) || t > most) {
            sluice.hold({ jet: false });
            return done({ t, y: g.player.y });
          }
          sluice.hold({ jet: Math.floor(t / step) % 20 < 8 });
          requestAnimationFrame(tick);
        };
        tick();
      }),
    [spot, until, most],
  );

console.log(`-- on the page, with the real liquid on ${gpu ? 'the GPU' : 'the CPU adapter'}`);
const tool = await lab();
const { read } = tool;
const burn = burner(tool);
check('the registry and the kinds can be served the made-up level and gauges', (await read(() => sluice.level.id)) === 'icecheck');

const gauges = () => read(() => Object.fromEntries(['under', 'vessel', 'basinA', 'basinB', 'column'].map((id) => [id, { count: Math.round(sluice.game.byId[id].count), ice: sluice.game.byId[id].ice }])));
const left = () => read(() => Object.fromEntries(['floor', 'store', 'fall'].map((id) => [id, sluice.game.byId[id].f.left])));
const say = (o) => Object.entries(o).map(([k, v]) => `${k} ${typeof v === 'object' ? `${v.count}/${v.ice}` : v}`).join(', ');

await tool.waitGame(3);
const still = await gauges();
const total = await read(() => sluice.particles);
const want = level.parts.filter((p) => p.kind === 'ice').reduce((n, p) => n + p.w * p.h * CPT * CPT * T.rest, 0);
check('before any flame, every particle is there and none is let go: no gauge counts any', total === want && Object.values(still).every((g) => g.count === 0), `${total} particles of ${want}; ${say(still)}`);
check('and the gauges count the ice in their boxes, as a bucket would weigh it', still.vessel.ice === 18 * 4 * 16 && still.column.ice === 4 * 21 * 16, say(still));

// The floor: burnt through from where the player stands on it, they fall and take the gem, and the meltwater follows them down.
const fell = await burn(SPOTS.floor, 'g.player.y > 47 * 8', 20);
await tool.waitGame(2);
const floor = await gauges();
const gem = await read(() => sluice.game.byId.gem.taken);
check('the ice floor is burnt through, the player falls, and takes the gem under it', fell.y > 47 * TILE && gem, `through in ${f2(fell.t)}s`);
check('and its water is let go under it, where it was melted', floor.under.count > 30 && floor.vessel.count === 0 && floor.basinA.count === 0 && floor.basinB.count === 0 && floor.column.count === 0, say(floor));

// The store: burnt down over the first chute, its water goes down that chute and none down the other.
const store = await burn(SPOTS.store, 'g.player.y > 38 * 8', 30);
await tool.waitGame(3);
const after = await gauges();
const kept = await left();
check('the frozen store is burnt down over one chute, and the player goes down it', store.y > 38 * TILE, `through in ${f2(store.t)}s, ${18 * 4 * 16 - kept.store} cells melted`);
check('its water goes down that chute, and none down the other', after.basinA.count > 100 && after.basinB.count === 0 && after.column.count === 0, say(after));

// The fall: its top melted for a few seconds, the water there runs and the rest is held.
const before = (await left()).fall;
await burn(SPOTS.fall, 'false', 4);
await tool.waitGame(1);
const top = await gauges();
const melted = before - (await left()).fall;
check('the frozen fall melted from the top lets go of what was melted, and holds the rest', melted > 30 && top.column.count > melted * T.rest * 0.4 && top.column.count < melted * T.rest * 1.2 + 20 && top.column.ice === 4 * 21 * 16 - melted, `${melted} cells melted, ${top.column.count} particles free, ${top.column.ice} cells of ice left`);

// A restart lays the water again, frozen, and makes the ice whole.
await read(() => sluice.restart());
await tool.waitGame(2);
const again = await gauges();
const whole = await left();
const cells = (id) => {
  const p = level.parts.find((q) => q.id === id);
  return p.w * p.h * CPT * CPT;
};
check('a restart puts it all back again: whole ice, nothing let go', Object.values(again).every((g) => g.count === 0) && ['floor', 'store', 'fall'].every((id) => whole[id] === cells(id)), `${say(again)}; ${say(whole)}`);

// The melting is heard: the sound of the game, rendered offline, with and without the event.
const heard = await read(async () => {
  const { buildSound } = await import('/src/sound.js');
  const { createGame, PROBES } = await import('/src/game.js');
  const L = (await import('/src/level.js')).buildLevel('icecheck');
  // Stepped as tools/hear.mjs steps it: the context stopped at every step of the game, so each
  // event is said at its own time.
  const render = async (melt) => {
    const ctx = new OfflineAudioContext(2, 48000 * 2, 48000);
    const g = createGame(L);
    const sound = buildSound(ctx);
    const sensors = new Float32Array(PROBES * 4);
    const f = g.byId.floor;
    Object.assign(g.player, { x: f.x * 8 + 30, y: f.y * 8 - 14 });
    const tick = (i) => {
      g.time = i / 60;
      if (melt && i % 15 === 0 && i >= 30) sound.event({ type: 'melt', x: f.x * 8 + 35, y: f.y * 8, id: 'floor' }, g);
      sound.update(g, sensors, 1 / 60);
      if (i + 1 < 120) ctx.suspend((i + 1) / 60).then(() => tick(i + 1));
      if (i > 0) ctx.resume();
    };
    tick(0);
    const buf = await ctx.startRendering();
    let sum = 0;
    for (let c = 0; c < 2; c++) for (const v of buf.getChannelData(c).subarray(48000 * 0.5)) sum += v * v;
    return Math.sqrt(sum / (2 * 48000 * 1.5));
  };
  const quiet = await render(false);
  const loud = await render(true);
  return { db: 20 * Math.log10(Math.sqrt(Math.max(0, loud * loud - quiet * quiet))) };
});
check('the melting is heard: a hiss over the bed of the cave', heard.db > -45, `${f2(heard.db)} dB`);
check('no errors on the console', tool.errors.length === 0, [...new Set(tool.errors)].slice(0, 4).join(' | '));
await tool.close();


// A frozen fall burnt off centre, as the user burnt level two's: the flame's cone is narrower than
// the ice, and a player a few pixels to one side of its middle leaves a strip a cell or two wide on
// the other, which held the reservoir back. Too thin to stand, it crumbles: a second after the burn
// ends no cell of ice is left in the rows the burn cut into, and the reservoir runs over into the
// chamber, every particle of it still there.
{
  const dam = await openLab({ levels: [{ from: 'tools/kinds/ice/scenes.mjs', name: 'dam' }], kinds: { gauge: 'tools/kinds/ice/gauge.mjs' }, level: 'icedam', mode: gpu ? 'gpu' : 'soft' });
  await dam.waitGame(2);
  const was = await dam.read(() => ({ n: sluice.particles, spill: Math.round(sluice.game.byId.spill.count), behind: Math.round(sluice.game.byId.behind.count) }));
  // Burnt down, feathered, from its top until the feet are four tiles into the reservoir's depth.
  const down = (DAM.pond.y + 4) * TILE;
  const cut = await burner(dam)(DAM.spot, `g.player.y + ${T.playerH} > ${down}`, 20);
  // The rows the burn cut into, from the top to the deepest with a cell gone, and the ice left in
  // them, a moment after the burn and a second after it.
  const left = () =>
    dam.read(() => {
      const f = sluice.game.byId.fall.f;
      let deep = -1;
      for (let j = 0; j < f.h; j++) for (let i = 0; i < f.w; i++) if (!f.cells[j * f.w + i]) deep = Math.max(deep, j);
      let n = 0;
      const cols = new Set();
      for (let j = 0; j <= deep; j++)
        for (let i = 0; i < f.w; i++)
          if (f.cells[j * f.w + i]) {
            n++;
            cols.add(i);
          }
      return { n, rows: deep + 1, cols: [...cols].join(' '), t: sluice.game.time };
    });
  const end = await dam.gameTime();
  const until = (s) => dam.read((at) => new Promise((done) => (function wait() { if (sluice.game.time >= at) done(); else requestAnimationFrame(wait); })()), end + s);
  await until(0.1);
  const moment = await left();
  await until(1);
  const second = await left();
  check(
    'a frozen fall burnt off centre leaves no ice standing in the rows it cut a second after the burn',
    cut.y + T.playerH > down && second.rows > 6 * CPT && second.n === 0,
    `burnt ${f2(cut.t)}s to ${second.rows} rows down; ${moment.n} cells left in them a moment after${moment.n ? ` (columns ${moment.cols})` : ''}, ${second.n} a second after${second.n ? ` (columns ${second.cols})` : ''}`,
  );
  await dam.waitGame(3);
  const ran = await dam.read(() => ({ n: sluice.particles, spill: Math.round(sluice.game.byId.spill.count), behind: Math.round(sluice.game.byId.behind.count) }));
  // A thousand particles is more than the burnt ice's own meltwater (about 350), so it is the
  // reservoir's water that has come over, and not only the fall's.
  check(
    'and the reservoir runs over into the chamber, every particle of it still there',
    was.behind - ran.behind > 1000 && ran.spill - was.spill > 1000 && ran.n === was.n,
    `${was.behind} then ${ran.behind} particles behind the ice, ${was.spill} then ${ran.spill} on the chamber's floor three seconds later; ${ran.n} particles of ${was.n}`,
  );
  check('no errors on the console, at the frozen fall', dam.errors.length === 0, [...new Set(dam.errors)].slice(0, 4).join(' | '));
  await dam.close();
}

// The down burn, on the real liquid (`burns` in ./scenes.mjs, with `?noreturn` so that drained water
// stays gone). A pool six tiles deep with a lid of ice a tile thick in its floor over a drain: from
// floating at its surface the player dives, lets go a few times on the way down to see that the
// water takes them up again, and dives on until the lid is burnt open, letting go to fill the tank
// whenever it runs dry; the pool drains through the hole, and takes the player down it with the
// water once it gives way. Every time they let go before then they rise, and once the pool has
// gone down the hole they are out of the water: never held under. And a floor
// of ice four tiles thick, burnt through standing (the burn held until the tank is dry, let go
// until it is full, held again) and then, the level begun again, hovering with the jet as a
// player feathers it: how long each takes, in the game's clock.
{
  const t = await openLab({ levels: [{ from: 'tools/kinds/ice/scenes.mjs', name: 'burns' }], kinds: { gauge: 'tools/kinds/ice/gauge.mjs' }, level: 'iceburn', mode: gpu ? 'gpu' : 'soft', query: 'noreturn' });
  await t.waitGame(2);
  await t.teleport(BURN.float.x, BURN.float.y);
  const dive = await t.read(
    ([most, shaftTop]) =>
      new Promise((done) => {
        const t0 = sluice.game.time;
        const lid = sluice.game.byId.lid.f;
        const pool0 = Math.round(sluice.game.byId.inPool.count);
        const out = { releases: [], dives: 0, reached: null, opened: null, through: null, pool0, deepest: 0, sank: 0 };
        let phase = 'settle';
        let from = 0;
        let rel = null;
        let start = null;
        const tick = () => {
          const g = sluice.game;
          const p = g.player;
          const t = g.time - t0;
          if (t > most) {
            sluice.hold({ down: false });
            out.end = t;
            return done(out);
          }
          if (out.opened === null && lid.left < lid.total && lid.cells.some((c, k) => !c && [...Array(lid.h).keys()].every((j) => !lid.cells[j * lid.w + (k % lid.w)]))) out.opened = t;
          if (out.through === null && p.y > shaftTop) out.through = t;
          out.deepest = Math.max(out.deepest, p.y);
          if (phase === 'settle' && t > 1.5) {
            phase = 'dive';
            from = t;
            start = p.y;
            out.dives++;
          } else if (phase === 'dive') {
            sluice.hold({ down: true });
            if (p.burning) out.sank = Math.max(out.sank, p.vy);
            if (out.reached === null && p.onGround && p.y + 14 >= shaftTop - 8 - 1) out.reached = t;
            // The first four dives are let go of early, a little later each time; the rest when the tank is dry.
            const early = out.dives <= 4 && t - from >= 0.15 * out.dives;
            if (early || p.fuel <= 0 || (out.opened !== null && t - out.opened > 0.3)) {
              sluice.hold({ down: false });
              phase = 'up';
              rel = { after: +(t - from).toFixed(2), at: t, y: p.y, low: p.y, wet: p.wet, wetLow: p.wet, dived: +(p.y - start).toFixed(1), drained: out.opened !== null };
            }
          } else if (phase === 'up') {
            rel.low = Math.min(rel.low, p.y);
            rel.wetLow = Math.min(rel.wetLow, p.wet);
            // Let go as the lid gives way, the water going down the hole takes the player with it:
            // that is the pool draining, and they are asked to be out of it once it has gone.
            rel.drained ||= out.opened !== null;
            if (rel.drained ? p.wet < 0.3 || t - rel.at >= 8 : t - rel.at >= 1.5) {
              // `out` is asked of the reading itself: the two places it is said to are for reading, and a 0.297 said as 0.3 is not a player held under.
              out.releases.push({ after: rel.after, dived: rel.dived, rose: +(rel.y - rel.low).toFixed(1), wet: +rel.wet.toFixed(2), wetLow: +rel.wetLow.toFixed(2), out: rel.wetLow < 0.3, drained: rel.drained });
              if (rel.drained) {
                out.end = t;
                return done(out);
              }
              phase = 'fill';
            }
          } else if (phase === 'fill' && p.fuel >= 0.99) {
            phase = 'dive';
            from = t;
            start = p.y;
            out.dives++;
          }
          requestAnimationFrame(tick);
        };
        tick();
      }),
    [40, BURN.shaft.y * TILE],
  );
  await t.waitGame(3);
  const after = await t.read(() => ({ pool: Math.round(sluice.game.byId.inPool.count), p: sluice.game.player.y, wet: sluice.game.player.wet }));
  const early = dive.releases.filter((r) => !r.drained);
  const late = dive.releases.filter((r) => r.drained);
  check(
    'in the real pool the player dives to the lid of ice, and burns it open, and goes down through it',
    dive.reached !== null && dive.opened !== null && dive.through !== null,
    `at the lid ${dive.reached === null ? 'never' : f2(dive.reached) + 's'}, open ${dive.opened === null ? 'never' : f2(dive.opened) + 's'}, through ${dive.through === null ? 'never' : f2(dive.through) + 's'}, in ${dive.dives} dives, sinking at ${f2(dive.sank)} px/s at most`,
  );
  check('and the pool drains through it', after.pool < dive.pool0 * 0.25, `${dive.pool0} particles in the pool before, ${after.pool} after`);
  check(
    'every time they let go they rise, and once the pool drains they are out of the water: never held under',
    // Three dives let go of before the lid gives: it gave on the fifth dive while ice left thinner than
    // three cells stood, and gives on the fourth now that ice thinner than a tile crumbles.
    early.length >= 3 && early.every((r) => r.rose >= 4) && late.length >= 1 && late.every((r) => r.out) && after.wet < 0.3,
    dive.releases.map((r) => `${r.drained ? 'drained' : `let go after ${r.after}s ${r.dived}px down`}: up ${r.rose}px, wet ${r.wet} to ${r.wetLow}${r.drained ? (r.out ? ', under 0.3' : ', never under 0.3 in eight seconds') : ''}`).join('; ') + `; three seconds on, wet ${f2(after.wet)}`,
  );
  console.log(`     the dive: sinking at up to ${f2(dive.sank)} px/s, let go and rising ${early.map((r) => r.rose).join(', ')} px in a second and a half`);

  // A floor of ice four tiles thick, burnt through standing, and then hovering with the jet.
  const bottom = (BURN.slab.y + BURN.slab.h) * TILE;
  await t.read(() => sluice.restart());
  await t.waitGame(1);
  await t.teleport(BURN.stand.x, BURN.stand.y);
  await t.waitGame(0.5);
  const standing = await t.read(
    ([bottom, most]) =>
      new Promise((done) => {
        const t0 = sluice.game.time;
        let filling = false;
        let presses = 0;
        const tick = () => {
          const g = sluice.game;
          const p = g.player;
          const t = g.time - t0;
          if (p.y > bottom || t > most) {
            sluice.hold({ down: false });
            return done({ t, y: p.y, presses });
          }
          if (filling && p.fuel >= 0.99) filling = false;
          else if (!filling && p.fuel <= 0) filling = true;
          if (!filling && !sluice.held.down) presses++;
          sluice.hold({ down: !filling });
          requestAnimationFrame(tick);
        };
        tick();
      }),
    [bottom, 30],
  );
  await t.read(() => sluice.restart());
  await t.waitGame(1);
  const hovering = await burner(t)(BURN.stand, `g.player.y > ${bottom}`, 60);
  check(
    'a floor of ice four tiles thick is burnt through standing, sooner than hovering with the jet',
    standing.y > bottom && hovering.y > bottom && standing.t < hovering.t,
    `standing ${f2(standing.t)}s in ${standing.presses} presses, hovering ${f2(hovering.t)}s, in the game's clock`,
  );
  check('no errors on the console, with the down burn', t.errors.length === 0, [...new Set(t.errors)].slice(0, 4).join(' | '));
  await t.close();
}

// The ember, on the real liquid (`embers` in ./scenes.mjs): a plug of ice across a corridor under a
// rock roof, wet (its water let go where it melts) and dry. Walked into with the flame lit, it is
// stood in front of without the gift, and melted and passed with it, with its water let go.
{
  const walk = (tool) => (at, past, most) =>
    tool.read(
      ([at, past, most]) =>
        new Promise((done) => {
          sluice.teleport(at.x, at.y);
          const t0 = sluice.game.time;
          const step = sluice.tuning.step;
          const tick = () => {
            const g = sluice.game;
            const t = g.time - t0;
            if (g.player.x > past || t > most) {
              sluice.hold({ jet: false, right: false });
              return done({ t, x: g.player.x });
            }
            sluice.hold({ jet: Math.floor(t / step) % 20 < 8, right: true });
            requestAnimationFrame(tick);
          };
          tick();
        }),
      [at, past, most],
    );
  const plugs = {
    wet: { at: EMBER.wetAt, past: (EMBER.wet.x + EMBER.wet.w) * TILE + 4, cells: EMBER.wet.w * EMBER.wet.h * CPT * CPT },
    dry: { at: EMBER.dryAt, past: (EMBER.dry.x + EMBER.dry.w) * TILE + 4, cells: EMBER.dry.w * EMBER.dry.h * CPT * CPT },
  };
  const lived = {};
  for (const held of [true, false]) {
    const t = await openLab({ levels: [{ from: 'tools/kinds/ice/scenes.mjs', name: 'embers', args: { held } }], kinds: { gauge: 'tools/kinds/ice/gauge.mjs' }, level: 'iceember', mode: gpu ? 'gpu' : 'soft', query: 'noreturn' });
    await t.waitGame(2);
    const was = await t.read(() => ({ n: sluice.particles, held: sluice.game.kit.has('ember') }));
    check(`the ember ${held ? 'held' : 'not held'}: the wet plug's water is all there, frozen, and none let go`, was.n === plugs.wet.cells * T.rest && was.held === held && (await t.read(() => sluice.game.byId.wetAll.count)) === 0, `${was.n} particles`);
    for (const id of ['wet', 'dry']) {
      const p = plugs[id];
      const r = await walk(t)(p.at, p.past, held ? 14 : 8);
      await t.waitGame(2);
      const out = await t.read(([id]) => ({ left: sluice.game.byId[id].f.left, total: sluice.game.byId[id].f.total, all: Math.round(sluice.game.byId[id + 'All'].count) }), [id]);
      lived[`${held}${id}`] = r.t;
      if (held)
        check(`with the ember a player walks through the ${id} plug under the rock roof, melting it as they go${id === 'wet' ? ', and its water is let go' : ''}`, r.x > p.past && out.left === 0 && (id === 'dry' || out.all > 100), `through in ${f2(r.t)}s, ${out.left} cells left, ${out.all} counted`);
      else check(`without it the ${id} plug stands, and the player is stopped by it`, r.x < p.past - 16 && out.left > out.total * 0.9 && out.all < 10, `x ${r.x.toFixed(1)} after ${f2(r.t)}s, ${out.left} of ${out.total} cells left, ${out.all} counted`);
    }
    check(`no errors on the console, with the ember ${held ? 'held' : 'not held'}`, t.errors.length === 0, [...new Set(t.errors)].slice(0, 4).join(' | '));
    await t.close();
  }
  console.log(`     through the wet plug in ${f2(lived.truewet)}s and the dry in ${f2(lived.truedry)}s, walking in with the jet feathered`);
}

// Held water is not drawn as water. The liquid alone (`?flat`, every other layer hidden): over the
// frozen store, where every particle is held in ice, no pixel of it is drawn at all; and once the
// floor is burnt open, its water is, so it is not that nothing is drawn anywhere.
{
  const flat = await lab('flat');
  await flat.read(() => ['back', 'front', 'hud'].forEach((id) => (document.getElementById(id).style.visibility = 'hidden')));
  await flat.teleport(SPOTS.store.x, SPOTS.store.y);
  await flat.waitGame(2);
  const drawn = async (box) => {
    const cam = await flat.read(() => sluice.camera.view());
    const shot = readPng(await flat.page.locator('#water').screenshot({ omitBackground: true }));
    const k = shot.width / 480;
    // Where there is no liquid is whatever is behind the layer, which is the commonest pixel.
    const at = (o) => ((shot.rgba[o] << 24) | (shot.rgba[o + 1] << 16) | (shot.rgba[o + 2] << 8) | shot.rgba[o + 3]);
    const seen = new Map();
    for (let i = 0; i < shot.rgba.length; i += 4 * 97) {
      const c = at(i);
      seen.set(c, (seen.get(c) ?? 0) + 1);
    }
    const empty = [...seen].sort((a, b) => b[1] - a[1])[0][0];
    let n = 0;
    const [x0, y0, x1, y1] = box ? box.map((v, i) => Math.round((v - (i % 2 ? cam.y : cam.x)) * k)) : [0, 0, shot.width, shot.height];
    for (let y = Math.max(0, y0); y < Math.min(shot.height, y1); y++) for (let x = Math.max(0, x0); x < Math.min(shot.width, x1); x++) if (at((y * shot.width + x) * 4) !== empty) n++;
    return n;
  };
  const store = level.parts.find((p) => p.id === 'store');
  const held = await drawn([store.x * TILE, store.y * TILE, (store.x + store.w) * TILE, (store.y + store.h) * TILE]);
  await burner(flat)(SPOTS.floor, 'g.player.y > 47 * 8', 20);
  await flat.waitGame(1);
  const free = await drawn(null);
  check('no particle held in ice is drawn as a drop of water; water let go is', held === 0 && free > 100, `${held} pixels of liquid over the frozen store, ${free} on the screen once the floor is melted`);
  check('no errors on the console, with the liquid alone', flat.errors.length === 0, [...new Set(flat.errors)].slice(0, 4).join(' | '));
  await flat.close();
}

console.log(failed ? `\n${failed} failed` : '\nthe ice holds, on the real liquid');
process.exit(failed ? 1 : 0);
