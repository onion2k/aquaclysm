# WebGL2: the game for a browser with no WebGPU

State: landed, parts 1 to 8 (2026-12-04); part 9 done in part, on one phone with WebGPU. What is still open is under _Part 9_.

Agreed by the user on 2026-12-03 ("Agree, begin", to the plan as written: the fallback chooses itself only after the post pass and a
phone, the flat look is the last resort, and the words stand as written here until they say others). Asked for by them that day ("A webgl (or webgl2) fallback if WebGPU isn't available would broaden the potential audience. Do an
experiment to see if that's feasible.", then "Write the plan"). Drawn up that day from `main` at `2176890` on Fable 5.2 (the house rule says a
plan is made on `opus`; a session cannot change its model). The experiment is on the branch `worktree-webgl2-fallback-experiment`, uncommitted
when this was written: `src/liquidgl.js`, `tools/gl-compare.mjs`, and a flag each in `src/main.js`, `tools/liquid.mjs` and `tools/play.mjs`.

## Context

The game needs WebGPU for two things: the liquid (`src/liquid.js`, four compute shaders that lean on storage buffers and atomics) and the post
pass (`src/post.js`, ten render pipelines and no compute). A browser without WebGPU gets a message and nothing else.

**Who that is.** Read on 2026-12-03 by a subagent, not checked a second time: caniuse (StatCounter, October 2026) gives WebGPU 86.83 per cent
of use in full and 1.8 in part, and WebGL2 97.29; web3dsurvey gives a working WebGPU adapter on 83.39 per cent of the devices it saw (Android
71.72, Linux 18.6, iOS 90.33, macOS 90.97, Windows 88.24). `EXT_color_buffer_float`, the one thing the WebGL2 liquid cannot do without, is on
99.95; `EXT_float_blend`, which its exact counts want, on 94.18 overall and 54.26 on iOS.

**What the experiment showed**, on this Mac (M4 Pro), each figure in the header of `src/liquidgl.js`:

- The liquid's four stages each have a WebGL2 stand-in: points drawn with additive blending for the atomic counts, a fragment pass for the
  blur, transform feedback for the particles' step, and a pixel buffer behind a fence for the sensors and the window.
- `tools/liquid.mjs`'s 31 checks hold on it as on WebGPU, with the counts kept in 32-bit floats and in 16-bit ones. The first cut failed 19 of
  them, so the check bites.
- The plays of levels one, twelve, seven and fourteen hold on it at speed 4 (22, 47, 55 and 53 checks), and twelve's and seven's with 16-bit
  counts.
- 19,881 particles let fall lie where WebGPU's do ten seconds on, to every figure printed, with 32-bit counts: in Chromium, in Firefox 148 and
  in Playwright's WebKit 26.4, neither of which has `navigator.gpu` (WebKit's has none; Firefox's was read on `about:blank`, which is not a secure context, and on the game's page it has WebGPU: part 8's note). With 16-bit counts the middle is 5 pixels off in 1,440.
- A step costs 1.3 ms on WebGPU and 1.5 to 1.9 ms on WebGL2, flat out; a frame holds eight steps on either. The game itself ran at real time
  for ten seconds in that Firefox and that WebKit.
- **One rule is not the same.** A source's `rate` is counted down with an atomic on WebGPU. On WebGL2 the particles asking each source are
  counted first and each is laid with the chance its source's allowance is of that count: 124.6 a second for 120 asked, where WebGPU lays 120.0.
- **Not measured:** any phone, any real Safari, a GPU that is not Apple's, a machine with no GPU. The other twenty-three levels were not played.

**What it did not build** is the post pass. Without it the game looks as `?flat` does: the same water, no lens, light or glow
(`tmp/gl/look-webgpu.png` and `tmp/gl/look-webgl2.png` on the experiment's worktree, sent to the user).

## What is out of scope

- WebGL 1. It has no transform feedback, no integer textures and no float targets to count on.
- WebGL2 in place of WebGPU. Considered and set aside: the post pass and every figure in `CLAUDE.md` were measured on WebGPU, the CPU adapter
  the full check runs on is WebGPU's, and no phone has run either. It can be asked again once part 9 is done.
- The device made again after a loss, on either. A lost context stops the game and says so, as a lost device does.
- The GPU's own clock on WebGL2 (`EXT_disjoint_timer_query_webgl2` is Chromium's alone): the panel says there is none.
- A full check on a CPU for WebGL2. `?soft` stays WebGPU's CPU adapter and never falls back.
- Any change to a level, a kind, the game's step, the save or the picture on WebGPU.

## Decided here (mine, each sayable no)

1. **Two liquids and two post passes, one interface each, chosen once at start-up.** `src/liquid.js` and `src/post.js` stay as they are for a
   browser with WebGPU. `src/liquidgl.js` and `src/postgl.js` are their twins, fetched with `import()` only when they are wanted.
2. **A shader is said twice (WGSL and GLSL) and held equal by a check,** since nothing here builds and no dependency is taken in to translate
   one into the other. The check is part 2's `tools/same.mjs` for the liquid and part 7's `tools/lens.mjs --same` for the picture. Everything
   that is not shader text is said once: the liquid's constants, the post pass's numbers, layouts and easing (part 5).
3. **The fallback is taken only where WebGPU cannot make a device:** no `navigator.gpu`, no adapter, or `requestDevice` refused. `?gl` and
   `?gl=half` ask for it by name, for tools. `?soft` never falls back. A device lost in play is a fault, not a reason to change liquid.
