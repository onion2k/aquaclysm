// The pilot every play flies with: the real controls, decided once every step of the game, in the
// page, through `sluice.steer` (src/main.js calls it just before each step). So a press timed to a
// landing is made on the step of the landing, and a burn held until a height is let go on the step
// the height is reached, at `--speed 4` exactly as at 1: a frame at speed 4 is four steps, and a pilot
// steered once a frame lost its aim by them (level three's play failed at 4 for it).
//
// It is loaded twice. A play imports it in Node and makes its helpers from the kit (`pilotFor(kit)`
// below), and each helper hands the page a plain description of a task (a flight, a drive, a wait),
// which the page runs with this same module, imported there by its path. So it imports nothing, and
// nothing of Node: it is no tool, and does not import tools/steady.mjs.
//
// In the page, `desk()` puts one steer in place, which on each step calls every watcher (`watch`, a
// record kept step by step) and then the task in hand, if any; a task gives the controls for the step,
// or that it is done, and the controls are let go on that step. Between tasks nothing is held and
// nothing is decided. A task waits in the game's clock: paused, it waits too.
//
// The tasks, as the page runs them (`run(spec)`; a list of specs is run one after another with no step
// lost between them, and gives back a list):
//
//   { fly: points, limit }        to each point in turn, as a player steering would (see `flight`); gives
//                                 back { ok, why, i, x, feet, t, at }, `at` the game's clock at the end
//   { drive: body, until, most, arg, paced }   `body` the controls for a step (an object, or the text
//                                 of a function of `g` the game, `t` the seconds since it began, `arg`,
//                                 and `k` the steps since it began), until `until` (text of an
//                                 expression of the same, or a function with none of its own) holds or
//                                 `most` seconds have gone; gives back { t, at, met, x, feet, arg, k }.
//                                 `paced`: in the water or falling, stepped as at real time (`realTime`)
//   { press, when, hold, most }   `hold` held (as `body`) until the first step `when` holds, and `press`
//                                 (a control) held on that step alone with them; gives back { met, t, at,
//                                 feet, before, k }, `before` what the step before saw ({ at, feet })
//
// A point of a flight: { x, feet } to hover at (the middle of the feet, in level pixels); { x, land:
// true } to come down at; { x, feet, drop: true } to let fall past `feet`, the jet off; { x, coast:
// true } across with the jet off, swimming or walking. `freeze` on a point presses the freeze there
// once the player is steady (or, dropping, as the feet pass) and waits for the pulse to be said;
// `tol` is how near is near enough, and `pass` takes a point as soon as it is near enough without
// settling there; `wet` on a drop lets it end as the player is that wet; `paced` steps the game as at
// real time while the point is flown to (see `realTime`), for a fall into water a check reads.

const OFF = { left: false, right: false, jet: false, down: false, freeze: false };
const H = 14;

// ---- In the page.

// The one steer, put in place once a page: every watcher, then the task in hand.
export function desk() {
  const s = window.sluice;
  if (s.steer?.desk) return s.steer.desk;
  const d = { watchers: new Map(), task: null, steps: 0 };
  const steer = (g) => {
    d.steps++;
    for (const w of d.watchers.values()) w(g);
    if (!d.task) {
      if (!d.release) return undefined;
      d.release = false;
      return OFF;
    }
    const task = d.task;
    try {
      return task.step(g);
    } catch (e) {
      // A task that throws is ended, and the play told, so that the page's clock goes on.
      d.task = null;
      task.fail(e);
      return OFF;
    }
  };
  steer.desk = d;
  s.steer = steer;
  return d;
}

// A watcher, by name, called every step before the task: a second with the same name takes its place.
export function watch(name, fn) {
  desk().watchers.set(name, fn);
}
export const unwatch = (name) => desk().watchers.delete(name);

