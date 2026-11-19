// The lever's own check, in Node with no liquid: it is thrown once a visit and not again for half
// a second, says so with its state, is drawn in each state by its shape, and is worked by
// tools/reach.mjs; and the search finds its way through a made-up level with the lever either
// way, where it swings a flap across one of two doorways.
//
//   node tools/kinds/lever.mjs
import '../steady.mjs';
import { sheet, maskOf, TILE, W, H, ROCK, levelSize } from '../../src/level.js';
import { LEVELS } from '../../src/levels/index.js';
import { createGame } from '../../src/game.js';
import { REST } from '../../src/parts/lever.js';
import { listEvents } from '../../src/game.js';
import * as KINDS from '../../src/parts/index.js';
import PICTURES from '../../src/pictures/lever.js';
import { placeOf } from '../../src/pictures/place.js';
import { explore, met } from '../reach.mjs';
import { T } from '../../src/tuning.js';
import { C } from '../../src/palette.js';
import { check, done, play, recorder, sparks } from './routing/kit.mjs';

// A room ten tiles high, the floor at row 56, with a lever on the floor at tile x and whatever
// else is handed in.
function room(parts, walls = () => {}) {
  const { tiles, fill } = sheet();
  fill(0, 0, W - 1, 1, ROCK);
  fill(0, 56, W - 1, H - 1, ROCK);
  fill(0, 0, 1, H - 1, ROCK);
  fill(0, 0, W - 1, 45, ROCK);
  fill(60, 0, W - 1, H - 1, ROCK);
  walls(fill);
  return { id: 'lever', tiles, base: maskOf(tiles), start: { x: 4 * TILE, y: 56 * TILE - T.playerH }, parts };
}

console.log('-- the rule, with the player walking into it');
{
  const lv = room([{ kind: 'lever', id: 'l', x: 12, y: 54 }]);
  const s = play(lv);
  const l = s.g.byId.l;
  const throws = () => s.said.filter((e) => e.type === 'lever');
  check('it starts off, its out 0, and nothing is said standing still', !l.on && l.out === 0 && (s.run(30), throws().length === 0));
  // Walk right into it, stop there, and stand there for two seconds.
  for (let i = 0; i < 300 && !l.on; i++) s.step({ right: true });
  s.run(120, {});
  const one = throws();
  check('walked into, it is thrown once and says so', one.length === 1 && l.on && l.out === 1, `${one.length} throws`);
  check('the throw is said with where it is, which way it went and its id', one[0] && one[0].on === 1 && one[0].id === 'l' && one[0].x === (12 + 1) * TILE && one[0].y === (54 + 1) * TILE);
  check('standing in it for two seconds does not throw it again', throws().length === 1 && s.g.player.x + T.playerW > l.box.x && s.g.player.x < l.box.x + l.box.w);
  // Step out of it, and straight back in, inside half a second of the throw.
  const s2 = play(lv);
  const l2 = s2.g.byId.l;
  s2.g.player.x = l2.box.x - T.playerW - 1;
  s2.step({ right: true });
  s2.run(4, { right: true });
  const thrownAt = s2.said.find((e) => e.type === 'lever')?.time;
  s2.g.player.x = l2.box.x - T.playerW - 4;
  s2.run(3, {});
  s2.run(6, { right: true });
  const back = s2.said.filter((e) => e.type === 'lever');
  check('a visit that begins within half a second of a throw does not throw it', thrownAt !== undefined && back.length === 1 && s2.g.time - thrownAt < 0.5 && l2.on, `${back.length} throws, ${(s2.g.time - thrownAt).toFixed(2)}s after`);
  s2.run(60, {});
  check('nor does staying in it after the half second is up', s2.said.filter((e) => e.type === 'lever').length === 1);
  s2.g.player.x = l2.box.x - T.playerW - 4;
  s2.run(3, {});
  s2.run(8, { right: true });
  const again = s2.said.filter((e) => e.type === 'lever');
  check('a visit after the half second throws it back, and says it is off', again.length === 2 && !l2.on && l2.out === 0 && again[1].on === 0);
  // Run straight through at full speed: one visit, one throw.
  const s3 = play(lv);
  Object.assign(s3.g.player, { x: 5 * TILE, vx: T.maxRun });
  s3.run(120, { right: true });
  check('run straight through at full speed, it is thrown once', s3.said.filter((e) => e.type === 'lever').length === 1 && s3.g.player.x > l.box.x + l.box.w);
  const on = play(room([{ kind: 'lever', id: 'l', x: 12, y: 54, on: true }]));
  check('one that starts on starts with its out at 1', on.g.byId.l.on && on.g.byId.l.out === 1);
  const worked = play(lv).g.byId.l;
  KINDS.lever.work(worked);
  check('worked for tools/reach.mjs, it is thrown once from where it starts', worked.on && worked.out === 1);
  check('its event is in the list the sound is held to, with its fields', listEvents().some((e) => e.name === 'lever' && e.fields.join() === 'x,y,on' && e.from.includes('lever')));
}

