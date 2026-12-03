# A library of pieces: measured shapes a level is built from

State: built 2026-12-02: eight pieces with cards and checks, Deadweight rebuilt from them cell for cell, and the cost check run on the ten bonus levels; what it found
is reported and not mended.

Agreed by the user on 2026-12-02 ("Would it be worth building a catalog of shapes to essentially cache knowledge that could be used to build on in future levels?", then
"Yes" to the plan). Every bonus level that reused a measured shape poured right the first time; three builders redrew the same stair, hall, dais and jar; the knowledge
was cached as prose in level headers and `CLAUDE.md`. The word `shapes` is taken (`tools/shapes.mjs`), so these are **pieces**.

## What a piece is

`src/levels/pieces/<name>.js`: a `CARD` (what it does, what it takes, what it gives as ranges of shares, when and how it was measured, where it came from) and a
`draw(sheet, opts)` that lays tiles and gives back `{ parts, blocks, shut, in, out, stands, rooms, put? }` (`src/levels/pieces/index.js` says each). A level joins pieces
and keeps its own terrace, tank, start, stages, gems, pictures and lamps.

## The pieces and their cards

Each poured alone in a made-up level (`tools/pieces/rig.js`) on the GPU at speed 4 (`node tools/pieces/pour.mjs --piece <name>`), three pours each way, shares of
what left the tank:

| piece | from | measured |
|---|---|---|
| `funnelJar` | all ten bonus levels | caught 0.993 to 0.995 |
| `gutter` | Cascade, Sluicegate, Deadweight, Waterworks, Catapult | plugged 0.974, open 0.000 |
| `leverGate` | Sluicegate, Waterworks | thrown off 0.974, left on 0.000 |
| `cratePen` | Deadweight, Waterworks | crate on 0.974 to 0.978, off 0.000 |
| `tipperThrow` | Catapult, Waterworks | plugged 0.142 to 0.147 into a jar 6 by 3, its gap open 0.032 to 0.039 |
| `roof` | Downpour, Twinfall | three blocks 0.801 to 0.851, none 0.000; 0.681 with the funnel 29 rows under the roof instead of 53; Downpour itself about 0.92 |
| `stairBack`, `standing` (walkway, dais) | Cascade, Sluicegate, Deadweight, Waterworks, Catapult; Downpour, Twinfall | no water: held by the proof and the first-time player's tool |

`tools/pieces/check.mjs` (in the quick check) holds each card's form and each rig to the lint, the proof and `tools/novice.mjs`; the pour was seen to fail with the
gutter's tunnel cut short (plugged 0.000), and did not move with its tunnel made one row tall (0.983). **What the rigs found:** a roof with nowhere to stand is no hop
a person can count on, and with no way back up a slip is a restart (the tool, of the first roof rig); a crate's gate in a gutter's gap loses water when opened, so a
crate's gate is the gutter's hole (`holeGate`), as Deadweight's is; the roof's share moves with the fall under it and with the cavern round it, which its card says.

## Proof it composes

Deadweight is drawn from three gutters (the second with no gap, its hole the gate), the crate pen, the funnel and jar and the stair back up: the same tiles, parts and
stages as the hand drawing, cell for cell, in 168 lines where it was 212. Judged again: best 0.993 and 0.983, none 0.000, partial 0.723 and 0.722, its play held at speed
4 and at real speed, the proof and the first-time player's tool silent.

## Every thing the player does costs something

`tools/scored.mjs` now pours the best with each block left out in turn, and each act besides blocks (`placements.acts`, or all of `put.best` as one) left as the level
begins, and asks each to cost 0.1 or more. On the ten bonus levels, one pour each:

| level | what costs nothing or little |
|---|---|
| Cascade, Downpour, Sluicegate, Flapper, Deadweight, Balance | nothing: every act costs 0.1 or more (Balance's two leak blocks 0.106 and 0.140, the least) |
| Twinfall | the block at 40, 36: 0.044 |
| Thaw | the block at 38, 36: 0.000 |
| Catapult | the block at 28, 74: 0.062 |
| Waterworks | the block at 28, 146: 0.035 (the tipper's landing again) |

Four levels have a block a player need not set. In Catapult and Waterworks it is the landing's east block (the throw lands west of it), as their builders said; in
Twinfall and Thaw it is one block of a roof. **Not mended:** each is the user's to say, since taking a block away changes the level. The crate in Deadweight and
Waterworks costs everything (a key), and Waterworks' lever 0.774.

## Parts

- [x] **0.** The interface, the rig, the check, `funnelJar`.
- [x] **1.** `gutter`, `funnelJar`, `stairBack`, `standing`.
- [x] **2.** `roof`, `leverGate`, `cratePen`, `tipperThrow`.
- [x] **3.** Deadweight rebuilt from pieces.
- [x] **4.** The cost check, run on the ten bonus levels.
- [x] **5.** `CLAUDE.md`, the landing map (`piece:<name>`, and a piece's file asks for the play of every level drawn from pieces), the landing run, merge, push.

## Not built

The other nine bonus levels rebuilt from pieces (each will be when it is next changed); pieces of the flap, the ice bowl and the scales (used once each); a page of the
cards; the four free blocks mended.

## The landing

The first landing run (88 min 14 s) failed three checks, each the tools': `tools/settings.mjs` read `src/levels/pieces/` as a file, and the landing map asked for pours of
the stair and the standing places, which hold no water. Both mended; the second held, 60 checks in 89 min 45 s, the six pieces' pours among them.

## The four free blocks, mended (2026-12-03, the user: "Yes, fix them")

By two builders, each level re-taken alone on the GPU after: every block now costs 0.19 or more.

| level | what changed | best / none / partial | each block's cost when left out |
|---|---|---|---|
| Twinfall | four blocks to two, one against each wall; the tanks two rows taller (7,488 laid, was 6,048), since with the free block gone the best read 0.89 to 0.99 | 1.000 / 0.015 to 0.030 / 0.651 to 0.674 | 0.50, 0.35 |
| Thaw | three blocks to one, against the wall; the mouth narrowed to four tiles; partial a block half over the mouth | 1.000 / 0.000 / 0.364 to 0.365 | 1.00 |
| Catapult | the landing's gap two blocks wide (its east two tiles rock again) | 1.000 / 0.000 / 0.443 to 0.581 | 1.00, 0.53, 0.30 |
| Waterworks | the same landing, and the jar 5 wide (4 hid the west block, 6 put the best under 0.9) | 1.000 / 0.000 / 0.271 to 0.381 | 1.00, 1.00, 0.19, 0.38; the crate 1.00, the lever 0.77 |

**What it showed:** a free block was as often the jar's doing as the shape's: a jar that holds less than the pour reads 1.000 with a block missing, and Twinfall needed
more water, not less, for its blocks to matter. A block against a wall carries the whole stream, so a second block on the same mouth adds nothing. Thaw is now a level of
one block, which may be too little: the user's to say.

