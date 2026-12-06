# Slow devices: what a frame and a first visit cost, measured, nothing changed

State: measured 2026-12-06 (`plans/meantime.md` part 4). Nothing here is built: it is what a slow phone would want, for the user to choose from.

## The first visit

A release is 186 files. The worker takes a release whole on a first visit, so a player's first launch fetches all of it once over the network (and the page's own
load fetches what it needs as well; `CLAUDE.md`, _What is not held_, says a first visit fetches every file twice). Weighed from `dist/` of `f1a97a3` by a scratch
script, as sent gzipped and brotli'd (Netlify sends brotli):

| kind | files | raw KB | gzip KB | brotli KB |
|---|---|---|---|---|
| the story's six paintings (`art/story/*.webp`) | 6 | 2,453 | 2,453 | 2,453 |
| modules (`src/**/*.js` but the levels) | 134 | 1,377 | 493 | 433 |
| the levels (`src/levels/**/*.js`) | 39 | 690 | 237 | 208 |
| the loading picture (`art/title.webp`) | 1 | 354 | 354 | 354 |
| the page, the manifest, the worker | 2 | 23 | 7 | 5 |
| icons | 4 | 5 | 5 | 5 |
| **all** | **186** | **4,903** | **3,550** | **3,460** |

The paintings are seven tenths of it, and five of the six are not wanted until level two or later. WebP does not compress again.

## A frame

`tmp/meantime/split.mjs` (not kept in the repo; it reads the panel's timings as `tools/perf.mjs` does): four levels, each at the three tiers of the post pass, ten
seconds standing at the start and ten with every valve thrown open, on the GPU of this machine (an M4 Pro), headless Chromium, WebGPU, at real speed. Milliseconds,
the middle and the 95th frame:

| level | tier | scene | frame gap | CPU (steps and dispatch) | the liquid on the GPU | the post pass on the GPU | particles |
|---|---|---|---|---|---|---|---|
| one | 0 | still / open | 16.7 / 16.7 | 0.3 / 0.3 | 6.17 / 6.15 | 0.44 / 0.47 | 18,890 |
| one | 2 | still / open | 16.7 / 16.7 | 0.4 / 0.4 | 6.18 / 6.16 | 0.67 / 0.71 | 18,890 |
| seven | 0 | still / open | 16.7 / 16.7 | 0.3 / 0.4 | 4.91 / 5.44 | 0.34 / 0.38 | 14,760 |
| seven | 2 | still / open | 16.7 / 16.7 | 0.3 / 0.4 | 4.92 / 5.45 | 0.54 / 0.59 | 14,760 |
| fifteen | 0 | still / open | 16.7 / 16.7 | 0.4 / 0.4 | 4.05 / 4.46 | 0.46 / 0.47 | 14,604 |
| fifteen | 2 | still / open | 16.7 / 16.7 | 0.4 / 0.4 | 4.05 / 4.41 | 0.71 / 0.72 | 14,604 |
| seventeen | 0 | still / open | 16.7 / 16.7 | 0.4 / 0.4 | 4.89 / 4.95 | 0.40 / 0.46 | 19,518 |
| seventeen | 2 | still / open | 16.7 / 16.7 | 0.4 / 0.6 | 4.90 / 4.95 | 0.62 / 0.69 | 19,518 |

Tier 1 sits between 0 and 2 on every row (all 24 rows and their 95ths were in `tmp/meantime/split.txt`, which git ignores; every 95th of the GPU is within 0.1 ms of its middle but one post pass
of 2.72 on fifteen at tier 1). What it says:

- **The liquid is nine tenths of the GPU's work,** 4 to 6 ms a frame here; the post pass is 0.3 to 0.7 ms at any tier, and the CPU half a millisecond.
- **The governor turns the wrong knob for a slow GPU.** It sets the post pass's tier, which is the difference of about 0.3 ms; the liquid's cost does not move with it.
- **A step is 1/60 s of the game and six substeps of the liquid** (`T.step`, `T.substeps`), and a frame takes up to three steps. A device whose frame is longer
  than 16.7 ms runs more steps in a frame and so more liquid, so a phone that is a little too slow gets slower, until three steps a frame, where the game itself slows.
- **The liquid's cost is not the particles' count:** level one, 18,890 particles in 180 by 64, takes 6.2 ms, and seventeen, 19,518 in 64 by 180, 4.9; fifteen, 14,604
  in 180 by 64, 4.1. Why level one costs most is not known (the sources, the sensors and what is waiting to come back are not counted against it).

Not measured: any phone, any GPU but this one, WebGL2's split (its timings are not timestamp queries), what a frame of a story page or the help costs on a GPU, and
`tools/perf.mjs`'s played minute (its budget has no baseline still). A phone's frame times can now be read from a session it plays against `node serve.mjs`
(`CLAUDE.md`, _A session recorded_, item 6): that is the first thing to do with any of this.

## The three cheapest levers, unbuilt

1. **Fetch the story's paintings when they are wanted, not at install** (the worker installs the release without `art/story/` and keeps each painting the first time
   the page asks for it, or the page warms the next level's page as it already warms the chosen one). A first visit goes from about 3.5 MB to about 1.0 MB. It changes
   nothing a player sees online; offline, a page not yet seen would be skipped as a painting that fails is (`CLAUDE.md`, the story's edge cases), which wants a
   decision: whether a page unseen offline is skipped or the release is not called ready without it. Touches `src/worker.js`, `tools/ship.mjs` and
   `tools/offline*.mjs`, nothing of the game.
2. **Let the governor see the liquid.** It reads the frame and turns the post pass down; on a device where the post pass is already at tier 0 and frames are still
   long, it could say so (a readout in the recording's frames, which part 1 records as tiers) before anything is changed. This is a measurement lever: it tells which
   phones are liquid-bound. Touches `src/shell.js`'s governor and the recording, nothing of the game.
3. **Fewer substeps on a slow device** (`T.substeps` 6 to 4 when the governor is at tier 0 and frames are still long) cuts the liquid's work by a third. It is the only
   one of the three that a slow phone would feel, and the dearest: it **changes the game**, since every level was poured and measured at six (a stiffer `T.pressure`
   needs more substeps, the tuning says), so it wants every level's play held at four before it is offered, and the user's word. A lower `T.step` rate is the same
   change by another name.

Not a lever, said so it is not tried first: a smaller post pass, or the post pass off, saves under a millisecond here.
