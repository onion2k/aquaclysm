// The lever's own check, in Node with no liquid: it is thrown once a visit and not again for half
// a second, says so with its state, is drawn in each state by its shape, and is worked by
// tools/reach.mjs; and the search finds its way through a made-up level with the lever either
// way, where it swings a flap across one of two doorways.
//
//   node tools/kinds/lever.mjs
import '../steady.mjs';
import { sheet, maskOf, TILE, W, H, ROCK } from '../../src/level.js';
import { listEvents } from '../../src/game.js';
import * as KINDS from '../../src/parts/index.js';
import PICTURES from '../../src/pictures/lever.js';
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
  const view = { x: 0, y: 300, w: 480, h: 270, clock: 1 };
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
  PICTURES.lights(l, s.g, (x, y, light) => lit.push(light));
  check('and its light is the on one when on', lit.length === 1 && lit[0] === PICTURES.knobs.lights.leverOn);
  l.swing = 0.5;
  check('half-way through a throw it draws a third picture', JSON.stringify(draw()) !== JSON.stringify(off) && JSON.stringify(draw()) !== JSON.stringify(onRects));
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