console.log('-- the picture');
{
  const { make, wrong } = recorder();
  const lv = room([{ kind: 'lever', id: 'l', x: 12, y: 54 }]);
  const s = play(lv);
  const l = s.g.byId.l;
  const view = { x: 0, y: 300, w: 480, h: 270, clock: 1, place: placeOf(lv) };
  const draw = () => {
    const c = make(1440, 512);
    PICTURES.front(c.getContext('2d'), l, s.g, view);
    return c.rects;
  };
  const off = draw();
  l.on = true;
  l.out = 1;
  l.swing = 1;
  const onRects = draw();
  // Which side of the pivot the ball on the end of the handle is drawn: the one rectangle three
  // pixels square that is not the iron of the dial, whatever its colour.
  const side = (rects) => {
    const ball = rects.filter(([, , w, h, c]) => w === 3 && h === 3 && c !== C.slate);
    return ball.length === 1 ? Math.sign(ball[0][0] + 1.5 - (l.box.x + l.box.w / 2)) : 0;
  };
  check('off and on, it is drawn whole pixels in the palette, rectangles only', wrong.size === 0 && off.length > 10, [...wrong].join('; '));
  check('off, the handle leans left; on, it leans right: the state is in its shape', side(off) === -1 && side(onRects) === 1);
  const lit = [];
  PICTURES.lights(l, s.g, (x, y, light) => lit.push(light), view.place);
  check('and its light is the on one when on', lit.length === 1 && lit[0] === PICTURES.knobs.lights.leverOn);
  l.swing = 0.5;
  check('half-way through a throw it draws a third picture', JSON.stringify(draw()) !== JSON.stringify(off) && JSON.stringify(draw()) !== JSON.stringify(onRects));
}

