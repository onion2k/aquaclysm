// The wanderer: a player that knows nothing, run inside the page so that it decides on the game's
// own clock and not on the round trips of a tool driving it from outside. It is handed to the page
// by tools/wander.mjs (`page.evaluate(wanderer, opts)`), so it must hold everything it uses: it is
// one function, and it reaches nothing outside itself but the page's test API and the kinds.
//
// It plays only through the controls (`sluice.hold`), as a player's fingers would, and never moves
// the player or writes the game. Each decision is a short plan of controls held for so many steps,
// chosen by one seeded generator:
//
//   a jump    a burn of some length one way or straight up, a coast with the jet off, a pause:
//             what takes a ledge. Random flights alone (taps, as tools/reach.mjs draws its trial
//             flights) were seen to keep a wander on level one's floor for ten minutes, since the
//             search's flights set off again and again from every ledge and a wanderer's do not.
//   a tap     a random flight or walk, drawn as tools/reach.mjs draws them.
//   a steer   towards something it meets that could be worked by flying into it and that one burn
//             could carry it to: a goal it has not yet met that is not the way out, a lever, a gift
//             on its plinth. One high over its head does not draw it, since steering for it only
//             keeps it jumping on the spot underneath; instead it draws jumps its way, fewer with
//             every try, so that one it cannot find a way to stops holding it.
//
// It remembers where it has been, as anyone would. From ground it has hardly stood on (a ledge just
// landed on) it jumps rather than taps, since taps walk it off again; and a jump goes, now and then,
// for the square nearby it has seen least of, up to two over its head, that square counting as half
// seen for the trying, so that one behind a wall stops drawing it. Once it holds the freeze tool it
// presses it now and then. Where the game wants the down burn (in water, over ice it can reach) it
// now and then holds it for a while, walking one way or the other or not, and lets go: a dive, or a
// burn down through what it stands on. What it did, and where the player was, it notes in `window.__wander` for
// the tool to read and keep. `kinds` is where the kinds are imported from, for a run of it in Node.
//
// It climbs slowly all the same: in Node, on level one with no liquid, it opened the first valve in
// about half of its ten-minute wanders. A wander covers what it covers, and says so (`run.json`).
export async function wanderer({ seed, reach = 200, lift = 80, steer = 0.4, jump = 0.55, curious = 0.5, freeze = 0.06, down = 0.3, kinds = '/src/parts/index.js' }) {
  const KINDS = await import(kinds);
  let a = seed >>> 0;
  const rnd = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  // `paused` lets go of every control and decides nothing, while the tool carries the player to a
  // stage; `reseed(n)` begins its generator again, for a run begun again; `squares` is every square
  // of 32 pixels the middle of the player's box has been in since the tool last emptied it, looked
  // at every frame so that a fast flight through a square is not missed between samples.
  const W = (window.__wander = { did: [], where: [], squares: new Set(), decisions: 0, running: true, paused: false });
  W.reseed = (n) => {
    a = n >>> 0;
    plan = [];
    until = -1;
  };
  const pw = sluice.tuning.playerW;
  const ph = sluice.tuning.playerH;
  const NONE = { left: false, right: false, jet: false, freeze: false, down: false };
  let plan = [];
  let until = -1;
  let release = -1;
  let held = NONE;
  let game = null;
  let lastWhere = -1;
  // How many half seconds it has spent in each square of 32 pixels, over every run.
  const visits = new Map();
  // How many jumps it has made towards each thing it could see and not reach, by id, over every run.
  const tries = new Map();
  const seenAt = (x, y) => visits.get(`${Math.floor(x / 32)},${Math.floor(y / 32)}`) ?? 0;
  // What it could work by flying into, in the game being played: a part whose kind is a goal and
  // has no `touch` (a valve, a lever: the way out is a goal that is touched, and is not steered
  // for), or whose kind gives something on a touch and counts nothing (a plinth). A goal it has met
  // stops drawing it, but for one whose kind can be worked again (a lever), which draws it less.
  const targets = (g) =>
    g.parts.flatMap((p) => {
      const k = KINDS[p.kind];
      if (!k?.box) return [];
      const goal = k.goal && !k.touch;
      const gift = !k.goal && k.touch && !k.tally;
      if (!goal && !gift) return [];
      const again = goal && !!k.work;
      if (p.out > 0 && !again) return [];
      return [{ p, k, weight: p.out > 0 ? 0.25 : 1 }];
    });
  const press = (next) => {
    if (next.left === held.left && next.right === held.right && next.jet === held.jet && next.freeze === held.freeze && !!next.down === !!held.down) return;
    held = next;
    sluice.hold(next);
  };
  const way = (d, jet) => ({ left: d < 0, right: d > 0, jet, freeze: false });
  const decide = (g) => {
    const p = g.player;
    const cx = p.x + pw / 2;
    const cy = p.y + ph / 2;
    const near = targets(g)
      .map((o) => {
        const b = o.k.box(o.p);
        return { ...o, x: b.x + b.w / 2, y: b.y + b.h / 2 };
      })
      .filter((o) => Math.abs(o.x - cx) < reach && o.y > p.y - lift && o.y < p.y + reach);
    const pick = near.length && rnd() < steer ? near.find((o) => rnd() < o.weight) : null;
    if (pick) {
      const dx = pick.x - cx;
      return { why: pick.p.id, plan: [[way(dx < -3 ? -1 : dx > 3 ? 1 : 0, pick.y < p.y + ph - 4 && rnd() < 0.85), 6 + Math.floor(rnd() * 30)]] };
    }
    // Something on the screen out of one burn's reach draws jumps its way, as a valve seen high up
    // draws a player to find a way to it; less with every try, so that one it cannot find a way
    // to stops holding it.
    const seen = targets(g)
      .map((o) => {
        const b = o.k.box(o.p);
        return { ...o, x: b.x + b.w / 2, y: b.y + b.h / 2 };
      })
      .filter((o) => Math.abs(o.x - cx) < 240 && Math.abs(o.y - cy) < 135);
    const far = seen.length ? seen[Math.floor(rnd() * seen.length)] : null;
    if (far && rnd() < steer / (1 + (tries.get(far.p.id) ?? 0) / 20)) {
      tries.set(far.p.id, (tries.get(far.p.id) ?? 0) + 1);
      const d = Math.sign(far.x - cx);
      return { why: `towards ${far.p.id}`, plan: [[way(d, true), 20 + Math.floor(rnd() * 40)], [way(rnd() < 0.7 ? d : 0, false), Math.floor(rnd() * 30)], [NONE, Math.floor(rnd() * 15)]] };
    }
    // Somewhere it has hardly stood before (a ledge just landed on) it jumps from, rather than tap
    // about and so walk off it: from a new ledge is where the next one is got to.
    const novel = p.onGround && seenAt(cx, cy) <= 4;
    if (rnd() < (novel ? 0.9 : jump)) {
      let d = Math.floor(rnd() * 3) - 1;
      let why = 'jump';
      let burn = 8 + Math.floor(rnd() * 50);
      // Now and then for the square nearby it has seen least of, up to two over its head: a jump
      // that way, burning for longer the higher it is.
      if (rnd() < curious) {
        let best = null;
        for (let dx = -3; dx <= 3; dx++)
          for (let dy = -2; dy <= 1; dy++) {
            if (!dx && !dy) continue;
            const n = seenAt(cx + dx * 32, cy + dy * 32) + rnd() * 0.5;
            if (!best || n < best.n) best = { n, dx, dy };
          }
        d = Math.sign(best.dx);
        if (best.dy < 0) burn = 25 + Math.floor(rnd() * 35);
        // A square tried for counts as half seen whether it was got to or not, so that one behind a
        // wall stops drawing it after a few tries, as a player gives up on a wall.
        const sq = `${Math.floor((cx + best.dx * 32) / 32)},${Math.floor((cy + best.dy * 32) / 32)}`;
        visits.set(sq, (visits.get(sq) ?? 0) + 2);
        why += `+seek${best.dx},${best.dy}`;
      }
      const coast = Math.floor(rnd() * 40);
      const rest = Math.floor(rnd() * 25);
      return { why, plan: [[way(d, true), burn], [way(rnd() < 0.7 ? d : 0, false), coast], [NONE, rest]] };
    }
    const d = rnd();
    return { why: 'tap', plan: [[{ left: d < 0.35, right: d > 0.55, jet: rnd() < 0.55, freeze: false }, 4 + Math.floor(rnd() * 30)]] };
  };
  const next = (g, t) => {
    if (!plan.length) {
      const p = g.player;
      const made = decide(g);
      plan = made.plan;
      // Where the down burn has a use, now and then a dive or a burn in place, and then let go.
      if (g.wants.down && rnd() < down) {
        const d = rnd();
        plan = [[{ ...NONE, left: d < 0.25, right: d > 0.75, down: true }, 15 + Math.floor(rnd() * 60)], [NONE, Math.floor(rnd() * 30)]];
        made.why += '+down';
      }
      if (g.wants.freeze && rnd() < freeze) {
        plan[0][0] = { ...plan[0][0], freeze: true };
        release = t + 3 / 60;
        made.why += '+freeze';
      }
      W.decisions++;
      W.did.push([+t.toFixed(3), ...['left', 'right', 'jet', 'freeze'].map((k) => (plan[0][0][k] ? 1 : 0)), Math.round(p.x), Math.round(p.y), made.why, plan.map(([, s]) => s).join('/')]);
      if (W.did.length > 20000) W.did.splice(0, W.did.length - 20000);
    }
    const [controls, steps] = plan.shift();
    until = t + steps / 60;
    press(controls);
  };
  const frame = () => {
    if (!W.running) return press(NONE);
    requestAnimationFrame(frame);
    const g = sluice.game;
    // A game made again (a restart) starts its clock again, and its decisions with it.
    if (g !== game) {
      game = g;
      plan = [];
      until = -1;
      release = -1;
      lastWhere = -1;
    }
    if (sluice.shell.state !== 'playing') return;
    const t = g.time;
    if (W.paused) {
      press(NONE);
      plan = [];
      until = -1;
      release = -1;
      return;
    }
    if (release >= 0 && t >= release) {
      release = -1;
      press({ ...held, freeze: false });
    }
    if (t >= until) next(g, t);
    W.squares.add(`${Math.floor((g.player.x + pw / 2) / 32)},${Math.floor((g.player.y + ph / 2) / 32)}`);
    if (t - lastWhere >= 0.5) {
      lastWhere = t;
      const p = g.player;
      const sq = `${Math.floor((p.x + pw / 2) / 32)},${Math.floor((p.y + ph / 2) / 32)}`;
      visits.set(sq, (visits.get(sq) ?? 0) + 1);
      W.where.push([+t.toFixed(3), Math.round(p.x), Math.round(p.y), Math.round(p.vx), Math.round(p.vy), p.onGround ? 1 : 0, +p.wet.toFixed(2), +p.fuel.toFixed(2)]);
      if (W.where.length > 20000) W.where.splice(0, W.where.length - 20000);
    }
  };
  requestAnimationFrame(frame);
}