// A task is a list of steppers run one after another: each is `step(g, n)`, `n` the steps since it
// began, called once every step from the next until it gives back `{ done, hold }`; until then what it
// gives back is the controls for the step, the rest let go. When one is done the next is asked at
// once for the same step, so that no step is lost between them; the step the last is done on holds
// its `hold` (nothing, if none is given), and the step after it lets go of all.
function task(steppers) {
  const d = desk();
  return new Promise((resolve, reject) => {
    const out = [];
    let i = 0;
    let n = 0;
    d.task = {
      step(g) {
        let hold = null;
        while (i < steppers.length) {
          const r = steppers[i](g, n++);
          if (!(r && 'done' in r)) return { ...OFF, ...r };
          out.push(r.done);
          hold = r.hold ?? null;
          i++;
          n = 0;
        }
        d.task = null;
        d.release = true;
        resolve(out);
        return { ...OFF, ...(hold ?? {}) };
      },
      fail: reject,
    };
  });
}

// Text or a function, made a function of the game, the seconds, `arg` and the steps.
const fnOf = (src, what) => {
  if (typeof src === 'function') return src;
  if (what === 'body') return typeof src === 'object' && src !== null ? () => src : new Function('g', 't', 'arg', 'k', src);
  return new Function('g', 't', 'arg', 'k', `return (${src});`);
};
// A function handed over as text (a closure is not carried into the page): its own text, called.
export const asText = (fn) => (typeof fn === 'function' ? `(${fn.toString()})()` : fn);

// Each stepper takes the game's clock as it begins from its first step.
function drive({ drive: body, until, most, arg = null, paced = false }) {
  const pick = fnOf(body, 'body');
  const test = fnOf(until, 'until');
  let t0 = null;
  return (g, k) => {
    t0 ??= g.time;
    const t = g.time - t0;
    const met = !!test(g, t, arg, k);
    if (met || t > most) return { done: { t, at: g.time, met, x: g.player.x, feet: g.player.y + H, arg, k } };
    // Paced: in the water or falling, stepped as at real time (see `realTime`).
    if (paced && (g.player.wet > 0 || (!g.player.onGround && g.player.vy > 0))) realTime();
    return pick(g, t, arg, k) ?? {};
  };
}

function press({ press: control, when, hold = {}, most }) {
  const pick = fnOf(hold, 'body');
  const test = fnOf(when, 'until');
  let t0 = null;
  let before = null;
  return (g, k) => {
    t0 ??= g.time;
    const t = g.time - t0;
    const feet = g.player.y + H;
    // The press is held on this step alone, and let go on the next.
    if (test(g, t, null, k)) return { done: { met: true, t, at: g.time, feet, before, k }, hold: { ...(pick(g, t, null, k) ?? {}), [control]: true } };
    if (t > most) return { done: { met: false, t, at: g.time, feet, before, k } };
    before = { at: g.time, feet };
    return pick(g, t, null, k) ?? {};
  };
}

// A press of the freeze is answered when a window of the liquid's density lands, which the GPU gives
// a frame or two after it is asked for: one or two steps at real time, and at `?speed=4`, where a
// frame is four steps, four to ten (seen on level three's shallows: a pulse formed ten steps after
// its press, the player had fallen into the water by then, and the frost, kept clear of the player as
// they are when it forms, froze one cell). So while a press waits, faster than real time, the game is
// let step once and then held still until the next frame, as it steps at real time: the step goes on
// (the shell is paused inside the steer, after its own check), the frame's other steps are not taken,
// and the next frame lets it go on. At real time this does nothing. So it is, too, for the whole of
// the way to a point that presses the freeze: a pulse that formed in time still froze too little, at
// speed 4, often enough to fail one run in three (a drop onto the shallows froze one cell, a drop
// onto the high trough left the player standing in a hole of the frost and falling through it).
//
// The same holds of every reading of the liquid, which the game is handed when the GPU gives it back:
// measured on level four, a reading landed every one or two steps at speed 1 (257 in 301 steps) and
// every four to thirty-one at speed 4 (34 in 302). How deep the player is reads from them, so a fall
// into deep water at speed 4 went to the cistern's floor before the float was felt. A drive asked to be
// `paced` is stepped as at real time while the player is in the water or falling, and as fast as the
// page goes otherwise: level four's play asks it of every drive.
const fast = () => Number(new URLSearchParams(location.search).get('speed')) > 1;
function realTime() {
  if (!fast() || window.sluice.shell.state !== 'playing') return;
  window.sluice.pause();
  requestAnimationFrame(() => window.sluice.resume());
}