console.log('-- the wire, in a made-up room with a flap and a tank to drive');
{
  const { make, wrong } = recorder();
  // The room of `room`, with a flap hinged at tile (30, 50) and a tank whose plug is at tiles 40 and
  // 41 of row 50, both driven by the lever at tile (12, 54); `lever` is what is added to its entry.
  const wired = (lever = {}, drives = ['f', 't']) => {
    const { tiles, fill, tank } = sheet();
    fill(0, 0, W - 1, 1, ROCK);
    fill(0, 56, W - 1, H - 1, ROCK);
    fill(0, 0, 1, H - 1, ROCK);
    fill(0, 0, W - 1, 45, ROCK);
    fill(60, 0, W - 1, H - 1, ROCK);
    const t = tank(36, 46, 46, 50, 40, 41);
    const parts = [
      { kind: 'lever', id: 'l', x: 12, y: 54, ...lever },
      ...(drives.includes('f') ? [{ kind: 'flap', id: 'f', from: 'l', x: 30, y: 50, len: 3, a: 90, b: 0 }] : []),
      ...(drives.includes('t') ? [{ kind: 'tank', id: 't', from: 'l', ...t }] : []),
    ];
    return { id: 'wired', tiles, base: maskOf(tiles), start: { x: 4 * TILE, y: 56 * TILE - T.playerH }, parts };
  };
  // What the lever draws over the whole level: every rectangle, and where the lights come from.
  const drawn = (lv, state = {}, clock = 1) => {
    const s = play(lv);
    const l = s.g.byId.l;
    Object.assign(l, state);
    const c = make(W * TILE, H * TILE);
    PICTURES.front(c.getContext('2d'), l, s.g, { x: 0, y: 0, w: W * TILE, h: H * TILE, clock, place: placeOf(lv) });
    const lit = [];
    PICTURES.lights(l, s.g, (x, y, light, scale) => lit.push({ x, y, light, scale }), placeOf(lv));
    return { rects: c.rects, lit };
  };
  const only = drawn(wired({}, []));
  // What the wire adds to the lever's own drawing.
  const added = (lv, state, clock) => {
    const got = drawn(lv, state, clock);
    const own = new Set(only.rects.map((r) => r.join()));
    return { ...got, wire: got.rects.filter((r) => !own.has(r.join())) };
  };

  // Where each wire ends, where the route turns, and the route from the mount, said here from the
  // room and not from the picture: out of the right of the mount to the middle of the tile beside it,
  // upright to the height of the part, then across.
  const stub = { x: (12 + 2) * TILE + TILE / 2, y: (54 + 2) * TILE - 4 };
  const flapEnd = { x: 30 * TILE, y: 50 * TILE };
  const tankEnd = { x: (40 + 1) * TILE, y: (50 + 1) * TILE + 4 };
  const route = (...via) => [{ x: (12 + 2) * TILE - 2, y: stub.y }, stub, ...via.flatMap((p, i) => (p.x !== (via[i - 1] ?? stub).x && p.y !== (via[i - 1] ?? stub).y ? [{ x: (via[i - 1] ?? stub).x, y: p.y }, p] : [p]))];
  const legsOf = (pts) => pts.slice(1).map((b, i) => ({ a: pts[i], b }));
  // A rectangle is on a route when it is within a lamp's reach of one of its legs, and a route is
  // followed when some rectangle covers each of its ends and its corners.
  const onRoute = (r, pts) => legsOf(pts).some(({ a, b }) => r[0] >= Math.min(a.x, b.x) - 4 && r[0] + r[2] <= Math.max(a.x, b.x) + 5 && r[1] >= Math.min(a.y, b.y) - 4 && r[1] + r[3] <= Math.max(a.y, b.y) + 5);
  const covers = (rects, p) => rects.some(([x, y, w, h]) => p.x >= x && p.x < x + w && p.y >= y && p.y < y + h);
  const toFlap = route(flapEnd);
  const toTank = route(tankEnd);

  const lv = wired();
  const off = added(lv);
  check('drawn in its own room, the wire is whole pixels in the palette, rectangles and cut copies only', wrong.size === 0 && off.wire.length > 20, [...wrong].join('; '));
  check('it runs from the lever to each part it drives: the route is covered at its ends and its corners', [...toFlap, ...toTank].every((p) => covers(off.wire, p)), 'every point');
  check('and lamps lie on those routes and nowhere else', off.wire.every((r) => onRoute(r, toFlap) || onRoute(r, toTank)), `${off.wire.filter((r) => !(onRoute(r, toFlap) || onRoute(r, toTank))).length} off it of ${off.wire.length}`);
  check('it ends in a larger lamp on each part: seven pixels where the others are five', [flapEnd, tankEnd].every((e) => off.wire.some(([x, y, w, h]) => w === 7 && h === 7 && x === e.x - 3 && y === e.y - 3)) && off.wire.some((r) => r[2] === 5 && r[3] === 5));
  const lonely = added(wired({}, ['f']));
  check('a lever that drives a flap alone has no wire to the tank, and one that drives nothing has none', lonely.wire.every((r) => onRoute(r, toFlap)) && !lonely.wire.some((r) => covers([r], tankEnd)) && added(wired({}, [])).wire.length === 0);
  const none = added(wired({ wire: false }));
  check('with `wire: false` it draws none, but what a lever draws', none.wire.length === 0 && none.rects.length === only.rects.length);
  check('and when the lever is moved to the other side of what it drives, its wire leaves from the other side of its mount', (() => {
    const left = added(wired({ x: 44, y: 54 }));
    return left.wire.length > 0 && left.wire.some((r) => r[0] < 44 * TILE) && !left.wire.some((r) => r[0] > 44 * TILE + 16 && r[1] > 54 * TILE);
  })());

  // Corners given by hand are followed, in tiles, the half of a tile reaching the middle of it.
  const hand = added(wired({ wire: { f: [{ x: 14, y: 46 }, { x: 29.5, y: 46 }, { x: 29.5, y: 49.5 }] } }, ['f']));
  const high = { x: 14 * TILE + TILE / 2, y: 46 * TILE + TILE / 2 };
  check(
    'corners given on the entry are followed, and the worked-out route is left',
    covers(hand.wire, high) && covers(hand.wire, { x: 30 * TILE - 2 * TILE, y: high.y }) && covers(hand.wire, flapEnd) && !covers(hand.wire, { x: 180, y: flapEnd.y }) && hand.wire.every((r) => r[1] >= high.y - 4),
    'up to the corner, across, and down to the hinge',
  );
  const bad = (wire) => {
    try {
      createGame(wired({ wire }, ['f']));
      return false;
    } catch (e) {
      return /lever "l"/.test(e.message);
    }
  };
  check('a wire that is not false or a list of corners for a part there is, is refused by the lever\'s name', bad(3) && bad({ f: 3 }) && bad({ f: [{ x: 1 }] }) && bad({ nothere: [] }) && !bad({ f: [{ x: 14, y: 46 }] }) && !bad(false));

  // Dark off, lit on: the lenses, and the lights. Where one copy is drawn over another, the later
  // shows, so a lamp's colour is that of the last rectangle that covers its middle; a lamp is a
  // bezel five pixels square, or seven at a part.
  const lamps = (rects) => {
    const all = rects.filter((r) => (r[2] === 5 || r[2] === 7) && r[2] === r[3] && r[4] === C.slate && r[0] > 14 * TILE).map((r) => ({ ...centre(r), size: r[2] }));
    // Two wires leaving by the same stub lay lamps over one another where they part: those are not read.
    return all
      .filter((l) => all.every((o) => o === l || (o.x === l.x && o.y === l.y) || Math.max(Math.abs(o.x - l.x), Math.abs(o.y - l.y)) > 6))
      .map((l) => ({ ...l, colour: rects.findLast(([x, y, w, h]) => w < l.size && h < l.size && l.x >= x && l.x < x + w && l.y >= y && l.y < y + h)?.[4] }));
  };
  const centre = (r) => ({ x: r[0] + (r[2] - 1) / 2, y: r[1] + (r[3] - 1) / 2 });
  const on = added(lv, { on: true, out: 1, swing: 1 });
  check('off, every lens is dark and no light is given along the line, nor at the parts: only the notch\'s', lamps(off.wire).length >= 10 && lamps(off.wire).every((l) => l.colour === C.deep) && off.lit.length === 1);
  check(
    'on, every lens is lime, and a small light is given at some lamps and at each part, in the picture\'s own',
    lamps(on.wire).length >= 10 && lamps(on.wire).every((l) => l.colour === C.lime) && on.lit.length >= 4 && on.lit.every((p, i) => i === 0 || covers(on.wire, p)) && [flapEnd, tankEnd].every((e) => on.lit.some((p) => p.x === e.x && p.y === e.y)) && on.lit.filter((p) => p.light === PICTURES.knobs.lights.wire).length >= 2,
  );

  // Half-way through the rest after a throw, those lamps nearer than half the route are the new state.
  const length = (pts) => legsOf(pts).reduce((n, { a, b }) => n + Math.abs(b.x - a.x) + Math.abs(b.y - a.y), 0);
  const along = (pts, p) => {
    let at = 0;
    for (const { a, b } of legsOf(pts)) {
      if (p.x >= Math.min(a.x, b.x) - 1 && p.x <= Math.max(a.x, b.x) + 1 && p.y >= Math.min(a.y, b.y) - 1 && p.y <= Math.max(a.y, b.y) + 1) return at + Math.abs(p.x - a.x) + Math.abs(p.y - a.y);
      at += Math.abs(b.x - a.x) + Math.abs(b.y - a.y);
    }
    return Infinity;
  };
  const flapOnly = wired({}, ['f']);
  const mid = length(toFlap) / 2;
  for (const now of [true, false]) {
    const half = added(flapOnly, { on: now, out: now ? 1 : 0, swing: now ? 1 : 0, rest: REST / 2 });
    const [fresh, old] = now ? [C.lime, C.deep] : [C.deep, C.lime];
    const all = lamps(half.wire).map((l) => ({ ...l, d: along(toFlap, l) }));
    const near = all.filter((l) => l.d < mid - 6);
    const far = all.filter((l) => l.d > mid + 6);
    const wrongOnes = near.filter((l) => l.colour !== fresh).length + far.filter((l) => l.colour !== old).length;
    check(`half-way through the rest after being thrown ${now ? 'on' : 'off'}, lamps nearer than half the route are ${now ? 'lit' : 'dark'} and those beyond it ${now ? 'dark' : 'lit'}`, near.length >= 3 && far.length >= 3 && wrongOnes === 0, `${near.length} nearer, ${far.length} beyond, ${wrongOnes} wrong`);
    // The lights follow the lamps: a lit one only where the line is lit.
    const lights = half.lit.slice(1);
    check(`and the line's lights are given only where it is lit then`, lights.every((p) => (along(toFlap, p) < mid + 8) === now) , `${lights.length} lights`);
  }
  const early = lamps(added(flapOnly, { on: true, out: 1, swing: 1, rest: REST }).wire);
  check('at the throw itself the whole line is as it was', early.length >= 5 && early.every((l) => l.colour === C.deep), `${early.length} lamps`);
  const a = added(lv, { on: true, out: 1, swing: 1, rest: 0 }, 1.0);
  const b = added(lv, { on: true, out: 1, swing: 1, rest: 0 }, 7.3);
  check('at rest, two frames at different clocks draw the same rectangles and copies', JSON.stringify(a.rects) === JSON.stringify(b.rects) && JSON.stringify(a.lit) === JSON.stringify(b.lit));
  // Nothing is drawn far from the screen: a view of the room's far corner has none of the wire in it.
  const farOff = (() => {
    const s = play(lv);
    const c = make(480, 270);
    PICTURES.front(c.getContext('2d'), s.g.byId.l, s.g, { x: 0, y: 0, w: 60, h: 60, clock: 1, place: placeOf(lv) });
    return c.rects.length;
  })();
  check('a screen that sees none of the lever or its wire is drawn none of it', farOff === 0, `${farOff} rectangles`);
}