4. **Counts are 32-bit where the browser can blend them (`EXT_float_blend`) and 16-bit where it cannot.** `EXT_color_buffer_float` is needed
   either way; without it the page says what it says today, reworded (part 8).
5. **The rate rule by chance stays,** held by the liquid check's own bar (a rate laid to a tenth) on both liquids, and said under _Edge cases_.
6. **One WebGL2 context for the liquid and the post pass, on `#screen`.** A WebGL context cannot share a texture with another canvas's, where
   one WebGPU device serves every canvas. So with a post pass the liquid is made on `layers.screen`; with none (`?flat`, or the post pass
   failing to start) it is made on `layers.water`, and a post pass that fails after the liquid was made on `#screen` has the liquid let go and
   made again on `layers.water` before the first frame.
7. **A recording's `facts.liquid` gains the value `gl`,** with no new `v`: a field's set of values widens and every recording ever written still
   reads. `tools/watch/check.mjs` holds the new value and still refuses one that is not known.
8. **The landing run plays a sample on WebGL2, not everything:** the liquid check both ways, the same-water check, the plays of one, seven,
   twelve and fourteen, and the fault check (about seven minutes on the GPU). Every level and every kind is played on it once by hand (part 4)
   and the date said in `CLAUDE.md`. `--all` runs the sample too.
9. **`liquid.device` stops being the page's handle on the liquid.** Both liquids say `backend`, `lost`, `lose()` and `settle()`; only the
   WebGPU post pass still reads `device`.

## Questions put to the user, and answered as recommended (2026-12-03)

- **When does the fallback choose itself?** I would wait for the post pass and for a phone (part 9), and land parts 1 to 7 behind `?gl` alone.
  The game is deployed and not yet public, so nobody is waiting, and a first look at it without its lens is a worse first look. The other
  answer is part 8 moved up to follow part 4: the flat game for everyone without WebGPU, weeks sooner.
- **Is the flat look acceptable as the last resort** where WebGL2's post pass will not start? I would say yes: it is what WebGPU does today
  when its post pass fails.
- **The words** of the message for a browser with neither (part 8) are yours.

## Parts, in the order they are done

- [x] Q. The user agrees the plan and answers the three questions (2026-12-03)
- [x] 1. The seam: both liquids say `backend`, `lost`, `lose()` and `settle()` (2026-12-03)
- [x] 2. The WebGL2 liquid, behind `?gl` (2026-12-03)
- [x] 3. The tools and the landing map (2026-12-03)
- [x] 4. Every level and every kind played on it once, by hand (2026-12-03)
- [x] 5. The post pass's numbers and layouts said once (2026-12-03)
- [x] 6. The post pass on WebGL2, on one context with the liquid (2026-12-04)
- [x] 7. The two pictures held to each other (2026-12-04)
- [x] 8. The fallback chooses itself, and the words (2026-12-04, landed after the phone of part 9)
- [x] 9. The user's: a phone (2026-12-04: a Pixel 7a in Chrome, with `?gl`); a browser with no WebGPU is still to come

**Three landings.** Parts 1 to 4 are built on one branch and land together, since `src/liquid.js` and `src/main.js` ask the landing run for
every check (`tools/touched.js`: about 70 minutes) and one such run is enough. Parts 5 to 7 are the second, part 8 the third. Each is
`npm run land` green on a quiet GPU, merged, pushed, and the live `sw.js` read (`node tools/offline/dry.mjs --at https://aqua.ooer.com/`), since
each changes what ships. Parts 2, 5 and 6 are well enough specified for `sonnet` or the `builder` agent; the session says so when it reaches them.

## Part 1. The seam

**Files:** `src/liquid.js`, `src/main.js`, `tools/liquid.mjs`, `tools/lens.mjs`, `tools/kinds/lab.js`.

- `src/liquid.js` exports `LQ` and `ICE` (its constants, which the twin now copies) and the text helpers the two drawings share (`rgb`, the
  tones), and its liquid gains four members:
  - `backend`: `'webgpu'`.
  - `lost`: a promise that settles once, with `{ reason, message }`, when the device is lost (`device.lost`).
  - `lose()`: destroys the device; for tools.
  - `settle()`: a promise for "everything sent so far is done" (`device.queue.onSubmittedWorkDone()`).
- `src/main.js` reads `liquid.lost?.then(...)` and `liquid.lose` where it reads `liquid.device?.lost` and `liquid.device.destroy` (lines 869
  and 1051 to 1052 at `2176890`); `sluice.lose()` still gives false in `?dry`.
- `tools/liquid.mjs`, `tools/lens.mjs:114` and anything else that awaits `device.queue.onSubmittedWorkDone()` awaits `settle()`.
- Nothing else changes: `src/post.js` still takes `liquid.device`.

**Check:** `node tools/liquid.mjs --gpu`, `node tools/fault.mjs --gpu`, `node tools/lens.mjs --gpu --against 2176890` (the picture to the
pixel) and `node tools/golden.mjs --check`, each as green as before. Seen failing: `lost` never settling fails `tools/fault.mjs`'s device-loss half.

**Done, 2026-12-03:** `node tools/liquid.mjs --gpu` 31 of 31, `node tools/fault.mjs --gpu` 91 of 91, `node tools/lens.mjs --gpu --against 2176890`
68 of 68 (every picture at every tier the same to the pixel as at `2176890`), `node tools/golden.mjs --check` the same, all 4,202 steps. Seen
failing: the game's listener on `lost` taken out, `tools/fault.mjs --gpu --only liquid` failed 7 checks, on WebGPU and on WebGL2 alike.

