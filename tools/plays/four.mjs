// Level four, Undertow, played through by tools/play.mjs on the real liquid: each of its five beats
// worked in order with the down burn, and the water seen to do what each beat says it does.
//
//   1. the step down: the slab of ice in the start room's floor is walked onto and holds, burnt
//      through standing in about a second (hovered over with the jet, as a player who has not found
//      the down burn would, it takes nearly three), and the player drops into deep water and floats
//      without touching its floor
//   2. the first dive: afloat over the bait the magnet does not bring it up, and the wall picture of
//      the dive beside them beckons; a dive takes it, the picture rests, and let go the player comes
//      back up; afloat against the cistern's wall they do not get past it, and a dive under it brings
//      them up on the far side, by the gem under it
//   3. the plug: the basin's door is shut and its wheel still while the lid holds; a dive onto the
//      lid, burning on, opens it under water, the basin runs down through the wheel, the door opens,
//      the player comes down with the water, and the basin's drain waters the first sprout
//   4. the shaft: the dry shaft is too tall for the twin burner held straight up; the valve at its
//      foot floods it, the player floats up it to the ledge at its top, and the shaft's water waters
//      the sprout in the chamber beside it
//   5. the deep: a dive through the window under the line into the chamber, and up its top to the
//      high corridor; the ice in its floor burnt through standing, straight down into the deep (the
//      route for the quick, against the walk round); under the first overhang and then the second
//      the player floats up against its underside and rests, and the tank comes back; back up at the
//      surface, one dive held from there brings the feet to the floor with the tank to spare, and
//      the lid on it is burnt open in at most two dives from the surface; the deep runs out through
//      the last wheel, the door opens within thirty seconds of the lid going, the last sprout is
//      watered and the exit is walked to
//
// and off the main line, the golden gem in the sunken chamber under the second overhang. The real
// controls are held for every walk, burn, dive and flight (`hold({ left, right, jet, down })`, from
// inside the page, every step of the game, by the plays' pilot: so at any speed alike). Between beats the player is moved (`teleport`) only where it is said
// in a comment; tools/reach.mjs is what shows the way between can be flown. What is timed is timed
// by the game's clock.
//
// It is a set-up and then beats, each begun at a stage of the level (tools/beats.js).
import { TILE } from '../../src/level.js';
import { T } from '../../src/tuning.js';
import { pilotFor } from './pilot.js';
import { boxesOf } from '../water/boxes.js';

export function setup({ read, teleport, parts, byId }) {
  const gems = parts.filter((p) => p.kind === 'gem');
  const gem = (n) => gems[n - 1];
  const sensor = (id) => read((id) => Math.round(sluice.sensors[sluice.game.byId[id].slot * 4]), id);
  const feetAt = (x, feet) => teleport(x - T.playerW / 2, feet - T.playerH);
  const f1 = (v) => v.toFixed(1);
  const { slab, cistern, basinWater, lid, flood, deepWater, lid2, quick } = byId;
  // Where the water's surfaces are, from the pits laid over them: a pit's top is its water's line.
  const line = { cistern: cistern.y * TILE, basin: basinWater.y * TILE, shaft: flood.y * TILE, deep: deepWater.y * TILE };

  // Drives the real controls from inside the page, every step of the game (the plays' pilot,
  // tools/plays/pilot.js), until `until` (a line of script about `g`, the game, `t`, the seconds since
  // it began, and `arg`) is true or `most` seconds of the game's clock have gone. `body` gives the
  // controls for a step, `k` the steps since it began. Gives back how long it took, where the player
  // is, and `arg`, which `body` may keep things in.
  const steer = pilotFor({ read }, { paced: true });
  const drive = (body, until, most, arg = null) => steer.drive(body, until, most, arg);
  // A walk one way, as a player walks: held, with a hop where something a tile high is in the way.
  const walk = (dir, until, most) =>
    drive(`arg.still = g.player.onGround && Math.abs(g.player.vx) < 4 && t > 0.15 ? arg.still + 1 : 0; arg.hop = arg.still > 3 ? 10 : Math.max(0, arg.hop - 1); return { ${dir}: true, jet: arg.hop > 0 };`, until, most, { still: 0, hop: 0 });
  // The feet, the middle and the state of the player now.
  const where = () => read(() => ({ x: sluice.game.player.x + 5, feet: sluice.game.player.y + sluice.tuning.playerH, wet: sluice.game.player.wet, vy: sluice.game.player.vy, fuel: sluice.game.player.fuel, on: sluice.game.player.onGround }));
  // Afloat and still: in water, rising or sinking slower than the proof's 12 pixels a second.
  const settle = (most = 6) => drive('return {};', 'g.player.wet > 0.4 && Math.abs(g.player.vy) < 12 && t > 0.3', most);
  // Whether the ice of a field is gone right through a column of cells anywhere between two x, in
  // level pixels: a hole the water can fall through.
  const through = (id, x0, x1) =>
    `(() => { const f = g.byId['${id}'].f; for (let cx = Math.floor(${x0} / 2); cx < Math.ceil(${x1} / 2); cx++) { let open = true; for (let cy = f.y; cy < f.y + f.h; cy++) if (f.cells[(cy - f.y) * f.w + (cx - f.x)]) { open = false; break; } if (open) return true; } return false; })()`;
  return { gems, gem, sensor, feetAt, f1, slab, lid, lid2, quick, line, drive, walk, where, settle, through };
}