console.log('-- the wire, over the five real levels');
{
  const { make } = recorder();
  const missing = [];
  const strays = [];
  let wires = 0;
  let levers = 0;
  for (const entry of LEVELS) {
    const lv = entry.build();
    const place = placeOf(lv);
    const g = createGame(lv);
    for (const part of lv.parts.filter((p) => p.kind === 'lever')) {
      levers++;
      // The view is the whole level, whatever size it says: a lamp a tall level's lever draws is far down it.
      const size = levelSize(lv);
      const c = make(size.pxW, size.pxH);
      PICTURES.front(c.getContext('2d'), g.byId[part.id], g, { x: 0, y: 0, w: size.pxW, h: size.pxH, clock: 1, place });
      if (part.wire === false) {
        // The mains draw none: nothing of them is far from the lever.
        const far = c.rects.filter(([x, y]) => Math.abs(x - part.x * TILE) > 24 || Math.abs(y - part.y * TILE) > 24);
        if (far.length) strays.push(`${entry.id} "${part.id}" says wire: false and draws ${far.length} rectangles away from itself`);
        continue;
      }
      for (const id of place.driven(part.id)) {
        const end = place.socket(id);
        if (!end) missing.push(`${entry.id}: lever "${part.id}" drives "${id}" (${place.byId[id].kind}), whose picture gives no socket`);
        else if (c.rects.some(([x, y, w, h]) => w === 7 && h === 7 && x === end.x - 3 && y === end.y - 3)) wires++;
        else missing.push(`${entry.id}: lever "${part.id}" draws no lamp at the socket of "${id}"`);
      }
    }
  }
  check('every part that a lever drives has a socket, and a lamp is drawn on it, or the lever says wire: false', missing.length === 0, missing.slice(0, 4).join('; ') || `${wires} wires of ${levers} levers`);
  check('and a lever that says wire: false draws none', strays.length === 0, strays.slice(0, 3).join('; '));
  check('a level\'s mains are the levers that say so, and no other lever does', LEVELS.every((e) => e.build().parts.filter((p) => p.kind === 'lever' && p.wire === false).every((p) => p.id === 'mains')));
}

