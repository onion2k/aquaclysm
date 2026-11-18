// Made-up recordings, for the checks of the report: a player scripted in a few words, recorded by the
// real recorder (`createRecording` in src/record.js) from a made-up game that has the real level and
// the real parts' ids and `out`s, so what comes out is a recording as the page would have kept one,
// and its `shape` is the level's. Nothing is packed here twice. It is not a check, which is why it is
// not an .mjs.
//
//   made('one').at(300, 200).stand(20).again().walkTo(500, 200, 5).end('restart').recording()
//
// Every call goes on from where the one before left the player, and gives the script back. A run is
// begun by `made` and by `again` (which ends the one before as a restart if it is still open); a
// run with no `end` is a run the page was closed on. Seconds are the game's, a step a sixtieth.
import { buildLevel } from '../../src/level.js';
import { createGame } from '../../src/game.js';
import * as KINDS from '../../src/parts/index.js';
import { T } from '../../src/tuning.js';
import { createRecording, bitsOf, HELD } from '../../src/record.js';

export const SESSION = '2026-11-15T14-03-22-k3f9';
const FACTS = { input: 'keys', view: [1280, 720], liquid: 'gpu', quality: 1 };
const ZERO = Object.fromEntries(HELD.map((c) => [c, false]));

export function made(levelId = 'one', { id = SESSION, began = Date.UTC(2026, 10, 15, 14, 3, 22), facts = {}, speed = 1, step = T.step } = {}) {
  const level = buildLevel(levelId);
  const fresh = createGame(level);
  const rec = createRecording({ id, began, facts: { ...FACTS, ...facts }, step });
  const game = { level, size: level.size, parts: [], player: null, events: [] };
  let wall = began;
  let controls = { ...ZERO };
  let queued = [];
  let open = false;
  const script = {};

  const begin = () => {
    game.parts = fresh.parts.map((p) => ({ id: p.id, kind: p.kind, out: p.out }));
    game.player = { x: level.start.x, y: level.start.y, fuel: 1, wet: 0, facing: 1, onGround: true, thrusting: false, burning: false, swimming: false };
    game.events = [];
    controls = { ...ZERO };
    queued = [];
    rec.begin(game, wall);
    open = true;
  };
  // One game step, with the controls as they are and the events said for it.
  const tick = (n = 1) => {
    for (let i = 0; i < n; i++) {
      game.events = queued;
      queued = [];
      rec.sample(game, controls);
      wall += (step * 1000) / speed;
    }
  };
  const steps = (seconds) => Math.max(1, Math.round(seconds / step));
  const part = (id) => game.parts.find((p) => p.id === id);
  const p = () => game.player;
  const set = (patch) => Object.assign(game.player, patch);

  Object.assign(script, {
    // The player's place, at once: at the start of a run this is where they stand, and in the middle of
    // one it is a jump (a teleport, or a kept game put back) that no stretch of travel is counted over.
    at(x, y) {
      set({ x, y });
      return script;
    },
    jump(x, y) {
      return script.at(x, y);
    },
    stand(seconds) {
      tick(steps(seconds));
      return script;
    },
    // A straight walk to a place on the ground over so many seconds.
    walkTo(x, y, seconds) {
      const n = steps(seconds);
      const from = { x: p().x, y: p().y };
      for (let i = 1; i <= n; i++) {
        set({ x: from.x + ((x - from.x) * i) / n, y: from.y + ((y - from.y) * i) / n, onGround: true, facing: x >= from.x ? 1 : -1 });
        tick();
      }
      return script;
    },
    // Round and round a place `radius` pixels from where the player is, `laps` times in `seconds`,
    // and back to the middle.
    circle(radius, seconds, laps = 4) {
      const n = steps(seconds);
      const cx = p().x;
      const cy = p().y;
      for (let i = 1; i <= n; i++) {
        const a = (2 * Math.PI * laps * i) / n;
        set({ x: Math.round(cx + radius * Math.sin(a)), y: Math.round(cy + radius * (1 - Math.cos(a)) / 2), onGround: true });
        tick();
      }
      set({ x: cx, y: cy });
      return script;
    },
    // A control pressed `times` times at the place the player stands: four steps down, four up.
    press(control, times = 1) {
      for (let i = 0; i < times; i++) {
        controls = { ...ZERO, [control]: true };
        tick(4);
        controls = { ...ZERO };
        tick(4);
      }
      return script;
    },
    // An event said at the player's place (`times` of them, `gap` steps apart), with its fields.
    say(event, times = 1, gap = 8) {
      for (let i = 0; i < times; i++) {
        queued = [{ ...event }];
        tick(gap);
      }
      return script;
    },
    // A part worked: its `out` set to what its kind's `work` puts it at (or `out`), and a step played.
    work(id, out = null) {
      const target = part(id);
      if (!target) throw new Error(`made: level "${levelId}" has no part "${id}"`);
      let to = out;
      if (to === null) {
        const clone = structuredClone(fresh.parts.find((q) => q.id === id));
        KINDS[clone.kind]?.work?.(clone);
        to = clone.out !== target.out ? clone.out : 1;
      }
      target.out = to;
      tick();
      return script;
    },
    // A gift taken: the event the game says, and the player stands a moment.
    gift(gift) {
      return script.say({ type: 'upgrade', gift, id: `gift-${gift}` });
    },
    // A fall from where the player is to a place, off the ground with the jet not lit, y rising as it
    // goes, and one sample on the ground at the end.
    fall(toX, toY, seconds = 1, { caught = false } = {}) {
      const n = steps(seconds);
      const from = { x: p().x, y: p().y };
      for (let i = 0; i < n; i++) {
        set({ x: from.x + ((toX - from.x) * i) / n, y: from.y + ((toY - from.y) * i) / n, onGround: false, thrusting: false });
        tick();
      }
      // Caught: the jet lit again a pixel over the ground, as a button still held lights it on the
      // dregs of the tank, for long enough to be in a sample.
      if (caught) {
        set({ x: toX, y: toY - 1, onGround: false, thrusting: true });
        tick(7);
      }
      set({ x: toX, y: toY, onGround: true, thrusting: false });
      tick(6);
      return script;
    },
    // In the water, or out of it.
    swim(on = true) {
      set({ swimming: on, wet: on ? 1 : 0 });
      return script;
    },
    mark(what) {
      rec.mark(what, wall);
      return script;
    },
    // A pause of so many seconds of the wall clock, marked as the page marks one.
    pause(seconds) {
      rec.mark('pause', wall);
      wall += seconds * 1000;
      rec.mark('resume', wall);
      return script;
    },
    end(by) {
      rec.end(by, wall);
      open = false;
      return script;
    },
    // The next run, the one before ended as a restart if it is still open.
    again() {
      if (open) rec.end('restart', wall);
      wall += 1000;
      begin();
      return script;
    },
    // The recording so far, as the server would have read it: through JSON and the clean copy.
    json() {
      return JSON.stringify(rec.finish());
    },
    recording() {
      return JSON.parse(script.json());
    },
    controls: () => bitsOf(controls),
  });
  begin();
  return script;
}
