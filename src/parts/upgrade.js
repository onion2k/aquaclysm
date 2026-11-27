// An improvement to collect: a gift on a plinth at { x, y }, the middle of the gift in level
// pixels, taken when the player's box comes within `UPGRADE.reach` of that, as a gem is. Taking
// it hands the player its gift for the rest of the run and says so. A gift the player already
// holds (one the level assumes, or one taken from another plinth) is not on its plinth: the
// plinth stands empty and touching it does nothing. Its `out` is 1 once it is taken or empty.
//
//   { kind: 'upgrade', id, x, y, gift: 'twin' | 'magnet' | 'ember' | 'keel', carries? }
//
// `carries` says the climb the gift is for, { from, to }, the rows in tiles of the floor the
// player burns from and the floor they are to reach. Nothing in the game reads it: it is for the
// level's own rules (`lint`, below), which hold that the pack held with the gift clears the
// climb with room to spare and the pack without it stops well short.
//
// The plinth is drawn standing under the gift with its foot 14 pixels below { x, y }
// (`PLINTH_FOOT` in its picture), so a level puts y 14 pixels above the floor it stands on.
//
// What each gift does is said here and nowhere else: the twin burner changes the jetpack, and
// only through the game's `pack`, which holds multiples of T's numbers, so the tuning panel still
// reaches the player at once; the magnet changes nothing here, and is read by the kind it is for
// (a gem drifts when `ctx.kit.has('magnet')`), as the ember is by the ice (it melts all round when `ctx.kit.has('ember')`); the keel
// changes the pack's `grip`, which the player's rule reads for a body that holds no direction in water.
//
// A gift only ever adds, but the keel adds a way to be moved, so what keeps a gift from stranding anyone is said here. The twin burner, the magnet
// and the ember only add what a player can do. The keel moves a body that stands wet in a stream, and only while no direction is held: a direction
// held is the game as it was, to the pixel (tools/kinds/keel.mjs), so a player who walks, jets or dives with it goes where they would without it, and
// holding nothing, they can always hold something. And the proof (tools/reach.mjs) feels no water, which is all the keel works through, so what it
// proves is proved with and without the gift.

import { TILE } from '../levels/grid.js';

// Each gift, by its name: what it multiplies the pack's numbers by. A gift with none is held and
// read by another kind.
export const GIFTS = {
  // The twin burner: the tank lasts 1.6 times as long and the pack climbs a little faster, which
  // is what lets a level put a chimney beyond the plain pack and a twin burner at its foot.
  twin: { fuelSeconds: 1.6, thrust: 1.1, maxRise: 1.15 },
  // The magnet: gems within reach drift to the player. The gem's rule does it.
  magnet: {},
  // The ember: while a flame is lit the ice melts a tile either side of the player and over their
  // head, not only under the flame. The ice's rule does it, through `thaw` in icefield.js.
  ember: {},
  // The keel: a stream carries a body that stands in it and holds no direction. The ground's and the air's hold on such a body is `pack.grip`
  // of their number, less the wetter it is, and the keel takes the grip to nothing, so that it is gone from `T.keelWet` of wetness (`stepPlayer`).
  keel: { grip: 0 },
};

export const UPGRADE = {
  // How near the player's box must come to the gift's middle to take it, in level pixels: a
  // little more than a gem's, since a gift stands on its plinth and is flown down onto.
  reach: 6,
};

// What holding a gift does to the jetpack, done once for each gift held.
function strengthen(pack, gift) {
  for (const [key, by] of Object.entries(GIFTS[gift] ?? {})) pack[key] *= by;
}

// What a climb a gift carries the player up is held to, in pixels: held with the gift it is made
// with this much to spare, and without it the pack stops this far short of it.
const CLIMB = { clears: 24, short: 40 };

const near = { x: 0, y: 0, w: 0, h: 0 };