console.log('-- the effects');
{
  const s = play(room([{ kind: 'lever', id: 'l', x: 12, y: 54 }]));
  const l = s.g.byId.l;
  const thrown = await sparks(s.g, { type: 'lever', x: l.box.x + 8, y: l.box.y + 8, on: 1, id: 'l' });
  check('a throw throws up sparks, and the effects never write to the game', thrown.made > 0 && !thrown.wrote, `${thrown.made} particles`);
}

console.log('-- tools/reach.mjs, with the lever either way');
{
  // A wall across the room at tile 20 with two doorways, one high and one low, and a flap hinged
  // on the wall between them: off, it hangs down across the low doorway; on, it stands up across
  // the high one. The lever is on the near side, and the exit beyond.
  const level = (lever = { x: 8, y: 54 }, high = true) =>
    room(
      [
        { kind: 'lever', id: 'route', ...lever },
        { kind: 'flap', id: 'flap', from: 'route', x: 20, y: 50, len: 6, a: 90, b: 270 },
        { kind: 'exit', id: 'exit', x: 40 * TILE, y: 51 * TILE, w: 24, h: 40 },
      ],
      (fill) => {
        fill(20, 46, 20, 55, ROCK);
        fill(20, 50, 20, 50, ROCK);
        fill(20, 51, 20, 55, 0);
        if (high) fill(20, 46, 20, 49, 0);
      },
    );
  const ways = level();
  const lever = explore(ways, { worked: [], reach: ['exit', 'route'], not: [] });
  check('off, the flap across the low doorway, the exit is found and nowhere is stuck', met('exit', lever) && !lever.stuck.length && !lever.unsettled, `${lever.rests} resting places, ${lever.stuck.length} stuck`);
  const thrown = explore(ways, { worked: ['route'], reach: ['exit'], not: [] });
  check('on, the flap across the high doorway, the exit is found and nowhere is stuck', met('exit', thrown) && !thrown.stuck.length && !thrown.unsettled, `${thrown.rests} resting places, ${thrown.stuck.length} stuck`);
  // The search can tell when it cannot: the high doorway walled up and the lever beyond the wall.
  const shut = explore(level({ x: 30, y: 54 }, false), { worked: [], reach: ['exit'], not: [] });
  check('and with the lever behind the shut doorway and no other way, it finds neither', !met('exit', shut) && !met('route', shut), `reached ${[...shut.reached].join(', ') || 'nothing'}`);
}

done('the lever holds');
