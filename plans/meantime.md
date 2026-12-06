# Meantime: work that no player sees, while the user playtests

State: agreed 2026-12-05 ("Ok, yes, plan and do these things"), landed 2026-12-06: each part below says where it went.

The user is running the playtest and the release. Every merge to `main` is a public deploy, so nothing here
changes what a player sees or how the game plays. Five parts, built one after another (one thing on the GPU at a
time), each on a short branch from `main`, each landed on `npm run land`.

Decided by the user, 2026-12-05: testers' sessions are **not** collected from the live site ("Not needed"). The
recording stays the dev server's, so part 1 is for the user's own sessions, on a desk or a phone that reaches
`node serve.mjs` over HTTPS.

## 1. Frame times in the recording

Landed `f1a97a3`. The landing run held every check, 121 minutes; a real GPU page records `apple metal-3` and WebGL2 its renderer.

Nothing is known of any phone's frame rate. A session played from the dev server should say it.

- `src/record.js`: `record.frame(ms, steps, quality)`, called once a frame by `src/main.js` (which reads the clock;
  the recorder still reads none). The open run keeps a histogram, no list: `frames: { ms: [..], steps: [0, 1, 2, 3],
  tiers: [0, 1, 2] }`, `ms` in the buckets `FRAMES` names (at most 8.3, 12, 17.5, 20, 25, 33.4, 50, 100, more).
  Only frames while the shell is `playing` are counted, so a pause or a title does not water it down.
  An optional field: a run that says nothing of it reads as it always did, as `tall` and the `fault` end did, so `v` stays 1
  and `tools/watch/corpus/v1.json` still reads. `cleanRecording` refuses a malformed one by name.
- `facts.adapter`: optional, a short string (WebGPU's `adapter.info` vendor and architecture, or WebGL2's
  unmasked renderer where offered), 48 characters at the most; nothing that names a person.
- `tools/watch/say.js`: a line under each run that has frames: the median and the 95th frame, the share over 33 ms,
  steps a frame, the tiers. And the adapter in the head of the report.
- **Check** (`tools/watch/check.mjs`, in Node): made-up frames read back to the right median and share; a
  malformed `frames` refused by name; a run with none reads as before. Seen failing with the bucket put one off.
  And in a page (`tools/watch/dry.mjs`): a played run posts `frames` with counts that sum to its frames.

## 2. The two unsteady checks

Landed `7a12649`. Both were the checks': the tipper's card was measured from three pours (30 pours turn about: nothing moved), and level nine's holds
asked a kept splash to be nothing (`CLAUDE.md`, _What is not held_, has the counts).

From the story's landing run (`CLAUDE.md`, _What is not held_): `piece:tipperThrow` fails 3 of 4 on `main`
("caught" 0.171 to 0.191 for a card of 0.12 to 0.17, measured 0.142 to 0.147 on 2026-12-02), and `play:nine`'s
"with no block the yellow is lost through the gap" failed 1 of 3 alone.

- The tipper: a shift from 0.145 to 0.18 is not a spread, so first find **when** it moved: pour on `main` and at
  the commit of 2026-12-02 that measured the card, turn about, ten pours each; bisect if they differ. Then mend the
  cause, or, if the throw truly changed for a reason that stands, measure the card again and say why. No bar is
  widened without a count that shows it was wrong.
- Level nine: find what the wheel read in the failing runs (its trace), and whether the yellow reached it or the
  reading was something else. Mend the check or the level by what is found.

## 3. The water of levels one to five, counted

Boxes landed `e2c4eab`; counted 2026-12-06, 38 stages: nothing gone, nothing outside a box (`plans/findings.md`). Written there and in `CLAUDE.md`, not in
the levels' headers, since a comment in a level's file sets its whole landing run going.

The hardening counted six to sixteen; one to five never were. Each of `tools/plays/one.mjs` to `five.mjs` gains
`export const rooms` (`tools/water/check.mjs` holds them to their level), then `node tools/water.mjs` from each kept
stage for ten minutes with nothing short, and, where a room has a thing a player might leave short, with it short.
What is found is written in the level's file header and in `CLAUDE.md`. A leak found is a finding for the user, not
mended unasked (a change to a level changes the game).

## 4. Ready for slow devices: measured, not changed

Written to `plans/slow.md`: the liquid is nine tenths of the GPU's frame, and the paintings seven tenths of a first visit. `tools/perf.mjs` was not run; a
scratch script read the same timings on four levels.

- The first load: bytes as sent (gzip and brotli) of a release, by kind (modules, art, paintings), and the requests.
- A frame's cost: `tools/perf.mjs` on the GPU with `timestamp-query`, the liquid and the post pass apart, at each
  tier, on three levels (one, a tall one, Sluice), and the CPU's share of a frame (the game's step and the drawing).
- Written to `plans/slow.md` as a table and the three cheapest levers a slow phone would want, unbuilt.

## 5. Tidy

Landed `6710342`: `CLAUDE.md` from 1,583 lines to 1,311.

- `plans/great.md`: its last box (the phone pass) is `plans/installed.md` part 5; mark it done with that pointer.
- `CLAUDE.md` is 1,583 lines and is read by every session. The per-level findings under _Edge cases_ (levels six to
  seventeen, Cascade, Downpour, B3 to B10) move, verbatim, to `plans/findings.md`, leaving one line each pointing to
  it and to the level's header. Nothing is deleted; nothing a tool holds is reworded.