## Part 2. The WebGL2 liquid, behind `?gl`

**Files:** `src/liquidgl.js` (from the experiment), `src/main.js`, `tools/same.mjs` (from `tools/gl-compare.mjs`), `tools/liquid.mjs`.

`createLiquidGL(canvas, { size, acc, view })` gives what `createLiquid` gives but `device`, `mask` and `gridBuffer`: `sensors`, `seen`,
`reset`, `step`, `draw`, `source`, `look`, `window`, `readParticles`, `size`, `count`, `tinted`, and part 1's four with `backend: 'webgl2'`.
`acc` is `'single'` or `'half'` (the names are not `float`: that is a kind, and `tools/rules.mjs` greps for it). What the experiment's file
still owes before it ships:

- It imports `LQ`, `ICE` and the tones from `src/liquid.js` in place of its copies.
- `lost` settles on the canvas's `webglcontextlost`, with reason `lost`; `lose()` is `WEBGL_lose_context`'s `loseContext()`, and gives false
  where the browser has no such extension. The game answers it through `halt('lost', …)` as it answers a lost device.
- Every draw has an array at attribute 0 (Firefox emulates one and warns otherwise): the whole-target triangle takes a three-vertex buffer.
- The pass that steps the particles binds a target that is not the grid, and a viewport its size (Firefox warned of the one; a feedback loop
  there was the experiment's first fault).
- A source's allowance is `rate * T.step / T.substeps` a substep, as built; the header says the rule.
- `src/main.js`: `?gl` and `?gl=half` make this liquid with `import('./liquidgl.js')`, and no post pass is asked for with it until part 6.
  `facts.liquid` is `'gl'` then (part 3 has the recorder take it).
- `tools/same.mjs`: the scene of `tools/gl-compare.mjs` (19,881 particles let fall, twelve sensors of a tank's size, 600 steps) run on WebGPU,
  on WebGL2 single and on WebGL2 half, one after another in one tool. It holds the middle of the water and the count in each eighth of the
  level's width at each second. **The bars are set from the wobble, measured first:** ten runs of each, and the bar is wider than that and
  narrower than what a changed rule does. As seen so far: single agrees with WebGPU exactly, half is within 5 pixels of the middle and 266
  particles in a strip. It must fail with the viscosity's mix changed in the GLSL alone, and with the splat's rounding changed there.
- `tools/gl-compare.mjs`'s `--frames`, `--engine` and `--play` stay in `tools/same.mjs` as flags run by hand (the steps a frame holds; the
  scene and ten seconds of the game in Playwright's Firefox or WebKit, with `PLAYWRIGHT_FROM` at a Playwright whose builds are installed:
  `~/projects/snapper` had both on 2026-12-03).

**Check:** `node tools/liquid.mjs --gpu --gl` and `--gl=half` (31 checks each), `node tools/same.mjs --gpu`, `node tools/rules.mjs`.

**Done, 2026-12-03:** the bench 31 of 31 with each way of keeping counts, `tools/same.mjs --gpu` 9 of 9, the rules hold. **The wobble is nil:**
ten runs of each liquid (`--runs 10`) lay exactly where WebGPU's first did, 32-bit counts to the particle and 16-bit ones 5.1 pixels and 795
particles off at the worst second, the same in all ten. A rule changed in the GLSL alone (`SAME_BUG`): the viscosity doubled moved the 32-bit
water 27.6 pixels and 829 particles, and the 16-bit 36.3 pixels but its strips only to 821, inside its own 795, so the middle is what holds
the 16-bit liquid to the viscosity; the splat's shares rounded down moved both 425 to 498 pixels and 7,484 to 7,798 particles. Each fails the
check. The bars: 32-bit 0.5 pixels and 20 particles, 16-bit 15 and 1,200. **Firefox said three warnings the experiment's run did not count**
(`--engine` now counts warnings): a read of the particles from the buffer the GPU writes, a read not waited on with a fence, and a texture
made empty and filled by the browser on first use. `readParticles` copies into a read buffer of its own and waits on a fence, and every
texture is made from zeros: Firefox 148 and WebKit 26.4 now say nothing, and the game played 10 s of level one at real speed in each.

## Part 3. The tools and the landing map

**Files:** `tools/browser.mjs`, `tools/kinds/lab.js`, `tools/touched.js`, `tools/fault.mjs`, `src/record.js`, `tools/watch/check.mjs`,
`src/panel.js`, `package.json`.

- `open()` and `openLab` take `gl` (`true` or `'half'`), which puts it in the address; with nothing said they read `SLUICE_GL` (`1` or
  `half`) from the environment, so that any tool with `--gpu` runs on WebGL2 unchanged: `SLUICE_GL=1 node tools/play.mjs --gpu --level twelve`.
  It is refused with `mode: 'soft'` and `'dry'` by name. The experiment's `PLAY_QUERY` goes.
- `tools/kinds/lab.js` lends `window.__liquid` from `src/liquidgl.js` as it does from `src/liquid.js`.
- `src/record.js:302` takes `'gl'`; `tools/watch/check.mjs` holds a made-up recording that says it and still refuses `'wet'`.
- `tools/fault.mjs` gains its device-loss half on WebGL2 (`sluice.lose()`, the message, the recording ended `fault`).
- `src/panel.js`'s readout says the liquid's `backend` and, on WebGL2, how its counts are kept.
- `tools/touched.js`: catalogue entries `gl:liquid`, `gl:liquid:half`, `gl:same`, `gl:fault`, `gl:play:one`, `gl:play:seven`,
  `gl:play:twelve`, `gl:play:fourteen`, together the word `gl`; `src/liquidgl.js` and `tools/same.mjs` ask for `gl`; `all` takes it in.
  `tools/same.mjs` goes into the landing run, not the quick check (it wants the GPU).

**Check:** `npm run land -- --list` names the `gl` set for `src/liquidgl.js`; `node tools/land.mjs --check`; `node tools/watch/check.mjs`;
`SLUICE_GL=1 node tools/fault.mjs --gpu`. Seen failing: the lost context not said (the listener taken out).

**Done, 2026-12-03:** the list names the eight; the map's check holds, and fails with the rule for `src/liquidgl.js` taken out; the watch check
holds and failed with the old rule of `src/record.js` put back; `SLUICE_GL=1 node tools/fault.mjs --gpu --only liquid` 12 of 12, and 7 failed
with the context's listener taken out of `src/liquidgl.js` (and with the game's taken out of `src/main.js`). `SLUICE_GL` is passed over by a
dry page a tool opens beside its GPU one (the fault check does), and refused with the CPU adapter; `tools/land.mjs` hands every check an
empty one but those that name it. The panel's readout says the liquid (`liquidLine`, held in `tools/panel.mjs`). Two things the plan did not
name: `tools/tall/liquid.mjs` leaves its two post pass checks out on WebGL2 and says so, and `tools/gl-compare.mjs` is gone into
`tools/same.mjs`.