export async function opening({ read, waitGame, shot }) {
  console.log(`particles: ${await read(() => sluice.particles)}, post pass: ${await read(() => sluice.posted)}`);
  await waitGame(1);
  await shot('0-start');
}

export const beats = [
  {
    stage: 'start',
    async run({ read, waitGame, check, shot, slab, gem, line, drive, where }) {
      const mid = (slab.x + slab.w / 2) * TILE;
      const under = (slab.y + slab.h) * TILE;
      // First as a player who has not found the down burn would: the slab hovered over with the jet,
      // feathered as a burn over ice is. Then the level begun again, and burnt as the wall says.
      const onto = await drive(`return { right: g.player.x + 5 < ${mid} };`, `g.player.x + 5 >= ${mid} && g.player.onGround && Math.abs(g.player.vx) < 1`, 6);
      const held = await read(() => ({ left: sluice.game.byId.slab.f.left, total: sluice.game.byId.slab.f.total, on: sluice.game.player.onGround, feet: sluice.game.player.y + sluice.tuning.playerH }));
      check('the slab is walked onto from the start and holds the player', onto.met && held.on && held.feet === slab.y * TILE && held.left === held.total, `feet at ${held.feet}`);
      const hover = await drive('return { jet: k % 20 < 8 };', `g.player.y > ${under}`, 12);
      await read(() => sluice.restart());
      await waitGame(0.5);
      // The gem high in the room's far corner, flown to first, and back down onto the slab.
      const corner = gem(1);
      const high = await drive(`return { right: g.player.x + 5 < ${corner.x}, jet: g.player.y + 7 > ${corner.y + 2} };`, 'g.byId.gem1.taken', 4);
      check('the gem high in the start room is flown to', high.met);
      await drive(`return { left: g.player.x + 5 > ${mid + 1}, right: g.player.x + 5 < ${mid - 1} };`, `Math.abs(g.player.x + 5 - ${mid}) <= 1 && g.player.onGround && Math.abs(g.player.vx) < 1`, 6);
      await shot('1-on-slab');
      const mural = await read(() => {
        const m = sluice.game.parts.find((p) => p.kind === 'mural');
        return m && { show: m.show, until: m.until, lit: !(sluice.game.byId[m.until].out > 0) };
      });
      check('the wall picture over the slab is the down burn, and beckons until the slab is burnt into', mural?.show === 'down' && mural.until === 'slab' && mural.lit);
      // Down held, standing: the slab burns away under the feet and the player drops through it.
      const fell = await drive('arg.most = Math.max(arg.most, g.player.y + 14); return { down: true };', `g.player.y > ${under}`, 6, { most: 0 });
      check('standing on the slab, down burns through it in about a second', fell.met && fell.t < 1.6, `${(fell.t).toFixed(2)}s`);
      check('and hovering with the jet takes far longer: down is the way to burn what you stand on', hover.met && hover.t > 2 * fell.t, `${hover.t.toFixed(2)}s hovering`);
      const hole = await read(() => {
        const f = sluice.game.byId.slab.f;
        let n = 0;
        for (let i = 0; i < f.w; i++) if (Array.from({ length: f.h }, (_, j) => f.cells[j * f.w + i]).every((c) => !c)) n++;
        return n * 2;
      });
      check('the hole it leaves is wider than the player, the burn being a tile wider each side', hole >= 2 * T.playerW, `${hole}px across`);
      // Into the water, which is deep: the feet never come to the cistern's floor.
      const landed = await drive('arg.most = Math.max(arg.most, g.player.y + 14); return {};', 'g.player.wet > 0.4 && g.player.vy < 0', 4, { most: 0 });
      await waitGame(1.5);
      const afloat = await where();
      // A floating player rides with 0.45 of them under and bobs about that: afloat is held to 0.25,
      // well clear of the bob and of standing dry.
      check('they drop into deep water, which takes the fall: the feet stop short of the floor', landed.met && landed.arg.most < (await read(() => sluice.game.byId.cistern.y + sluice.game.byId.cistern.h)) * TILE - 2 && afloat.wet > 0.25, `rising in the water ${landed.met}, afloat ${afloat.wet.toFixed(2)} under; feet as low as ${landed.arg.most.toFixed(1)}, the floor at ${(await read(() => sluice.game.byId.cistern.y + sluice.game.byId.cistern.h)) * TILE}`);
      check('and float at the surface', Math.abs(afloat.feet - line.cistern) < 24, `feet ${afloat.feet.toFixed(1)}, the surface laid at ${line.cistern}`);
      check('the bait is still on the floor once they float', await read(() => !sluice.game.byId.gem2.taken));
      await shot('1-afloat');
    },
  },
  {
    stage: 'the first dive',
    async run({ read, waitGame, check, shot, byId, gem, line, drive, where, settle, f1 }) {
      await settle();
      const bait = gem(2);
      // Afloat over the bait: the magnet does not bring it up out of its sump.
      const over = await drive(`return { right: g.player.x + 5 < ${bait.x - 2}, left: g.player.x + 5 > ${bait.x + 2} };`, `Math.abs(g.player.x + 5 - ${bait.x}) <= 2`, 5);
      await settle();
      await waitGame(1);
      const lying = await read(() => ({ taken: sluice.game.byId.gem2.taken, drifting: sluice.game.byId.gem2.drifting, y: sluice.game.byId.gem2.y }));
      check('afloat over the bait, it stays on the floor: the magnet does not reach ten tiles down', over.met && !lying.taken && !lying.drifting && lying.y === bait.y, JSON.stringify(lying));
      // The wall picture of the dive, beside where the player floats, beckons while the bait lies there.
      const mural = () => read(() => {
        const m = sluice.game.parts.find((p) => p.kind === 'mural' && p.show === 'dive');
        const p = sluice.game.player;
        return m && { until: m.until, lit: !(sluice.game.byId[m.until].out > 0), dx: Math.round(m.x + 23 - (p.x + 5)), dy: Math.round(m.y + 17 - (p.y + 7)) };
      });
      const beckons = await mural();
      check('the wall picture of the dive is on the screen while the player floats, beckoning until the bait is taken', beckons?.until === 'gem2' && beckons.lit && Math.abs(beckons.dx) < 240 && Math.abs(beckons.dy) < 135, JSON.stringify(beckons));
      await shot('2-over-bait');
      // Down held: a dive, and the gem.
      const dive = await drive(`arg.most = Math.max(arg.most, g.player.y + 14); return { down: true, right: g.player.x + 5 < ${bait.x - 2}, left: g.player.x + 5 > ${bait.x + 2} };`, 'g.byId.gem2.taken', 3, { most: 0 });
      check('down held in water is a dive, and it takes the bait', dive.met, `in ${f1(dive.t)}s, feet down to ${f1(dive.arg.most)}, ${f1(dive.arg.most - line.cistern)} under the surface`);
      check('and the wall picture of the dive rests once it has', (await mural())?.lit === false);
      await shot('2-dive');
      // Let go, and the float brings them back up.
      const up = await drive('return {};', `g.player.y + 14 < ${line.cistern + 14} && g.player.wet > 0.4`, 5);
      check('let go, the player floats back up', up.met, `in ${f1(up.t)}s`);
      // Afloat against the wall, swimming at it: it is not got past without a dive.
      const wall = (byId.cisternR.x - 2) * TILE;
      const pushed = await drive('arg.most = Math.max(arg.most, g.player.x + 10); return { right: true };', 'false', 2.5, { most: 0 });
      check('afloat, the cistern wall comes down into the water and holds the player back', pushed.arg.most <= wall + 1, `right edge as far as ${f1(pushed.arg.most)}, the wall at ${wall}`);
      await shot('2-at-wall');
      // Down and towards the wall: under it, and let go on the far side.
      const far = byId.cisternR.x * TILE;
      const under = await drive('arg.most = Math.max(arg.most, g.player.y + 14); return { down: g.player.x < ' + far + ', right: true };', `g.player.x >= ${far}`, 4, { most: 0 });
      check('a dive to the floor and under the wall', under.met, `in ${f1(under.t)}s, feet down to ${f1(under.arg.most)}`);
      const risen = await drive('return { right: g.player.x + 10 < ' + (byId.cisternR.x + byId.cisternR.w) * TILE + ' };', `g.player.wet > 0.4 && t > 0.5 && Math.abs(g.player.vy) < 12 && g.player.y + 14 < ${line.cistern + 24}`, 5);
      const there = await where();
      check('let go beyond it, the player comes up on the far side', risen.met && there.x > far, `at x ${f1(there.x)}, feet ${f1(there.feet)}`);
      await waitGame(0.5);
      check('and the gem under the wall is theirs', await read(() => sluice.game.byId.gem3.taken));
      await shot('2-far-side');
      // Out of the water onto the corridor a tile over it.
      const out = await drive(`return { jet: g.player.y + 14 > ${byId.cisternR.y * TILE - 10}, right: true };`, `g.player.onGround && g.player.x > ${(byId.cisternR.x + byId.cisternR.w + 1) * TILE}`, 4);
      check('and climbs out onto the corridor to the basin', out.met, `feet ${f1(out.feet)}`);
    },
  },
  {
    stage: 'the plug',
    async run({ read, waitGame, waitFor, check, shot, byId, lid, sensor, drive, walk, settle, through, f1 }) {
      // Beat 3. The door is shut and the wheel still while the lid holds.
      const before = await read(() => ({ door: sluice.game.byId.door1.open, wheel: sluice.game.byId.wheel1.progress }));
      check('while the lid holds, the basin door is shut and its wheel still', before.door === 0 && before.wheel === 0 && (await sensor('wheel1')) === 0);
      // Walked off the corridor into the basin, and afloat over the lid.
      await drive('return { right: true };', 'g.player.wet > 0.4', 5);
      const mid = (lid.x + lid.w / 2) * TILE;
      await drive(`return { right: g.player.x + 5 < ${mid - 1}, left: g.player.x + 5 > ${mid + 1} };`, `Math.abs(g.player.x + 5 - ${mid}) <= 1`, 5);
      await settle();
      await shot('3-over-lid');
      const full = await sensor('basinWater');
      // Dived onto and burnt, the same control held on; a player whose tank runs dry floats up and
      // dives again, as many times as it takes.
      let dives = 0;
      let open = { met: false, t: 0, arg: { wet: 0 } };
      let took = 0;
      while (!open.met && dives < 4) {
        dives++;
        open = await drive('if (g.player.burning) arg.wet = g.player.wet; return { down: true };', through('lid', lid.x * TILE, (lid.x + lid.w) * TILE), 3, { wet: 0 });
        took += open.t;
        if (!open.met) {
          await settle();
          await drive('return {};', 'g.player.fuel >= 1', 4);
        }
      }
      check('dived onto and burnt with the same control held, the lid opens under the water', open.met && open.arg.wet > 0.4, `${dives} dive${dives > 1 ? 's' : ''}, ${f1(took)}s burning, under water to ${open.arg.wet.toFixed(2)} of the player`);
      const t0 = await read(() => sluice.game.time);
      // The basin runs down through the wheel; the player, afloat, comes down with it to the door.
      const down = await drive('arg.most = Math.max(arg.most, g.player.y + 14); arg.least = Math.min(arg.least, sluice.sensors[g.byId.basinWater.slot * 4]); return {};', 'g.byId.door1.open >= 1 && t > 3', 40, { most: 0, least: 1e9 });
      const at = await read(() => sluice.game.time);
      await shot('3-draining');
      const left = Math.round(down.arg.least);
      check('the basin runs down through the lid', left < full / 3, `${full} particles in it afloat, as few as ${left} as it runs (what drains comes back to it and runs through again)`);
      check('its water turns the wheel and the wheel opens the door', down.met, `door open ${f1(at - t0)}s after the lid`);
      check('and the player comes down with the water to the floor of the basin, by the door', down.arg.most >= (byId.basinWater.y + byId.basinWater.h) * TILE - 4, `feet down to ${f1(down.arg.most)}, the floor at ${(byId.basinWater.y + byId.basinWater.h) * TILE}`);
      const bloom = await waitFor(() => sluice.game.byId.sprout1.open, 20);
      check("the basin's drain, past the wheel, waters the first sprout into flower", bloom, `sensor ${await sensor('sprout1')}`);
      await waitGame(0.5);
      const out = await walk('right', `g.player.x > ${(byId.door1.x + byId.door1.w) * TILE + 4}`, 5);
      check('and the door is walked through', out.met);
      await shot('3-through-door');
    },
  },
  {
    stage: 'the basin drained, the door open',
    async run({ read, waitGame, waitFor, check, shot, byId, line, sensor, drive, walk, settle, where, f1 }) {
      // Beat 4. Along the passage and down the drop beside the glass of the dry shaft, to its foot.
      const valve = byId.valve;
      const hatch = byId.flood.x * TILE - TILE;
      const fall = await walk('right', `g.player.onGround && g.player.y + 14 >= ${valve.y + 24}`, 8);
      check('the passage behind the door ends in a drop, to the foot of the shaft', fall.met, `feet at ${f1(fall.feet)}`);
      check('and the valve at the foot is not opened by the fall', await read(() => !sluice.game.byId.valve.open));
      await shot('4-foot');
      // Through the hatch, into the dry shaft, and the twin burner held straight up from its floor.
      const mid = (byId.flood.x + 1.5) * TILE;
      await drive(`return { right: g.player.x + 5 < ${mid - 1}, left: g.player.x + 5 > ${mid + 1} };`, `Math.abs(g.player.x + 5 - ${mid}) <= 1 && g.player.onGround`, 5);
      const foot = (await where()).feet;
      const climb = await drive('arg.top = Math.min(arg.top, g.player.y + 14); return { jet: true };', 'g.player.onGround && t > 0.5', 6, { top: 1e9 });
      const sill = (byId.flood.y + 4) * TILE;
      check('the dry shaft is too tall: the twin burner held straight up stops well under the window', climb.arg.top - sill >= 40, `${f1(foot - climb.arg.top)}px climbed, ${f1(climb.arg.top - sill)}px short of the window's sill`);
      check('and the chamber beyond the window is dry, its sprout too', (await sensor('flood')) < 50 && !(await read(() => sluice.game.byId.sprout2.open)));
      await shot('4-dry-shaft');
      // Out through the hatch again, and into the valve on the wall of the room at the foot.
      const turned = await drive(`return { left: true, jet: g.player.x < ${hatch} && g.player.y > ${valve.y - 2} };`, 'g.byId.valve.open', 6);
      check('the valve at the foot is flown into, and opens', turned.met);
      // The tank pours into the shaft, which fills, and the chamber through the window: 2600 is three
      // quarters of what the shaft and the chamber hold to the line at rest.
      const filled = await drive('return {};', 'sluice.sensors[g.byId.flood.slot * 4] > 2600', 20);
      await shot('4-flooding');
      check('the tank floods the shaft, behind the hatch', filled.met, `${await sensor('flood')} in the shaft and the chamber ${f1(filled.t)}s after the valve`);
      // Back in through the hatch, under the water, and up on the float.
      await waitGame(2);
      const ledgeFloor = (byId.flood.y - 1) * TILE;
      const rise = await drive(`return { right: g.player.x + 5 < ${mid} };`, `g.player.wet > 0.4 && g.player.y + 14 < ${ledgeFloor + 32}`, 20);
      check('back in through the hatch, the player floats up the flooded shaft to its top, within two tiles of the ledge', rise.met, `in ${f1(rise.t)}s, feet at ${f1(rise.feet)}, the ledge at ${ledgeFloor}`);
      await settle();
      // Onto the ledge at the top, a tile over the water.
      const ledge = await drive(`return { left: true, jet: g.player.y + 14 > ${line.shaft - 12} };`, `g.player.onGround && g.player.x + 5 < ${byId.flood.x * TILE}`, 4);
      check('and steps off the water onto the ledge at the top', ledge.met && (await read(() => sluice.game.byId.gem8.taken)), `feet ${f1(ledge.feet)}`);
      await shot('4-ledge');
      const bloom = await waitFor(() => sluice.game.byId.sprout2.open, 20);
      check("the shaft's water, through the window, waters the sprout on the chamber's floor", bloom, `sensor ${await sensor('sprout2')}`);
    },
  },
  {
    stage: 'the shaft flooded',
    async run({ read, check, shot, byId, quick, drive, walk, settle, where, f1 }) {
      // Off the ledge into the shaft's water, afloat at its top.
      const shaft = byId.flood;
      const mid = (shaft.x + 1.5) * TILE;
      await drive(`return { right: g.player.x + 5 < ${mid - 1} };`, `g.player.wet > 0.4 && g.player.x + 5 >= ${mid - 1}`, 4);
      await settle();
      // Afloat, swimming at the window's wall: the window is under the water, and not got to so.
      const wall = (shaft.x + 3) * TILE;
      const pushed = await drive('arg.most = Math.max(arg.most, g.player.x + 10); return { right: true };', 'false', 2, { most: 0 });
      check('afloat at the top of the shaft, the window is under the water and not swum through', pushed.arg.most <= wall + 1, `right edge as far as ${f1(pushed.arg.most)}, the wall at ${wall}`);
      await shot('5-shaft-top');
      // A dive through the window, and let go in the chamber beyond.
      const chamberX = (shaft.x + 4) * TILE;
      const through = await drive('arg.most = Math.max(arg.most, g.player.y + 14); return { down: g.player.x < ' + chamberX + ', right: true };', `g.player.x >= ${chamberX}`, 4, { most: 0 });
      check('a dive through the window under the line, into the chamber', through.met, `in ${f1(through.t)}s, feet down to ${f1(through.arg.most)}`);
      const up = await drive('return { right: g.player.x + 10 < ' + (shaft.x + 9) * TILE + ' };', `g.player.wet > 0.4 && t > 0.5 && Math.abs(g.player.vy) < 12`, 5);
      const there = await where();
      check('let go, the player comes up in the chamber, at the same line as the shaft', up.met && there.x > chamberX, `at x ${f1(there.x)}, feet ${f1(there.feet)}`);
      await shot('5-chamber');
      // Up the chamber's top, over the line, to the high corridor.
      const high = byId.quick.y * TILE;
      const out = await drive(`return { jet: g.player.y + 14 > ${high - 4} && t < 2.5, right: g.player.y + 14 < ${high - 2} };`, `g.player.onGround && g.player.y + 14 <= ${high} && g.player.x > ${(shaft.x + 10) * TILE}`, 5);
      check('and climbs out of its top into the high corridor', out.met, `feet ${f1(out.feet)}`);
      // Along it to the ice in its floor over the deep.
      const ice = (quick.x + quick.w / 2) * TILE;
      const on = await walk('right', `g.player.x + 5 >= ${ice - 1}`, 6);
      await drive('return {};', 'g.player.onGround && Math.abs(g.player.vx) < 1', 2);
      check('and walks along it onto the ice over the deep, taking the gem on the way', on.met && (await read(() => sluice.game.byId.gem9.taken)));
      await shot('5-on-quick-ice');
    },
  },
  {
    stage: 'the route for the quick',
    async run({ check, shot, quick, drive, settle, f1 }) {
      // Down burnt standing on the ice in the corridor's floor: through it, and straight into the
      // deep. The walk round is on to the corridor's end and back along the room over the deep,
      // some thirty tiles and the drop: about four seconds at a walk.
      const fell = await drive('return { down: true };', `g.player.y > ${(quick.y + quick.h) * TILE}`, 4);
      const wet = await drive('return {};', 'g.player.wet > 0.4', 3);
      check('the route for the quick: burnt through standing, the ice drops the player straight into the deep', fell.met && wet.met, `through in ${f1(fell.t)}s, in the water ${f1(fell.t + wet.t)}s after the burn began, against about four at a walk round`);
      check('and the burn is quicker than the walk round would be', fell.t + wet.t < 3, `${f1(fell.t + wet.t)}s`);
      await settle();
      await shot('5-deep-surface');
    },
  },
  {
    stage: 'the deep',
    async run({ read, check, shot, byId, lid2, line, drive, settle, where, through, f1 }) {
      const open = 93 * TILE;
      const under1 = (byId.deepTop.x + 1.5) * TILE;
      const ledges = [byId.deepMid.y - 1, byId.deepLow.y - 1].map((r) => (r + 1) * TILE);
      const bed = (byId.deepWater.y + byId.deepWater.h) * TILE;
      // Afloat over the open water down the right of the deep.
      await drive(`return { right: g.player.x + 5 < ${open - 1}, left: g.player.x + 5 > ${open + 1} };`, `Math.abs(g.player.x + 5 - ${open}) <= 1`, 4);
      await settle();
      await drive('return {};', 'g.player.fuel >= 1', 4);
      await shot('5-deep-full');
      // A dive, and in under the first overhang; let go, and the float holds the player against its
      // underside, where the tank comes back.
      const in1 = await drive(`return { down: g.player.y < ${ledges[0] + 2}, left: g.player.y + 2 > ${ledges[0]} && g.player.x + 5 > ${under1} };`, `g.player.y >= ${ledges[0]} && g.player.x + 5 <= ${under1}`, 3);
      const rest1 = await drive('arg.fuel = g.player.fuel; return {};', 'g.player.fuel >= 1 && t > 1', 5, { fuel: 0 });
      const at1 = await where();
      check('a dive and a drift in under the first overhang; let go, the player floats against its underside', in1.met && Math.abs(at1.feet - 14 - ledges[0]) <= 2 && Math.abs(at1.vy) < 12, `top at ${f1(at1.feet - 14)}, the underside at ${ledges[0]}`);
      check('and rests there while the tank comes back', rest1.met, `full in ${f1(rest1.t)}s`);
      check('and the gem kept under it is theirs', await read(() => sluice.game.byId.gem10.taken));
      await shot('5-under-first');
      // From there to under the second: out to the open water, down past its top, and in under it.
      const in2 = await drive(
        `arg.phase = arg.phase === 0 && g.player.x + 5 > ${open - 6} ? 1 : arg.phase === 1 && g.player.y >= ${ledges[1] + 1} ? 2 : arg.phase; return arg.phase === 0 ? { right: true, down: true } : arg.phase === 1 ? { down: true } : { left: true, down: g.player.y < ${ledges[1] + 2} };`,
        `arg.phase === 2 && g.player.x + 5 <= ${under1}`,
        4,
        { phase: 0 },
      );
      const rest2 = await drive('return {};', 'g.player.fuel >= 1 && t > 1', 5);
      const at2 = await where();
      check('from under the first, a dive and a drift in under the second, and the float holds the player there', in2.met && Math.abs(at2.feet - 14 - ledges[1]) <= 2 && rest2.met, `top at ${f1(at2.feet - 14)}, the underside at ${ledges[1]}; full in ${f1(rest2.t)}s`);
      await shot('5-under-second');
      // Off the main line: in to the sunken chamber off the bottom of the side, for the golden gem.
      const gold = await drive('return { left: true, down: g.player.y + 14 < ' + (bed - 2) + ' };', 'g.byId.gem11.taken', 3);
      check('off the main line, the golden gem in the sunken chamber is dived for under the two overhangs', gold.met, `in ${f1(gold.t)}s`);
      // Let go there, the float holds the player against the chamber's roof; out sideways, and up
      // under the second overhang again.
      const back = await drive(`return { right: g.player.x + 5 < ${under1} };`, `g.player.x + 5 >= ${under1} && g.player.wet > 0.4 && Math.abs(g.player.vy) < 12 && Math.abs(g.player.y - ${ledges[1]}) <= 2`, 5);
      check('and out of it sideways, and up again under the second overhang', back.met, `top at ${f1(back.feet - 14)}`);
      await drive('return {};', 'g.player.fuel >= 1', 4);
      await shot('5-golden');
      // Out from under the overhangs to the open water, and up on the float to the surface, where the
      // tank is full again: the overhangs are places to rest, and the lid is dived for from the top.
      const surface = () =>
        drive(
          `return { right: g.player.x + 5 < ${open - 1}, left: g.player.x + 5 > ${open + 1} };`,
          `Math.abs(g.player.x + 5 - ${open}) <= 2 && g.player.wet > 0.4 && Math.abs(g.player.vy) < 12 && g.player.y + 14 < ${line.deep + 24} && g.player.fuel >= 1`,
          12,
        );
      const surfaced = await surface();
      check('out from under the overhangs, the float brings the player back up to the surface of the deep', surfaced.met, `feet ${f1(surfaced.feet)}, the surface at ${line.deep}`);
      // From the surface, a dive held straight down the open water, in under the second overhang and
      // over the lid, burning on; and if the tank runs dry first, up to the surface again and another.
      const onto = `arg.most = Math.max(arg.most, g.player.y + 14); if (arg.floor < 0 && g.player.y + 14 >= ${bed - 2}) { arg.floor = g.player.fuel; arg.at = t; } arg.phase = arg.phase === 0 && g.player.y >= ${ledges[1] + 4} ? 1 : arg.phase; return arg.phase === 0 ? { down: true } : { down: true, left: g.player.x + 5 > ${under1 + 1}, right: g.player.x + 5 < ${under1 - 1} };`;
      let dives = 0;
      let opened = { met: false, t: 0 };
      let first = null;
      while (!opened.met && dives < 4) {
        dives++;
        opened = await drive(onto, through('lid2', lid2.x * TILE, (lid2.x + lid2.w) * TILE), 5, { most: 0, phase: 0, floor: -1, at: 0 });
        first ??= opened;
        if (!opened.met) await surface();
      }
      // What is left of the tank when the feet first come to the floor, in seconds of a dive.
      const left = first.arg.floor * T.fuelSeconds * (await read(() => sluice.game.pack.fuelSeconds)) * T.diveLasts;
      check('one dive held from the surface brings the feet to the floor of the deep, with the tank to spare', first.arg.most >= bed - 2 && first.arg.floor > 0, `feet down to ${f1(first.arg.most)}, ${f1(first.arg.most - line.deep)} under the surface, the floor at ${bed}; there in ${f1(first.arg.at)}s with ${(first.arg.floor * 100).toFixed(0)}% of the tank left, about ${f1(left)}s of a dive`);
      check('and the lid on its floor is burnt open in at most two dives from the surface', opened.met && dives <= 2, `${dives} dive${dives > 1 ? 's' : ''}, the last ${f1(opened.t)}s`);
      check('the last door is shut as the lid goes', await read(() => sluice.game.byId.door2.open < 1));
      await shot('5-lid');
    },
  },
  {
    stage: 'the deep drained',
    async run({ read, waitFor, check, shot, byId, sensor, drive, f1 }) {
      // The lid has just gone (begun from what was kept, or swept along the play, a while ago). The
      // deep runs out through the last wheel, and the door opens. The lid's first melting is the
      // run's split LID, and the door's opening its split DEEP: the time between is the game's own.
      const full = byId.deepWater.w * byId.deepWater.h * 16 * 2;
      const run = await drive('arg.most = Math.max(arg.most, g.player.y + 14); arg.least = Math.min(arg.least, sluice.sensors[g.byId.deepWater.slot * 4]); return {};', 'g.byId.door2.open >= 1 && t > 0.5', 40, { most: 0, least: 1e9 });
      const said = await read(() => ({ splits: [...sluice.splits], names: sluice.game.level.splits.map((s) => s.say) }));
      const lidAt = said.splits[said.names.indexOf('LID')];
      const doorAt = said.splits[said.names.indexOf('DEEP')];
      check('the deep runs out through the lid and the last wheel', run.arg.least < full / 4, `as few as ${Math.round(run.arg.least)} particles in it, of ${full} it could hold (what drains comes back to it and runs through again)`);
      check('the last door is all the way open within thirty seconds of the lid going', run.met && lidAt !== null && doorAt !== null && doorAt - lidAt <= 30, `${f1(doorAt - lidAt)}s from the lid's first melting to the door open`);
      await shot('5-drained');
      const bloom = await waitFor(() => sluice.game.byId.sprout3.open, 20);
      check("the deep's water, past the last wheel, waters the third sprout into flower", bloom, `sensor ${await sensor('sprout3')}`);
    },
  },
  {
    stage: 'the last door open',
    async run({ read, waitGame, check, shot, byId, walk, f1 }) {
      // Out through the door, and to the exit.
      const out = await walk('right', 'g.won', 10);
      check('walking out through the last door reaches the exit', out.met);
      const win = await read(() => sluice.log.filter((e) => e.type === 'win'));
      check('and the win names that exit', win.length === 1 && win[0].id === byId.exit.id);
      await waitGame(0.3);
      await shot('6-exit');
      const end = await read(() => ({ best: sluice.best, at: sluice.game.wonAt, gems: sluice.game.tally.gems, blooms: sluice.game.tally.blooms, kept: JSON.parse(localStorage.getItem('sluice.save.v2'))?.levels?.four ?? null }));
      check(
        "the run is kept as level four's best, with every gem and bloom",
        end.best.time !== null && end.best.time <= end.at && end.gems.got === end.gems.total && end.blooms.got === end.blooms.total && end.kept?.time === end.best.time,
        `${f1(end.at)}s, ${end.gems.got} of ${end.gems.total} gems, ${end.blooms.got} of ${end.blooms.total} blooms; splits ${JSON.stringify(end.best.splits)}`,
      );
    },
  },
];

// Where the water of the level is counted (tools/water.mjs): a box round each vessel, then the level in bands of columns
// (tools/water/boxes.js, plans/meantime.md part 3).
export const rooms = boxesOf('four', [['west, the cistern', 0, 37], ['the basin', 38, 64], ['the flood', 65, 83], ['the deep', 84, 99], ['east, the exit', 100, 179]]);
