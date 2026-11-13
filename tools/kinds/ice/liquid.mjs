// The ice's water on the real liquid, in its made-up level (./scenes.mjs) served to the page for
// the length of the check, with its made-up gauges among the kinds: no water is let go before the
// flame is on the ice, the water frozen in each scene comes out where it was melted and nowhere
// else, the melting is heard, and a restart freezes it all again.
//
//   node tools/kinds/ice/liquid.mjs           on Chromium's CPU adapter
//   node tools/kinds/ice/liquid.mjs --gpu     on the machine's GPU
//
// It is not in `npm run check`, which is Node only; `npm run full` runs it.
import { CPT, TILE } from '../../../src/level.js';
import { T } from '../../../src/tuning.js';
import { openLab } from '../lab.js';
import scenes, { SPOTS } from './scenes.mjs';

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
check('a restart freezes it all again: whole ice, nothing let go', Object.values(again).every((g) => g.count === 0) && ['floor', 'store', 'fall'].every((id) => whole[id] === cells(id)), `${say(again)}; ${say(whole)}`);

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


console.log(failed ? `\n${failed} failed` : '\nthe ice holds, on the real liquid');
process.exit(failed ? 1 : 0);