// A flight: the pilot level three's play was flown with, steered once a step.
function flight({ fly: points, limit = 12 }) {
  let t0 = null;
  let i = 0;
  let steady = 0;
  let pressed = null;
  const said = () => window.sluice.log.filter((e) => (e.type === 'freeze' || e.type === 'noCharge') && e.id === 'frost').length;
  const finish = (g, ok, why) => ({ done: { ok, why, i, x: g.player.x, feet: g.player.y + H, t: g.time - t0, at: g.time } });
  return (g) => {
    t0 ??= g.time;
    if (g.time - t0 > limit) return finish(g, false, 'out of time');
    const pt = points[i];
    // Coming to a press of the freeze, the game is stepped as at real time: what the press freezes is
    // the water as the flame and the fall have left it, and the player as the readings have them.
    if (pt.freeze || pt.paced) realTime();
    const p = g.player;
    const cx = p.x + 5;
    const feet = p.y + H;
    const tol = pt.tol ?? 3;
    const dx = pt.x - cx;
    const input = { left: false, right: false, jet: false, freeze: false };
    // Across: towards a speed that falls off as the point nears, holding the other way to brake.
    const want = Math.max(-85, Math.min(85, dx * 5));
    if (p.vx < want - 6) input.right = true;
    else if (p.vx > want + 6) input.left = true;
    let there;
    // Coming down: held at `feet`, if it is given, until over the point, and then let fall.
    const falling = pt.land && (pt.feet === undefined || Math.abs(dx) <= tol);
    if (pt.coast) {
      // Coasting: the jet off, steered across only, until over the point.
      there = Math.abs(dx) <= tol;
    } else if (pt.drop) {
      // Dropping: the jet off and the flame with it, steered across, until the feet fall past `feet`.
      there = feet >= pt.feet || (pt.wet !== undefined && p.wet >= pt.wet);
    } else if (falling) {
      // Landed, and the tank full again before setting off, as a player waits a moment.
      there = p.onGround && Math.abs(dx) <= tol + 2 && p.fuel >= 0.99;
    } else {
      // Up and down: towards a speed that falls off as the height nears; the jet when slower than that.
      const wantVy = Math.max(-115, Math.min(140, (feet - pt.feet) * -5));
      input.jet = p.vy > wantVy && p.fuel > 0;
      steady = Math.abs(dx) <= tol && Math.abs(feet - pt.feet) <= tol && Math.abs(p.vy) < 40 ? steady + 1 : 0;
      there = !pt.land && (steady >= 3 || (pt.pass && Math.abs(dx) <= tol && Math.abs(feet - pt.feet) <= tol));
    }
    if (there && pt.freeze && pressed === null) {
      // The freeze, on this step: held for it alone.
      pressed = { at: g.time, n: said() };
      input.freeze = true;
    } else if (pressed !== null) {
      input.freeze = false;
      // While the press waits on the liquid for its window, the game is stepped once a frame, as at
      // real time (see `realTime`).
      if (g.byId.frost?.pending) realTime();
      if (said() > pressed.n || g.time - pressed.at > 1) {
        pressed = null;
        i++;
      }
    } else if (there) i++;
    if (i >= points.length) return finish(g, true, 'arrived');
    return input;
  };
}