export default {
  // A made-up one, for the tools that build a level of every kind: the twin burner on its plinth.
  // Moved, it is taken, which is quiet.
  sample: {
    size: [4, 5],
    make: (r) => [{ kind: 'upgrade', id: r.id('upgrade'), x: r.X + 16, y: r.floor - 14, gift: 'twin' }],
    move: (u, k) => Object.assign(u, { taken: k > 0, out: k > 0 ? 1 : 0 }),
    quiet: (u) => (u.taken = true),
    lively: (u) => (u.taken = false),
  },
  // What each gift multiplies, and how near the player must come to take one, lent to the tuning
  // panel at `rules.gifts` and `rules.pickup`.
  knobs: { gifts: GIFTS, pickup: UPGRADE },
  events: { upgrade: '{x, y, gift} a gift was picked up, and is held from now on' },
  // What its builders learnt, of a climb a gift is meant to carry the player up: a level says each
  // on the gift's entry, as `carries: { from, to }` (or a list of them), the rows of the floor the
  // climb starts on and the floor it reaches, in tiles. Held, the gift's pack (with what the level
  // assumes) must climb it by `clears` pixels to spare, room to drift onto the floor; without the
  // gift the pack must stop `short` pixels under it or more, so that no feathered or lucky burn
  // makes it. The climb is a held burn, measured in the game (`look.climb`), which is the best way
  // up there is (tools/jet.mjs).
  lint(u, level, look) {
    if (u.carries === undefined) return [];
    const said = [];
    const assumed = (level.assumes ?? []).filter((g) => g !== u.gift);
    for (const c of [u.carries].flat()) {
      if (!Number.isInteger(c?.from) || !Number.isInteger(c?.to) || !(c.from > c.to)) {
        said.push(`the upgrade "${u.id}" carries ${JSON.stringify(c)}, and a climb it carries is { from, to }: the rows of the floor it starts on and the higher floor it reaches, in tiles`);
        continue;
      }
      const tall = (c.from - c.to) * TILE;
      const held = look.climb([...assumed, u.gift]);
      const plain = look.climb(assumed);
      if (held - tall < CLIMB.clears) said.push(`the upgrade "${u.id}" is to carry the player from row ${c.from} to row ${c.to}, ${tall} pixels, and held its pack climbs ${held.toFixed(1)}, ${(held - tall).toFixed(1)} over it where it wants ${CLIMB.clears} to spare: make the climb ${Math.ceil((CLIMB.clears - held + tall) / TILE)} tiles shorter`);
      if (tall - plain < CLIMB.short) said.push(`the upgrade "${u.id}" is to carry the player from row ${c.from} to row ${c.to}, ${tall} pixels, and without it the pack climbs ${plain.toFixed(1)}, ${(tall - plain).toFixed(1)} under it where it must stop ${CLIMB.short} short: make the climb ${Math.ceil((CLIMB.short - tall + plain) / TILE)} tiles taller`);
    }
    return said;
  },
  create(def, level) {
    if (!Object.hasOwn(GIFTS, def.gift)) throw new Error(`level "${level?.id ?? 'unnamed'}": the upgrade "${def.id}" gives "${def.gift}", and the gifts are ${Object.keys(GIFTS).join(', ')}`);
    // `at` is the game's clock when it was taken, for the readouts to name the gift for a moment.
    return { ...def, taken: false, at: null };
  },
  // The gifts the level assumes are held from the first step: `game.kit` already has them, and
  // here the jetpack is given what they do, once each. A plinth whose gift is held stands empty.
  begin(game) {
    for (const gift of game.kit) strengthen(game.pack, gift);
    for (const part of game.parts) if (part.kind === 'upgrade' && game.kit.has(part.gift)) Object.assign(part, { taken: true, out: 1 });
  },
  box(u) {
    near.x = u.x - UPGRADE.reach;
    near.y = u.y - UPGRADE.reach;
    near.w = UPGRADE.reach * 2;
    near.h = UPGRADE.reach * 2;
    return near;
  },
  touch(u, player, ctx) {
    if (u.taken) return;
    u.taken = true;
    u.out = 1;
    // A gift already held is not given twice: the twin burner on two plinths is one twin burner.
    if (ctx.kit.has(u.gift)) return;
    ctx.kit.add(u.gift);
    strengthen(ctx.pack, u.gift);
    u.at = ctx.time;
    ctx.emit({ type: 'upgrade', x: u.x, y: u.y, gift: u.gift, id: u.id });
  },
};