## Part 4. Every level and every kind, once, by hand

No file but `CLAUDE.md` and this plan. On the GPU, one tool at a time, nothing else on it:

- `SLUICE_GL=1 node tools/play.mjs --gpu --level <id>` for each of the seventeen and the ten bonus levels, then the four of the sample again
  with `SLUICE_GL=half`.
- `SLUICE_GL=1 node tools/kinds/<k>/liquid.mjs --gpu` for every kind, `tools/mixing.mjs`, `tools/tall/liquid.mjs` (its post pass half is
  skipped until part 6 and the tool says so), and `tools/scored.mjs` on Cascade and Downpour.
- A play or check that fails on WebGL2 is run again alone, then on WebGPU, and both are said. A level that holds on one liquid and not the
  other is a finding put to the user before anything else is built: the likeliest cause is the rate rule (levels twelve, fourteen and sixteen
  pump through rated pipes), and the mend is in `src/liquidgl.js`, never in the level.

**Done when** every result is in a table at this plan's foot and `CLAUDE.md` says the date under _What is not held_.

**Done, 2026-12-03:** everything held the first time, on WebGL2 with 32-bit counts and on the four with 16-bit ones; nothing was run again.
The table is at the foot (_Part 4's results_).

## Part 5. The post pass's numbers and layouts said once

**Files:** `src/post.js`, a new `src/postlook.js`, `tools/touched.js`, `src/panel.js` if a path moves.

What in `src/post.js` is not WebGPU moves to `src/postlook.js` and is imported back, so that part 6 reads it and copies none of it: `P`,
`LOOK` and the layout of its floats, `FINAL_KNOBS`, the sizes (`LW`, `LH`, the glow chain, the shadow texture), the `Frame`, `Light` and `Sky`
arrays as they are filled each frame, the tiers and the easing of `mix`, when the wet and mist memories are forgotten, and `seeThrough`.
`src/post.js` re-exports `P` and `seeThrough`, so no importer changes. The WGSL does not move.

**Check:** `node tools/lens.mjs --gpu --against <the commit before>` holds the picture to the pixel at every tier, and all 159 numbers are
still live; `node tools/panel.mjs`. This part changes no pixel, and a pixel moved is a fault of it.

**Done, 2026-12-03,** built by the `builder` agent and checked here: `src/post.js` 1,826 lines to 1,056, `src/postlook.js` 915, which imports
only `src/lights.js`, `src/level.js` and `src/places.js` and loads in Node. It holds `P`, `LOOK` and its bytes, `FINAL_KNOBS` and
`finalConstants`, the sizes (`sizesOf`, `GLOW_DIVS`), the three arrays' bytes and their fillers (`fillFrame`, `fillSky`, `fillLook`),
`ceilingOf`, `half`, `wetTotals`, `seeThrough`, `setShare`, and `createLookState`, which a frame steps (the tier, the easing of `mix`, the
casters, the lights, the arrays filled) and finishes. `tools/lens.mjs --gpu --against 827a1c8` 68 of 68, every picture the same to the
pixel at every tier, 207 numbers tried as before. Seen failing: tier 2's `fringe` turned off in `src/postlook.js` alone, the tier-2 pictures
differ (151,509 and 88,354 pixels of the pour and the lens under; the start, with nothing wet, the same). `tools/panel.mjs`, `rules`,
`sparks`, `drawn` and the map hold. Not named by the plan: `tools/drawn.mjs` read `P`'s text from `src/post.js` and now reads it from
`src/postlook.js`.

## Part 6. The post pass on WebGL2, on one context with the liquid

**Files:** a new `src/postgl.js`, `src/liquidgl.js`, `src/main.js`, `tools/touched.js`.

`createPostGL(liquid, layers, level)` gives what `createPost` gives, `{ draw, reset, useLevel, gpu }`, takes the same argument to `draw`, and
sets the same `globalThis.sluicePost` hook (`pin`, `tier`, `mix`, `ceiling`, `rows`, `wetness`, `seeing`, `forgot`), so `tools/lens.mjs` and
`tools/tall/liquid.mjs` hold it unchanged. `gpu()` gives `{ none: 'no GPU clock on WebGL2' }`.

- **The liquid lends its context:** `src/liquidgl.js` gains `gl` (the context), `cells` (the grid, a 32-bit float texture read with
  `texelFetch`, in place of `gridBuffer`), `maskTexture` and `offscreen()`: its colour and its lens drawn into two 8-bit textures the size of
  `view` (480 by 270), by the twin of `fsLens`.
- **The passes, in a frame's order,** each a whole-target triangle, each ported from the WGSL of the same name: the liquid's `offscreen`,
  `SHADOW`, `EDGE`, `LIGHT` (two targets), `WET`, `MIST`, `SCENE`, `BRIGHT`, the blur down and up (the up pass blends `ONE, ONE` and keeps
  what is there), `FINAL`. The same `when` of each stage, the same ping-pong of the wet and mist pairs.
- **What stands in for what:**

  | WebGPU | WebGL2 |
  |---|---|
  | `rgba16float` targets | `RGBA16F` (drawn to through `EXT_color_buffer_float`, filtered and blended with no extension more) |
  | `r16float` (wet, mist) | `R16F` |
  | `var<storage> grid` | `liquid.cells`, `texelFetch` |
  | `texture_2d<u32>` mask and `seeTex` | `R8UI`, `usampler2D`, `texelFetch` |
  | the uniform structs `Frame`, `Look`, the lights, `Sky` | uniform blocks, `std140`, filled from part 5's arrays as they are (the two layouts agree: a `vec3` on a four-float boundary) |
  | `override` constants of `FINAL` and the blur's `SPREAD` | `const` text in the source, the program made again when one changes (they are constants for a reason: `src/post.js:1170`) |
  | `copyExternalImageToTexture` of `back`, `front`, `hud` | `texImage2D` of the canvas, premultiplied |
  | `@builtin(position)` | `gl_FragCoord` |
  | `createRenderPipelineAsync` | programs compiled at start-up; `KHR_parallel_shader_compile` is not asked for |

- **Rows are counted from the top in every texture,** as the liquid's grid is: an offscreen pass reads `gl_FragCoord` as it is, and only a
  pass that draws to the canvas turns it over. The experiment's `draw` already does; `offscreen` does not.
- **`src/main.js`:** with `?gl` and no `?flat`, the liquid is made on `layers.screen` and `createPostGL` asked for; if that throws, the liquid
  is let go, made again on `layers.water` and reset, and the layers stack (decided 6). `sluice.posted` says which.
- `tools/touched.js`: `src/postgl.js` and `src/postlook.js` ask for what `src/post.js` asks for, and for `gl:lens`
  (`SLUICE_GL=1 node tools/lens.mjs --gpu`), which joins the `gl` set.

**Check:** `SLUICE_GL=1 node tools/lens.mjs --gpu` (every number of the lens live where it is for, the map of what lets light through the
level's, a held moment the same picture twice, at each tier); `SLUICE_GL=1 node tools/tall/liquid.mjs --gpu`; `tools/look.mjs` with `gl` at
960 by 540, `--phone --size 844x390` and `--size 1500x900`, in sun (level one) and in cave (level five), each looked at beside WebGPU's.
Seen failing: a pass left out, and the post pass made to throw (the layers must stack and the liquid still pour).

**An estimate, and called one:** the WGSL to port is about 640 lines and the host about 560, of which part 5 leaves perhaps half; the liquid's
650 lines took one session.

**Done, 2026-12-04,** built by the `builder` agent (its report is `tmp/gl/builder-p6.md`) and checked here: `src/postgl.js`, 954 lines, reads
every number and layout from `src/postlook.js` and copies none. Not as planned: the context is lent as `liquid.context`, since `liquid.gl` was
already `{ renderer, acc }` and three files read it; the liquid also lends `release()`, for the fall back to stacked layers; and a uniform block
is let be up to 16 bytes under what is written, since this GL lays `SkyU` out in 168 bytes where WGSL rounds it to 176 (the members' offsets
agree; a first draft that refused it fell back to no post pass, and the lens check caught it). Of the new rule in `tools/touched.js`,
`src/postlook.js` was taken out of the old one, so it is not asked for twice.
Held on an M4 Pro, one tool at a time on the GPU: `SLUICE_GL=1 node tools/lens.mjs --gpu` 54 of 54 (the WebGPU-only checks said and not run),
`SLUICE_GL=1 node tools/tall/liquid.mjs --gpu` 17 of 17 with its two checks of the post pass now run, `node tools/lens.mjs --gpu --against
a9d24b8` 68 of 68 (WebGPU's picture unmoved to the pixel), `tools/same.mjs` 9 of 9, the bench 31 of 31 at either count, the fault check 12 of 12
on WebGL2, level one's play won on it, both liquids 60 frames a second in sun and cave with `posted` true. Seen failing: the `WET` pass left
out (the tall check and the lens check fail), and `createPostGL` made to throw (`posted` false, the layers stack, the bench holds and level one
is won). `tools/look.mjs` at 960 by 540, 844 by 390 and 1500 by 900 in sun and cave beside WebGPU's: three pairs of twelve the same to the
pixel, the rest the same scene with its moving things at another moment (judged by eye: part 7 measures it).
**What the checks cost found a fault of the tools' wait:** the WebGL2 lens check took 100 minutes, beside 14 on WebGPU. A held frame was 31 ms
there and 2.9 on WebGPU: a fence is seen passed only in a later task, and the wait went by timers, which a browser holds to 4 ms each once they
are set from timers five deep (the tool's own `setTimeout(0)` among them). `settle()` now reads a pixel back and looks at its fences after hops
through a message channel, which nothing holds back: 3.1 ms a frame, the lens check 18 minutes, the rest as before (the bench 71 s, the
same-water check 5 s). Only a tool settles; the game's own readings go by the timer as they did.

## Part 7. The two pictures held to each other

**Files:** `tools/lens.mjs`, `tools/touched.js`.

`node tools/lens.mjs --gpu --same` draws the tool's held moments on WebGPU and on WebGL2, at each tier, and holds one to the other. The two
will not agree to the pixel (the same shader as a uniform and as a constant already differs by a step of colour in one pixel in a few hundred
thousand). **The bar is set from what is measured:** the share of pixels that differ and by how many steps, ten pairs. If more than one pixel in
a hundred differs by more than four steps of 255, stop and put the pictures to the user: that is a different picture, not a wobble. It must
fail with one of the lens's numbers changed on one side alone. It joins the `gl` set.

**Done, 2026-12-04:** `node tools/lens.mjs --gpu --same`, 20 seconds, is `gl:pictures` in `tools/touched.js`, asked for by `src/post.js`,
`src/postgl.js`, `src/postlook.js` and `tools/lens.mjs` (the map's own check fails with it taken from `src/post.js`). **The two pictures are
nearly one:** level one's three moments at the three tiers, eleven runs, the same figures every run: at most 17 pixels of the 518,400 differ at all,
by one step but for 2 under water at tier 2, by 30. The bar is two shares, each from that: under 0.01% off by more than four steps (51 pixels,
about 25 times the most), and under 0.1% off at all (518, about 30 times). The second was added when the first was seen to pass a number bent:
`lightGain` a tenth down on WebGL2's side moved 70% of the picture by five steps at the most and failed only the three moments under water; with
both bars it fails all nine. **Not as planned:** level one is all sun, so the cave's numbers (most of the lens's) were held by nothing, which
bending the cave's `vignette` showed (it changed none of the nine); level five's start and pour are added, the same to the pixel on both in two
runs, and with that bend they fail, all six, the sun's untouched. `day.vignette` bent fails all nine of the sun's. `--bend <path>=<value>` sets
one number of `P` on WebGL2's side alone, for seeing it fail; the plan's 1% (the line at which to stop and ask) was never neared.

## Part 8. The fallback chooses itself, and the words

**Files:** a new `src/liquids.js`, `src/main.js`, `index.html`, `tools/liquids.mjs` (new, Node), `tools/house.mjs`, `tools/phone.mjs`,
`package.json`, `CLAUDE.md`, `AGENTS.md`.

- `src/liquids.js` is the rule and reads no browser global: `chooseLiquid({ asked, soft, makers })` tries `makers.webgpu()` unless `asked` is
  `gl`, and on its failure, unless `soft`, tries `makers.webgl2()`. It gives the liquid, or throws one error that carries both reasons.
  `src/main.js` hands it the two makers and decides nothing. `createLiquid` must still take the canvas's context only after it has a device
  (it does: `src/liquid.js:640`), since a canvas that has given one kind of context gives no other.
- The post pass follows the liquid's `backend`.
- The message for a browser with neither, in `src/main.js` and `index.html:317`: the user's words. Until they say otherwise: "This game's
  liquid needs WebGPU or WebGL2: try a current Chrome, Edge, Firefox or Safari."
- `tools/liquids.mjs`, in the quick check, with made-up makers: WebGPU when it works; WebGL2 when it throws; never WebGL2 with `soft`; both
  reasons in the error; `asked` honoured.
- `tools/house.mjs:897`: its browser has no GPU, and WebGL2 may still be there. The check that the message is shown takes both away (an init
  script: no `navigator.gpu`, and `getContext('webgl2')` answering null); a new check takes only `navigator.gpu` away on the GPU and holds that
  the game plays, `sluice.shell.state` `playing` and the liquid's `backend` `webgl2`.
- `window.sluice` gains `backend` (`'webgpu'`, `'webgl2'` or `'none'` in `?dry`), documented under _The test API_.
- `tools/offline/dry.mjs` is run: `src/liquidgl.js` and `src/postgl.js` are fetched late, and must be in the release and in the worker's cache
  (`listShipped` takes `src/**/*.js`, so they are; the check holds it with the server stopped and `?gl`).
- `CLAUDE.md`: the address's `?gl`, _Layout_ (the two liquids, the two post passes, `src/postlook.js`, `src/liquids.js`), _Edge cases_ (a new
  shader rule is written twice and `tools/same.mjs` or `--same` holds it; the rate by chance; one context; rows from the top), _What is not
  held_ (below), the commands. `AGENTS.md`: one line under _What may not break_.

**Check:** `node tools/liquids.mjs`, `node tools/house.mjs`, `node tools/phone.mjs`, `node tools/offline/dry.mjs`, and the landing run.

**Done, 2026-12-04, on `webgl-choose`, not landed** (the agreement: the fallback chooses itself only after the post pass and a phone). As planned, but
for these:

- **The fallback is held without a GPU, not on one.** The tools' dry browser (`--disable-gpu`) turned out to be a browser of the very kind: WebGPU
  there and no adapter for it, and WebGL2 on the CPU (Chromium's own, with `EXT_color_buffer_float`). So the house check, which promises no GPU,
  holds the fallback as a player without WebGPU would meet it: with nothing taken away the page plays on WebGL2 (`sluice.backend` `webgl2`, the shell
  `playing`, 18,890 particles, the clock going, `facts.liquid` `gl`, nothing on the console), again with `navigator.gpu` taken away, and `?soft`
  shows its own words and never falls back. On the CPU the game's clock goes at about a fifteenth of real speed (0.1 s in 1.5 s), so each check asks
  only that it moves. The old message check now found the game playing, as it should: it takes both away (an init script), as planned.
- **The phone check holds the message for neither** at both sizes and on either notch: every line of it inside the safe area and the picture gone
  (three lines at each). Seen failing with the refusal's `dropPicture()` taken out (6 of 6).
- **The offline check plays the fallback with the server stopped,** `src/liquidgl.js` and `src/postgl.js` fetched late from the worker, then goes
  back to a dry page: the liquid on the CPU starves the page, and the check of every file's hash after it crawled there until it did.
- **The message's reasons:** the error says WebGPU's reason and then WebGL2's, each named where its own words do not name it ("This browser has no
  WebGPU. This browser has no WebGL2."), then the words. `index.html`'s start-up words name Firefox as well, and `tools/fault.mjs` holds them.
- **`?gl` asks WebGL2 alone,** and its failure is not put right by WebGPU (a tool that asked for WebGL2 is told it did not get it).

Seen failing: `tools/liquids.mjs`, 8 of 13 on a rule that never falls back; `tools/house.mjs` on that rule, 3 checks (the message, the fallback,
the fallback with no `navigator.gpu`). Held: `tools/liquids.mjs` 13 of 13, `tools/house.mjs` all, `tools/phone.mjs` all, `tools/offline/dry.mjs` all,
`tools/fault.mjs --dry` 80 of 80. Looked at: the message at 960 by 540 and at an emulated phone's 844 by 390 (`tmp/gl/p8/neither-*.png`).
**A real browser chooses by itself:** the game as it comes, no `?gl`, ten seconds of level one in each of Playwright's (1.59.1, on this Mac): WebKit
26.4 has no WebGPU, took WebGL2 and said why on the console as info ("The liquid runs on WebGL2: This browser has no WebGPU."), the post pass on
(`posted` true), 10.03 s of the game in 10.01 s, `facts.liquid` `gl`, nothing else said; **Firefox 148 took WebGPU**, 10.00 s in 10.01 s, nothing said,
its picture as Chromium's. Part 4 wrote that Firefox 148 has no `navigator.gpu`: that was read on `about:blank`, which in Firefox is not a secure
context (`isSecureContext` false, no `navigator.gpu`); on the game's page at `localhost` it is, and has WebGPU with an adapter. So Firefox ran WebGL2 in
part 4 only because the bench asked for it. Pictures: `tmp/gl/p8/engine-firefox.png`, `engine-webkit.png`.
**Not tried:** a browser whose WebGPU is refused after its canvas has given a WebGPU context (in `?flat` that canvas would refuse WebGL2 then); a real
Safari; any phone.

## Part 9. The user's

The game opened on a phone, and on whatever they have with no WebGPU, from this Mac's server over HTTPS: once as it comes, and once with
`?gl&panel` on a device that has WebGPU, to see the two side by side. What to say back: does it play, does the water keep up (the panel's
frame time and tier), does it look right, and which liquid the panel names. A session played so is recorded with `facts.liquid` `gl`, and
`node tools/watch.mjs` reads it.

**Done, 2026-12-04, by the user:** a Pixel 7a in Chrome, from this Mac's server, the liquid forced onto WebGL2 with `?gl`: "The first level plays
perfectly with gl enabled." and "Looks good on my pixel 7a in Chrome". The first try found that the tuning panel covered the touch buttons and
its fold button was off the screen, so the game could not be played with it open: mended and landed on its own (`1a07ad7`: on a coarse pointer
the panel stands clear of every button, opens folded, and folds by a 48-pixel button; `tools/phone.mjs` holds it), and played again after.
**Not said:** the panel's frame time and tier, so how much room the phone had is not known; whether that Chrome has WebGPU of its own (it is
likely, so this was WebGL2 asked for and not chosen). **Still open:** a device with no WebGPU choosing WebGL2 by itself (seen only in the
tools' browser and in desktop WebKit 26.4), any iPhone or iPad, any real Safari, and a phone slow enough to show whether the 16-bit counts
are needed.

## What this leaves, and what will not be held

- **No phone and no real Safari until part 9,** and then only the ones the user has. The devices without WebGPU are mostly older phones, and
  an M4 Pro says nothing of them. If the 16-bit liquid is too slow there, the next things to try are fewer substeps on that liquid alone
  (which changes the water, and would need its own counts) or the particles' ceiling: neither is planned.
- **16-bit counts are exact only to 32 particles in a cell,** and their sums of velocity are rounded. Deep water presses to three or four a
  cell, so the sensors' counts are exact; a level that leaned on a cell fuller than that would read low. Nothing checks for it.
- **A source's rate is held in the mean on WebGL2.** A float's tide, a raft's rise and a pumped lock (levels twelve, fourteen and sixteen)
  are timed by it; part 4 plays them and nothing else counts them.
- **Every figure in `CLAUDE.md` was measured on WebGPU.** Holds of 180 seconds, water counted to an hour and the stuck hunts are not run again
  on WebGL2: the same-water check is what says they carry over, and with 16-bit counts it says "nearly".
- **The landing run plays four levels of twenty-seven on WebGL2.** A level changed after part 4 is not played on it unless it is one of the four.
- **The CPU adapter is never WebGL2's.** What the slow machine shows up (readings twelve steps late) is not asked of this liquid.
- **Two shaders for every rule from here on.** A change to the liquid's or the lens's WGSL that is not made in the GLSL fails `tools/same.mjs`
  or `--same` on the landing run; that is the cost of the fallback for as long as it is kept.

## The landing

**The first landing, parts 1 to 4, 2026-12-03:** `npm run land` on the branch held 67 checks of 67 in 94 minutes 43 seconds (every check,
since `src/liquid.js` and `src/main.js` changed; the eight on WebGL2 among them, 6 minutes 3 seconds together), merged into `main` with
`main` unmoved since `2176890`. What ships: `src/liquidgl.js` is in the release and is fetched only by `?gl`, so a player who does not type it
gets the game as it was.

**The second landing, parts 5 to 7, 2026-12-04:** `npm run land` on the branch held 69 checks of 69 in 112 minutes 18 seconds (every
check, since `src/main.js` changed; the ten on WebGL2 among them, 23 minutes 47 seconds together, 17 minutes 58 seconds of it `gl:lens`), merged
into `main` with `main` unmoved since the first landing (`827a1c8`). What ships: `src/postgl.js` and `src/postlook.js`; the first is fetched only
by `?gl`, and the second is read by `src/post.js` too, with the same numbers it had, so a player who does not type `?gl` gets the game as it was.

**The third landing, part 8, 2026-12-04,** after the user had played `?gl` on a Pixel 7a (part 9): `npm run land` on the branch held 69 checks
of 69 in 114 minutes 48 seconds (every check, since `src/main.js` changed; the ten on WebGL2 among them, 24 minutes 49 seconds together, 19
minutes 1 second of it `gl:lens`), merged into `main` with `main` at `1a07ad7`, the panel's mend, already merged into the branch. What ships:
`src/liquids.js`, and the change is the one a player can see: a browser where WebGPU cannot be made is given the WebGL2 liquid and post pass
without asking, where it was shown the "no WebGPU" message, and one with neither is told both reasons.

## Part 4's results

2026-12-03, of `6955b70`, on an M4 Pro, one tool at a time on the GPU with nothing else on it, every play at speed 4 (`SLUICE_GL=1`, and
`SLUICE_GL=half` for the four). Every check of every tool held the first time, so nothing was run again alone or on WebGPU.

| level | checks held, 32-bit | won at | 16-bit | won at |
|---|---|---|---|---|
| one | 22 of 22 | 55.5 s | 22 of 22 | 55.7 s |
| two | 34 of 34 | 65.9 s |  |  |
| three | 37 of 37 | 125.2 s |  |  |
| four | 60 of 60 | 72.1 s |  |  |
| five | 48 of 48 | 112.4 s |  |  |
| six | 56 of 56 | 186.6 s |  |  |
| seven | 55 of 55 | 115.3 s | 55 of 55 | 116.1 s |
| eight | 56 of 56 | 250.9 s |  |  |
| nine | 50 of 50 | 226.8 s |  |  |
| ten | 65 of 65 | 299.6 s |  |  |
| eleven | 59 of 59 | 313.9 s |  |  |
| twelve | 47 of 47 | 251.2 s | 47 of 47 | 261.0 s |
| thirteen | 63 of 63 | 289.7 s |  |  |
| fourteen | 53 of 53 | 196.5 s | 53 of 53 | 195.8 s |
| fifteen | 76 of 76 | 320.4 s |  |  |
| sixteen | 78 of 78 | 380.4 s |  |  |
| seventeen | 56 of 56 | 695.0 s |  |  |
| cascade | 31 of 31 | 84.2 s |  |  |
| downpour | 30 of 30 | 50.2 s |  |  |
| twinfall | 29 of 29 | 56.7 s |  |  |
| sluicegate | 37 of 37 | 86.2 s |  |  |
| flapper | 36 of 36 | 91.6 s |  |  |
| thaw | 34 of 34 | 87.8 s |  |  |
| catapult | 36 of 36 | 70.1 s |  |  |
| deadweight | 37 of 37 | 87.9 s |  |  |
| balance | 36 of 36 | 61.3 s |  |  |
| waterworks | 41 of 41 | 94.3 s |  |  |

The kinds' checks on the real liquid (`SLUICE_GL=1 node tools/kinds/<k>/liquid.mjs --gpu`): block 17 of 17, crate 20 of 20, falsewall 11 of 11, float 20 of 20, fountain 9 of 9, ice 29 of 29, pipe 17 of 17, routing 11 of 11, scales 21 of 21, vine 16 of 16.
`tools/mixing.mjs` 13 of 13. `tools/tall/liquid.mjs` 15 of 15, its two post pass checks left out (said). `tools/scored.mjs`: Cascade 13 of 13
(no block 0.000 in 3 pours of 3, the three 1.000 in 3 of 3, its play 5 of 5 at speed 4 won at 84.0 to 84.2 s and at real speed at 82.7 s);
Downpour 14 of 14 (no block 0.000, the west two 0.520 to 0.521, the three 1.000, each 3 of 3, as the referee read it on WebGPU; each block
left out costs 0.15, 0.80 and 0.48; nothing waits to come back; the vessel 1.000 at ten minutes; its play 5 of 5 won at 50.1 to 50.2 s and
at real speed at 48.9 s).

**What this does not say:** one run each, on one machine; nothing on the CPU adapter, which is never WebGL2's; the clocks are the plays',
whose figures on WebGPU are in each level's header and `CLAUDE.md`, and the four the experiment played (one 56.0, twelve 262.4, seven
112.6, fourteen 194.9 s, 32-bit) came out within a few seconds of these.