// Runs a spec, or a list of them one after another with no step lost between (and a list back).
const stepperOf = (spec) => {
  if (spec.fly) return flight(spec);
  if (spec.press) return press(spec);
  if ('drive' in spec) return drive(spec);
  throw new Error(`the pilot has no task like ${JSON.stringify(spec).slice(0, 80)}`);
};
export async function run(spec) {
  const out = await task((Array.isArray(spec) ? spec : [spec]).map(stepperOf));
  return Array.isArray(spec) ? out : out[0];
}

// ---- In Node: the helpers a play makes from its kit.

// `read` is the kit's. Each helper gives back what the task gave back, once it is done.
export function pilotFor({ read }, { paced = false } = {}) {
  const inPage = (spec) =>
    read(async (spec) => {
      const m = await import('/tools/plays/pilot.js');
      return m.run(spec);
    }, spec);
  const until = (u) => asText(u);
  const spec = {
    // A flight through points (see the top of this file).
    fly: (points, limit = 12) => ({ fly: points, limit }),
    // The controls for each step, from `body`, until `until` or `most` seconds.
    drive: (body, u, most, arg = null) => ({ drive: body, until: until(u), most, arg, paced }),
    // Nothing held, until.
    wait: (u, most) => ({ drive: {}, until: until(u), most }),
    // The jet held where the player is (and `also`, such as { right: true }), until.
    burn: (u, most, also = {}) => ({ drive: { ...also, jet: true }, until: until(u), most }),
    // Walked towards `x` until the middle of the player is there or past it, with a hop where
    // something a tile high is in the way, as a player walks.
    walkTo: (x, most = 8) => ({
      drive: `arg.still = g.player.onGround && Math.abs(g.player.vx) < 4 && t > 0.15 ? arg.still + 1 : 0; arg.hop = arg.still > 3 ? 10 : Math.max(0, arg.hop - 1); return { right: arg.dir > 0, left: arg.dir < 0, jet: arg.hop > 0 };`,
      until: `(arg.dir ??= Math.sign(${x} - (g.player.x + 5)) || 1, arg.dir * (${x} - (g.player.x + 5)) <= 0)`,
      most,
      arg: { still: 0, hop: 0, dir: null },
    }),
    // `control` pressed on the first step `when` holds, `hold` held until then.
    press: (control, when, most, hold = {}) => ({ press: control, when: until(when), hold, most }),
  };
  return {
    spec,
    run: inPage,
    // Specs one after another in the page, with no step lost between them: a list of their results.
    chain: (...specs) => inPage(specs),
    fly: (points, limit) => inPage(spec.fly(points, limit)),
    drive: (body, u, most, arg) => inPage(spec.drive(body, u, most, arg)),
    wait: (u, most) => inPage(spec.wait(u, most)),
    burn: (u, most, also) => inPage(spec.burn(u, most, also)),
    walkTo: (x, most) => inPage(spec.walkTo(x, most)),
    press: (control, when, most, hold) => inPage(spec.press(control, when, most, hold)),
    // Controls held, as a walk is, until: what three's play calls a walk.
    holdUntil: (controls, u, most) => inPage(spec.drive(controls, u, most)),
    // A record kept in the page every step: `window[name]`, an array, `fn` (text of a function of `g`)
    // pushing a row. Kept as long as the page, and put in place again only if it is not there.
    record: (name, fn, max = 40000) =>
      read(
        async ([name, fn, max]) => {
          const m = await import('/tools/plays/pilot.js');
          if (Array.isArray(window[name]) && m.desk().watchers.has(name)) return false;
          if (!Array.isArray(window[name])) window[name] = [];
          const row = new Function('g', `return (${fn})(g);`);
          m.watch(name, (g) => {
            const rec = window[name];
            rec.push(row(g));
            if (rec.length > max) rec.splice(0, max / 4);
          });
          return true;
        },
        [name, fn, max],
      ),
  };
}
