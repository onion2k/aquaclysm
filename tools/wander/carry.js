// A wander carried along the proof: the level's stages say, in order, which goals have been worked
// at each, so a wander of a level with stages shares its minutes among them, and comes to each by
// setting the player down on the goals the stage says are worked (and the plinths of the gifts it
// says are held), leaving the real game and its liquid to do the rest. The proof (tools/reach.mjs)
// is what shows the carried line can be flown; the wander is for everything off it. And what was
// looked at, stage by stage: the share of the resting places the proof finds at a stage that the
// wanderer stood in or passed through while it wandered that stage. It is not a check, which is why
// it is not an .mjs.
import * as KINDS from '../../src/parts/index.js';

// The size of the squares a wander's ground is counted in, as the wanderer counts it.
export const SQUARE = 32;
export const squareOf = (x, y) => `${Math.floor(x / SQUARE)},${Math.floor(y / SQUARE)}`;

// The stages a wander is carried along, in the level's order: those that do not set the player down
// somewhere of their own (`from`). For each, what the player is set down on to come to it, in the
// order the stage names them: every goal it says is worked, and the plinth of every gift it says is
// held (a part that gives something on a touch, counts nothing, and carries the gift's name, as the
// frost coil's kind finds its plinth); and the parts it says are worked that are no goal, which are
// the water's to work and are waited for.
export function carryPlan(level, kinds = KINDS) {
  const byId = Object.fromEntries((level.parts ?? []).map((p) => [p.id, p]));
  const kindOf = (id) => kinds[byId[id]?.kind] ?? {};
  const plinthOf = (gift) =>
    (level.parts ?? []).find((p) => {
      const k = kinds[p.kind] ?? {};
      return k.touch && k.box && !k.goal && !k.tally && Object.entries(p).some(([key, v]) => key !== 'kind' && key !== 'id' && v === gift);
    });
  return (level.stages ?? [])
    .filter((s) => !s.from)
    .map((s) => ({
      name: s.name,
      setDown: [...s.worked.filter((id) => kindOf(id).goal), ...(s.holds ?? []).map((gift) => plinthOf(gift)?.id).filter(Boolean)],
      water: s.worked.filter((id) => byId[id] && !kindOf(id).goal),
      holds: s.holds ?? [],
    }));
}

// The share of a stage's resting places that a wander looked at: each place (the top-left of the
// player's box, as tools/reach.mjs keeps it) counted by the square the middle of the player's box
// is in, and looked at if the wanderer's middle was ever in that square while it wandered the stage.
export function coverage(rests, seen, w = 10, h = 14) {
  const places = new Set(rests.map((p) => squareOf(p.x + w / 2, p.y + h / 2)));
  const looked = [...places].filter((k) => seen.has(k));
  return { places: places.size, looked: looked.length, share: places.size ? looked.length / places.size : 0 };
}
