# Sluice: working on it

A jetpack platformer in pixel art, in the browser. Fly into a valve, a tank empties, and
the liquid that pours out works a mechanism that opens the next part of the level. Plain
ES modules, no build (a release is a folder a tool makes: _The release_ under Layout), no dependencies; the liquid is particles on WebGPU compute shaders.
The README says what the game is and how to play it; this file says how it is changed.
The house rules in `~/.claude/CLAUDE.md` apply too, and through them
`~/projects/guardrails/GUARDRAILS.md`: this project has no `guardrails/` folder.
The rules drawn from all of this, for building levels and tools, are in `AGENTS.md`:

@AGENTS.md

Written 2026-11-12 on the branch `juice` (since merged into `main` and deleted), from what the code does, and brought up to date the
same day once the four parts of `plans/juice.md` were merged. It began as a throwaway and
is being grown; _What is not held_ is long.

## Commands

    node serve.mjs            the game at http://localhost:5190 (or $PORT); every session played from it is kept in recordings/
    npm run ship              the release, written to dist/ (git ignores it): the same as node tools/ship.mjs [folder], which says the version, the files and the bytes (see _The release_)
    npm run check             the quick check: every module parses, then steady, rules, lint, golden, jet, down, unstick, slots, sparks, drawn, shapes, help (the guide, its lessons and the screen, in Node), reach of every level (its
                              stages on worker threads), the hints' (tools/hints.mjs), the wander's Node check, the recording's two (tools/watch/check.mjs, server.mjs), the water count's (tools/water/check.mjs), the first-time player's (tools/novice/check.mjs), which liquid a page runs on (tools/liquids.mjs), the release and its worker (tools/offline.mjs), a level of another size (tools/tall.mjs), the check of the map below, and every kind's Node check, tools/kinds/<k>.mjs
                              (156 s on 2026-11-15, with five levels; 201 s on 2026-11-19, with seven levels, one to seven; 255 s on 2026-11-21, with ten; 371 s on 2026-11-22, with fourteen; 575 s on 2026-11-28, with seventeen)
    npm run land              what a change waits for before it lands: the quick check, then the checks that hold the files it touched
                              since origin/main (tools/touched.js says which), the liquid ones on the GPU, with the time each took; a level's own file
                              also asks what a first-time player would find in it (`novice:<id>`, in Node), which nothing else asks and `--all` leaves out.
                              --list says what would run and why and runs nothing; --all runs every one (26 min on 2026-11-15, with five levels; 70 min on 2026-11-29, with seventeen);
                              a file named is asked about as if it had changed. Words alone: the quick check. A level: about 8 min.
    npm run full              the full check: the quick check, then house, settings, phone, pad, the help in a page (tools/help/dry.mjs), the hints in a page (tools/hints/dry.mjs), pilot, kept, the recording in a page (tools/watch/dry.mjs), the release in a page (tools/offline/dry.mjs), panel, hear, liquid, mixing, lens, every kind's
                              check on the real liquid (tools/kinds/<k>/liquid.mjs), a level of another size on it (tools/tall/liquid.mjs) and level one's play, on the CPU adapter: run only when the user asks
                              for it (126 min on 2026-11-28, with seventeen levels: 32 of them the lens and 67 the ten kinds' checks on the liquid; 85 on 2026-11-21, with ten; 69 on 2026-11-18)
    node tools/play.mjs --gpu the same play on the machine's GPU, at four times speed (~15 s); --speed 1 is real time;
                              --keep saves the game and its water at each stage, --from "<stage>" begins there (seconds)
    node tools/rules.mjs      gems and sprouts, in Node, with made-up sensor readings
    node tools/novice.mjs --level <id>   what a first-time player would find, asked of a level without its play, in Node (ten seconds for a level of three stages, ten minutes
                              for Sluice): HANDS, whether every place a block is planned is a hop from somewhere to stand and back, flown no finer than a person flies; A SLIP,
                              whether a fall leaves it out of reach (a level whose water is lost); EYES, whether the water's mouth and its vessel are in view from there or a
                              picture is on a wall (a scored level); FIRST CONTACT, whether walking and falling from the start touches the exit or a lost valve first.
                              A report: --strict exits 1 on a finding that tools/novice/known.json does not list for the level (the landing run asks it so of a level
                              whose file has changed), --from <file> asks a level's module from anywhere, --trust and --hands read recordings/ again
    node tools/pieces/pour.mjs --piece <name>   a piece poured alone in its made-up level on the GPU and held to its card (about a minute)
    node tools/scored.mjs --level <id>   a scored level poured by the tool and judged (and each block and act left out in turn, each to cost 0.1 or more), on the GPU, by hand (about ten minutes): its blocks set and its valves opened
                              by the tool three times each way and the vessel read 40 s on (the best placement 0.9 or more, no block under 0.1, a placement a player
                              might well make between 0.15 and 0.85), nothing waiting, every particle counted from 30 s to ten minutes, its play five times at
                              speed 4 and once at real speed, its proof. The placements are the play's (`export const placements = { best, partial }`)
    node tools/lint.mjs       the kit's lessons as rules, in Node: each made-up level breaks one rule and is silent put
                              right. A real level meets the same rules through `checkLevel`, in about a twentieth of a second
    node tools/pour.mjs       what a tank's mouth pours, measured on the GPU; by hand, when the liquid's numbers change
    node tools/ride.mjs       a body carried down a channel by a stream, measured by hand on the GPU in a made-up level (tools/ride/level.js, which no check parses):
                              --channel <name> sets the player down at the head of the running stream, no control held, twenty starts, and says how many reach a
                              box at the foot in 120 s, in how long, and where the rest stop; --list, --probe (the stream's depth alone), --shots <dir>, --tune k=v (a number of
                              src/tuning.js set in the page for the run alone, to ask what a changed rule would do)
    node tools/ride.mjs --level seventeen   the ride in the real level (tools/ride/real.mjs), twenty starts from the terrace with every valve open and the great valve thrown: with nothing held, a figure (how many reach
                              the foot of the tower, in how long, where the rest stop), or `--walk`, the walking rule (tools/plays/walking.js: nothing held while the rider moves, and once it has not moved 8 px in 5 s the way
                              the channel goes on, with the jet pulsed after ten more), which is the bar; `--hatch k` and `--cave k` set the rider down in the k-th hatch or cave
    node tools/golden.mjs     a recorded trace of level one, in Node; --check fails at the first step that differs, and
                              again with the placing control held through it
    node tools/down.mjs       the down burn, in Node: standing, falling, diving, and never a way up; with down unpressed
                              the game is step for step what it was
    node tools/tall.mjs       a level of another size, in Node: a made-up level 64 by 180 (tools/tall/level.js) built and checked, its flood,
                              its snapshot, a field in the last row, the proof's search to its exit, the two limits on size (11,520 tiles, 255
                              a side), and what is kept of a run on it: a ghost, a save and a session recording that reach past 1,023 pixels;
                              --write-corpus writes the recording that tools/watch/check.mjs keeps reading
    node tools/tall/liquid.mjs  that level on the real liquid (--gpu), in one page between two plays of level one: the liquid, the post pass and
                              the camera made again for each size, water counted below row 64 and coming back to its tank, the window agreeing
    node tools/unstick.mjs    a solid that moves into the player puts them in the nearest free spot, never through a wall
    node tools/jet.mjs        the jetpack, in Node: for every pack a gift can make, no way of tapping climbs higher
                              than holding, and a caught fall and a hover are what they were
    node tools/slots.mjs      the queue for CPU-adapter browsers: never more than three across the machine
    node tools/sparks.mjs     effects, camera and lights, in Node: bounded, repeatable, never writing the game
    node tools/drawn.mjs      the drawing, in Node: whole pixels, the palette, a ceiling of rectangles, never writing the game
    node tools/reach.mjs      the level against the jetpack, in Node: finishable, not skippable, every gem at its stage, nowhere to be stuck
    node tools/house.mjs      the front of house, in dry mode: title, pause, ghost, save, medals, the governor, and the liquid's fallback to WebGL2 (~1 min)
    node tools/liquids.mjs    which liquid a page runs on (`chooseLiquid`, src/liquids.js), in Node, with made-up makers
    node tools/fault.mjs      a fault seen (plans/harden.md, part 4): the rule in Node, then in dry mode a frame made to throw (a method of `sluice.camera` replaced from the page),
                              an error that stops nothing, a module that fails to load, throws or does not parse, a browser that refuses `localStorage`, a save that cannot be
                              written (NOT SAVED), each of the shell's states; and the device lost with the liquid (`sluice.lose()`) on the CPU adapter, `--gpu` on the GPU, `--dry`
                              leaves that out; `--shots <dir>` pictures of the three messages and of NOT SAVED. In the full check and the landing run (`fault`); the landing run's is
                              the CPU adapter's: the GPU half is run by hand
    node tools/settings.mjs   the settings screen and the still screen, in Node and dry mode: every choice kept, read
                              back as if anyone wrote it, and no shake, flash or blink with motion still
    node tools/phone.mjs      an emulated phone with touch, in dry mode: every button's size and place at two sizes and
                              both notch sides, five touches at once, every screen by thumb, upright and back
    node tools/shapes.mjs     every pair of states a picture says must be told apart, drawn in Node: they differ in
                              lightness, plainly and through three kinds of colour-blindness
    node tools/steady.mjs     every tool turns Node's background compiler off first (a tool could hang in exit otherwise)
    node tools/panel.mjs      the tuning panel, in dry mode: every knob listed, changed, kept, reset, refused when rubbish
    node tools/perf.mjs       a fixed minute on the GPU against the budget in tools/perf.json; --update records a baseline
    node tools/liquid.mjs     the liquid alone, on a page of its own: water returns, ice holds, the window agrees (~1 min); --gl, --gl=half the WebGL2 liquid's
    node tools/same.mjs --gpu  the WebGL2 liquid held to WebGPU's water (plans/webgl.md): a block let fall, ten seconds on each of the three, its middle and
                              its spread compared at each second (~half a minute, the GPU only); --runs N the wobble, --frames, --engine firefox|webkit [--play s] by hand
    SLUICE_GL=1 node tools/<any>.mjs --gpu   any tool's page with its liquid on WebGL2 (`half` for 16-bit counts), which `open()` and `openLab` read
    node tools/mixing.mjs     the colours on the liquid, in a made-up level: a bucket that wants green stays shut for yellow alone and for
                              water alone and opens for both, and each liquid is seen in its own colour (~1 min on the GPU)
    node tools/hear.mjs       the sound rendered offline: every event heard, nothing clipping (--wav writes it out)
    node tools/play.mjs       a level played in a real browser with the real liquid (~7 min on the CPU adapter);
                              --level <id> plays that level's script, tools/plays/<id>.mjs
    node tools/look.mjs       a picture of the game at a place: see its header for the flags; --lab <file> shows a made-up level
    node tools/wander.mjs     the stuck hunt, by hand and outside the checks, on the GPU: at each stage of a level the
                              player is set down at every resting place the proof knows and the question asked from
                              there with the water as it lies (the sweep), then a player that knows nothing wanders
                              (--minutes). A level whose stages are not all come to by goals is swept along its play,
                              a beat for each stage (see "A level's play" below). --level, --lab <name>, --along, --speed,
                              --carry, --no-sweep, --seed, --most <minutes> (60 if not said: it stops at the next
                              place, says NOT DONE and names what it did not sweep); --load <folder> asks a finding
                              again in Node. A stage that says `aside: true` (a golden gem, a route for the quick)
                              is asked the main line's question, and a target lost from five places running is
                              given up as one finding. Level one
                              takes about 15 minutes and level two 7. Read its table before trusting "found nothing"
    node tools/water.mjs      where each tank's water lies, read off a game nobody plays: the level (or a kept state, --from "<stage>", as play.mjs --from
                              begins one; --stale as there) runs on its own clock and at each mark (--every <s> of the game, 60; --minutes N, 5; --speed N, 4)
                              every particle is binned into boxes by the part that laid it, a row a box and a column a source by its id, with what waits to
                              come back and what is gone. The boxes are `export const rooms = [{ name, x, y, w, h }]` (tiles) in tools/plays/<id>.mjs (levels six to seventeen all
                              say them; tools/water/check.mjs holds them to their level), and --box name=x,y,w,h replaces the one of that name or is added after them; the first box named has a particle that
                              lies in two; --do "<js>" runs once first (a valve opened: g.byId.valve5.open = true; g.byId.valve5.out = 1). On the GPU by
                              hand, --soft for the CPU adapter; no check runs it, tools/water/check.mjs holds its counting in Node
    node tools/lens.mjs       the post pass: its map of what lets light through is the level's being played, a held
                              moment is the same picture twice, and every number of the lens is live where it is for, the
                              cave's on level five and the day's on level five under a made-up sky (all 159 with --gpu, ~5 min there;
                              --against <commit> holds the picture to what it was there, to the pixel; with SLUICE_GL=1 the WebGL2
                              post pass, every check but --against and the GPU's clock, which are WebGPU's alone; --same holds WebGL2's
                              picture to WebGPU's at five held moments, three in the sun and two in the cave, at each tier, ~20 s)
    node tools/pilot.mjs      the plays' pilot, in dry mode: steered once a step at speed 1 and at 4, a press made on its step
    node tools/pad.mjs        a gamepad, with a stand-in for the browser's, in dry mode: every button, the stick's
                              dead middle, each screen worked by pad, rumble scaled by the motion; LB opens the help on the title and the pause, the d-pad turns it, B leaves it, and LB in play asks for a hint and is nothing with none on offer
    node tools/story.mjs      the story's rules, in Node with no page (plans/story.md): what the shell tells and where; the table of pages (`PAGES` in src/story.js) and each painting on disk, 500 KB or less;
                              the seen record (`sluice.story.v1`) read back as if anyone wrote it; a page given once and never after it is seen; the staging of src/comic.js at each motion; what a key, a pad's button and a touch mean
    node tools/story/dry.mjs  the story in a real page, in dry mode (about two minutes; in the full check and the landing run as `story`): with fresh storage, start on level one opens the arrival page on `#comic`,
                              the game's clock standing; Enter shows it whole and Enter again plays the level; started again and reloaded, no page; storage refused, an image that fails or is late, a draw that
                              throws, `?story=0`, motion still, an emulated phone's SKIP plate; `--only visit|leaving|api|refused|failing|flags|phone`, `--shots <dir>` at 960 by 540, 844 by 390 and 1500 by 900
    node tools/story/measure.mjs art/story/<id>.webp   a painted page measured, in Node with ffmpeg and no page, by hand (plans/story.md part 4; about a second a page): its white border and gutters found by a line fit that foam does not move, and the four `panels` polygons in the painting's pixels printed
                              as text to paste into `PAGES`, with a picture of them over the page in tmp/story/<id>-measured.png to look at; `--page <id>` or `--all` for pages of the table; `--check` holds each measured corner of every page within two pixels of the table's (exits 1 if not;
                              a bent gutter, coldstore's, is named and only the corners that do not depend on the bend are held); no check runs it, since it needs ffmpeg and ffprobe
    node tools/help.mjs       the help screen, in Node with no page: every kind of part is in the `covers` of one entry of the guide or in `SILENT`, and in no more than one of the two; every lesson an entry names draws
                              in every move at whole pixels and no larger than the walls'; every line of the words fits the screen and the lettering; no chapter has more than three entries and each layout holds its rows
                              above its foot; what a key, a pad's button and a touch mean while it is open; how the shell opens and leaves it; and every page drawn by keys, pad and thumbs
    node tools/help/dry.mjs   the help in a real page, in dry mode (about two minutes, no slot): H on the title and a click on its plate open it; every page by key and by click, the arrows stopped at each end; the words of
                              a page standing still while each lesson moves; BACK, Escape, H and Enter each back to the title or the pause it came from, not started and not resumed, `game.time` where it was; R, P, Q and O with it open
                              doing nothing; H in play never the help (it asks for a hint, and is nothing with none on offer); and what a frame of it costs, said in Node and in the page and held to no bar. --shots <dir> writes every page, and the title and the pause with their HELP plates,
                              at 960 by 540, at an emulated phone's 844 by 390 and in a window of 1500 by 900; --no-cost leaves the cost out
    node tools/hints.mjs      the hints' rule, in Node with no page (plans/hints.md): the rooms and steps of every level, each with a place and a guide entry or left out and
                              counted with its reason; a real game walked room by room; the room's clock (89.9 s no, 90 s yes), a restart, a win; a step done stays done; a
                              step passed over; a stage's own `hint` refused by name when it is wrong; `--table` prints every level's rooms, steps, shares and entries to read
    node tools/hints/dry.mjs  the hints in a real page, in dry mode (five pages at once: a desk, the title, a pad, an emulated phone, motion still; about a minute and a half):
                              no plate under 90 s and H nothing; the plate at 90 s; H, LB and a tap each ask; the card, its lesson moving and its words still; the marker over
                              its part and at the view's edge; a step done, a pause, a restart; the marks in the recording; what a frame costs. --shots <dir> writes the plate,
                              the card and the marker at 960 by 540, at a phone's 844 by 390 and in a window of 1500 by 900; --no-cost leaves the cost out
    node tools/kept/check.mjs a game kept and put back is the same game; kept/dry.mjs the same in a page
    node tools/offline.mjs    the release and its worker, in Node: a folder shipped to a temp place holds the list and sw.js and nothing else of the repo, each file's hash is its bytes',
                              the version moves with one byte, the manifest, the real worker in node:vm (install all or nothing, activate, fetch), and the page's side with a stand-in container
    node tools/offline/dry.mjs the release in a real browser, in dry mode: served gzipped from a sub-path it reaches `ready`; with the server stopped the title, a level, the panel and
                              level two load with no request failed; a second release with one byte changed is taken at the title on the launch after the one that finds it, and a game
                              being played is never reloaded. It is the only tool whose browser runs behind a worker. --at <address> reads an address already served (the live site's:
                              https://aqua.ooer.com/), the first half only, with the network cut by Playwright's offline mode, and ships and serves nothing
    node tools/watch.mjs      a recorded play session read for where the player struggled: the newest in recordings/, or a file;
                              --list says what is there, --level <id> reports one level, --out <dir> (tmp/watch/<session>/ if not said).
                              It prints the report and writes report.txt and a picture for each level played (see "A session recorded")
    node tools/watch/check.mjs  the recorder, the report and the picture, in Node, with made-up recordings; watch/server.mjs the
                              server that keeps them; watch/dry.mjs the page that posts them, by real keys and a thumb, in dry mode
    node tools/film/shoot.mjs --level <id>   films a level's own play on the GPU at the game's real speed, with its sound and without the
                              readouts: a take, tmp/film/takes/<id>.mp4 (960 by 540, sixty frames a second) and beside it a log of every beat
                              and event by the film's clock; --from "<stage>", --most <seconds>, --name, --readouts, --dir
    node tools/film/sheet.mjs <take>   what is in a take: its beats and events, and sheets of small pictures with their times on them
                              (tmp/film/sheets/); --at <s> --for <s> looks closely, --list says what takes there are
    node tools/film/cut.mjs <film>   cuts a film from its edit list, tools/film/films/<film>.js, into tmp/film/<film>.mp4: 1920 by 1080 at
                              sixty frames a second, with a score made in Node; --plan says the shots and cuts nothing, --draft is half size,
                              --web writes a lighter copy beside it for sending
    node tools/film/check.mjs  the film tools in Node (the lettering, the plan, the score), and a made-up film cut by the real cutter and
                              read back; by hand, when they change: no check runs it (see _A film_ and _What is not held_)

There is no pre-commit hook, no formatter and no linter installed. The tools drive a
headless Chromium through Playwright borrowed from `~/projects/artshape-game-template`
(`PLAYWRIGHT_FROM` points elsewhere).

The address takes `?level=id` (a level from the registry; the first if none is named), `?noreturn` (spilled water is lost, as it was before it came back), `?panel` (the tuning panel, which the backtick key also opens), `?play` (straight into play, past the title), `?quality=N` (the post
pass held at tier 0, 1 or 2, the governor left out), `?worker` (the page registers its worker on `http:` too, which it does only on `https:` otherwise; for `tools/offline/dry.mjs` alone), `?dry` (no liquid, no GPU), `?soft` (liquid on the browser's CPU
adapter, about a fifth of real speed; WebGPU's alone, so it never falls back to WebGL2), `?flat` (liquid, no post pass), `?gl` and `?gl=half` (the liquid on WebGL2, `src/liquidgl.js`,
and its post pass, `src/postgl.js`, whatever the browser has: `plans/webgl.md`; a browser with no WebGPU is given them unasked, `src/liquids.js`) `?story=0` (no page of the story plays by itself: every tool's page says it unless the tool asks for `story: true`, and a tool that makes its own address and starts a level from the title says it itself, as `tools/house.mjs` and `tools/offline/dry.mjs` do) and `?curtain=0` (a level that has an ending is cleared with no climb, its last screen up at once and the view left on the player: every tool's page says it unless the tool asks for `curtain: true`). The tools use
`soft` unless told `--gpu`, so a check never lands on the GPU by accident. Since 2026-11-12
the GPU is free to use: `--gpu` is the quick way to play and to look, and the CPU adapter
is the slow machine that shows up what a quick one hides (its readings come 12 steps late).
A change is played on both before it lands. **The CPU adapter is run one tool at a time.**
Each of its browsers takes two cores to simulate the liquid; nine at once on this machine's
twelve (four builders, 2026-11-13) put the load at 95, turned a three-minute play into an
hour and failed timing checks that were right. The tools now queue for it: `open()` in
`tools/browser.mjs` waits for one of three slots across the machine before it starts a
CPU-adapter browser. And a part's builder works and verifies on
the GPU, and the full check, when the user asks for it, is run on the CPU adapter with
nothing else running.

## Layout

- **The thing itself:** `src/game.js` and `src/parts/`. The game keeps what is nobody's
  part (the player, the mask, the sensor slots, events, the clock) and steps every part
  of the level in the level's order. A kind of part is one module in `src/parts/`, its
  interface documented at the top of `src/parts/index.js`; parts speak to each other only
  through one number, `out`, read with `ctx.signal(id)`. No page, no GPU: it runs in Node.
  It sees the liquid only as sensors (particles counted in boxes), which arrive a few
  steps late with the boxes they were read in. What happened in a step is in `game.events`.
  A rule can also ask the mask: `ctx.solid(cx, cy)` (a cell that stops the player or the water) and
  `ctx.stops(cx, cy)` (a cell that stops the player and is none of the level's own tiles and none of
  the part's own solids: ice, a crate, a lift, whatever a part put there; a block, which stops water
  alone, is not).
- **Pieces:** `src/levels/pieces/`, shapes two levels or more have used, each a `draw` and a `CARD` of what it was measured to do (`plans/pieces.md`): `gutter`, `funnelJar`,
  `leverGate`, `cratePen`, `tipperThrow`, `roof`, `stairBack`, `standing` (a walkway, a dais). Each is poured alone in a made-up level (`tools/pieces/rig.js`) by
  `node tools/pieces/pour.mjs --piece <name>` on the GPU and held to its card; `tools/pieces/check.mjs` holds them to the lint, the proof and the first-time player's tool in
  the quick check. Deadweight is drawn from them. A card holds only for what it `takes`: the roof's share moves with the fall under it and the cavern round it.
- **Content:** `src/levels/` (a registry: `LEVELS` is the main run of seventeen and means that wherever it is read, `BONUS` (`src/levels/bonus.js`) the levels beside it, and `EVERY` both, which is what `levelById`, `sizeOfLevel` and the tools that mean "any level that can be played" take; `one.js` is the level: its tiles, its parts in
  order, and the `stages` that `tools/reach.mjs` proves; `seven.js`, Dyeworks, is the level of the dyes, the first built tall, and its header says what
  the liquid showed of it), `src/level.js` (what a level is built with), and `src/tuning.js` (every game and liquid number). Light, lens, sound,
  effects, camera and the picture each keep their knobs in one object at the top of their
  own file (`LIGHTS`, `P`, `S`, `FX`, `CAM`, `DRAW`).
- **Everything a part is lives on the part, as plain data.** `tools/reach.mjs` saves and
  puts back the whole game with each place it searches from (`snapshot` and `restore` in
  `src/game.js`); state kept anywhere else is state the search loses.
- **A kind proves itself in a made-up level:** `tools/kinds/<k>.mjs` in Node and
  `tools/kinds/<k>/liquid.mjs` on the real liquid, served by `openLab` in
  `tools/kinds/lab.js`; and says what a made-up one of it looks like (`sample`), so the
  two-of-everything levels in `tools/drawn.mjs` and `tools/sparks.mjs` take it in.
- **Nothing outside the kit names a kind.** `tools/rules.mjs` greps for it. A kind's
  lights and drawing numbers sit in its picture's `knobs` and are lent to `LIGHTS` and
  `DRAW`, as an effect's are to `S`, `FX` and `CAM`, so the panel finds them at one path.
- **The liquid:** `src/liquid.js`. WGSL compute shaders: count particles into 2px cells,
  blur to a density, push particles off high density, collide with the mask. Water that
  leaves the level is laid back in its source (`src/returns.js` is the table of inlets); a
  cell with mask bit 8 is ice, and holds the liquid in it still; `liquid.look` asks for a
  window of the density, which is how the game can know where water is. The player
  and the liquid collide against the same mask (`game.mask`). **Its twin on WebGL2** is `src/liquidgl.js` (`plans/webgl.md`): the same
  rules in GLSL, with blended points into float textures for the counts, transform feedback for the particles and fenced reads for the
  sensors; it imports `LQ`, `ICE` and `channels` from `src/liquid.js`, and both say `backend`, `lost`, `lose()` and `settle()`, which is all
  `src/main.js` and the tools ask of either. **A rule changed in one is changed in the other,** and `tools/same.mjs` fails until it is.
  **Which of the two a page runs on is `chooseLiquid` in `src/liquids.js`** (part 8 of the plan), a rule with no browser global that `src/main.js`
  hands the two makers: WebGPU's where it can be made, WebGL2's where it cannot (no `navigator.gpu`, no adapter, no device), WebGL2's alone with `?gl`,
  and never WebGL2's with `?soft`; with neither, one error that says both reasons, which `#msg` shows before the words. The post pass and the
  recording's `facts.liquid` follow the liquid's `backend`, not the address. `tools/liquids.mjs` holds the rule in Node; `tools/house.mjs` the
  fallback in a page (the tools' dry browser is such a browser: no GPU, so no WebGPU adapter, and WebGL2 on the CPU at about a fifteenth of real
  speed) and the message with both taken away; `tools/phone.mjs` the message on a phone; `tools/offline/dry.mjs` the fallback with no network.
  The WebGL2 liquid's `settle()` reads a pixel back and then looks at its fences after a hop through a message channel, never a timer: a
  browser holds a timer set from a timer five deep to 4 ms, which held `tools/lens.mjs` to 31 ms a frame there where WebGPU's takes 3.
- **Three files a kind.** Its rule is `src/parts/<kind>.js`, what is seen of it is
  `src/pictures/<kind>.js` (painted once, drawn each frame behind and in front of the
  liquid, and what light it gives), and what answers it is `src/effects/<kind>.js` (the
  sound and sparks of its events, the running water it is heard as, what it sprays).
  Each folder's `index.js` lists the kinds and documents the interface at its top. A new
  kind is those three files and three lines.
- **The picture:** `src/draw.js` is the stage (the backdrop and its depth, the tiles, the
  player, then every part's picture), `src/lights.js` gathers what gives light and chooses,
  `src/hud.js` the readouts on their own canvas, `src/palette.js`, `src/font.js`,
  `src/fx.js` (the pool of particles and the seeded chance), `src/camera.js`, `src/post.js`
  (the last pass on WebGPU), `src/postgl.js` (its twin on WebGL2, drawn on the liquid's own context, `liquid.context`, on
  `layers.screen`) and `src/postlook.js` (the numbers, sizes and layouts both read, said once). **The sound:** `src/sound.js`, the graph and what is nobody's
  part (the jetpack, the bed, the tune). None of these names a kind of part.
- **The shell:** `index.html`, `src/input.js`, and `src/main.js`, the one place that wires
  everything and owns the clock. It decides nothing about the game.
- **The persisted shape:** `src/save.js`, one record in `localStorage` under
  `sluice.save.v2`: `{ v: 2, found: [gift, …], levels: { one: { time, gems, blooms, gold, splits, ghost, score } } }`
  (`splits` a list of up to sixteen clocks, one for each entry in the level's `splits`), a
  best for each level by its id. `score` is a number from 0 to 1 or null, kept only of a level that is scored (_A level may be scored_, under Edge cases): a record that says none reads as it always did and `v` stays 2, and for a run that carries a score the better run is the higher score, on a tie the quicker (`isBetter` in `src/save.js`), its time, splits and ghost kept with it. The older `sluice.best.v1` still loads into level `one`
  and is never written. Everything read back is treated as if anyone had written it. A ghost is
  held to the size of the level it belongs to, found by the level's id with the `sizes` its caller hands in
  (`src/main.js` and `serve.mjs` hand in `sizeOfLevel` from `src/levels/index.js`, tools take `tools/bound.js`; a level not known keeps
  no ghost, and a call handed none throws: none of save, ghost or recording imports a level); one of a level taller than it
  is wide says `tall: true`, and keeps x in ten bits and y in eleven, where ten bits of y stop at 1,023
  pixels. A record that says nothing reads as it always did.
- **The front of house:** `src/shell.js` (title, playing, paused, curtain, cleared; medals, splits,
  the governor that sets the post pass's quality) and `src/ghost.js` (the best run's path,
  recorded and replayed). `src/main.js` steps the game only while playing. The title shows
  the levels of one section at a time as big buttons in a grid, six to a page, turned by its arrows (its number, name, padlock, or medal
  and best clock): the main run (`LEVELS`), or the bonus levels (`BONUS`, numbered B1, B2, a scored one showing its medal and best share), and a button at the top right, `BONUS` or `LEVELS`, goes from one to the other. A level is shut until the one before it in its own section has been cleared once, so the first bonus level is open from the start and nothing in the main run opens or shuts one; each section keeps its own chosen level and page; NEXT is not offered on the last of a section, and NEXT on Sluice, the ending's figures and the curtain's list are the main run's alone. Keys and a pad reach the button with up from the grid's top row and press it with Enter, Space or A (down goes back; no key is kept for it); a thumb taps it. `?level=id` opens any of them for the tools, on its own section's grid, and MENU goes back to the section the level is in. Every screen is worked by its drawn buttons
  alone (the pause: RESUME, RESTART, SETTINGS, MENU, FULLSCREEN; the cleared screen: NEXT,
  AGAIN, MENU; the curtain: SKIP; the last screen: AGAIN, MENU): a touch or click on nothing does nothing. A touch is found on a button by the
  frame's box (`#frame`), never the readouts' canvas, which the post pass hides.
- **The help:** `src/help-screen.js` (what it draws, and what a key, a pad's button and a tap on it mean; shaped as `src/settings-screen.js` is) and `src/pictures/guide.js` (the chapters, an entry
  a thing a player may use with its name, its words and its lesson, and `SILENT`, the kinds a player is told nothing of and why). It is opened from the title or the pause by H, a pad's LB or the
  HELP plate (`shell.help`, `guide()` and `unguide()` in `src/shell.js`) and **is no state of the shell**: the state stays what it was under it, the game stays paused behind it, the settings and the help
  cannot open over each other, and leaving it goes back to where it was opened from, unstarted and unresumed. It opens at the first page and remembers nothing, keeps nothing and tells the recorder
  nothing, and it is drawn every frame in place of everything else, as the settings screen is (`tools/help/dry.mjs` says what a frame of it costs). **The entries live in the kit and not in the screen**
  because a lesson is named for its kind and `tools/rules.mjs` refuses a kind's name outside `src/parts`, `src/pictures`, `src/effects` and `src/levels`: the screen imports the guide by its path
  and names no kind. **A lesson is a wall picture** of `src/pictures/mural.js`, drawn by `drawLesson` from the same `pictureOf`, `plaque`, `base` and `move`, so that a lesson of a control shows the
  keys, the pad or the thumbs the player is using (`controlsShown`), and a picture drawn for a wall is a lesson as it stands. On the title its plate stands beside SETTINGS and on the pause under the
  readouts' band, since the pause's column is full. `plans/help.md` is the plan.
- **The story:** `src/story.js` (the table of pages, `PAGES`, and the seen record, `sluice.story.v1`, `{ v: 1, seen: [id] }`, a third persisted shape read back as if anyone wrote it) and `src/comic.js`
  (the staging of a painted page: its panels cut along their gutters as polygons, each landing on its beat and moving inside its frame, a camera going from one to the next and back to the whole page;
  its numbers are `COMIC`), both pure and run in Node. A page is a painting, `art/story/<id>.webp`, and an entry of `PAGES` that says the level it plays `before` or `after`. It is drawn on a canvas of
  its own, `#comic` in `#frame` after `#screen`, not pixelated, its backing the frame's CSS box times the device's pixel ratio and 1920 by 1080 at the most, with its SKIP plate on a 480 by 270 layer copied
  over it unsmoothed so that its target is in the readouts' pixels. **It is no state of the shell** (`shell.comic`, `tell(id, then, opts)` and `untell()` in `src/shell.js`, as the help is): told on the
  title and the cleared screen alone, never over the settings, the help or another page, and `answer`, `pad` and `touch` ask it first. `src/main.js` owns the paintings (decoded when wanted, the chosen
  level's warmed), the seen record through `store()` and the comic's clock, which is the shell's and is held under a phone's upright card; `game.time` stands. A page plays by itself once and is noted seen
  when it is left, however it is left. Enter, Space, A or a tap on the page shows the whole page and then leaves; Escape, B or SKIP leaves; nothing answers for `COMIC.guard` (0.4 s). With motion still the
  page is whole at once and waits for a press. **A page plays at its turn:** a `before` page when its level is first started from the title, an `after` page when its level's cleared screen (or Sluice's
  last screen) is left by NEXT or MENU and never by AGAIN, and on NEXT the level's own after page first and then the next level's before page (`pageOnward`; no two real levels have both, so that order is
  held in Node with made-up pages); the press that brought the page up is acted on again when it is left. Six pages: `arrival` before one, `coldstore` before two (told on NEXT from one), `spillway` before six, `glacier` before
  eleven and `summit` before seventeen (each told on NEXT from the level before too; a page that shows a gift plays before the level the gift is in, the user, 2026-12-05), `ending` after seventeen, 2.5 MB of paintings in a release. **The gallery:** once a page has been seen the title has a STORY plate
  beside HELP (`src/comic-screen.js`, which draws it and the comic's own plates; `shell.gallery`, the seen ids in the table's order, `galleryOf`), and it, T or a pad's RB opens the first seen page with
  the list; left and right, the d-pad and two arrow plates turn it, stopping at each end; BACK or Escape goes back to the title, unstarted. The gallery has no guard and does not end by itself. On a
  phone the comic's plates stand 17 pixels of the readouts over the foot, clear of a notch's inset. A page opening is marked `story` in the recording, which is in a posted recording only where its run has
  steps: one made on the title is kept once that run is played, one made on the cleared screen is not, the win having ended the run. `plans/story.md` is the plan.
- **The hints:** `src/hints.js` (the rule: no browser global, no kind named, reads the game and never writes it) and `src/hint-screen.js` (what is drawn: a plate, a card, a marker).
  A level's **steps** are made from its `stages` (`planOf`): for each stage that is not `aside`, in order, the plinth of each gift its `holds` adds, then each id its `worked` adds that has a reading
  (a goal once its `out` has moved; a kind with a `work` once its `out` is 0.98 of what `work` gives), a place and a guide entry; last the part whose kind says `ends: true` (the exit). A stage's
  steps are a **room**, named for the stage. A stage may say its own, `hint: [{ id, at?, show?, share? }]`, which replace the derived ones (`[]` is no room): `at: [tx, ty]` a place done once its
  cell stops water (a block set there), `show` another guide entry by its name, `share` the part of the way from a fresh `out` to a worked one at which the step is done, for a thing a player
  starts and does not finish (ice burnt through, a well ridden half full). The current step is the first not done after the last done; a step once done stays done for the run; one passed over
  is come back to only when nothing else is left before the exit. The room's seconds are the game's clock, kept by room across restarts and forgotten at a win, the menu or another level; at
  `HINT.after` (90) a hint is **on offer**: the plate `HINT H` (`HINT LB` for a pad, a tappable `HINT` for thumbs, which stays up for them after it is asked for) under the readouts at 5, 50.
  Asked for (H, a pad's LB, a tap: `hint` from `src/shell.js`, `askHint()` in `src/main.js`, nothing at all with none on offer) it shows a marker over the step's place, or an arrow at the
  view's edge towards it, until the step is done, and for `HINT.cardFor` (12 s of play) a card under the readouts with the step's guide entry, drawn as the help draws it (`drawLesson`,
  `wordsOf`); asked again, the card again. **Where a marker stands is the picture's:** `mark(part)` in `src/pictures/<kind>.js`, `{ x, y }` in level pixels, read live, else the rule's `box`
  (`whereOf` in `src/pictures/where.js`). **Which entry a kind shows** is the guide's (`entryFor`), and `HINT_AS` there sends a kind to another entry (a `pit` to FLOATING) or to none (a `pipe`
  is never a step). It is drawn in play alone, on the readouts' canvas, and keeps and tells nothing but two marks in the recording. `plans/hints.md` is the plan.
- **Two places, one game:** a level says where it is open to the sky (`sky`, boxes in tiles;
  `src/places.js` answers `daylightAt`). There the stage is drawn as a sunny works (the sky,
  far tanks, sandstone, stone and turf, painted once in `src/draw.js`) and lit as day by the
  post pass (`P.day`, daylight worked out for each pixel in the light pass); everywhere else is
  the cave, drawn and lit as it always was, and a level with no `sky` is all cave. Daylight is
  the picture's alone: `tools/rules.mjs` holds that the game, the parts and the proof never
  read it. Everything opaque in front of the liquid is outlined in `C.ink` (`src/ink.js`).
  The game is named Aquaclysm wherever a player reads its name; its code, saves and settings
  keep `sluice`. `art/title.webp` is shown while it loads, for at least `LOAD.hold`, and
  `window.sluice` is published at the end of the first frame (`src/loading.js`).
- **Lessons are pictures on the wall:** the `mural` kind (`src/pictures/mural.js`), which
  has no rule to speak of and no effect. Level one says nothing in words but how to
  restart; a new level teaches the same way.
- **The tuning panel:** `src/panel.js`, fetched only when asked for (the backtick, or
  `?panel`). It lists every number in each module's knobs, changes them live, and keeps
  what was changed under `sluice.panel.v1`, applied only when the panel is opened. A knob
  that is read once at load, or sizes a texture, is shown read-only: `HINTS` there says
  which, and a new knob wants an entry if it is one of those. The lens's numbers reach its
  shaders as a uniform (`LOOK` in `src/post.js`) or, in the last pass, as `override`
  constants whose pipeline is rebuilt when one changes: a new number of the post pass
  goes the same way and is live.
- **A session recorded:** `src/record.js` keeps what happened in a session as plain data (it reads the
  game and never writes it, and reads no clock or chance: `src/main.js` hands those in), and
  `tools/watch/` reads one back: `read.js` (the stage the game had come to at each step), `find.js`
  (what the player was stuck on; every threshold is a number in `WATCH`), `say.js` (the words),
  `picture.js` (the map), `made.js` (made-up recordings, by driving the real recorder). A second
  persisted shape: `recordings/<session>.json`, `{ v: 1, id, began, step, facts, runs, full }`, read
  only through `cleanRecording`; `tools/watch/corpus/v1.json` is version 1, kept so that a later
  version still reads it, and `v1-tall.json` is a run of a tall level, which says `tall: true` as a
  ghost does (y in eleven bits, held to the size its level id says). `plans/watch.md` says what each field is.
- **The release.** What is played on a device is not the repo's root but a folder a tool makes: `node tools/ship.mjs` writes `dist/`
  (`index.html`, `manifest.json`, `icons/`, `art/`, every `src/**/*.js` but the worker's own source, and `sw.js`), the list read from the tree each time
  (`listShipped`), so a new level or module is in the next release unasked. `src/worker.js` is a classic script, no module, which reads one constant;
  it is shipped as `sw.js` with `const SHIP = { version, files: { '<path>': '<sha-256>' } }` in front of it, so its bytes change whenever a shipped file does.
  It takes a release whole or not at all into one cache, `sluice-<version>`, and answers a GET of the page's own origin from it. `src/offline.js` is
  the page's side, a rule with no browser global, wired in `src/main.js`: it registers the worker, says what it is doing and takes a new release at the title.
  `netlify.toml` has Netlify run the ship tool and publish `dist/` alone. **The game is live at https://aqua.ooer.com and a merge to `main` is a public
  deploy** (the user said so, 2026-11-21); before `5209a31` the repo's root was published, `CLAUDE.md` and `plans/` with it. What a device keeps is that
  one cache, beside the save in `localStorage`. The dev server and the tools serve the root as before, with nothing cached. `plans/installed.md` is the plan.
- **A film.** A trailer is made by three tools in `tools/film/` and touches nothing of the game: `shoot.mjs` films a level's play (the
  post pass's own canvas and the sound's own graph, recorded in the page as they are made, the readouts' canvas made to draw nothing), `sheet.mjs`
  shows what a take holds so a moment can be chosen by its second, and `cut.mjs` makes a film from an edit list, a module of plain data in
  `tools/film/films/` (`promo.js` is the first, and its header says how it is built). What a list may say is at the top of `tools/film/plan.js`
  (a shot is a piece of a take, a still or a card of words in pixel lettering of the film's own, five by seven, in the palette's colours; it may flash in, be moved over, shaken and lettered; a
  film may be cut to a beat), and the score's voices are in `tools/film/score.js`, made sample by sample with nothing recorded or borrowed. Takes,
  sheets and films are written under `tmp/film/`, which git ignores: a film is made again from its list and its takes, and a take shot again is
  not the same film, so a list's seconds are looked at again when it is. **The film tools need `ffmpeg` and `ffprobe` on the path** (Homebrew's
  7.0.1 here), which the game and every other tool do not.
- **Plans:** `plans/`. The newest is `plans/story.md` (agreed 2026-12-04, building): a story told in comic pages the user paints and code stages, at six turns of the game; parts 1 to 4 are built (the rules in Node, the page, pages after a level with the title's gallery and all six paintings, and the tool that measures a painting); its last part is the user's, to watch each page and say whether the staging and the timing are right. Before it, `plans/hints.md` (agreed and built 2026-12-04): a room that has kept a player ninety seconds offers a hint, a marker on the part it wants worked next and that mechanic's entry from the help, drawn from each level's stages and held to each level's own play; its last part is the user's, to play with it or watch a new player and press B where a hint is wrong or no help. Before it, `plans/help.md` (agreed and built 2026-12-04): the help, a screen of eleven pages that says every mechanic in a few words and a moving picture, opened by H or its plate from the title and the pause; its last part is the user's, to read it and say whether the words are friendly and the eight new pictures read. Before it, `plans/pieces.md` (agreed and built 2026-12-02): a library of measured shapes a level is drawn from, Deadweight rebuilt from them cell for cell, and a check that every thing a player does costs something, which found a block that costs little or nothing in four bonus levels (Twinfall, Thaw, Catapult, Waterworks), mended 2026-12-03 (Thaw is now a level of one block). Before it, `plans/bonus2.md` (agreed 2026-12-02, built the same day): eight more bonus levels, B3 to B10, one new mechanic each and the last three combined, built by `builder` agents in pairs by the order of _Done, here_ 10, each re-taken alone and landed a pair at a time; its last part is the user's, to play them. Before it, `plans/novice.md` (agreed and built 2026-12-01): a tool that asks what a first-time player would find, held to what the user found in four versions of Downpour by playing; it found each of those and said four things more, three of them of the levels in the game, which the user then called all correct (2026-12-02); the three faults it found in Downpour and Cascade were then mended, and the order a level is made in written into _Done, here_. Before it, `plans/downpour.md` (agreed and built 2026-12-01): a second bonus level, Downpour, built twice from one brief as an experiment, once by a builder that counted every particle and once by one that might only play, look and read the score, a referee's script judging both; the one that only played was the quicker (39 minutes to 48) and both passed, so nothing there shows that counting makes a level faster, and the plan says what that does and does not mean; the counting arm's level landed first and the user then had the other put in its place, with pictures on its wall; its last part is the user's, to play it. Before it, `plans/bonus.md` (agreed and built 2026-12-01): a Bonus Levels section on the title, a level scored by what it holds, and Cascade, the first bonus level, built as an experiment in what the hardening taught with each step's clock kept at the plan's foot; its last part is the user's, to play it. Before it, and still open in its last part, is `plans/harden.md` (agreed 2026-11-30): the game made ready to be shared, in a key that marks a moment in the session's recording, a fault the player is told of, and the stuck hunt and the water count on every level. Its parts W and 1 to 6 are landed (2026-11-30); the last, 7, is the user's: they play with B to mark what is off, and the notes are read. The one before it was `plans/ending.md` (agreed 2026-11-29): the curtain call, in which the camera climbs Sluice by itself after its exit while the seventeen results go by, and a last screen for the whole game. It is built and landed (2026-11-29) but for its last part, which is the user's: nobody has watched the climb or heard it. Before that was `plans/finale.md` (agreed 2026-11-27, done 2026-11-29): the last level, Sluice, as level seventeen, and the loose ends before it. The user played Sluice and said, 2026-11-29, "it works nicely. I think that means the game content is complete."

## Model features

- **A thing the player sees and uses:** the bucket and gate. Its entry in the level's list
  (`src/levels/one.js`), its rule in `src/parts/bucket.js` and `src/parts/bars.js` (a sensor
  read, a state, an event, a moving solid, and `work` for the proof), its drawing in
  `src/pictures/bucket.js` and `src/pictures/bars.js`, its sound and sparks in
  `src/effects/bucket.js` and `src/effects/bars.js`, its stage in the level's `stages` and its
  check in `tools/play.mjs`.
- **A tool that measures:** `tools/reach.mjs`. It imports the game, works the parts a stage
  names without any liquid, explores by playing, and exits non-zero when a stage fails.
  It was seen to fail with the fuel doubled.

## The test API

`window.sluice`, published by `src/main.js` at the end of its first frame, not at the foot of the module (a tool that holds the page's frames, as `tools/lens.mjs` does, runs one before it waits for it): `backend` (what the liquid runs on: `'webgpu'`, `'webgl2'`, or `'none'` in `?dry`), `game` (the live state: a part is
`game.byId[id]`, the counts are `game.tally.gems` and `game.tally.blooms`), `level` and
`levels` (the main run; every level there is, is `EVERY` in the registry), `section` (`'main'` or `'bonus'`, the section the title shows) and `score` (the share a scored level's part reads now, 0 to 1; null for a level with none), `sensors`,
`particles`, `best`, `posted`, `log` (the last 400 events), `tuning`, `camera`, `fx`,
`sound`, `restart()`, `curtain` (`{ t, of, x, y }` while the ending has the view in its hand, from the win until the run is begun again: the seconds the climb has gone, how many it takes and the view's corner; null otherwise) and `skip()` (cuts the climb, as its button does, hold or no hold), `use(id)` (plays another level of the registry in the page, as choosing it does, for `tools/tall/liquid.mjs`), `teleport(x, y)`, `hold({ left, right, jet, down, place })`, `held`, `window`, `kept` (`take()` and `put(kept)`: the whole game and every particle, for a play begun at a stage), `passed` (what the post pass is handed), `settings`, `snapshot(withLevel)` and `water()` (the whole game and where its water lies, as text, for `tools/wander.mjs` alone); and for the front of
house `shell`, `start()`, `pause()`, `resume()`, `again()`, `menu()`, `ghost`, `ghostDrawn`, `save`,
`run` (with `score` and `best` once a scored level is cleared), `title` (`{ chosen, top, open, cleared, targets, section, focus }`, of the section shown), `splits`, `quality`, `governor`, `fault` (`{ stopped, errors, count }`: `stopped` null, or `{ by: 'lost' | 'error', message }` once the game has stopped on a fault and said so; `errors` the messages of the last twenty errors that stopped nothing, `count` how many there have been) and `lose()` (for tools alone: destroys the graphics device as a real loss would, or on WebGL2 loses its context with `WEBGL_lose_context`, and gives false where there is none, in `?dry`), `hint` (the room's hint as plain data, null where the level has none: `{ room, step: { id, kind, how, box, entry, index } | null, seconds, offered, asked, done, passed, steps, rooms, shown: { plate, card, marker: 'over' | 'edge' | null }, at, age, boxes, view }`, `done` and `passed` by id, `shown` and `at` what the last frame drew) with `hintAsk()` (asks as the key does), and for tools alone `hintEver` (`{ at, order, steps }`: every step ever passed over at any step of the run, by index, and the order steps were done in with the game's clock) and `hintWon` (the same as it stood at the win, with `done` and `passed`; null until a level is won, dropped when the run is begun again: a win clears the hints), `story` (`{ open, id, t, of, whole, then, gallery, list, index, seen, pages, ready, failed, auto, targets }`: the page that is up, its clock and length, whether it is whole, what was pressed to bring it up, the title's gallery, the list a gallery page was opened with and where it stands in it, the ids seen, the table's ids, the paintings decoded and those that failed, whether pages play by themselves, and the comic's own targets) with `tell(id)` (for tools: tells a page as the shell would, a promise of whether it was told; `skip()` leaves a page too), `noted` (`{ n, kept }`: the notes B has made this session and how many of them the server holds), `help` (`{ open, page, pages, from }`: whether the help screen is open, the page it is at counted from 0, how many pages there are, and `'title'` or `'paused'`, the place it was opened from; `page` and `from` are null while it is shut), `offline` (`{ state, version, kept }`: `state` one of `none`, `installing`, `ready`, `waiting`, `refused`; `version` the active worker's, `kept` what `persist()` answered), and `record` (`{ recording, sent, sending, off }`: the session as it would be posted, the posts the server kept, and whether posting has stopped). `tools/browser.mjs`'s `open` takes `story` (true for a page whose story plays by itself; without it the address says `story=0`, and `openLab` does the same), `curtain` (true for a page whose levels end as a player's do; without it the address says `curtain=0`, and `openLab` does the same), `workers`, `root` (a folder to serve in place of the repo's), `base` (the path the game is at under it), `compress` (text answered gzipped), `address` (a page already served: no server of ours) and `gl` (`true` or `'half'`: the liquid on
WebGL2; with none said it reads `SLUICE_GL`, `1` or `half`, refused with the CPU adapter and passed over by a dry page; `openLab` takes it too and
lends the WebGL2 liquid as `__liquid`), and gives back `gl` (what it asked for), `server`, `origin` and `loaded` (the milliseconds from the address to `window.sluice`); **service workers are blocked in every tool's browser unless it asks for `workers`**. It opens the game for a tool (with `recordings: dir` its server keeps the page's session there; without, as every tool but the recording's own opens it, the one post is answered 204 and the page posts no more),
straight into play with the quality held at 2 unless asked for `title` or `governor`, and
adds `waitGame(seconds)` and `waitFor(fn, seconds)`, which wait on the game's clock. Time
is not yet stepped from a test: the page runs its own frames, and a tool waits for the
clock to pass.

## A session recorded

The user plays, and says a level is hard in a sentence. What they meant is read off the session:

1. **It records by itself.** Every session played from `node serve.mjs` (this Mac, or a phone that
   reaches this Mac's server over HTTPS) is posted to the server as it is played: at each pause,
   restart, quit, cleared level and hidden tab, and every thirty seconds of play. Nothing is on the
   screen and nothing is turned on. The server keeps it as `recordings/<session>.json`, which git
   ignores and the server never serves back. No name, address or user agent is in it. What was
   played in the last thirty seconds before a tab is closed outright is lost. **B (RB on a pad) marks a moment:** in play it puts a mark named `note` into the
   recording at that step, posts it at once, and when the server answers that it kept it the readouts say `NOTED 3` (the session's count) for `HUD.notedFor` (1.5 s of the
   shell's clock), under the splits' row. Where nothing keeps recordings (a tool's server answers 204, the live site 404) the key marks the recording and shows nothing, and
   `sluice.noted.kept` stays 0. No words go with a note, no button on a phone and no sound; the report reads the mark (`tools/watch/say.js`, part 2 of `plans/harden.md`).
2. **Read it:** `node tools/watch.mjs` (the newest), then look at the picture it names with the
   image reader. `--list` first if the user played more than once.
3. **Reading the report.** Each run of each level is a table of its stages with the time in each
   against the medals; `LONG` is more than twice an even share of bronze. Under it, for the stage a
   run ended in and each long one: where the player stood or went round and round, a control
   pressed, a tank run dry, a fall fallen or a part visited again and again in one place, a part
   the stage reaches that was passed and not worked, and what it reaches that they never came near.
   Places are level pixels of the player's top left, and "by <id>" is the nearest part. On the
   picture a cell is redder the longer was spent in it; an X is where a run ended, a ring a tank
   run dry again and again, a diamond a press made again and again.
4. **What it cannot tell.** A stage is come to when the parts it adds read as worked from their
   recorded `out` (as the stuck hunt's `workedIn` reads them) and its gifts were given. A stage
   that adds nothing readable is come to by the place its proof begins at (`from`: Undertow's "the
   first dive", "the plug" and "the deep"), and one with neither is named with the stage before it
   (Floodgate's "the fountain running"). The report says which. It reports what happened, never
   why: a long wait may be the level's own (a bucket filling). And it is a still: nothing replays.
5. **A note is a mark named `note`** (`plans/harden.md`: the player's key, part 3, makes it; the report reads it from part 2). It reads as
   `NOTE 3 at 2:13, in "the lift raised", by lift1 (1010, 300)` under its run, every note whether or not its stage is long, with the
   count of them at the head of the report: the number counts from 1 through the session's runs in order, the place is the run's sample
   at that step and the stage the one the run had come to. On the picture it is an upright cross, with its number beside it, in the key
   as `NOTE`. A mark of another name is said nowhere. The picture is drawn at the size of the level it is of, found by the level's id.
   **A hint is two marks,** `hint` when a room's hint first comes on offer in a run and `hinted` each time the player asks for it (`plans/hints.md`). The report says each under its run in
   step order with the notes and errors, unnumbered and whether or not its stage is long (`HINT offered at 2:13, in "<stage>", by valve2 (504, 280)`, `HINT asked at 2:20, ...`), and at its
   head how many were offered and asked for; they are not on the picture, and which part the hint named is not recorded.
6. **Frame times are recorded too** (`plans/meantime.md`, 2026-12-05): each run keeps how long its frames of play took, as counts
   (`frames` on the run, the adapter in `facts.adapter`), and the report says the middle and the 95th frame and the share slower than
   30 a second under the run. A phone that plays from this Mac's server over HTTPS is how a phone's frame rate is read: the live site
   keeps no recordings, and the user chose, 2026-12-05, not to collect testers' sessions from it.
7. **A play can be recorded too:** `node tools/play.mjs --gpu --level <id> --record <dir>`, for
   what a clean run of a level reads like beside the user's.

## Edge cases

Every path a new thing can reach:

- **A level says its size, and the liquid, the picture and the camera are made for it.** `level.size`
  is `{ w, h, gw, gh, pxW, pxH }`; a level that says nothing is 180 by 64. `lintLevel` holds it to
  `BUDGET.tiles` (11,520: 180 by 64 or 64 by 180) and no side over 255. `liquid.reset(particles, sources,
  size)` makes the grid, the counts and the mask again when the size is another; the post pass's
  `useLevel(level)` makes its memory of wetness and its map of what lets light through again, after the liquid
  is reset (its shaders read the grid's size from the textures they are bound to, never from text);
  `camera.reset(size)` moves its edges. Level six is the first level of 64 by 180. `createLiquid`, `createPost`, `createCamera`, `createRecorder`,
  `cleanGhost`, `seeThrough`, `iceField`, `iceInReach` and `surfaceOf` are handed a size and have none of
  their own to fall back on: one that is not handed it throws. A tall level wants a place to rest at
  least every flight's length (under three seconds' fall) for the proof, and a drain within a tile
  run of where its water lands. `tools/tall.mjs` and `tools/tall/liquid.mjs` prove all of this.

- **Holding the jet is the best way up.** Letting go of the jet mid-climb brings the rise
  down to `T.letGo` (0.4) of the pack's full climbing speed; a burn held until the tank is
  dry coasts on. So the height of a held burn (85.1 pixels, 158.4 with the twin burner) is
  the most a player can climb, and it is what `tools/reach.mjs` and a level's walls are
  built on. A new pack, or a change to thrust, climbing speed or the tank, is put through
  `tools/jet.mjs`: `letGo` must stay under the share a held climb is of the best tapped one.
- **The ember melts all round, and a run that is never touched still stands.** Held, it changes which cells the flame
  heats (`cone(player, ember)` and `thaw(f, player, dt, ember)` in `src/parts/icefield.js`) and nothing else: the
  proof's `work` melts a field whole as before, and `tools/golden.mjs` is not moved by it.
- **Ice the flame has touched crumbles where it is left thin.** A run thinner than a tile
  (one to three cells) with nothing holding it at either end goes within half a second (`ICE` in
  `src/parts/ice.js`). Ice never touched stands however thin, so a level may lay a pane on
  purpose. State kept on a field of ice is
  made in `iceField`, never added later: a field whose shape changes slows the proof sevenfold.
- **A pipe carries water to somewhere else.** `{ kind: 'pipe', mouth, spout, path, pump, rate }`:
  what comes into its mouth is laid at its spout, by the means water goes back to its tank
  (the mask's four high bits in a drain cell name the source that lays it again), and a pump
  passes only while the part it names turns. It costs one of the sixteen sources, and must
  be among the first fifteen in the level's order, and one sensor. Water it has carried
  that later finds a drain goes home to its own tank, not back into the pipe.
- **Deep water stands lower than it is laid.** The liquid is pressed denser by its own weight
  (two particles a cell at the top, three or four twenty tiles down): water laid 27 tiles deep
  stood 9 tiles low. A level sets a deep pool's line from where the real water stands, measured
  on the GPU, not from where it was laid. And the proof feels no pool: a body of water the
  player must float or dive in has a `pit` over it for the proof to stand water in.
- **Scales answer the water in them all the time.** `{ kind: 'scales', x, y, arm, pan, travel,
  need, leak, heavy }`: two pans on a beam, the tilt going with the difference in their water
  (ice in a pan weighs too). They cost two sensors. A pan with water in it is lifted in strides
  and loses a few hundredths of that water a swing, because a floor rising into water throws
  some out (the liquid's doing; nothing is lost from the level). The proof sees the pans only
  at rest at either end: a place reached by riding a pan up wants a stage that sets the player
  down on it.
- **A vine grows where it is watered.** `{ kind: 'vine', x, y, height, lean, need }`: a tile at a
  time while water runs at its foot, a leaf at each tile that stops the player from above and
  nothing else, never shrinking. It costs one sensor. Its foot wants a drain under all three
  tiles its sensor reads, or water left standing there grows it on after the tap is shut.
- **A float valve calls for water, or lets it go, by how full its basin is.** `{ kind: 'float', id, x, y, w, h, high, low,
  calls, wants }`: a box in tiles that is the basin's water, one sensor, `high` and `low` fractions of what the box holds at
  rest (`T.rest` a cell; 0.8 and 0.25 if not said), the count smoothed (`FLOAT.smooth`, 6 a second) and a latch between the
  lines. `calls: 'fill'` (the default) says 1 from under `low` until over `high`, so a tank wired `from` it fills the basin
  to a line, stops, and comes on when it is drained; `calls: 'drain'` says 1 from over `high` until under `low`, so a floor
  of `bars` wired from it opens when the basin is full and shuts when it is empty. One event, `floatTurned {x, y, calling}`,
  said at its line. `wants` as a well has it; ice in the box counts for one that wants nothing. List it before what it
  drives, or that answers a step late. `tools/reach.mjs` works it full (a `'drain'` one calling) with still water to float
  in, and sees a tide only at rest at either end, as it sees a pan: a place come to on a tide wants a stage with a `from`.
  A tank draws no rod to it (`rod: false` on its picture, `place.rods`): a rod is for a valve, whose box is in pixels.
  **The float counts everything in its box, a stream falling through it too, and what is in flight when it turns still
  lands:** a basin under a tank's mouth two tiles wide (1,300 a second, a 26-tile drop) with a roofed shaft stood 1.5 to
  5.1 pixels under its line for `high` 0.6 (the line is the floor of the box up `high` of its height) in three starts, the
  box reading 0.69 at the most; the same shaft open at the top let a splash over walls 8 tiles higher than the water (3
  particles on the floor 20 tiles off) and stood 7 to 12 pixels over its line, reading 0.77 to 0.84. Roof a basin under its
  tank, and say `high` from the measured water. **A tide's floor is as wide as the mouth that pours into the basin** (`FLOAT.tide`,
  held by `lint`): a floor of eight under a mouth of two turned it every 4.4 s (open 1.1 s), of two every 5.9 s (open
  3 s), of four under a mouth of four every 4.7 s, ten turns each with a spread of 3 to 7 per cent and no particle lost
  or stray; a floor of one under a mouth of two never emptied the basin and the float called once and never stopped
  (`tools/kinds/float/liquid.mjs`).
- **The made-up levels of every kind are as many as the sensors need.** `twoOfEverything` in
  `tools/kinds/samples.js` splits its rooms over more levels when one would ask for more
  sensors or sources than a level has: a new kind needs nothing done for it.
- **A lift waits for a player under it.** Coming down, it stops a tile over the player's
  head, so they can walk or jet out of its seat, and goes on down when the way is clear
  (`tools/kinds/lift.mjs`).
- **A bucket and a wheel may each say their own `need`** on the level's entry, in place of
  `T.bucketNeed` and `T.wheelNeed`: a hole's worth of meltwater or a tipper's throws are
  far less than a tank's whole stream.
- **Water that is carried is followed.** A kind that takes water in one place and lets it go
  in another says so (`carries(def, level, look)`: a pipe, a tipper's throw, a fountain, a
  flap), and the rules' flood goes on from where it is let go, so what feeds a wheel or a
  bucket is what any such chain brings. A new kind that moves water says its `carries`.
- **A lever shows what it drives.** The lever's picture lays a line of lamps from its mount to each part it
  drives (`place.driven`: the parts whose `from` it is, and those whose picture says `wiredFrom`, a pipe its
  `pump`), ending in a larger lamp on that part, dark while it is off and green and glowing while it is on, the
  change running down the line from the lever through its `rest`. A kind a lever can drive must say where a wire
  ends on it, `socket(def)` in its picture (tank: under its plug; flap: its hinge; fountain: its nozzle; pipe:
  its spout), or `tools/kinds/lever.mjs` fails over the five levels by the lever's and the part's names. `wire:
  false` on a lever's entry is for one the player does not throw (the mains), and `wire: { <id>: [{ x, y }] }`
  gives corners in tiles (a half is the middle of a tile) for a route that reads badly (through a room's air, a
  tank or another picture's drawing); both are the picture's alone, and the rule only refuses a malformed one. The
  line's own lights are given while it is on and not at all while it is off, are the weakest there are so a busy
  scene drops them first, and each state of a line is painted once to a canvas and copied, which costs no rectangle.
- **A hatch up a wall is a door.** No run of hatch up a wall is taller than two tiles, the height of a player
  (`DOOR` in `src/levels/index.js`): `lintLevel` says so of a taller one, and a wall that must hold water is glass
  above its door. A floor of hatch is not a door and may be as wide as it needs.
- **Anything solid in a pit is stood on.** A tank fills while the player stands, so a pit meant to be too wide
  to fly is crossed by any wall top, sill or floor in the middle of it, of glass as of rock: the proof says so. What
  must hold water there and give no footing is hatch all through (Floodgate's cistern), four tiles deep, since
  two tiles of water do not stop a player who lands in it.
- **A pumped pipe that is still keeps what comes into its mouth,** so a tank left open over one runs dry into
  it. A tank that feeds a vessel through a pumped pipe is shut by the same lever (`from`), a circuit of its own,
  and lays 1.4 times what its vessel keeps (`VESSEL`, in `lintLevel`). A vessel filled so stands a tile's sill
  over its way out, a two-tile hatch with one open tile over it, so that it carries a floater out fed or not.
- **A sweep leaves the game as it found it.** The stuck hunt keeps the whole game at the start
  of a stage's sweep and puts it back after it, and after any set-down that changes what the
  play depends on (a lever turns each time it is walked into, met or not; a block that is set
  is taken back by a set-down in it, and the hunt cannot press `place`: what a part has `set`
  is read with the rest since 2026-11-21, when one such set-down drained level twelve's second
  lock for every place asked after it). A stage the play's
  own check failed before is not swept. A stale kept state
  stops a play begun from it and names what moved (`--stale` begins from it all the same).
- **A lesson learned on the liquid becomes a rule.** A kind's rule may say `lint(part, level,
  look)`: sentences about a level that would not work (a tank in uncarved rock, water that
  would lie still and never come back, a wheel that needs more than its feed gives).
  `checkLevel` gathers them. When a level's builder finds a new limit of the kit by
  experiment, it is written as a rule with a made-up level that breaks it (`tools/lint/`),
  not as a paragraph.
- **A fault is seen, and what a new thing that can throw owes** (`src/fault.js`, the rule; `halt` in `src/main.js`, the doing; `index.html`'s classic script, for a page that never
  started; `tools/fault.mjs`, the check). Only two things stop the game: the graphics device lost (`device.lost`, whatever its reason, a destroyed one included) and a throw anywhere in
  a frame (`frame` is a `try` round `drawFrame`, the whole body). `halt(by, error)` is the first fault's alone (a second changes nothing): `#msg` is shown with the words and a RELOAD button
  (the page's own element, not a drawn screen, since a frame that threw cannot draw), the touch buttons are put away (`body[data-fault]`), the sound is quietened as a pause quietens it, the
  recording is marked `fault` and ended `fault` and posted, and no further frame is asked for; `act` and the visibility handler answer nothing after it, so the shell is not a state of its
  own and the run is lost and the save is not. The device is not made again in place: RELOAD, Enter and Space reload the page (index.html's script does it, since a page whose module never
  ran needs it too). Every other error (`window`'s `error` and `unhandledrejection`) is counted (`sluice.fault.errors`, `count`) and marked `error` in the recording, the first twenty a
  session, and stops nothing. **A new thing that can throw owes** nothing in a frame (it is caught there and ends the game told, which is the right end for a thing that cannot draw) and a
  `try` of its own anywhere that a failure should cost only itself (the post pass, the panel, the sound's graph and the buzz already have one); a thing that reads or writes the browser's
  storage **goes through `store()` in `src/main.js`** (`localStoreOf` in `src/fault.js`), the one helper: a browser that refuses storage throws at the read of `localStorage` itself, which in a
  default argument (`store = globalThis.localStorage`, as `src/save.js` and `src/settings.js` still have for a call that is handed none) is a throw before the function begins, so every
  call of theirs in the page is handed `store()`, and gets null where there is no store. A write no store took says `unkept: true` of `saveRun`'s result, `run.unkept` in the page, and the
  cleared panel and the last screen draw `NOT SAVED` (orange, `HUD.unkeptY`, `HUD.unkeptLast`). A page that never started (a file that fails to load, a module that throws or does not
  parse, a top-level `await` refused) says so in index.html's script, which listens on the way down for an `error` and for `unhandledrejection` until `window.sluice` is there, ignores a
  picture or a stylesheet that fails (the page copes with those), and is withdrawn by `src/main.js` if the page then draws a frame after all; the message `src/main.js` already shows for
  no WebGPU, or for a level that is not there, is left as the only one and has no button. Held upright on a phone the card is over the message, which stands under it. The words are the
  user's to change (`wordsOf` in `src/fault.js`; the start-up words are in index.html). Not done, and not planned: the device made again without a reload, a word of the post pass missing,
  a state of the shell for a fault, and an error's words kept in the recording (a mark is 24 characters, and a field would be a new `v`). The report reads it: a run ended `fault` is said
  so and each `error` mark is said as a note is (`ERROR 1 at 0:04, in "<stage>", <place>`, and a line at the head of the report).
- **The controls are the player's.** Left, right, jet, down and place each keep up to three
  keys in the settings (`settings.keys`; the defaults are the arrows, A and D, W and Space,
  the down arrow and S, X and Shift), a pad is a third source beside keys and thumbs, and the wall pictures show the
  controls as bound (`cam.controls`). A new control is added in all four places: the keys,
  the pad, a button on a phone, the list on the settings screen. A touch on the screen acts
  when the finger lifts, so a thumb can scroll; a touch on a button acts as it lands. **B is a key the shell keeps, and is no control** (`KEPT`: it answers `note`
  in play and nothing anywhere else, and a pad's RB, button 5, the same): it is refused to a control as R is, and a kept settings record that had a control on B reads as
  any record with a kept key does, `cleanKeys` refusing the whole map, so its keys go back to the defaults and its motion, picture and sound stand
  (`tools/settings.mjs`).
- **A play flies with the pilot.** In `setup`, `const steer = pilotFor(kit)` from
  `tools/plays/pilot.js`, and every control is taken from it, never `hold` and a wait. It
  decides the controls once every step of the game, in the page (`sluice.steer`, for tools
  alone), so a play passes at `--speed 4` as at 1. `steer.fly(points)` (`{x, feet}` to
  hover, `land`, `drop` with the flame off, `coast`),
  `steer.drive(body, until, most)`, `holdUntil`, `walkTo`, `burn`, `wait`,
  `steer.press(control, when)` on the step a thing first holds, `steer.chain(...)` with no
  step lost between. The liquid answers a frame or two late at any speed, so a press timed to
  the water is paced for you, and a play whose checks hang on the water under the player
  asks for `pilotFor(kit, { paced: true })`. A result carries `at`, the game's clock.
  A record (`steer.record`) notes a step's change on the step after it: a play that waits with
  `waitFor` for a thing and then reads when from its record waits on the record. And a play that
  counts a thing as it watches (a throw, a swing) counts only what it saw begin. And a part listed before the part it is wired
  `from` answers the step after it (level ten's water tanks, before their wheels): a check waits for the thing it asks of, never for
  another and then asks, since on the CPU adapter two looks one after the other may have no step between them. **A wait that runs out is said,
  or checked:** `waitFor` and a drive give back whether what they waited for came (`met`), and a wait whose answer is thrown away goes on
  after its time as if it had (level twelve's waited forty seconds for a reading the tide never gave, every play, and passed by where the
  tide happened to be). A wait is for the thing itself (the step a floor shuts), not for a number it is thought to read then. **And a body
  is steered to a place as a flight is,** towards a speed that falls off as it nears (`over` in `tools/plays/twelve.mjs`): held one way
  until past a line and then the other, it rests anywhere in the slack, which in a shaft four tiles wide was a pixel under a door's lintel.
- **A level's play is beats.** `tools/plays/<id>.mjs` exports `setup(kit)` (pure: helpers made
  from the level's parts), an optional `opening`, and `beats`, one `{ stage, run(kit) }` for
  each stage of the level in order. A beat uses nothing an earlier beat left in a variable,
  and waits in the game's clock (`waitGame`, `waitFor`; a raw wait is divided by
  `kit.speed`). So a beat can be begun alone from its kept state: `--keep` once, then
  `--from "<stage>"` while a room is being made, and the whole play at `--speed 1` before
  it lands. `?speed=N` is the page's flag for it, for tools only.
- **A state is told by shape as well as colour.** A picture that draws a state a player must
  read says the pair in its `pairs` (the readouts in `PAIRS` in `src/hud.js`), and
  `tools/shapes.mjs` holds that the two differ in lightness alone. A new state wants a pair.
- **A new kind owes the help an entry or a reason, and the help's keys are the shell's.** `tools/help.mjs` fails, in the quick check, until every kind of `src/parts/index.js` is in the `covers` of one
  entry of `CHAPTERS` in `src/pictures/guide.js` or in `SILENT` with its reason, and in no more than one of the two. A kind with something a player may use is an entry: a name, up to four lines of
  words of 72 characters or fewer in the lettering's capitals, and a lesson, which is a picture of `PICTURES` in `src/pictures/mural.js` or a row of `WAYS`; a chapter holds three entries at most. A kind the
  player is told nothing of (a mural, a lamp, a pool, a false wall, whose secret is not to be explained) is said in `SILENT`. **Each sentence of an entry is held to the code by its writer:** one the code does
  not bear out is put right, not kept. **A new control with a lesson owes its three ways:** where the words name a key they are `{ keys, pad, thumbs }`, and the lesson is a row of `WAYS`, so that it is shown as
  the player works it. **H is the shell's and no control** (`KEPT` in `src/settings.js`, refused to a control in the settings screen's words as B and R are), and so is the pad's LB, button 4, named `lb` in
  `src/input.js`: both answer `help` on the title and the pause, and in play `hint`, which does nothing unless a hint is on offer (_The hints_, under Layout). A kept settings record with a control on H reads as one with a control on B does: `cleanKeys` refuses the whole map, so its
  keys go back to the defaults and its motion, picture and sound stand (`tools/settings.mjs`). **The flap's heading is the plural, FLAPS:** `tools/rules.mjs` keeps the hatch tile's old name, the flap's name in
  capitals and the singular, out of every file under `src/` and `tools/`. **On the title the HELP plate stands `HUD.helpGap` from the SETTINGS plate,** twice the reach of a target, so that the two targets meet
  and neither lies over the other: at half of it they overlapped by four pixels, on a desk and for a thumb, and `tools/phone.mjs` holds each of its targets to 48 CSS pixels and none over another.
- **What a new kind, a new level and a changed stage owe the hints** (`plans/hints.md`). **A kind that can be a step** (it has a reading: it is a goal, or has a `work` that moves its `out`)
  says where a marker stands over it, `mark(part)` in its picture, unless its rule's `box` is the place; `tools/hints.mjs` holds every mark of every part of every level finite and inside the
  level, and counts what is left out and why (a line that fails when the count moves, so it is read again). A part that reads as worked in a game just made (a float calling from an empty
  basin) is no derived step. **A level's steps are held to its own play:** `tools/play.mjs` fails a play that passes over a step at any step of the game, or wins with a step but the exit's
  not done, and prints the order the play did them in, so a new level, or a stage whose `worked` changes, is read with `node tools/hints.mjs --table` and played. What the play shows wrong is put
  right by the stage's own `hint`, never by the play's flying: steps in the play's order; a thing the play starts and does not finish given a `share` of about half of what its `out` reaches in
  the play; a pool that is simply there, or a stage with nothing a player goes to, `hint: []`. **A level whose water is lost says its steps by hand:** each block's place as an `at` step in the
  order its play sets them, whatever else the play works before the water, the valve last, and not the vessel. **A hint says what the room wants, not how** (the user, 2026-12-04): where a
  block goes is said only in the bonus levels. **A level whose rooms may be done in any order** (Junction) has them in its play's order, and a player who takes another has steps passed over
  and is pointed at what is left after the last thing they did. H and a pad's LB are the shell's in play as on the title; a new thing drawn in play keeps clear of the plate (5, 50), the card
  (from y 50, centred, 355 wide at the most) and, on a phone, `HUD.hintKeepOut`. With motion still the marker does not bob, the plate does not pulse and the card cuts.
- **A new page of the story is a painting and an entry** (`plans/story.md`): a WebP of 500 KB or less in `art/story/`, 16:9 or near it, its `panels` measured by `node tools/story/measure.mjs` and looked at
  in the picture it writes, a motion and a focus point for each panel (`tools/story.mjs` holds that the painting never shows beyond its frame at any moment, and that no panel's polygon holds another's
  corner), and `before` or `after` a level. **T is the shell's and no control** (`KEPT`, refused in the settings screen's words; a kept settings record with a control on T reads as one with a control on H
  does), and so is a pad's RB on the title, which in play marks a moment. A new plate on the title or over a page is put through `node tools/phone.mjs --only story`.
- **A page of the story costs only itself.** Start pressed before its painting is decoded starts the level with no page, and the page is not noted seen, so it plays another time. A painting that fails
  to load, or a throw while a page is drawn, is counted as an error that stops nothing (`sluice.fault.count`), closes the page and lets the level begin; that painting is not tried again this visit. A
  browser that refuses storage plays a page once a visit. A page ends by itself only with motion on. `drawComic` leaves its camera's transform on the context, and `src/main.js` puts it back before the
  SKIP layer is copied. A new thing that starts a level from the title in a tool says `story=0` or meets a page (`tools/story/dry.mjs`).
- **Motion is the picture's, and may be still.** `src/settings.js` keeps motion, picture and
  sound under `sluice.settings.v1`. A new shake, flash or blink is multiplied by the motion
  number where `src/main.js` hands it on, and is checked still in `tools/settings.mjs`. The
  game's rules, the ghost and the proof never read a setting.
- **A phone:** every on-screen button is 48 CSS pixels or more and inside the safe area; a
  new button or readout is put through `tools/phone.mjs`. Upright, the game is paused under a card.
- **A file the page loads from anywhere but `src/**/*.js`, `art/` and `icons/` is not in a release** (a font, a stylesheet, a JSON, a module under another
  folder) **until `listShipped` in `tools/ship.mjs` takes it in**, and offline it would be missing. `tools/offline/dry.mjs` plays with the server stopped and
  fails on a failed request: a new kind of file is put through it.
- **The worker takes a release whole or not at all, each file held to its hash,** so anything at the host that rewrites a file as it is served (minifying, an
  injected snippet) stops every install. The worker is a classic script that reads only `SHIP`: an `import` in it breaks the release. A response is kept with the
  network's own headers (Netlify sends brotli), which Chromium serves back right; Safari is not tried. After a deploy that changes what ships, read the live site:
  `sw.js` names the version and each file it lists can be held to its hash (`node tools/offline/dry.mjs --at https://aqua.ooer.com/`).
- **A new release reaches a player on the launch after the one that finds it:** the browser looks for a new worker only after the page has loaded, so that launch
  runs the old release and the next takes the new one at the title, with one reload. A level being played is never reloaded, and a first install never reloads.
- **No tool runs behind a worker.** `http://localhost` registers none, and the tools' browser refuses a registration, so with `?worker` a tool's page says
  `refused`: only `tools/offline/dry.mjs` asks for `workers`. A phone reaching the dev server over HTTPS asks for `sw.js`, which the dev server does not have,
  and says `refused`. `serve.mjs` serves any `root` and may gzip (`compress`), for tools; the dev server is as it was.
- **On a desk the frame grows with the window by whole multiples of the game's 480 by 270, and by nothing between** (the user's choice, 2026-12-01, over
  fitting the window): 960 wide, then 1,440, then 1,920, with bars for what is left over; under 960 it fits the window as it always did, and fullscreen still
  fits the screen whatever its size. It is one `width` in `index.html`, CSS's `round()`, with the old width said before it for a browser that has none, and every width or height in `dvh` there is said first in `vh` (without it a browser with no `dvh`, Chrome before 108 or Safari before 15.4, drew the frame 0 by 0; `tools/house.mjs` holds it by the text and with `dvh` made unknown). The post
  pass still draws 960 by 540 and the browser stretches it, so it costs the GPU nothing; at an odd multiple on a screen of one device pixel to a CSS pixel the
  game's pixels are even and the lens's own (the glow, the vignette) are one and two wide by turns. `tools/house.mjs` holds seven windows and a click at 1,440.
  A phone or a pad has a rule of its own and fits its screen. A new thing placed against the frame is measured on the frame's box, never taken to be 960 wide.
- **On a phone or a pad (`pointer: coarse`) the loading picture is fixed to the whole viewport and cropped from its centre** (the user's choice, 2026-11-21,
  over the top), `z-index` 1: over the thumbs' buttons, under the upright card at 2; the game stays 16 by 9 under it. On a desk it is the frame's size
  (`tools/house.mjs`); `tools/phone.mjs` holds the phone's.
- **A tool begins with `import './steady.mjs'`** (by its own path): Node 23.4 can hang for
  ever in `process.exit()` while its background compiler is busy, and that import turns it off.
- **Three ways to run:** `?dry` (sensors all zero), `?soft`, and the GPU. And `?flat`.
- **Two clocks.** `game.time` stands still on the title and while paused; the picture's
  clock (`view.clock` in a picture) runs whenever the picture is alive. What should move on
  the title uses the second; what follows the game or its light uses the first.
- **Five states:** title, playing, paused, curtain, cleared. The game steps live only while playing (behind the curtain and the
  cleared screen it steps on with every control let go); the liquid, effects and sound run on the title too. A new thing must be right in all five.
  `sluice.shell.state` and the body's `data-shell` say which.
- **Restart** (`R`, the touch button): `createGame` again, the liquid reset, and `reset()`
  on camera and effects. Readings from before the restart are dropped (`epoch`).
- **Water comes back.** A drain or a dried film is not the end of a particle: a few
  seconds later it is back in its tank, so an open tap runs for as long as its water finds
  a drain. A new thing that counts water must be right with a flow that never stops.
- **There are three liquids: water, yellow and green.** `LIQUIDS` in `src/levels/grid.js` says them once and
  `LIQUID` in `src/palette.js` the tones each is drawn in (its body, its deep, and the pale band under its
  surface; water's are the blue it has always been). A source says its liquid on its entry (`liquid:
  'yellow'`; water if it says nothing), and `checkLevel` refuses a name that is none. A particle's tag is
  `source + 1 + 32 * liquid`, read only through `sourceOf` and `liquidOf` (the shaders have twins), never
  as `round(tag) - 1`. A reading is five numbers, `[count, vx, vy, yellow, green]`, the sensors' yellow
  and green kept in a tail from `TINT`; a hand-made one has no colour and is all water. Water and yellow in
  reach of each other turn green (`T.mix`), nothing mixes in ice, and a drain lays a particle back as its own
  source's liquid, so green that drains comes back yellow and water. A liquid with only water in it pays
  nothing for any of it (`tint()` in `src/liquid.js`) and is drawn as water.
- **The picture picks its tones from the liquid, never from where it stands.** `BODY` by the two bits above
  the mask byte in `grid.w`, `POINTS` by the particle's own tag, the post pass's wall seen through the liquid
  (its tint, glow and caustic lines) by the same bits from the grid it already reads, and its cool by the
  liquid the player's head is in (`P.liquid`); the sparks of a stream and of the player by which of a reading's
  counts is the most. `?flat` shows `BODY`'s own colour. A new thing drawn in the liquid's colour reads
  `LIQUID`.
- **A vessel may want one liquid.** `wants: 'water' | 'yellow' | 'green'` on a bucket, a well or a wheel
  (`src/parts/liquids.js`, which is no kind) counts only that liquid, and not ice, and nothing punishes the
  wrong one; a `wants` that is none of the three is refused by name, a vessel fed no way to its liquid is the
  lint's, and the vessel wears a plate (a drop, a diamond or a disc) and its `work` reads its liquid. A new
  thing that counts water says what it wants; one that moves it hands its liquid on (`ctx.inlet` and `relay` do).
  The scales, vines, sprouts, rafts and crates weigh every liquid alike, and the sound does not tell them apart.
- **A level of the dyes is drawn to what level seven measured** (`src/levels/seven.js`, its header says each with its numbers).
  Green turns water green as yellow does, so a little of either that reaches a stream or a pool of the other spoils all of it:
  streams that must stay apart are kept apart by rock (a rib along a slab, a pillar down a cup's side), since the burst of a tank
  runs along any surface to the other's grate. A vessel gone green is put right only by emptying it altogether with the
  inflow let through or shut out, so one that can be spoiled has a floor as wide as itself that a lever opens
  (a gate four tiles wide left 440 green in a well that stayed green); a vessel that keeps what falls into it (a bucket) stays
  spoiled (one that wants yellow, filled with green, never opened in 3 runs in 10; one that wants green and holds water went all green from a few
  yellow particles, 1 run in 25), so a vessel a wrong move may reach is a wheel, which counts only what falls through it; a film of the green on a ledge that drains into the vessel spoils a flush (twenty in twenty did: drain it away from the hole);
  and a room's overflow through its open gate runs over the vestibule floor and down the hole into the next room (one play in twelve), so a
  vestibule floor is drain to the hole. A run along a shelf stops at 20 tiles (`RUN` in `lintLevel`); a gap it runs past takes only part of it (a first try
  at a gutter's second gap let the yellow through to the bucket with it open), and all of what falls into it from above or piles
  against a wall by it: a second gap in a gutter is made so, and a
  block's gap is under a fall. **A weir stops a run and not a splash** (a trace of every particle showed yellow clear two weirs in an arc five
  tiles high, one start in about a hundred and fifty): a run that must not leak through the air is roofed and baffled (a tunnel with a tile
  hanging between its weirs, the player over its roof), and a wall a surge piles against has no top.
- **A check that counts the liquid reads the clock with the count.** `censusAt()` in `tools/kinds/lab.js` gives every particle
  and the game's clock as it was when they were copied: a clock read from the tool afterwards is up to 0.8 s of the game late at
  four times speed, which read a pipe passing 150 a second as 139 to 156. A smoothed reading (a pipe's `out`) is held by its mean
  over a stretch (`record`), not by one look; a made-up vessel's walls stand over what pours into it; and a check says where every
  particle is (`strays` in `tools/kinds/pipe/liquid.mjs`), since a few lying on a floor look like a tolerance. A check that flies
  the player steers once a step (`sluice.steer`, or the pilot), never once a frame: the vine's climb, steered by the frame, missed
  a leaf in 9 runs of 10 at four times speed while another program had the GPU. **And a check of what a part does on a reading is paced
  while it does it:** `pace('(g) => …')` in `tools/kinds/lab.js` steps the game as at real time, a step a frame, for as long as that holds
  (the pilot's `realTime`). A reading that is two frames late is two steps late at real time and eight to twenty-four at four times speed,
  which a float shutting a tank that pours 1,300 a second turns into a basin 3 to 14 pixels over its line (_What is not held_). **And a check of a thing that floats on a reading runs at the game's real speed:** at four times speed on the CPU adapter a frame is twelve steps, and a crate on its plate under a stream bobbed 6 pixels
  where it bobs 2 to 3 and let the plate go in 8, 3 and 26 frames of 302 (2026-11-29, the first time that check met the CPU adapter); at real speed it was down in every frame, there and on the GPU. No player's machine takes more than three steps a frame.
- **Late sensors:** a reading is 2 to 12 steps old. Anything that uses one with the
  player's position must use `seen` for where it was read.
- **A moving solid** can land on the player (`unstick`) or on liquid (the embedded branch
  of `UPDATE`: each particle it moves is set at a place of its own in the nearest free cell, since particles at one exact place get the same forces for ever and
  never part, one drop, and `tools/kinds/block/liquid.mjs` holds that none are left so). A new one goes through `placeSolids` and is drawn snapped to cells.
- **The level's proof:** a new platform, wall or number in `tuning.js` can make the level
  skippable or unfinishable. `tools/reach.mjs` after either. A stage may say `put: { id: { field: value } }`, fields set on a part before the search, for a part whose kind has no
  `work` (a valve: the great valve of level seventeen, thrown, so that its gates are open): without it that level's stages that reach the foot fail, seen with it taken out; no other level says it.
- **Thirty-two sensors**, in one uniform array: `PROBES`. Twelve are used (four of them the
  sprouts', one a raft's). A new one takes a slot and a box in `probeRects`.
- **The recording is told, and tells nobody.** A new way a run can end or stop (a new screen, a new
  way back to the title) is said to the recorder where `src/main.js` does it (`record.end(by)`,
  `record.mark(what)`), with `by` added to `ENDS` in `src/record.js`. A new control wants its bit in
  `HELD` there (the check holds it against `CONTROLS`); bit 4 is spare, since a control that was taken
  out had it, and recordings made then still read with it set. A new event or kind wants nothing: events are
  kept by name, parts by their `out`. A change to the recording's shape is a new `v`, and the old
  one still reads. A level's stage with nothing a recording can read wants a `from`.
- **A new event** is said in its kind's `events` (`name: '{fields} meaning'`); the game's
  own are `EVENTS` in `src/game.js`. `listEvents()` gathers both, and `tools/hear.mjs`
  fails until each has a sound.
- **The down burn.** `down`, with the jet not held, turns the jetpack over (`p.burning`): it
  pushes the player down by `T.downThrust` of the jet's thrust and no faster than the fastest
  fall, so standing it only burns, in water it is a dive, in the air a quicker fall. Its flame
  melts ice a tile wider than the player each side (`HEAT.wide`). It burns fuel as the jet
  does and the tank does not come back while it is held. With the jet it is the jet. The
  proof dives where the game wants the button (`game.wants.down`) and carries a dive's real
  fuel, so a place only a dive reaches must have a way out a float or a held burn makes;
  `tools/down.mjs` and `tools/jet.mjs` hold the rule. Its flame gives light as the jet's does and the ghost
  shows it. Under water it spends the tank at half
  the rate (`T.diveLasts`, 2: the user, 2026-11-15, "the 'swim down' mechanic isn't very effective"), so with the
  twin burner a dive held from afloat goes about 192 pixels on one tank (the plain pack, about 104); in the air it
  costs what the jet does. A tank fills afloat faster than a float undoes a dive, so diving again and again goes
  deeper without limit: no room may rest on water being too deep to dive.
- **Five controls.** The fourth, `down` (the down arrow or S), has a touch button shown
  only while the game wants it (`game.wants.down`); so has the fifth, `place` (X or Shift, the pad's X or
  left trigger), which a level's `block` part wants (`ctx.want`) and no level before it does.
  A recording keeps `place` in the bit after the spare one (`BIT` in `src/record.js`). A settings record kept with a control that has
  since gone has the name dropped and keeps its other keys (`cleanKeys`); a save that lists a gift the
  game no longer has loads; a panel record naming a knob that is gone opens the panel.
- **A block stops water and not the player.** `{ kind: 'block', id, count, plan }`, one in a level: the
  player holds `count` (1 to 6) and a press of `place` sets one, `BLOCK.tiles` (2) tiles square, 16 pixels, the size of
  the hole their body can fly into, so **a gap meant for a block is the same size as a block**: two tiles by two, in a
  floor or a wall two tiles thick. It goes where the two-by-two of tiles centred on the middle of their body is: a body
  inside such a gap fills exactly it, one on a floor sets a dam two tiles high resting on it, one in the air sets one in
  the air. It is solid to the liquid alone (`SOLID_WATER`), so they fly through their own blocks, and it may be set in
  water. A block just set is not taken back, since they stand in it: it is armed once their body has left it, and then
  a touch takes it back. With none in hand a press brings the oldest set one to where they are. A press is refused
  (`blockNo`, nothing spent) where any cell of the square is solid to anything or is a drain, or where it would overlap a
  block already set by a tile (so the oldest cannot be brought to a place that overlaps it). `plan` names each
  place by its top-left tile, in groups of no more than `count`, none overlapping, all open air: the rule's `stops`
  gives their cells, and `makeLook`'s flood of a source runs through them, so `feeds` sees the water go where the
  blocks send it. **A flow is turned by plugging a gap, not by a dam in the open:** a block standing on a platform under a tank's
  whole stream turned part of it and not all (measured on the GPU, the right basin held 186 and the left 44 before the block,
  and 132 and 152 after), whereas one block plugging the first of two block-sized gaps sent everything down the second
  (a particle count under each gap: 140 to 209 under A and 0 under B before, 0 under A and 119 to 132 under B after, in
  `tools/kinds/block/liquid.mjs`). Water also skips a gap it runs along a shelf to at speed: put a gap under the stream, not
  down a run from it. Nothing checks that a gap in a level is block-sized: that is the level's builder's. The proof stands no block.
- **Level six, Spillway, is the first tall level** (`src/levels/six.js`, 64 by 180: a terrace in the sun with the tank, and five
  rooms down, three blocks), and its file's header says what building it found, each on the GPU, for the next level with blocks or
  of that shape. One stream goes down it: every room's floor is the mouth of a pipe that lays its water at the head of the next
  room's shaft, so whichever way a block sends the stream it goes on, a wrong block costs time, and a block taken back or brought
  by a press with none in hand starves nothing below. **A stream drags the player** (the game takes half the mean speed of the
  water in their box), so a gap met under a stream that has come only a short way cannot be hovered into: a stair of gaps is
  plugged from its last gap to its first. **An open gap leaks** a fifth to a third of the stream (a wheel winds in 74 s with only the second gap of its stair plugged, a bucket
  fills in 43 s with only the first of three), and a wheel sums and a bucket keeps all that falls on them. It is cured in the drawing:
  a weir beside every gap and a second five tiles on, each hole that feeds a gap one tile wide over the half furthest from its weir, so
  that nothing opens in 180 s with a block short (level six's file has the table). **A weir is stamped by a part**, a door of `bars`
  that nothing opens: **the rules' flood cannot see water rise over a wall or fill a basin and run over**, so a weir drawn in tiles
  made every vessel below it "fed by nothing". The column the player floats up has its foot out of the block's `plan` and no gate at
  its own foot, for the same reason. **A block is taken back at a touch,** so a player who sets one from a hover and flies up into the water
  it holds lets that water go: they rise out of its square and stand beside it. **A column the player floats up is four tiles
  wide**: at two their own body displaces the water and drags them down. A play sets each block from a hover begun at a landing,
  which fills the tank, and lands on a ledge from over it, never flying to it from under it, and stands two pixels or more clear of a block it has
  set: a body that still touches one has not armed it, and one that leaves it and brushes it takes it back. **A stage's `reach` names where the level
  goes on, not the room a one-way drop has left behind** (the stuck hunt asks every place a stage names from every place of the stage,
  and a chute is not flown back up), and **a tank over a shaft is grated over its mouth**, or a player can fly up into it once it is open.
- **A false wall is rock until the player is in it.** `{ kind: 'falsewall', id, x, y, w, h }`, a box in tiles drawn as rock; its way in
  is a hatch two tiles tall at most in the level's own tiles, the nook the level's own air. It stops nothing, lets no water
  through, has no sensor, source or solid, and the player's way through it and the proof's is any hatch's. It is found when
  the player's box first touches a cell of its box, for the run (`found`, `out` 1, one `wallFound`; a restart clears it). The
  user chose, 2026-11-19, a damp stain and a slow drip at the lintel, and the whole nook as rock until the player is inside.
  **What is inside gives no light and throws no sparks until it is found:** a rule's `hides(part)` is a box in level pixels or
  null, `hiddenOf` in `src/game.js` gathers them from the parts as they are, and `src/lights.js` takes no light from inside one
  and `src/fx.js` throws nothing up from inside one (a flash, a glint, a burst), naming no kind. A new thing that glows or
  sparks and may stand in a nook is lit through `put` and thrown through `emit`. Its own `lint` says the box lies in the level,
  has a way in, and holds no source and no drain; **the gem's `lint` says the rest, through `look.hidden()`** (every part's
  `hides` box, as made, gathered without a kind named): a gem in a hidden place is further than `MAGNET.reach` from the open
  air outside it, or the magnet draws it out through the hatch, and 6 pixels inside on every side (a glint flies 5), so the box
  takes in the nook's floor and end wall. The picture is the stage's rock painted over the box and a tile more on every side
  with the box taken as rock (`art.rock`, handed to `paint`, since a picture cannot import `src/draw.js`), copied at depth 100
  over the gems and dissolved in eight dithered steps over `wallFade` seconds of the game's clock, cut at once with motion still
  (`view.motion`). It paints nothing into the level's art, which `tools/drawn.mjs` allows a part whose `own` has `frames`, `x`
  and `y`; it has no ink of its own, and a metal tile beside it shows a pixel of the cover's ink. A level that wants a hidden
  gem's glint seen covers the way in alone and leaves the gem outside the box, **and the gem's `lint` then asks that no place a player
  fits, clear of the box and within the magnet's reach of the gem, has a clear line to it through the box** (it asks what the game's
  `inLine` asks, from every place a cell apart): such a gem is put round a corner from the way in, or further than the magnet reaches.
  Levels eight and ten use it, each for its golden gem.
- **A treadle is pressed by whatever stops the player and is not the level's own tiles.** `{ kind: 'treadle', id, x, y, w }`, a plate
  `w` tiles wide and a tile thick in the tile row `y`, which the level cuts open in its floor (a notch, the row under it solid: its `lint`
  says so). It is pressed by the player standing on it, or within two cells over it, and by what `ctx.stops` finds in the two rows of cells
  over it: a crate, ice, a lift, a pan, a raft, a gate; not a block (it stops water alone) and not the level's tiles or its own plate. `out`
  rises over 0.2 s while pressed (half at 0.12 s, where the plate goes down a cell, two pixels, and says `treadleDown`), holds 0.3 s after
  the last thing leaves it, and falls over 0.5 s (under a half the plate comes up, `treadleUp`): so a hop with the jet, half a second in
  the air, takes `out` only to 0.83, and a two-tile board wired from it (it passes a player at 0.875 or more) stops passing 0.37 s after
  the player steps off the plate's end, 31 pixels on at a walk of 85, and is shut at 0.82 s, 69 pixels on: a door that must shut before the
  player can cross a room from its plate wants that room to be longer than the nine tiles a walk covers in that time. A board, a tank or a pump is wired
  `from` it; it has no sensor and no source, and `work` puts it pressed. **A crate on a plate that has gone down is a cell under the floor
  beside it, so a crate shoved off it met a lip and stopped** (the player is let walk up a ledge of two cells, and a crate was not, and
  stood at the plate's end, 252.8 for a plate ending at 264, the plate down for good, in Node): an aground crate now steps up a lip
  one cell high, and on the GPU a shove carries it from 232 to 282.8 and the plate comes up. **A crate is left on a plate by a trough that drains
  only if something stops it there** (`tools/kinds/crate/liquid.mjs`, a trough 24 tiles across with a sill a tile high, a plate
  past the sill, a gate over a drain and a tank, on `tools/kinds/crate/trough.js`): the water floats it over the sill (10 of 10 starts) and
  carries it along the floor as it drains, to the wall at the end of the basin (x 265, 289 and 293 for a drain 1, 3 and 5 tiles past the
  plate's end, none on it) unless a grate wall (a wall the water goes through) stands within five cells of the plate's end (8 pixels past:
  the crate at 245 and pressing it; 16 pixels past: at 253, off): with a grate wall a tile past the plate's end it came to rest at
  237 in 10 of 10, the plate down and its board open, no water lost; the crate's `lint` says so. **A stream over a crate on a plate wants a
  mouth one tile wide:** from one the crate stayed in 905 frames of 60 seconds of the game, and from a mouth two tiles wide, with a drain 4 or
  6 tiles wide behind the grate wall, the trough flooded and floated it off in 2 of 2; the lint says that too. `ctx.stops(cx, cy)` is new: a rule asks what the player is stopped by that is
  neither the level's nor its own.
- **Level eight, Counterweight, is the first level of the scales** (`src/levels/eight.js`, its header says each finding with its numbers).
  **A door wired `from` a pair of scales is their needle:** it is as far open as the tilt, so a two-tile door passes a player at a tilt of 0.85
  (13.6 of 16 pixels; 0.8 is shut) and a level pair (0.5) leaves it shut, which is the whole of the lesson. **A pan lowered to its stop leaves
  the way past it a player wide:** beside a wall it left a one-tile slot, which `tools/reach.mjs` found as a door nobody reached, where the
  scales' own rule about a way under a pan is silent (it wants open floor on both sides). **A pan that leaks wants a plain `drain` under it,**
  not a pipe's mouth: the rule does not count a mouth as one. **A pan raised to the slab over its gap hides a block set in the gap:** the pan's
  box is sealed from below, so the block is not taken back there, and a room that wants the scales' answer to a block taken back has the gap
  where a player can reach it at every tilt (the hall's). **A ride is begun by water, so the rider is on the pan before it comes:** the block
  is set and the player walks to the pan (it rises 40 pixels a second, 22 tiles in 4.4 s, and the stream is 6 seconds from the block to the far
  pan); a stage that begins on a pan has its `from` on the rim. **A way on from a ledge up a hall must not cross the hall,** or it cuts it in
  two (the first drawing's chute did, down a pillar): it runs down rock beside the pans' columns to a room under the pits, which is why the ride is
  last. **A source's mouth over the far end of a run sends its splash the length of it:** a tank of water over the end of the yellow's tunnel turned
  the left pan green in three seconds with no block set; its mouth has a shaft of its own, and a rib hangs between the pans (the water's stream
  breaks over its pan's rim and crosses six tiles: 10 starts of 12 spoiled without the rib, none of 32 with it). A pan that keeps what it is given
  is turned green by the trickle that comes over a tunnel's weirs, 104 to 139 s after the valve: nothing a door weighs, and a vessel that wants a
  colour must not be left with it. `tools/reach.mjs`'s "one tank of fuel" is measured
  from the start under the first room's ceiling and is not the pack's, and a gem is reached by the magnet too (one 15 tiles up by a pack
  that climbs 16). **A pan raised to the roof is a box a player is sealed in** (a landing play sat in it, under its own block, one run
  in about thirty): the scales' lint now asks two tiles clear over a pan at its highest, and rooms two and three raise theirs to two and three tiles under the roof.
- **Level nine, Greenhouse, is the first level whose way is up** (`src/levels/nine.js`, 64 by 180: five rooms, each a low cave and the
  shaft of its vine, and a terrace in the sun with the exit; its header says each with its numbers). A climb is 28 tiles with nothing to
  stand on in it until its vine has grown (`need` 24, a tank 8 by 8 with a wall behind its stream, a run of 18 tiles at the most), and
  **a room is built so that nothing in it is a step**: a thing the player can stand on h tiles up leaves (28 - h) * 8 - 158.4 pixels,
  so nothing stands more than four tiles over a floor but rock, a room is nine rows tall, every tank is carved into the rock over it
  with a grate in its mouth, and anything that reaches from floor to ceiling is passed by a hatch two tiles tall at the floor. A weir
  behind a two-row door is three tiles out, or a body cannot hop it. **A leaf waits for a body in its way, and a player on leaf k holds
  k + 1 and k + 2 shut**: a play climbs a growing vine from two leaves under the top of what is grown (`climb` in
  `tools/plays/nine.mjs`), with the middle of the body seven pixels off the shaft's wall. **A wheel that wants green cannot tell a few
  drops of yellow from a stream** (a few turn all the water they meet green): the water of the fourth room is opened by the wheel that wants
  yellow, so with the block short nothing is green, where a water tank wired like the yellow's turned the wheel in 21 and 45 seconds of two
  starts. A hold of 180 seconds is `NINE_HOLD=180 NINE_HOLD_ONLY=1 node tools/play.mjs --gpu --level nine --from "<stage>"`.
- **Level ten, Confluence, goes down the left, across the foot and up the right** (`src/levels/ten.js`, 64 by 180 and built in 118 rows; its
  header says each finding with its numbers; a hold is `TEN_HOLD=180 TEN_HOLD_ONLY=1`). **The way down a room is a door in the floor where
  the player lands**, a `bars` box in a two-wide hole (bars come down from the top of their box, so shut they are a floor, and a player falls
  through only when they are 0.94 wound out): the first try put it in the pit's floor beyond the drain, and the pit's whole waterfall went down
  the chute and filled the next room's pan (so a hole in a floor takes whatever falls on it, and a room's door is where no water falls, with
  the run of its water away from it). **And the landing under a door in a floor is drained wall to wall:** the third room's lever is on the
  way back to its door, so a player going home throws it off again, the stream runs on over its drain and down the open door, and the west
  end of the foot, shut in by a hatch with no drain, held 1,274 particles two minutes on and floated the player over the hatch to the gap. **A pan under a gap fills the gap's player:** after `place` the body falls out of the gap into the pan,
  floats in its water and stops its leak, so the play leaves the gap sideways at a held height over the pan's rim (`setBlock`'s `out`), and a
  pan under a slab has `travel` 1 (at 2 a raised rim leaves 16 pixels, a body and two). **A vine fed through a pipe drinks 15 particles a
  second and not 48** (spout ten tiles off along the floor, a pipe passes what comes into its mouth), so its `need` is 14 and not 24, and a
  body standing at the mouth's side held it to 10 tiles in 65 seconds. **A pump turned by a well passes the well's fill, not its state**
  (`out` 0.41 with 1,100 of 2,500 green, 170 particles a second of a `rate` 400), the well's rim is a `bars` part for the rules' flood, and
  the wheel it pours over is wound 8 to 13 seconds on. **A fountain in half the width needs a pillar the whole way up its side**: walked into
  a one-tile wall or an eight-tile one the column took no player to its head in 8 tries of 8 (it throws them over the top of the wall), with
  a 27-tile pillar 4 of 8 stood on the ledge in 5 seconds, and placed on the nozzle it held 30 tiles to within 3 in 4 of 4. Nothing on the
  right hangs on a thing the left can undo: the pump's well keeps its green when the foot's block is taken back, the fountain is wired from
  a door a wound wheel holds open, the third room's door from a vine, which never shrinks, and the sixth room's tanks from a valve.
  **The magnet draws a gem through a false wall that covers only the way in:** the golden gem, level with its hatch and three tiles in, came
  out through the rock to a player on the vine's leaf beside it, the wall not found. Its chamber is now a shaft with the way in under its
  roof and the gem at its foot (57 pixels from a body in the hatch, where the magnet reaches 44), and the gem's `lint` refuses the first drawing.
- **Level eleven, Glacier, is the first level of ice** (`src/levels/eleven.js`, 64 by 180, five rooms down; its header says each finding with
  its numbers; a hold is `GLACIER_HOLD=180 GLACIER_ONLY=n`). **A store the player burns must melt whole:** one laid wall to wall in a rock bowl
  with a hole four tiles wide melted through it left two thirds of itself standing (strips held by rock at one end are not slivers) and a hole's worth of water, which crosses a
  flat tunnel only as a surge (a block set first filled the bucket in 5 s; set 30 s after the burn, nothing in 60 s, since the rain that comes
  back lies as a film on the ice's top). **A column four tiles wide with air a tile each side (a bowl of six) is all slivers once holed** and
  goes in about a second, and its rain falls straight down its shaft: a block set late sends the water in 4.5 to 4.9 s. **A weir wants more water
  than a finite store has** (two three-tile weirs pile 768 particles before anything passes; a store of 1,152 sent nothing late), so the
  tunnel has none and holds with the block short (fill 0.10 in 190 s). **A plug is cut from a floor or a shelf, never from a hover:** walking
  into one with the ember and the jet feathered takes 6.1 s, more than a tank's hover (a corridor twelve tiles over a floor has a shelf at its
  mouth and a pillar to refill on). **A pit more than a tank under the room it was entered by is one way** unless it has steps, and a player's
  own jet melts ice they hover over (a flight to a store's top burnt it through): a play lands beside a store and walks onto it. **Ice with
  a dye frozen in it is drawn in the dye** (`tinted` in `src/pictures/ice.js`: it was blue), and a wheel that wants green is fed by yellow
  that falls from a lip two tiles past a wall, over its zone, or the rules' flood sees it come to nothing. **Where a slab's pan rests is set in the level's first steps:** until the liquid's first readings come the other pan reads empty and the slab's sinks at the scales' speed, then holds, since a pan with that much in it is lifted only in strides; readings 2 to 48 steps late left the tilt at 0.29 to 0.46 in Node (the play alone 0.42, the stuck hunt 0.37 and 0.32), the door shut at each, so a check, or a room, that wants a pair level at the start is fragile. **A slab in a pan weighs where the
  pan is:** with the pool of the other pan within a tenth of it the door stands at 0.46 to 0.48, and burnt, the slab's water leaks and the door
  is open (0.9) in 6.7 to 8.8 s; `back: null` on it, or its water falls back as rain into the pan and weighs again. A gem beyond the exit's box is
  not taken: touching it ends the game.
- **Level twelve, Tidewater, is a climb by locks** (`src/levels/twelve.js`, 64 by 180; its header says each finding with its numbers). **A lock is a
  shaft four tiles wide that the player floats up, and its water need only stand 15 tiles, not 28:** a held burn from the surface climbs the other 19.8, so a
  lock of 2,480 particles (a float's box 21 tiles tall, `high` 0.9, a tank 9 by 10 inside) does what 5,200 would, and each lock has a tank of its own (15,288
  particles in all). **The float stops a pumped pipe, not the tank:** the tank is wired from a valve and pours into the pipe's mouth in the floor, the pipe is
  pumped by the float (`pump: 'float1'`) and lays at the lock's foot; a reading of 0.92 stood at 15.2 tiles, filled in 6 to 8 s. The pipe's lint says water
  laid over its own spout has nowhere to go: **a one-tile `DRAINPIT` in the shaft's far wall, over the float's line, is an overflow the water never reaches**
  and silences it (the kit is not changed). **A lock leaks through a gap in its floor, two tiles square over a pit and a drain, and the drain returns the
  water to the tank:** a loop at the pump's rate holds the lock at 0.06 of its box until a block is set from inside the gap, which then fills in 8 to 12 s; a
  body that brushes the block takes it back, so the play hovers over it in the shaft until the water is up, and **the spout throws `down`, not across the
  gap** (a stream across it held the player up at the floor). **A tide is a lock whose floor is two tiles of `bars` wired from a float that calls `'drain'`,
  over a drain whose grate is right under the bars:** a pit under it shuts a player in; the tank's pipe has `rate: 300`, since unlimited it fills faster than
  the door empties. Its period was 10.6 s (10.1 to 11.1 over ten turns, open 1.8 s) in a shaft four wide and 21 tall; a basin 6 by 6 under a mouth of two,
  whose floor is a door over a pipe's mouth, turned every 4.1 to 4.8 s, and each high water dumps about 1,000 particles at the last lock's foot. **The proof
  takes a player to be in the water with the lowest bed whose columns they are over,** and a `pit` has no bed: the last lock is a float that drives nothing
  (`pit` now lints a float lower down in its columns). **A falling tide drags a body to the floor, past a lever there:** the lever at the shaft's foot may be
  thrown by a descent, so a play checks its state first. A float's box is the proof's water to its top and the real water stands a third lower: the margin
  is the burn. **A tank whose lid is a terrace's floor hangs by struts that go up through the sky:** the terrace is a row higher than a sixth climb would put
  it, so the last tank has rock over it. Its fourth room asks nothing (the plan's "two locks, one water" went with the one body of water): accepted as built by the user, 2026-11-27.
  **Measured again on 2026-11-22, when its play was mended:** the tide's low water reads 0.18 to 0.20 of the float's box for two seconds after the
  floor shuts, and still stands four tiles deep, so a body afloat in it is over the door and over the lever: the lever is come to along the floor from
  the door, or by a dive. The lever's box is the shaft's left two tiles and the door's lintel is over the tile to its right, 16 pixels apart for a body
  of 10. A body crossing the tide's floor while it is open falls into it. **A tide's splash runs along the floor, and a hole in that floor keeps it:**
  the top of the fourth lock's shaft is a hole in the fifth room's floor, seventeen tiles east of the pipe's mouth, and what each tide threw over the
  floor ran to it as a film and fell into a lock that is full and gives nothing back. Every particle of the room's tank placed, the room alone
  (2026-11-22): 540 to 1,000 of its 4,056 were down that shaft after the 30 to 120 seconds a play leaves the room running with no block, 1,700 after
  five minutes and 1,900 after eight, and the last lock, its block set then, stood at 0.46 to 0.55 of its box, from which a float and one held burn fall 3
  to 12 pixels short of the terrace: a dead end, 2 starts of 2 after eight minutes and twelve. This, with what the basin keeps, was the lock that "stood
  where its tank ran out" at 0.74 to 1.08. **The floor has two drains in that run,** grates the player walks over, three tiles a tile past the mouth and
  two by the shaft, which give the film back to the tank: 0 to 39 particles lost in two minutes, 70 in five and 153 in twelve, and the lock at 1.04 to 1.09
  whenever the block is set (16 starts; 1.06 to 1.20 at the end of forty plays). One drain by the mouth lets a splash over it (4 to 236 lost). A tank a third bigger and no drain lost more
  the longer it ran (1,070 to 2,048 in two minutes, the lock at 0.88 to 1.09), and a lower line on the basin's float (0.5) made more tides and more
  splash (the lock at 0.45 to 0.82): neither is a mend. **The last lock rises to its overflow and not to a line:** nothing pumps it, so it takes the
  tank a basin at a time until it runs out of the `DRAINPIT` eighteen tiles up its far wall (it reads 1.2 at the most and settles at 1.04 to 1.09, the
  excess back in the tank: that overflow is thereby measured), and the tide stops when the basin can no longer be brought to its own line, with what the basin
  then holds left in it (0.61 to 0.90 of its box in 16 starts; 0.07 to 0.22 in four plays of forty,
  whose last tide left little behind). **Counted again on 2026-11-27:** room two's tank put 22, 177 and 553 particles into the first lock's shaft at two, five and twelve
  minutes (17 tiles from where its stream lands, no drain between), rooms three and four none (0 of 2,808 in twelve minutes); the three floors now have the fifth
  room's two drains (three tiles a tile past the pipe's mouth, two a tile short of the hole), and room two puts 0, 0 and 2. The fifth room, no block, loses 67, 162, 324
  and 535 of its 4,056 at five, fifteen, thirty and sixty minutes, and with a block set at sixty minutes the last lock still came to 0.90 to 0.91 of its box in 6 s and
  the player to the terrace (3 of 3). `lintLevel` says it now: a tank's stream landing within a run of a hole in a floor four tiles deep or more, no drain between, which keeps
  what falls down it. So **a room's water is counted, every particle placed, after it has run for minutes with one thing short,** and
  not only held to "nothing opened": the hold said the lock stayed low and could not say the tank was emptying into the room below.
- **Level thirteen, Ballast, is the first level of the treadle and the crate** (`src/levels/thirteen.js`, 64 by 180: a terrace in the sun and five rooms down
  a spine of closets at the east, each from the second with a strip at the west; its header says each finding with its numbers; a hold is `THIRTEEN_HOLD=180
  THIRTEEN_ONLY=1`). **A plate's `work` presses it once and it lets go within a second of the search's steps,** so a stage past a door a plate holds begins
  `from` the player landed beyond it (and an `aside` stage in such a room comes before the door is opened, a stage of its own, since the stuck hunt sets the
  player down on the floor trapdoor the play has opened and they fall), and such a door is nine tiles from the plate's end or more (`treadle`'s lint says so:
  a board stopped passing a walker 32 pixels on and was shut 70 pixels on). **A crate shut in with the player is a lock:** a strip whose only way out is a
  hatch at the floor is shut by a crate shoved flush against it (a body on the crate's lid is a tile too high for a hatch two tiles tall), so the wall has a
  doorway of plain air three tiles tall higher up as well, and a player at the low hatch on the closet side shoves the crate back; the plate a crate is wanted
  on is flush against a wall at one end, where it stays for good. **A block in a drain's gap does not make a trough flood:** the water is a fixed inventory (a
  lost particle is back in its tank in one to three seconds) and a whole tank comes down in a rush, which floated the crate over the sill with the gap open
  (3.5 tiles deep open and 4.0 shut from a tank twelve by eight; 1.5 and 1.9 from twelve by four with a mouth one wide; a two-wide gap swallowed about sixty a
  second). What worked is six's and eight's way: the gap is in a slab over the drain, the stream falls through it and is lost, and the block sends it along a
  tunnel to a hole over the trough (nothing in the trough with the gap open for 180 s; 2.2 tiles deep with the block set; the crate over the sill in 11 s and
  left on the plate when the block was taken back, 10 starts in 10). A mouth two tiles wide over the shaft leaked 300 to 550 particles into the trough with
  the gap open (the stream backs up over the drain and comes through its grate) and one start in nine left the crate afloat on the sill for ninety seconds:
  the mouth is one tile wide. A tank must hold what the shaft and the pools between the weirs keep (700 particles were all kept there; 2,000 gave the trough
  700, 3,000 gave it 2.2 tiles). **The rules' flood sees no board** (a `bars` is no tile): a floor hole a board shuts is listed in the block's `plan` as a
  group of its own, which the flood takes as shut and which no player reaches. **A tank pours whole at a touch, and a few drops of one dye turn all of the
  other they meet,** so a plate that opens a tank is on no walk (the player's, in the fourth room, is in the top of a platform two tiles up), and the dyes
  meet at the end of a shelf and not in a pool, which kept the green (one pass over the plate wound the wheel for good). **A flight is a leg of a tank:** a
  climb, a crossing and a hover is more than one, and each leg ends on a perch, hovered over and then landed on; and a stream's column is not hovered in from
  a floor fourteen rows under it: the block is set from the top of the grate wall, beside the column.
- **Level fourteen, Hoist, is five rides** (`src/levels/fourteen.js`, 64 by 180, floors at rows 172, 144, 110, 88 and 58 and the terrace at 36; its header
  says each finding with its numbers; a hold is `HOIST_HOLD=180 HOIST_HOLD_ONLY=1`). **A throw is 170 to 250 particles, whatever the bucket** (an 8 by 6 and a
  10 by 9 put the same into a catch), so what a tipper lifts it lifts a step at a time: a well read from its first hundred particles and kept deep and narrow
  rises a lift 2 to 2.5 tiles a throw, and a pan the far side of four tiles takes 240 a throw. **A leak does not hold a throw** (a grate in a well's floor
  lets 170 a second through, and water spread thin dries), so nothing sinks again, and a ride that is not undone must not leave a player below it: the hall of
  the last room is a cave whose only opening is the pan's column, and a player who is off the pan when it rises falls into the pit under the column (28 rows,
  one tank lifts 7), which has a corridor out of its foot and a lift (`lift5`, wired from the fountain's door) up the terrace to its top, taken in ten starts
  of ten from the hall's ledge and from the pit's floor (`node tools/hoist-trap.mjs`, and the play's last beat, `the pit's way up`; the stage has a `from` on
  the ledge, and `valve4` among its `worked`, since a goal in the rooms below cannot be gone back for from the terrace). Three sprouts, one in the first
  room's well, one in the raft room's gap pit and one on the tipper's ledge, each stands where water runs in the ordinary course, and the play ends with every
  one in flower. The tipper's `lint` wants a drain on the path of its throw, which a closed well has none of: the throws land on a tray that is the mouth of a
  pipe whose spout is in the well, with a drain at its brim. **A lift's travel is the shaft's** (the proof works a well full and a lift to all of its travel),
  and a well that stops short carries the rider part way, which is enough when a burn takes them the rest. **A raft's stream in flight lifts it:** a pipe with
  a `rate` of 160 (700 and more in flight lifted it 10 to 12 tiles with no block) holds it at a step (3.4 tiles in a shaft eight wide, 1.4 in four), and a
  late player does not catch a raft that is a burn's reach up, so the gap and the deck are at the hatch and the block is set first. **A raft that is up stays
  up, so the water must stand deep:** in a shaft eight wide it stood 10 tiles under a deck at the top and a fallen player was out of a burn's reach (the stuck
  hunt, five of five); four wide with a tank 12 by 10 it stands 29 tiles deep, and the hunt, which still reports the cave outside the shaft (a walk, a hatch,
  a float with the jet left alone and a burn, in that order, are beyond its random flights), is answered by a recovery flown by hand (4 starts of 5). A raft's
  tank must lay more than it reads full at (`T.raftFull` and a twentieth): its `lint`. **A fountain's spray falls into a pan's open bowl and sinks it** (490
  to 600 particles in five seconds): a pan beside a fountain's head has a wall that holds water between them (glass, with a hatch two tiles tall for the
  player; a grate in the wall's line passed the water on and a hatch at the nozzle's side was walked through by the rider), and the player's own weight sinks
  the near pan 2.4 tiles at a `need` of 450. **A level's sections paint in the order written, and a later `cut` wipes an earlier fill:** the shell of the top
  is cut first.
- **Level fifteen, Junction, is the first wide level since five and a hub** (`src/levels/fifteen.js`, 180 by 64: a pump hall in the middle, a gallery over it with the exit behind three
  doors in a row, three wings that may be done in any order; its header says each finding with its numbers; a hold is `FIFTEEN_HOLD=180 FIFTEEN_HOLD_ONLY=n`, begun alone with `--from`).
  **Any order is proved by stages that work one wing alone** (`the cold wing` with the hall's lift, `the weighing wing`, `the cistern`, each with the other wings' rooms in its `not`), then
  pairs and all three, and a stage past a plate's door begins `from` its landing; the plays' beats take the wings in one order and `tools/beats.js` loads one script a level by its id,
  so a second play taking them in reverse was not built (`tools/play.mjs` and `tools/wander.mjs` take no `--play`): the reverse is the proof's alone. **A lift rises to a player over its hole,
  so there is no stepping into it to go down:** a player steps out over its edge and, once under the floor, steers back out of its column (the play's drive); and a hole in a floor that
  opens on a room a dry player cannot climb out of (a lock's top) is a trap to the proof, which cannot fill it, so the cistern has a stair shaft with a shelf half way and its lock is a
  second way out. **A wall of rock is the way to keep two dyes apart in a pit a player flies about in** (a hatch two tiles tall at its foot for them), and **a stream that falls past a tunnel's mouth sprays into it** (three particles a second
  into a mouth four tiles tall, the gap open): they cover the tunnel's floor one deep (about 100, in 35 s), a sill at the mouth keeps them in and not out, and what comes after spills down the
  hole in spurts. A wheel that wants a mixed colour is turned by the water's whole fall times the share of its zone that is green, so a spurt of thirty winds it a sixth of a need of 200:
  the wheel read 0 to 0.67 thirty seconds on, and wound itself in two and a half to nine minutes. **The mouth is a slot one tile tall at the slab's top, under a lintel at the mouth itself,
  with no sill** (nothing through the wheel in ten minutes with no block, and twice the flow with one, the shaft standing one row and not two); a lintel over a sill, a longer slot and a
  lintel a tile further in were each worse (the header has the four counts). A slot that low is shut by a block set a row over the gap, so **the shaft is grated at both ends**, in the bowl's
  floor and over the gap: a body that flies up into the gap is stopped where the block belongs, and the burnt store sets the player down in its bowl. The wheel needs 450 again, wound 12 to
  15 s after the block. A drain under the hole, as before; a weir three tiles tall made the old mouth worse, since a finite store's pile overflows it. **A ledge a raft alone is to reach is 21 tiles or more over every place a body can stand, and its lever is clear of a held burn's head**: the lever
  was touched from the floor by the head until the ledge was 22 tiles up and the lever's box on it. **A deck at rest is flush with the floor and two tiles wide in a chimney four wide**
  (the proof floats up beside it), a tide fills the chimney in about five seconds and the player comes up by its water; a chimney walked through by its hatches is full of water by the time
  the player is back, so the way west from its ledge is over its open top in the two rows under the gallery's floor. **A held burn climbs 146 pixels to a corridor 18 tiles up and has 14
  left**: a plinth of three tiles under the shaft, and the pilot's hover to a point 138 pixels up never arrives (a drive with the jet held does). **The gate of a pair of scales is a
  two-tile doorway:** a level pair (0.5) left a door five tiles tall half open. **A second secret** is four plain gems in a room over the weighing closet (`secret2`, a shaft up from its ceiling; stage 'the hidden room', aside); the plan's vine from the cistern's overflow and a route for the quick are not built (accepted by the user, 2026-11-27). A play leaves a shaft's top over the room's floor before the tank is out, or falls back down it. Medals 305, 460, 610 (ten speed-4 runs won in 317.0 to 321.9 s). **The cold wing's creep, found and accepted on 2026-11-24, was mended on 2026-12-01** (the mouth, the grates and the need, above; the user asked why the wheel "doesn't get enough yellow water", and what was found was the other way about): with the block short the play's hold reads the wheel at 0.000 at 180 s and at 600 s, the player in the pit, and a count of an hour with nobody there read 0.08 of the need (the header has every figure).
- **Level sixteen, Reservoir, is the second wide level since five (fifteen the first), and its water is a chain of causes and not one body** (`src/levels/sixteen.js`, 180 by 64, the low floor
  at row 52, the mid at 30 and the terrace at 10; its header says each finding with its numbers; a hold is `SIXTEEN_HOLD=180 SIXTEEN_HOLD_ONLY=1`, and a play begun at the
  second room can be held from there). **Carried water leaves a quarter of itself behind as film on flat floor, and a pipe leaves none:** 5,082 particles let through a gate two
  tiles wide at the foot of a basin 37 wide and on along 30 tiles of flat floor to a pit put 3,675 in the pit at 63 s, 767 still lying in the basin and 439 on the floor and
  creeping on at a particle a second (a crate on the floor was floated to the pit on the stream, so what water does for a crate it does at that distance). So a room that wants
  all of what the one before it held is fed by a pipe or by a run of a dozen tiles (the sluice's shaft to its wheel's pit, 14 tiles: 3,000 to 2,850 in ten seconds), and the
  fourth room's water onward has tanks of its own: the plan's fallback when the carry loses more than a tenth, accepted as built on 2026-11-27 (`plans/finale.md`). **A drain on the
  route is a loop, not a loss, and a hole in a floor with none under it is a leak:** every drain gives its water back to its own tank, so the pit, the hall, the vine's foot
  and the gap's pit all return the great tank's water to its mouth at the far west; but the hall's floor door lets the hall's overflow down a chute once the scales have
  opened it, and with no drain where it landed 2,186 particles stood in the dye room at five minutes and the tank was left with 143, and the fountain's spray crept out of its room
  under a door (271 in the dye room at five minutes): the count of every room's water by source after five minutes (`censusAt()` and `sourceOf`, in the beat's kept start with one
  thing short) is what showed both, and a level that carries water counts it. **A raft rises from its vessel's first particles** (as level fourteen has it): its tank pours into a
  pipe with `rate: 160` and the pipe lays at the shaft's top, 14 s to the top, and the valve is on the player's way in and a flight over the deck that touches it starts the raft
  early (the shaft's gem is taken on the ride). **A vine's run is 12 tiles or more past its last weir** (at 9 the stream at the foot held the climber on the floor with the jet burning). **A stream that runs past a gap takes only part of it, and one that falls onto it takes all,** so a second gap in series is under a hole the stream drops through at once, with a wall at the hole's far side (a hole two tiles east of the shaft's opening was jumped: the vine grew four leaves in ten seconds with the second block missing), and **a weir a tile high a few tiles out stops what trickles past a gap** (0.07 to 0.17 of a tile of vine in 180 s, a wheel at 0.05 in 60 s, before it; 0 to 0.18 and 0.02 after). Blocks in series are set the downstream one first, dry, from a chute into the lower cave: a block set under a falling stream is the hard one. **A pan is a roof over the way up under it, and a pan fed by a pipe overflows:** a slab in a pan is come to from between the pans, up and over, and the floor under
  both is drain. **A pan four wide and three deep holds about 365 and a slab of its size weighs 320 or 288, by the rows of it inside the pan where one stride left the pan:** the pipe-filled right pan against the slab stands the needle at 0.54 to 0.60 (59 rests, 2026-11-29; the door is a floor until 0.94), shut for
  180 s, and the burn takes it to 1.00 and the door open 7.7 to 8.1 s on. **A valve on the way is touched by every walk,** so one to be left alone for a hold is on the wall four
  tiles up. **A fountain wired from a wheel stays on and one wired from a float runs while it drains** (1.4 s of 4.8): the tide dumps onto a wheel and the wheel runs the fountain. **A secret gated on water must be measured with the water:** the golden gem's door is a `bars` wired from a float that calls 'fill' on the sluice's pit, meant to be shut while the pit is full, but the pipe empties the pit as fast as the sluice fills it: read every step for forty seconds after the sluice let go (2026-11-24, two starts on the GPU), the pit stood at 0.19 and 0.20 of its box at the most, the float's line is 0.5, and the door never shut. So the gem is not gated in play, and the door is a door that stays open (accepted as built by the user, 2026-11-27). The proof, whose basins are dry, finds it open either way. A nook meant for a pan's ride cannot be gated by a pan that travels two tiles, since a burn from the floor reaches any hatch in a hall that tall.
- **Level seventeen, Sluice, is the last level: five rooms up, and the way down ridden** (`src/levels/seventeen.js`, 64 by 180; its header says each finding with its numbers; a hold is `SEVENTEEN_HOLD=180 SEVENTEEN_HOLD_ONLY=1`,
  begun alone with `--from`). **Two columns, which is not the old plan's serpentine, and the user accepted it (2026-11-28):** a TOWER of five sections in the west twenty tiles (a tank over a shelf A that runs west to a hole, a shelf B under it that
  runs east to a pocket whose floor is a gate of `bars`, six wide, wired from the great valve) and the CAVES in the east forty, one on each section's floor, rows 165, 137, 109, 81 and 53, the terrace at 25: a room's cave is nine rows tall and a shelf
  seven, so they do not fit one over the other in thirty rows, and a block set in a gap in the channel is taken back by the rider who passes over it. Five rooms (a gap and a block and a vine; a crate, a plate, a board and a lock; a plug of ice, a well and a
  lift; two dyes, a wheel that wants green and a fountain; scales whose needle opens a tank, and a vine to the terrace), 13 gems (one golden behind a false wall in the tower), three sprouts, the keel on the terrace; 12 sources of 16, 18 sensors of 32,
  19,518 of 20,000 laid. **The user's words, 2026-11-28:** "It's great, and I really want it to work well. I don't think the player needs to be taken to the bottom by the water alone. They can walk if the water isn't pushing them if necessary." and "Finish it now."
  **The ride is a figure and the bar is the walking rule.** Thrown, the great valve opens the great tank on the terrace and the six gates; the rider (the keel carries a body that holds nothing) falls down the tower. Twenty starts on the GPU with nothing held:
  19 reached the foot, 83.4 / 122.0 / 147.4 s (least / median / most), the one that did not stopped at the sill of the hatch from the first cave (tile 23, 159), where the stream held it (`tmp/l17-ride-free20.txt`); the walking rule (tools/plays/walking.js, said in
  its header and in tools/ride.mjs's) took 20 of 20 to the foot in 64.4 / 86.9 / 139.8 s, walking 0.0 / 0.1 / 16.1 s (least / median / most), no start more than twice. **Two stops of the rule were found by it and mended:** at the hatch's sill a rider holding only left stood
  117 s (start 11 of the second twenty), and one holding the jet into the lintel stood there too (2 of 20 in the first), so the jet is held only under the sill and pulsed once it has stood ten seconds, and afloat in a shelf B it dives. Set down in the hatch, 4 of 4 walked out
  (11.7 to 70.2 s); set down in the third cave it walked to the plug of ice at the tunnel's mouth and stood there (the rule is the tower's, and a cave has its own mechanisms). **The proof:** a stage `from` each cave and from the terrace with the great valve thrown (`put`),
  and from the vine's foot and the open great tank (full and emptied). **The flood of the rules cannot see a gate:** each gate's three blocks are in the block's `plan`, so that it sees them shut (a room's stream then goes on to its cave), and the foot's wheel has a tank of its own.
  **A fountain's spray that runs along the floor falls down any hole it meets:** the spray of the fourth room's fountain ran west over the rock to the lift's shaft and down into the third cave and its lock, which kept it (1,065 of its particles lay in the lock at three minutes,
  the column in its box fell from 265 to 91, and a player who came late was not carried: four plays failed there, two whole plays at speed 4, one at speed 1 and one from the kept state at speed 1, where the rest held); a drain over the rock between the shafts (tile 50) holds the column at 223 to 281 for three minutes and does not close it: the spray splashes over one tile of drain, and counted to an hour from "the fountain on"
  the lock held 588, 750, 855, 938, 979 and 1,014 of the fountain's particles at each ten minutes (the lock is full and gives its own water back at its overflow in exchange), and a player walked into the column was carried to the ledge 3 tries of 3 at the start, 1 of 3 at ten minutes
  and 0 of 3 at thirty and at sixty, the ledge out of a dry burn's reach by design: a dead end for whoever came late or came back. **A hole a fountain's spray can reach is roofed with hatch:** the top of the lift's shaft in the fourth cave's floor is a row of hatch, which passes the rider and holds water,
  and counted again 13 to 52 of the fountain's particles lay under that floor at every mark to an hour, the column's box held 422 to 445 and 12 tries of 12 were carried to the ledge in 2.9 to 4.3 s (the merger's, 2026-11-28; past an hour is not counted; the stuck hunt was not run again after it, the proof, the play and the landing run were). **A wait that runs out is checked in the play** (every flight, walk and drive counts, and each beat ends by failing if any ran out): room five's flight over the pans ran out of time and the beat passed;
  it walks under the pans now. **The order of two valves is not the player's where one stands on the landing:** valve4 and valve5 are opened on arrival; room four with its water valve open and the yellow shut keeps its wheel under its bar for 180 seconds, and room five with its
  stream valve open and the pan valve shut its vine's tank shut and the vine a shoot, 180 seconds each, as do rooms one to three with one thing short. With all three blocks spent on the floor, one in the air, room one is worked all the same (a press with none in hand brings the oldest).
  **The tower has a picture in each shelf** (`show: 'tower'` in `src/pictures/mural.js`: a stream down a channel, the figure carried, an arrow down, the arrow up crossed out) since the user burnt up at gate five from shelf A of the fourth section four times in a tower with none; whether it
  reads as "this is the way down" is a person's to say. **What the watch report says of it:** "the first vine grown: passed over" is the vine's `out` (its growth over its height) read at 0.98 of full by `tools/wander/ask.js` and the report, which a player who climbs on from the
  top leaf before the last tile has grown never reaches; left, since any mend takes the vine out of the stage's `worked`, and accepted by the user, 2026-11-29 ("I'll accept the two faults."). And **the watch picture of a tall level was drawn 180 by 64 for every tall level** (`tools/watch/picture.js` took its size from `grid.js`): mended, 2026-11-30, in `plans/harden.md` part 2 (the picture is the size of its level, found by the level's id).
  The play: 56 checks, won in 684.6 to 726.4 s of the game at speed 4 (three) and 686.7 s at real speed, every landing with 0.2 of the tank or more (the lock's recess 0.23 to 0.30, its top 0.62, the fountain's 0.47). Medals 670, 1000 and 1350: the play's clock, and no person's.
- **A level may be scored, and its spilled water lost.** A built level may say `score: { part: '<id>', medals: [{ name, score }] }` (medals best first, shares 0 to 1) and
  `spilled: 'lost'` (`plans/bonus.md`; only Cascade says either). **The page alone reads them** (`tools/rules.mjs` holds that the game, the parts and the proof never do, and `lintLevel`
  refuses a malformed one by name): for `spilled: 'lost'` `src/main.js` hands the liquid no table of inlets, as `?noreturn` does for the whole page, so water that reaches a drain or dries
  is gone and a tank is one tankful; the score is that part's `out` clamped 0 to 1, shown in play as `WATER 62%` among the readouts, kept in the run at the exit and in the save
  (the higher wins, a tie the quicker), and the cleared panel shows the share, its medal by share and the clock small. A scored level says `medals: []`, since its clock ranks nothing.
  **What a new scored level owes:** a part whose `out` is the share (a `pit` reads what its box holds of what the box holds at rest, so its box is sized to what a clean pour brings, counted),
  an `exit` (a run still ends only there), and a play that sees the water lost: nothing waiting to come back and the tank not filled again. A thing that counts water in such a level is
  right with a flow that ends. Not built: a clock or any other end, a score in a recording or the watch report, and more than one scored part. The font has a `%` for it.
- **Cascade is the first bonus level, and was built in a quarter of an hour** (`src/levels/cascade.js`, 64 by 180, `assumes: ['twin']`; its header says each count, and `plans/bonus.md`'s foot
  the clock of each step: thirteen minutes from the first tile to a counted, played level, beside 68 minutes to four hours for levels two to five, and 45 minutes for the builder's section and
  score). A tank on a terrace, three gutters down a zig-zag (a shaft onto a slab with a gap over a drain, a short tunnel to the next shaft), a funnel of stepped metal over a glass jar whose
  lower eight rows are the `pit` that is the score, the valve that opens the tank at the foot with the exit, three blocks. **What made it quick, each a lesson of the hardening:** the level's
  boxes (`rooms`) were written before its first pour, so that pour was a count of every particle and not a look (3,430 of 3,744 in the vessel, the rest film in the tank and the tunnels);
  each thing short was poured at once (any one gap open: the vessel 0.000); the vessel was sized from the count; and the play was run from a lab page (`openLab` with the level's own file)
  before the level was in the page's registry. No shape had to be tried twice: every piece is one an earlier level had measured (the gutter of six and eleven, a pit, a hatch). **The
  player's way down is the water's own shafts:** a hatch at each room's floor lets into the shaft beside it, which drops a body through the next gap into the next room, so each gap is
  plugged dry from the floor under it and nothing is climbed. **A jar and funnel seventeen tiles tall are cleared by a held burn with ten pixels to spare,** so the valve and the exit are
  both west of them and only the golden gem is east. With three gaps and three blocks the score is all or nothing unless a block is set late, which the user chose for a first try. **A gap left unplugged can be gone back to**
  (2026-12-02; `tools/novice.mjs` found that it could not, from 92, 70 and 47 of 241 resting places, and the user said it was so): the third room's floor has a hole down to the
  hall, with a ledge in it and one in the hall under it, and a stair of six ledges twelve rows apart goes up the rock west of the rooms from the third room's door to the
  first's; the second room is come to again from the first by the way down, which takes back each block it passes, to be set again from the room under it. Each door to the
  stairs has a sill a tile high: drawn level with the floor, a player who dropped into the first room and walked west went down the stairs and the hole and off the hall's ledge
  onto the exit, ten seconds from the start (the tool again, of the mend itself). None of it is on the water's way.
- **Downpour is the second bonus level, and a block in open air throws a stream, it does not turn it** (`src/levels/downpour.js`, 64 by 180, `assumes: ['twin']`, scored and its
  water lost as Cascade's is; `plans/downpour.md` says how it came to be built twice, and that the level in the game is the control arm's: the user, 2026-12-01, "Replace it with
  the control version instead."). A tank on a terrace pours through a mouth six tiles wide into an open cavern, a wall of rock flush against the fall's east side; a roof of three
  blocks set side by side in the air ten rows under the mouth, dry, sends the water off its west end as one jet, which crosses the cavern to the far wall and falls into a funnel
  and a glass jar that stand against that wall, sixty rows down; the floor east of the jar is drain, and the valve and the exit are on it. **The player is shown it, in pictures**
  (the user, the same day: "the player has no idea where the water will fall the first time they play the level which feels a bit unfair", and chose pictures on the wall): the
  hole in the terrace lets into a gallery, a room in the rock east of the fall, and on its wall are the block's picture and a new one, `show: 'roof'` in
  `src/pictures/mural.js` (a mouth by a wall, the fall lost through the floor, a figure setting a plank, three planks, and the fall run off them into a jar); the valve's is at
  the foot. **The blocks are set from a stable place** (the user, the same day: "No one will be able to set three planks without falling. The player needs to be able to set
  them from flying up from a stable place."): the gallery's door is a way through the wall three tiles tall, right under the east block's place, and from its sill a walkway of
  grate runs out under all three places, three rows under the blocks' row, so a body on it is dry under a whole roof, ten pixels clear under the blocks, and each block is a hop
  straight up from under it and a drop back (a second and a twenty-fifth of a tank in the play). The walkway came second: from the sill alone the west block was 47 pixels out and
  back under a lintel, which `tools/novice.mjs` put at 7 hops of 10 and the user called the hardest; with the walkway all three are 10 of 10, and the referee's pours are what they
  were (grate lets the water through). A stair of ledges in the rock (four, fourteen rows apart) goes from the foot back up to the gallery, so a fall is not a restart and the
  blocks already set are kept; its hole is on the far side of the room from the door. **The valve and the exit are on a dais a tile high:** a player who drops into the gallery
  holding right is carried over the stairs' hole and down them (a curb before the hole did nothing: they arrive in the air), and at the foot a walk west met the valve with no
  block set; a walk stops at the dais's edge (a body walks up two cells and no more), and the tank is opened and the level left by a hop up onto it. The dais is clear of where a
  player lands who walks off the walkway's end (drawn under it at first, the play landed on its edge). **What the liquid showed:** a block in open air under a long fall is a spray, not a split (one block 40 rows up a 120-row fall put 0.18 to 0.49 of a jar thirty
  tiles off, and counted, a flat block sprays from wall to wall, 40 tiles, and a stair of blocks lands a spread 30 tiles wide at 280 pixels a second: the throw's range is the
  fall above the block, not the stair's length). What makes it land is rock: a wall flush beside the fall sends all of it one way (the same block 0.49 without and 1.00 with), a
  jar is put where the jet meets a wall (a funnel a few tiles out from it took 0.25 of a clean pour, against it 0.96 to 1.00), and where a jet is caught in the open a backstop
  ten rows over the jet's own height takes all of it (0.80 with one at its height). A stream hugs the wall it falls beside, and a block a width off it catches nothing. **The
  roof is the score:** three blocks 1.00, the west two 0.52 (the referee, three pours 0.515 to 0.525), the east two 0.83 to 0.91, the outer pair 0.11, one 0.02 to 0.09, none 0.000.
  A new level of blocks in the air is drawn round a wall, has somewhere dry to stand a hop from every place a block goes, and shows on its wall what its first-time player
  cannot see from where they stand.
- **A level is asked what a first-time player would find** (`tools/novice.mjs`, `tools/novice/`, `plans/novice.md`; the user, 2026-12-01: "I want to get as close to a working
  playable level as possible before I test it, so the focus should be on automated checks that discover what a real player might find"). The plays' pilot knows the level, changes
  its controls every step and never slips, and the proof asks only whether a level can be finished; this asks four things of the level alone. **Hands:** a hop is flown by a pilot
  that changes its mind every 12 steps (`HUMAN` in `tools/novice/human.js`: a hold of the jet is 12 steps at the tenth part of the 421 in `recordings/`, a press of `place` 4), each
  change a few steps early or late, and it has pressed at a place if the body stays in its cell four steps on end; a resting place is a *stand* for a block's place if the hop out
  and back comes off in 8 goes of 10 with a fifth of a tank left and comes to rest at a stand. **A slip** (a level whose water is lost): every resting place from which no stand
  of some block can be come to. **Eyes** (a scored level): from a body at the block's place, are a tank's mouth and the score's vessel half in view (the view a camera settles to,
  `viewAt`, less the lead either way), or is any picture wholly in view from somewhere a player can rest. **First contact:** from the start, by left, right or nothing and never
  the jet, is the exit, or a valve where water is lost, touched before a stand has been stood at. A planned place is the player's only if nothing stands in it in any stage (a
  gate's cells are listed for the rules' flood). **What a new thing owes it:** a kind of action a player makes in the air that is no block is not asked yet and wants its points
  given (`actionPoints` in `tools/novice/hands.js`); a new irreversible thing a walk can touch wants naming in `tools/novice/first.js`. It is a report and no gate: nothing fails
  on a finding but `--strict`.
- **Bonus levels B3 to B10 were built by builders in pairs, one new mechanic each, by the order of _Done, here_ 10** (`plans/bonus2.md`, 2026-12-02; the user: "Create
  another 8 bonus levels with increasing complexity and mechanics, using the new way of designing and testing level ... Don't design any new mechanics"). Each is scored by a
  `pit` with its water lost, and each header says its counts. **Twinfall** (`twinfall`): two tanks, two roofs of blocks, one funnel. **Sluicegate** (`sluicegate`): a gate of
  `bars` wired from a lever that starts on, open, so the player throws it off (a gate's floor that is open loses water; a gate across a tunnel only backs it up). **Flapper**
  (`flapper`): a flap swung by a lever forks the fall (both of its states lose water, unlike a gate). **Thaw** (`thaw`): three stores of ice over a rock bowl whose floor a
  valve opens; a store wider than three tiles stalls under one flame (a 4 by 4 at 0.375 melted, hovering over its middle), a store is about a tank of burning, and a lump of
  melt through a roof of blocks loses most of itself, so the melt is held in the bowl and let go at once. **Catapult** (`catapult`): a tipper throws across a chasm; a tank
  empties in about ten seconds even through a mouth one tile wide, so the tipper throws three times and 150 to 160 particles stay in its bucket under its need, a throw puts
  about 175 of 360 into the funnel, and a clean catch is 500 to 575 of 3,744 (the jar is sized to 384, so a slow machine reads 1.0 too). **Deadweight** (`deadweight`): a crate
  on a treadle holds a gate open; a shut gate keeps its water, so a crate put on late costs nothing and the score is graded by a block. **Balance** (`balance`): a pair of
  scales whose needle opens the gate; a pooled tunnel gives a pan about a third of the tank through any open gap, so the pan is a fixed cost and not a graded one, and the
  score is graded by two leak gaps. **Waterworks** (`waterworks`), the finale: blocks, a crate on a plate, a lever gate six tiles wide and Catapult's tipper, five blocks in all;
  **a tipper hides what is before it:** fed more than its jar wants, a part that costs half the stream costs nothing, so the lever's gate is wide enough to lose nearly all of
  it, and the jar is sized from the least catch seen (256; the catch ran 270 to 590 in best pours, the throws' spread). **What the pour tool (`tools/scored.mjs`) gained for
  them:** `placements.put` (a lever thrown, a crate on its plate; a lever's `put` wants `swing` as well as `on` and `out`), `placements.melt` and `settle` (stores of ice melted
  whole, and a wait before the valves).
- **An ending is the level's that says it, never "the last of the registry".** `curtain: { x, y }` on a level's entry (tiles: where the middle of
  the view comes to rest; `lintLevel` holds it to a whole point inside the level; only Sluice says one, `{ x: 36, y: 17 }`) makes its clear the game's
  ending (`plans/ending.md`). `clearRun` in `src/main.js` does all it did, so the save is made at the win, works out the whole game's figures
  (`run.last`, from `bests` and `FACTS`: each count the lesser of a best and its total, since a save may say anything; null for any other level) and
  makes the line the view climbs (`createCurtain` in `src/curtain.js`, pure, its numbers `CURTAIN` on the panel and read when the line is made: 36
  pixels a second, eased over 3 s, held 2 s at the end). The shell goes to `'curtain'`, the game steps on behind it with every control let go, the
  camera is handed the line's corner each step (`camera.follow(game, dt, at)`: exactly there, its shake still going), and at the line's end the
  shell goes to `'cleared'` by itself, where the last screen (`drawLast` in `src/hud.js`) is drawn in place of the cleared panel. **The corner is
  kept in hand from the win until the run is begun again** (`ending` in `src/main.js`, dropped by `restart()`, which AGAIN, MENU and a kept state
  put back all go through), so the last screen stands over the end of the climb; while it is in hand the lens is not under water or tinted,
  whatever the player is standing in. With motion still there is no `'curtain'`: the view is at the end at once and it is `'cleared'`. With
  `?curtain=0` there is no corner at all. SKIP, and Enter, Space and Escape, and A, B or Start on a pad, are taken only once the curtain has stood
  `SHELL.clearedHold` (1.4 s); R, P and every control of play answer nothing in it (M and F as everywhere). A phone held upright holds the curtain's clock, the game and the
  picture under its card. **What a new ending costs:** the level's `curtain`, and a look at where the view rests: the list's column covers the
  right 184 of the view's 480 pixels and the bands its top 24 and bottom 60 (`HUD.curtainX`, `bandTop`, `bandFoot`; the foot band is that tall so
  that SKIP clears a phone's bottom inset), and the view is held to the level, so in Sluice, 512 pixels wide, it rests at the east edge whatever
  x says and the great valve stands at the column's edge. A new way out of the curtain is said to the shell (`answer` in `src/shell.js`) and
  wants a drawn button. **What is heard follows what is seen:** while the corner is in hand `sound.update` is handed the middle of the view as
  its ear, every sound is placed against it and not the player, and the muffle of a player under water is open; `tools/hear.mjs` holds it by
  figures. The game, the parts and the proof never read a level's `curtain` (`tools/rules.mjs`), and the recorder is owed nothing: the run ended
  `win` before the curtain began.
- **What the player holds.** `game.kit` (gifts) and `game.pack` (the jetpack's numbers as
  multiples of `T`'s). A level's `assumes` and a stage's `holds` change what
  `tools/reach.mjs` proves.
  **Four gifts:** the twin burner (numbers in `GIFTS`), the magnet (read by the gem), **the keel** (next entry) and **the ember**
  (`src/parts/upgrade.js`, no numbers; the ice reads `ctx.kit.has('ember')` and passes it to `thaw`). While a
  flame is lit (the jet or the down burn) the heat also reaches `HEAT.ember.side` (13 pixels, a tile past the
  player's edge) either side of their middle and `HEAT.ember.above` (22, a tile over their head) over their feet,
  going out from where they are and stopped by rock in each column, and a cell past the plain cone takes
  `HEAT.ember.takes` (0.6 s). So a plug of ice in a corridor roofed with rock is a door, passed by walking
  into it with the jet lit, a tile of it at a time (a plug three tiles by two in 2.8 s in Node). An ice entry says
  `ember: true` for a plug meant for it: its `lint` wants the level to assume the ember or have a plinth for it,
  and rock over every column of the plug. `tools/kinds/ember.mjs` holds it; levels twelve to fifteen assume it.
- **The keel lets a stream carry a body that stands in it** (`GIFTS.keel`, 2026-11-27; the user chose "ride, in Sluice only", and a gift is held only where a
  level `assumes` it or has its plinth). **Measured first (`tools/ride.mjs`, plan parts M and R):** nobody was carried to the foot of a channel, 0 of 100
  starts over five shapes, because with no direction held `stepPlayer` takes `T.frictionGround` (1,100 px/s a second) or `T.frictionAir` (150) off the
  body each step and the water gives it at most 1.5 times `wet` of its speed a second: half under in water at 100 px/s a body went 1.3 px/s (Node) and 1.1
  (GPU). With `frictionGround` 0 it was 43.5 px/s in Node and 5 of 5 rode the channel as drawn on the GPU. **The rule:** `PACK` has `grip`, 1, and the keel
  multiplies it by nothing; the friction of a body holding no direction is scaled by `1 - (1 - grip) * min(1, wet / T.keelWet)` (`T.keelWet` 0.25, on the
  panel), so a body a quarter under is not held at all and one wet to the ankle is held a little less. With no keel `grip` is one and the game is step for step
  what it was (`tools/kinds/keel.mjs` reads the old `src/game.js` from git); dry, and with a direction held, nothing is read. In Node half under at 100 px/s a
  body goes 35 px/s or more (49 after three seconds), and a walk held against 280 px/s, wholly under, gains what it did without the keel. **On the GPU,
  `node tools/ride.mjs --channel first --gift keel`, no `--tune`:** 20 of 20 reached the foot, in 25.9 / 30.3 / 39.5 s (least / median / most). **The threshold was a half as first built** and the same 20 took 72.6 / 82.4 / 98.8 s: the stream there is half a tile deep and wets a standing body by about three tenths, so the ground still held it in part
  wherever the water was no deeper; at a quarter 6 of 6 took 27.6 / 30.2 / 32.1 s and at a tenth 21.2 / 23.8 / 30.2 s (`--tune keelWet=`), beside 27.0 with no friction at all. The other
  channels, 20 starts each, read at a half and not again at a quarter, barred nothing: `sill1` 0 of 20 (stopped on the first shelf, afloat, 1.9 to 4.1 px moved in the last 20 s), `deep2` 0 of 20 (stopped on the second shelf, wet 0.9),
  `roof2` 0 of 20 (stopped on the first shelf against the roof, 16 px/s), `roof3` 4 of 20 (94.1 / 102.8 / 118.9 s); a stream a body is carried by is a shallow one, the keel does not lift or float a body. **What keeps a gift that moves a player from stranding one** is said in `src/parts/upgrade.js`:
  only a body that holds no direction is moved, so any player can take the game as it was by holding one, and the proof feels no water. A body is carried
  along a floor and down a fall and not upward.
- **Ice** is mask bit 8 (`ICE`), put there by a kind's `field` of cells; the liquid in an
  ice cell is held still, and `ctx.ice(box)` counts it, since no sensor does.
- **A rule's numbers** are lent to the panel under `rules` (a kind's `knobs`), as a
  picture's and an effect's are under theirs.
- **No liquid, no window.** `ctx.window` (where water is, asked with `ctx.look`) is null
  in `?dry` and in Node unless a check hands one in.
- **Twenty-four lights** at most reach the post pass (`MAX_LIGHTS`); `collectLights` picks
  the ones that matter. Six of them at most cast shadows, chosen in the post pass.
- **The jet's light is the pack's glow, not a switch.** `src/lights.js` keeps how far each of the pack's two flames is lit and
  eases it by the game's clock alone (`rise`, `fade` on `LIGHTS.flame` and `LIGHTS.burn`): a game not seen before, or one whose
  clock has gone back, is taken as it stands. A light is twelve floats, the ninth its `air`: how much of it is seen in the air
  about it whatever it falls on, written with the shafts, so at tiers 1 and 2 and not at 0. Only the flames say one (the user,
  2026-11-22: as a hard caster the flame lit "only the corners of platforms"), and a picture's light may (`air` on its entry
  in `lights`). `tools/sparks.mjs` holds the easing, and `tools/lens.mjs` that the air is seen.
- **Three tiers of the post pass** (`quality` 0, 1, 2; `?quality=N` or `?tier=N` holds one).
  A new effect says which tiers it is in and eases in and out with the rest. A new thing that glows is added there, not in the post pass.
- **The lens goes under with the player's head,** not their body: `main.js` passes the last
  quarter of `player.wet` to the post pass. The sound is muffled by all of it.
- **Phone:** landscape, touch buttons, no keyboard, sound only after a touch.
- **No WebGPU:** the liquid and the post pass are WebGL2's (`src/liquids.js`). **Neither WebGPU nor WebGL2:** the page says both reasons and
  "This game's liquid needs WebGPU or WebGL2: try a current Chrome, Edge, Firefox or Safari." and stops (`#msg`), words that are the user's to change.
  A thing that would tell the two apart reads `sluice.backend` or the liquid's `backend`, never the address. **No post pass:** the layers stack.
- **A shader rule is written twice,** in the WGSL of `src/liquid.js` or `src/post.js` and in the GLSL of its twin, `src/liquidgl.js` or
  `src/postgl.js`; `tools/same.mjs` holds the water to WebGPU's and `tools/lens.mjs --same` the picture, and fail until both are changed.
  Everything that is not shader text (the liquid's constants, the lens's numbers, layouts and easing, `src/postlook.js`) is said once.
- **A source's `rate` is held in the mean on WebGL2, not to the particle:** WebGPU counts a budget down with an atomic, and WebGL2 counts
  what asks each source and lays each with the chance its allowance is of that count (124.6 a second for 120 asked, where WebGPU lays 120.0;
  `plans/webgl.md`). A thing timed by a rate (a tide, a raft's rise, a pumped lock) is played on both before it is believed of both.
- **One WebGL2 context:** a WebGL context shares no texture with another canvas's, so the WebGL2 liquid is made on `layers.screen` when there
  is a post pass and lends it `liquid.context`; without one (`?flat`, or a post pass that would not start) it is made, or made again, on
  `layers.water`. A new thing drawn on WebGL2 is drawn on that context.
- **Rows are counted from the top in every WebGL2 texture,** as the liquid's grid is: a pass into a texture reads `gl_FragCoord` as it is,
  and only a pass that draws to the canvas turns it over.
- **Two places:** a new thing that is drawn is looked at in sun and in cave, and its ink with
  it; a new number of the lens says whether it is the cave's, the day's or shared, and
  `tools/lens.mjs` holds it live where it is for.
- **Three steps a frame at most:** a slow machine runs slow, it does not skip.

## Gates

None hold a figure. `rules`, `sparks`, `reach`, `hear` and `play` pass or fail; none has a
baseline or a tolerance. Each was seen to fail with a bug put back.

## Done, here

1. Criteria first, as checks in `tools/reach.mjs`, `tools/play.mjs` or a Node tool beside
   them, seen failing.
2. The edge cases above gone through.
3. `npm run land` green before it lands. `npm run full` is run when the user asks for it ("How a change lands").
4. `tools/play.mjs` exercises the change through `window.sluice`, holding the real
   controls where it can.
5. No fuzzer. Nothing stands in.
6. Performance has no gate. Say what a change costs on the CPU adapter, and whether it
   still holds 60 frames a second headless on the GPU, which says only that a frame fits.
7. Looked at with `tools/look.mjs`, at 960x540 and with `--phone --size 844x390`; what is placed against the frame also at a window it has grown in (`--size 1500x900`).
8. A new check is seen to fail with its bug put back.
9. What was not verified is said.
10. **A level, new or changed in shape, is made in this order** (agreed by the user, 2026-12-02, after the three faults of `plans/novice.md` were mended in half an hour
    where the rework before them took two and a half): (a) drawn, and its proof and lint held; (b) asked `node tools/novice.mjs --level <id>` until it finds nothing, before
    anything is poured, since a fault of shape makes a pour of it worthless; (c) poured on the GPU and its meter read with nothing set, with what a player might well do, and
    with what it is built for (`node tools/scored.mjs` for a scored level); (d) its play written, held on the GPU and once on the CPU adapter, and its stuck hunt run; (e) the
    landing run; (f) played by the user. **What the user finds by playing becomes a check that would have found it:** a made-up level in `tools/novice/levels.js` that breaks
    the same way, as a lesson learned on the liquid becomes a rule of the lint. **A mend is asked again by the tool that found the fault,** since a mend brings faults of its own
    (two of three did: a curb a falling player sails over, and a door that let a walk from the start reach the exit). **A level is drawn from pieces where one fits**
    (`src/levels/pieces/`), and a shape a second level wants becomes a piece, with its card and its rig. **Every thing the player does must cost something:**
    `node tools/scored.mjs` leaves out each block and each act (`placements.acts`) in turn and asks each to cost 0.1 or more of the score.

## What is not held

- **A frame budget with no baseline.** `tools/perf.json` holds the budget `tools/perf.mjs`
  checks a played minute against, and no baseline: one is to be recorded by the user on a
  quiet machine (`--update`). Headless Chromium is held to the screen's pace, so every
  scene at every tier reads 16.7 ms on this machine (an M4 Pro): a frame fits, and how
  much room is left is the GPU's own time, which the panel's readout and `tools/perf.mjs`
  now give where the adapter offers `timestamp-query` (about 2 ms a frame here, post and
  liquid together). Nothing is known of any phone. No load or size budget.
- **The same seed does not give the same run.** The game reads the liquid back when the
  GPU delivers it. Nothing is hashed, nothing can be replayed.
- **No fuzzer, no invariants, no mutation check, no picture tests, no leak check.**
- **No formatter, linter, type check or pre-commit hook.** The code is formatted by hand
  to Prettier's look at 160 columns.
- **A render of the sound is not the same twice.** Chromium sums a node's inputs in an
  order of its own, so two renders of `tools/hear.mjs --wav` differ in a few hundred of
  5.76 million samples by a step or two (about 107 dB down). "The sound did not change"
  is proved by a difference no larger than that.
- **Sound is held only by ear.** The user heard it on 2026-11-12 and said it is good as it
  is, so a change to how it sounds is a change they have not heard. `tools/hear.mjs` holds
  that every event makes a sound and nothing clips; `--wav tmp/hear.wav` writes a scripted
  minute to listen to.
- **A landing run has the GPU to itself, this session's own work included.** On 2026-12-01 level sixteen's play failed in a landing run while this session's referee and plays were on the same GPU, and held twice alone (78 checks of 78): nothing else of the session's is run on the GPU while a landing run is, and a check that fails beside other work is run again alone before it is believed.
- **A landing run is steady only on a quiet machine.** `npm run land` waits for another landing run, and
  nothing makes it wait for a builder's own plays or another session's checks. On 2026-11-15, with those beside
  it, three checks failed that were green alone: the scales' thaw (level in 88 seconds for 60; 31 and 21 alone),
  the vine shut off half way (4 of 4 alone), and level three's play, at a different beat each time (the gold
  stair, the fountain's ride). A check that fails in a landing run is run again alone before it is believed
  either way, and both results are said.
- **The tipper's fifth throw is the tail of the same spread, and the bar is now the median with a worst case.** `tools/kinds/routing/liquid.mjs` used to ask that under a fifth of each of five
  throws falls in the first four tiles past the pivot. The first four read 12, 6 to 13, 9 to 17 and 10 to 18 per cent in earlier counts, the fifth 6 to 16 alone (13 runs of 13, 2026-11-21) and 21 in
  two landing runs of two, each after forty minutes of other checks. Counted again alone on the GPU on 2026-11-27 (20 runs, and one run of ten throws): no FAIL in 21 runs, and the runs were nearly one run: 17 of 20 read the same five shares, as the check printed them (12, 6, 17, 11, 9 per cent in 16 runs and 12, 6, 17, 11, 8 in one), and three read 12, 8, 11, 11, 16; 12, 9, 11, 11, 16 and 12, 9, 11, 12, 17.
  By throw, over the 20 runs: first 12, second 6 to 9, third 11 to 17 (17 in 17 runs), fourth 11 to 12, fifth 8 to 17, so the most any throw read was 17, as often by the third as by the fifth.
  The ten throws read 12, 6, 17, 11, 9, 8, 16, 11, 10, 6. So the fifth is the same spread as the others, the third as often as high as the fifth, and the 21 per cent of the landing runs was not seen alone
  (whether load did it is not known). The bar is now: the median of the throws under 15 per cent and none over 30
  (`GAP` there), which a throw that dropped half its water at the pivot (50 per cent or more) fails by the worst case alone: seen on the GPU with `K_BUG=pivot`, which reads the last throw's gauges as if it had (the fifth read 54, the check failed, the median 12): the bug is put into the reading and not into `tipper.js`.
  **Not known:** how a landing run's load moves a throw (the 21 was not seen again), and only about three different trajectories were seen in 21 runs, so 21 runs say less than 21 independent ones would.
  Not changed: `src/parts/tipper.js`.
- **The plays of levels two and five were steered once a frame until 2026-11-20, and failed in spells; level one's was worked by
  `hold` and a wait until 2026-11-21.** A frame at four times speed is four steps, and in a spell it was twelve (something else had the GPU), and what a
  frame sees is as late as the frame is long. Level five's player was through the trough's two tiles of water and its hatch floor before a
  frame saw them wet (traced; 24 of 114 plays failed, at any commit and from any checkout), and its count of what the pump passed, made
  once a frame, read a quarter of it. Level two's magnet was "taken" 60 pixels late and its quick flight to the frozen fall was missed.
  On the pilot, counted turn about with the old play, level five's held 18 of 18 beside 11 of 18, and level two's 18 of 18 beside 11 of
  18, both from worktrees. `tools/rules.mjs` now holds that no play asks the page for a frame, holds a control itself or waits by the wall.
- **Two things are counted turn about, or not compared.** 24 plays of level five's old play held in a row over eleven minutes between
  spells that failed one in three, which looked like a commit's doing and was not. And an earlier count the same day said level two's old
  play was steady from the main checkout and not from a worktree (24 of 24 against 27 of 36 and 7 of 12, turn about): that is not
  explained, and the play on the pilot has not been counted from the main checkout. A play that fails in a builder's landing run is
  still run again alone, and both are said.
- **Level four's play does not hold on the CPU adapter, and the level is not as it says there.** "They drop into deep water, which takes the fall:
  the feet stop short of the floor" failed 3 plays of 3 on 2026-11-21, the feet at 264 with the floor at 264, where the GPU reads 249 to 252 (5 of 5).
  A trace of every step says why: on the GPU the player reads a third under on the step their feet cross the surface and all under three to five
  steps on; on the CPU adapter they read dry for eight steps past it, 0.13 for three more, and are at the floor at the fastest fall (280) on the
  twelfth. Nothing else of the play fails there (59 of 60 checks: they float, the bait stays in its sump, the level is won). Asked whether the
  cistern should be deepened or the check held on the GPU alone, the user said, 2026-11-21, "Leave it as is.": the level and the play are as they
  were, the check goes on failing on the CPU adapter, and that is known and not a thing to mend. The full check does not play level four; if it ever
  does, this is asked again first.
- **Level sixteen's play was unsteady in two checks, and both are mended, each a fault of the play's.** The landing run of 2026-11-29 (the ending's parts 2 and 3) failed
  "and down the chute again, to the vine": the pilot out of its fourteen seconds with the feet at 467 over a floor at 480. Counted that day on the GPU on a quiet machine, turn about, each from a
  worktree: `main` at `c1769f4` held 2 plays of 6 and the ending's branch 5 of 6, every failure that check with the feet at 466 to 471; `main` as it was before the ending's first part (`922976b`)
  held 6 of 6, counted in a second sitting beside the mended play and not beside the other two. The stream is running by that descent and stands at the lower cave's dead end deep enough to cover
  a body, so a landing is one touch of the floor and then the body floats; the play now asks for the drop alone (8 of 8 on that check, the player wholly under a moment on in 5, nine tenths in 2, dry in 1).
  **Not known:** why the three commits differ (nothing of the ending's first part is in the game's step, and 6 and 12 plays in two sittings are few), and so whether the first part moved it.
  **The second, the same day:** "with the slab not burnt the door stays shut for 30 seconds" failed once in the 30 whole plays of that day (the needle at 0.603 for a bar of 0.6, the slab weighing 288 where
  it weighed 320 in the others). It was first put down here to the player's flame, a guess, and that was wrong: no ice melted. The slab is weighed only by the rows of it inside the pan where the pan is, the pan
  comes up in one stride as the other fills and stops where it meets the smoothed aim, and that rest is a spread (0.536 to 0.603 in 59 rests on the GPU, 58 of them under 0.585; 0.50 to 0.69 in 6,000 made-up
  fillings in Node) which the play's bar of 0.6 stood inside. The door is a floor until 0.94 and the pan does not stir once it has stopped, so the level is as it was and the play's check now asks that the door is
  under 0.75 and the needle where it was when the hold began; it failed with the scales' stride put down to a pixel in the page (the needle crept to 0.78 unburnt). `src/levels/sixteen.js`'s header has the trace.
  **Not held:** that bar is by a count and a model, not a proof; the mended check held in 4 whole plays of 4 and its landing run's, and a rest over 0.75 would say the scales' rule had changed.
- **Junction's gate one opened by itself until 2026-12-01, and the leak that did it is slowed and not closed.** A player who waited about nine minutes in the cold wing's pit with both stores burnt and no block could have the wheel wound by yellow that sprayed into the tunnel's mouth (accepted by the user, 2026-11-24; the play's own thirty seconds read the wheel at 0.16 to 0.67 in 6 plays of 19). With the mouth a slot, the shaft grated and the wheel at 450 (_Edge cases_, level fifteen), the play's hold read 0.000 at 180 s and at 600 s, one hold each, and a count of an hour with nobody in the pit read 0.08 of the need, rising by a particle's worth of green a minute from the fifteenth. **Not held:** past an hour; a player flying about in the pit for more than ten minutes; and the stores as a player burns them for more than ten minutes (the hour's were melted whole by the tool). Its water count of 2026-11-30 is of the old cold wing, and its stuck hunt was run again (_Every level was last hunted_, below).
- **Three more rooms work themselves for a player who waits, and that is accepted.** Found by the water count of 2026-11-30 (`plans/harden.md`, part 6), each by its play held an hour with the block left out and then played on to the win: Glacier's third room, where the bucket read 1.00 after the hour with the store burnt and no block (0.10 at 190 s; a count of a store melted at once puts the filling between twenty and thirty minutes); Greenhouse's fourth, where the wheel that wants yellow read 0.636 after the hour (under 0.02 at 180 s); and Confluence's sixth, where the right pan crept up until the needle read 0.57 and the door stood 0.57 open. The user, 2026-11-30: "I think it's ok if a level completes itself after an long wait. If the player does that it's on them." So a hold of 180 seconds is the bar and a longer one that opens something is not a fault; a level that can no longer be finished would be, and none was found.
- **The water of levels six to eleven and thirteen to sixteen was last counted on 2026-11-30, of `ea198fd`,** every stage a play keeps for ten minutes (three of Junction's nine are kept by no beat) and 28 of them again with the next room's source opened by the tool, nine counts to an hour. Nothing is gone but the three slabs made to go, and nothing lies outside a box on six to fifteen. One start each, nobody in the room, nothing past an hour, and a leak slower than a box's scatter over ten minutes is not seen. Levels one to five have never been counted. A level changed since has not been counted.
- **Undertow has not been finished by a person since its dive was changed.** A script now reaches the deep's
  floor in one dive with a quarter of the tank left and burns the lid in one; the two overhangs are rests no
  one needs, and the golden gem under them is no harder than the floor. Whether the level is now too easy, or
  the gap under the cistern's wall (16 pixels for a player of 14) is still too fine, is the user's to say.
- **The bright look is unseen on any phone or pad,** and the join between sun and cave is a
  hard edge where a sky box crosses open air (the top of Floodgate's first room). The outline
  leaves little room under the rectangle ceiling: 680 of 700 at the most. Level five has no
  sky. The colours are said once, in `src/palette.js`: the sparks (`src/fx.js`), the readouts, the settings screen and the glass read `C` and make a
  translucent one with its `see(hex, alpha)`, and `tools/drawn.mjs` holds that no two keys of the palette are one colour.
- **The float's check and level twelve's play were unsteady on the GPU and are mended, each by a fault of the tool's and not the game's; the last
  lock's water, which was the level's, is mended in the level.** Counted on `main` on 2026-11-22 they held 3 of 4 and 1 of 4. Counted again that day, turn
  about with the mended ones and with another program (Draw Things) drawing on the GPU for most of it: the old play 4 of 8 and the old check 5 of
  8, the mended play 20 of 20 and the mended check 20 of 20. With that program idle the old play held 10 of 10: both faults are of timing, and
  a quiet machine hides them.
  **The float's check** fills a basin from a tank that pours 1,300 particles a second and shuts on a reading. A reading lands a frame or two
  after it is asked for; at four times speed a frame is four steps or more, and with the GPU shared the readings stalled in the last
  second of 5 starts in 24 (waits of 8 to 40 steps where 4 is usual): the tank shut at 3.28 to 3.68 s where it shuts at 3.05 to 3.10, and the basin stood 3 to 10 pixels **over**
  its line (14.2 at the most in the count; the check prints it as a negative distance, and the entry that stood here said "under"). The check
  now steps the filling as at real time (`pace`, _Edge cases_), where a reading lands every step or two: 60 starts of 60 shut at 3.0 s with 0.69 read, and 80 standings were from 0.4
  pixels over the line to 5.9 under it.
  **The play** waited for low water by the float reading under 0.13, and on a quiet machine low water reads 0.18 to 0.20 and never less (22
  turns): the wait ran out after forty seconds every time, and the player walked for the lever at whatever the tide was then doing, into the
  tide's open floor or past a lever out of reach when the phase was wrong (2 of the old play's 4 failures). And it floated them at x 74 with
  two pixels of slack, where the door's lintel begins for a body past 75: afloat at 74.5 to 74.8 in a run that passed, wedged under the
  lintel at 75.7 to 76.0 through four tides in one that did not. Every failure ends alike, the pilot out of time at "out of lock 3" at about
  98, 925. It now stands in the room for the hold, walks to the lever on the step the floor shuts (0.4 to 0.5 s after it, 20 plays of 20),
  floats between the lever's box and the lintel (71.5 to 72.4) and burns only on a rising tide. Two more faults of the play's were found by
  the count and mended: it asked the last lock for 0.85 of its box (below: it now asks its float's line, 0.9), and it hovered two pixels over a block it had just set and sank
  back into it in the one step between two drives, which takes the block back (1 play in 12).
  **The last lock's water** stood here as the user's to say: the lock stood at 0.74 to 0.90 of its box in 11 plays of 31, and a bigger tank was
  thought to be the mend. It was not the tank. The room's water was leaving the room, down the fourth lock's shaft, and after eight minutes with
  no block the level could not be finished (_Edge cases_, level twelve, has the count and what was tried). Two drains in the fifth room's floor keep
  it, and counted on the GPU on 2026-11-22 with Draw Things drawing throughout (46 to 81 per cent of a core, the load 2 to 6): the lock was at its
  float's line 3.5 to 5.3 s after the block in 20 plays of 20 and stood at 1.06 to 1.17 of its box when the exit was walked to, the basin holding
  0.83 to 0.90 of its own in 18 and 0.07 and 0.19 in two; at real speed, 0.9 after 6.4 s and 1.08 at the exit. The play asks the line and no
  longer says how far the water must carry a body. **One play of those twenty failed, in the third room and not the fifth:** "and the player comes
  down the shaft at low water and out by its door, to stand in the room" (1.6 s, at 109.3, 926.8, the floor at 928). The game takes a body within two
  pixels over a floor to be on the ground, so the drive ended before they had landed, and a look a frame later did not find them standing. The play
  now waits for the standing itself, five seconds at the most; that failure was seen once and not made to happen again, so the mend is reasoned
  and not proved. Counted again on the play as it landed, Draw Things still drawing (43 to 90 per cent of a core, the load 2.5 to 13): 20 plays of
  20 with nothing failed, the lock at its line 3.4 to 6.5 s after the block and at 1.06 to 1.20 at the exit, the basin at 0.84 to 0.90 in 18 and 0.18
  and 0.22 in two, and every one of the twenty standing on the step the drive ended. With no block the lock now reads more than it did, since the
  water stays in the room: 0.19 to 0.25 at the top of each tide (33 tides) where the play's hold asks under 0.3 of one look (0.01 to 0.23 in 40
  plays), and held for 180 s it was 0.06 to 0.19, 3 in 3.
  **Not held of the last room:** the drains do not close the leak, and it was counted to an hour on 2026-11-27 (`tools/water.mjs`, the GPU, no block, the
  room begun from "the lever thrown" with its valve opened): of the tank's 4,056, 67 were down the fourth lock's shaft at five minutes, 162 at fifteen, 324 at
  thirty and 535 at sixty, about ten a minute over the first half hour and seven over the second (one every six to nine seconds), and a block set at sixty minutes still brought the last lock to 0.90 to 0.91 of its box in 6
  seconds and the player to the terrace, 3 starts of 3 (the play begun from that state with `TWELVE_HOLD=3600`; each is 15 minutes at speed 4). It is not
  closed: past an hour is not counted. Rooms two to four were counted the same day, each begun alone from its kept stage: room two lost 22, 177 and 553 of
  its tank into the first lock's shaft at two, five and twelve minutes (the stream lands 17 tiles from the hole) and, with the fifth room's two drains in
  its floor, 0, 0 and 2; rooms three and four lost none to the shafts below them, before or after (0 of 2,808 in twelve minutes). **The rule is
  in `lintLevel` now** (a tank's stream lands within a run of a hole in the floor four tiles deep or more with no drain in the floor between and none at
  the hole's foot), drawn from the tiles, since the flood follows water at its slowest and the film crosses the walls of the pit a stream lands in;
  and only of a hole that keeps what falls down it: one the source's own flood does not come down, and from whose foot the flood (the planned blocks
  standing) finds no drain and no part that carries water on. It speaks of rooms two and three of twelve as they were (mended: they have the drains; room four's
  hole is the top of the tide's lock, whose floor is over a drain, and it lost nothing). As first written it spoke of six other levels too, four of them (three,
  seven, nine, ten) of a stream that lands on the lip of the shaft it is meant to go down, and of eight's chute, whose foot is a pipe's mouth; the merger narrowed it the same day, and every level is silent. And the medals (240, 360, 480) are the play's clock, 251.6 to 279.7 s in 40 plays and 275.6 at real speed (250.5 to 276.4 s in 20 plays on 2026-11-27, with the drains of rooms two to four), which no person has played against.
  **The scales' "none of its water is lost"** failed once in a landing run that day and held 3 of 3 alone. It asked four things at once; it is now four checks, each named
  (`leak: no particle has gone from the level`, `every particle laid is still counted`, `none lies in a solid at the end`, `none lay in a solid beyond the pan floor's own row`). Counted on the GPU on 2026-11-27:
  20 runs alone of `node tools/kinds/scales/liquid.mjs --gpu --only leak`, 140 ok and none failed (930 laid and 930 counted every run, 0 gone, 0 in a solid, level 16.9 to 20.8 s after the tank shut);
  5 runs beside a play of level two on the same GPU, 35 ok and none failed, and again with that play at `--speed 1` (66 s by the wall, won at 64.2 s of the game, its 34 checks held), which was running at the start and at the end of all
  5 runs: 35 ok and none failed, so 10 runs beside a play in all (the first five with a play of four times speed that was over in 17 s and ran beside only the first two or three). No cause was found and nothing
  was mended: the failure of 2026-11-22 is not made to happen again, and which of the four it was is not known. No count here was made on a machine with nothing else on the GPU for all of it.
  **The scales' swings were unsteady, and the cause is found: the check's own swing, not late readings and not the pans' speed.** "the pans swung full tilt to level and back three times throw out four in a hundred of their water or less" failed in landing runs of 2026-11-18 (65 out of 787), 2026-11-27 (90 of 678) and 2026-12-05 (86 of 719), and alone on the GPU about one run in eight (`plans/finale.md` and `plans/hints.md` have those runs).
  The check swung the pans by setting their `need` to 200 and to 100,000 in turn, at a quarter, a half, the tuning's and twice the tuning's speed one after another on the same water. That is a swing to full tilt only while the scales read the left pan well over 200 more than the right. The pour leaves them reading 263 to 308 apart (31 runs), and the two slow speeds, swung first, throw out 3 to 21 in a hundred and then up to 82 particles more, most of it from the fuller pan, so the 40-pixel swing began with the scales reading anything from 165 to 293 apart.
  **Where the scales read their pans within about 45 particles of their `need` apart they do not swing, they hunt:** each slop of the water takes the reading across the need, the rule's `ended` goes true and false with it (a stop is taken to be a steady reading and its last hair is taken at once, with no stride), and the pans go up and down a cell or two at a time about the stop, or creep the last cells to it; a pan holding water lifted a cell at a time throws it out, which is the rule's own reason for its strides.
  Counted on 2026-12-05 with a probe that follows the check step for step and notes every step of the game (`tmp/`, not kept). **The GPU, 20 runs alone at four times speed** (Draw Things was drawing on it too): 2 failed, 104 out of 648 and 73 of 785. By what the scales read apart as the 40-pixel swing began: the four runs at 165, 181, 185 and 243 were not clean swings (166 to 268 pixels travelled for 192, 1 to 14 turns for 1; 12, 104, 0 and 73 out, so two of them passed a swing that was never made); the sixteen at 249 to 293 each travelled 192 pixels with one turn and threw out 5 at the most.
  **The CPU adapter, 11 runs at real speed:** 3 failed (29 of 642, 35 of 698, 32 of 729), reading 190, 213 and 227 apart; the seven that read 245 to 287 were clean, 12 out at the most. So the check was unsteady there too, about one run in four, which one run in a full check had not shown.
  **Late readings and long frames are not it:** GPU runs with frames of twelve steps (up to 38 of them in the swing) and readings 19 steps apart were all clean with nothing out, and both failures had four steps a frame at the most and a reading every four.
  **Taken away to the need alone:** one fill kept and put back (`sluice.kept`), 40 pixels a second, the scales reading 323 apart: with the swing's need at 80, 160, 200, 220, 240, 260 and 280, four swings each, 13 out of 873 at the most; at 300, 36, 41, 49 and 140 out, four of four over the bar; at 340, more than they read, the pans rest short of the stop and 10 went out at the most. **And at the game's real speed, a step a frame and a reading every step** (reading 297 apart): the need 10 under that, 69, 74 and 195 out of 866; 25 under, 68, 79 and none; 40 and 70 under, none in three swings each. So it is the game's rule that hunts, at any speed, and the check's fault that it stood the scales there.
  **The check is mended and the rule is not changed.** The pans are brought to full tilt first, the game and every particle are kept and put back before each speed, so each swings the same water; the swings' need is 80, with a check that at full tilt the scales read twice that apart or more (they read 254 to 310 apart there); a new check holds that at the tuning's speed the two swings went straight to their stops (192 pixels, one turn, two goes); and the bar, four in a hundred, is as it was. The check's name said "three times" of what was always one swing to level and one back, and now says that.
  **A second fault of the check's was found by that new check.** Its wait for a swing to end asked only that the pans were not moving, and they set off four or five steps after their `need` is changed, so a look made before that took the swing for done: 131 of 180 swings in the 20 runs on the GPU at four times speed, none of 99 on the CPU adapter at real speed. The four seconds of settling then began with the swing, and in 19 of those 20 runs the 10-pixel swing to level stood 52 to 54 pixels down, not at level, when the swing back began: the GPU's figures "at a quarter" and "at a half" of the tuning's speed were of part swings until now. The wait is now for the stop itself (full tilt, or within a stride of level), and a swing that does not come to it in time is said.
  **Seen failing, on the GPU:** with `scalesSpeed` put down to 10 in `src/tuning.js` the bar fails alone (94 out of 883), and on the old wait the new check failed too (92 pixels travelled for 192); with the old fault put back (`K_BUG=near`, the swings' need 15 under what the scales read apart) all three fail: the premise (a need of 261 for 276 apart), the swings (202 pixels for 192, in 3 goes for 2, 5 turns for 1, at rest 90 for 96) and the bar (84 out of 858).
  **Counted mended, 20 runs alone on the GPU** (`--only pour`, four times speed, Draw Things drawing on it too): 20 of 20 held, 320 checks and none failed; every swing at every speed went to its stop in one go (two goes, one turn; 192 pixels at a quarter, a half and the tuning's speed, and 184 at twice it, where the pans rest 4 pixels short of level, inside the stride, in every run); at the tuning's speed 0 to 11 out of 826 to 895 (1.3 in a hundred at the most, thirteen runs of the twenty 2 or fewer), at a quarter of it 71 to 162, at a half 16 to 66, at twice 10 to 76. Once on the CPU adapter at real speed: held, 3 out of 860 at the tuning's speed (149, 43 and 50 at the others).
  **Not held, and left so by the user** (2026-12-05, asked whether the rule should be changed, left, or the levels measured first: "Leave the rule"): a pair of scales in a level whose pans come to rest reading within about 45 particles of their `need` apart would hunt at its stop and throw out a twentieth to a fifth of its water, for a player as for a tool. Thirteen pairs are in the levels and none was measured for it; the plays and the stuck hunts have not shown it. What would close it is a change to `src/parts/scales.js` (a stop held to once it is come to, or the stride kept at a stop), which is not to be made unless the user asks again.
- **The crate's check on the liquid failed the slow machine in two places, and both were the check's.** The full check of 2026-11-28 was the first to run the trough's half on the CPU adapter
  (it was written after the full check of 2026-11-21). **"It stays on the plate with a stream running over it for 60 seconds of the game: the plate down in every frame"** read 294 of 302 frames, and
  299 of 302 run again alone. Traced: 276 of 302, the crate afloat throughout and going between y 436.9 and 442.9 (it rests at 442), the plate up and its board shut for about a second once. That
  minute ran at four times speed, where a frame on the CPU adapter is twelve steps; at real speed the same trace read 1,203 of 1,203 there and 3,605 of 3,605 on the GPU (903 to 905 of as many at four
  times speed on the GPU), the crate between 440.9 and 442.9. The check now runs that minute at real speed: 1,202 of 1,202, 1,204 of 1,204 and 1,203 of 1,203 on the CPU adapter, and a mouth two tiles
  wide still fails its bar (0 of 3,607 frames). **"Never jumping, and settled with the water: it bobs no further than the water beside it, and never twitches"**, the basin's and as old as the crate,
  held in the full run and then failed in 2 of the 4 whole runs made after it, and in 2 of 21 runs of its half alone (`--only basin`, new), each time by one turn 0.50 s after the move before it under a bar of half a second,
  the water beside the crate going 12 and 14 pixels, the most seen; of the other 19, 12 turned, 0.55 to 0.85 s after, and 7 did not turn. Its bar is now 0.4 s, and the check says its quickest turn. With the crate's reading taken raw
  (`CRATE.slack` 0 and `CRATE.smooth` 0.001, put back for the count and taken out) it turned 0.05 and 0.10 s after on the CPU adapter and 0.02 on the GPU and failed (8, 8 and 5 twitches). **Not known:**
  why that check held in every run on record before (5 of 5 on the CPU adapter when it was written, and the full checks of 2026-11-18 and 2026-11-21) and failed 4 of 26 on 2026-11-29. The crate's rule was
  changed for the treadle on 2026-11-21 (a lip stepped up) and the game for the keel on 2026-11-27, and neither is shown to be the cause. The trough's other checks still run at four times speed and held
  in every run on the CPU adapter (the ten starts 10 of 10 in each of six whole runs); the whole mended check held there once, 20 checks in 23 minutes.
- **Two liquid checks were unsteady on the GPU and are mended,** each by a fault of its own and not the GPU's. The
  ice's (4 runs in 5): a reading under its bar said to two places, and the bar asked again of what was said. The pipe's (1 in
  5; 1 in 10 counted on 2026-11-20): its made-up basin's walls were lower than its spout, and a splash over them lay on the
  floor, counted as missing. `SOFT` in `tools/touched.js` is empty and the landing run plays every one on the GPU: the pipe's
  held 20 of 20 there and 2 of 2 on the CPU adapter, the ice's 10 of 10 and 3 of 3. Twenty of twenty says only that what is
  left is rarer than about one run in seven. And the pipe's check holds the tank's film at twice the most a tank was measured to keep
  (`POUR.keeps`): the old bar, that most itself, stood three particles over what these tanks kept and was never seen to fail.
- **The liquid on WebGL2 (`?gl`, `plans/webgl.md`) has been played by one person on one phone, and by the tools on one machine.** The user played level
  one with `?gl` on a Pixel 7a in Chrome, 2026-12-04, and said it plays perfectly and looks good (part 9; no frame time was read, and that Chrome likely has
  WebGPU, so WebGL2 was asked for there and not chosen). On 2026-12-03, on an M4 Pro: every
  level's play (the seventeen and the ten bonus levels), every kind's check on the liquid, the mixing, the tall level's and the scored tool on Cascade and
  Downpour held once each on it, the first time, and four plays with its counts in 16-bit floats (the plan's foot has the table); `tools/same.mjs`
  finds its water where WebGPU's is to the particle with 32-bit counts. Its post pass (`src/postgl.js`, part 6, 2026-12-04) holds every
  check of `tools/lens.mjs` that is not WebGPU's alone, and `--same` (part 7) finds its picture WebGPU's but for 17 pixels in 518,400 at the
  most, five held moments at three tiers, the same every run; moving pictures were not compared. A browser with no WebGPU is given it without asking (part 8, 2026-12-04), held in the tools' browser with no
  GPU (WebGL2 there is Chromium's on the CPU) and with `navigator.gpu` taken away; a browser whose WebGPU fails after it has taken a canvas's context
  (a device made and then refused) is not tried, and in `?flat` that canvas would then refuse WebGL2. WebKit 26.4, which has no WebGPU, ran its scene and ten seconds of level one at real speed with nothing on the console, and since part 8 chooses
  it by itself; Firefox 148, said here before to have none, has WebGPU on the game's page (it was read on `about:blank`, not a secure context) and
  plays on it; no phone but that one, no real Safari, no device without WebGPU but desktop WebKit and the tools' browser. The landing run plays four levels on it (`gl:play:*`); a level changed since is not played on
  it unless it is one of those.
- **The installed game has run on no phone and in no Safari.** The worker and the picture's cover were seen only in headless Chromium: not whether Safari
  serves a response kept with compressed headers, not Safari's `100dvh` or a fixed picture under its toolbar, not two tabs at once. Whether any browser grants
  `persist()` is not known (headless Chromium says false). Netlify's Node 22 was not run here (the folder is the same from 20.17 and 24.21). With a notch the frame
  overhangs the bottom safe-area inset by 1.4 pixels, as it did before. A first visit fetches every file twice (the page's load and the worker's own), about 1.7 MB
  as sent in all from the check's gzipping server (Netlify's brotli was not weighed). Part 5 of `plans/installed.md` (the user installs it on an iPhone or iPad and an Android phone, turns the network off and plays) is not done.
  Read 2026-11-21, and not tried: WebGPU is on by default in Safari on iOS 26 and iPadOS 26 and not before (WebKit, "News from WWDC25",
  https://webkit.org/blog/16993/news-from-wwdc25-web-technology-coming-this-fall-in-safari-26-beta/; the gpuweb implementation table agrees), so an older
  device gets the page's own message. A web app added to the Home Screen on iOS has its own counter of days of use for Safari's seven-day cap (WebKit,
  https://webkit.org/blog/10218/full-third-party-cookie-blocking-and-more/, updated 2020); that its storage is apart from Safari's, so that a save made in a
  tab may not follow to the installed app, is firt.dev's table, not Apple's (https://firt.dev/notes/pwa-ios/); WebKit's own storage post
  (https://webkit.org/blog/14403/updates-to-storage-policy/) says only that quota is the same and that a Home Screen web app helps a request to persist. The same
  table says iOS ignores the manifest's `orientation` and `display: fullscreen` (fullscreen falls back to standalone), and a WebKit bug on a truly
  fullscreen installed app (https://bugs.webkit.org/show_bug.cgi?id=264220, found through 280181, closed as its duplicate in 2026) is the nearest Apple-side word on
  fullscreen, and none on `orientation`: the upright card and the Home Screen window stand in, and none of it is confirmed by Apple or by a device.
- **A fault has been seen by nobody but a tool.** The device-loss half of `tools/fault.mjs` destroys the device from the page (`sluice.lose()`, `GPUDevice.destroy()`, reason `destroyed`) in
  a headless Chromium on the CPU adapter and on the GPU; a loss for any other reason (a driver reset, a GPU process crash, the machine sleeping, a tab given up by the browser) has not been
  seen, and no real one on any phone or in any Safari. No browser that refuses `localStorage` has been tried: the tool makes the read throw in Chromium (`Object.defineProperty` on `window`),
  as a private window or blocked site data are said to. The three messages and NOT SAVED were looked at as stills only, at 960 by 540 and at an emulated phone's 844 by 390. Whether the words
  read well, and whether a player given a RELOAD would not rather have the game go on, are the user's to say.
- **Every level was last hunted on 2026-11-30, of `726d765`, and the hunt comes to 117 of the 141 stages.** `tools/wander.mjs` on each of the seventeen in turn, on the GPU:
  7,623 places asked from and one finding, level five's lever3 at "the loop closed", which is the tool's and owed since 2026-11-14 (`plans/levels.md`: the play names the stage
  before its water is worked), so 56 of that stage's 111 squares were not asked from. No sweep comes to 24 stages: three of level one and five of three (places of their own),
  the golden gem of fourteen, five of fifteen (its play takes the wings in one order) and ten of seventeen (the golden gem, the great valve thrown and the ride's eight). Level
  five's last stage is asked from 3 of 127 squares, the rest sealed off from the top of its lift. A level changed since then has not been hunted. `plans/harden.md` has the table. **Level fifteen was hunted twice more on 2026-12-01, with its cold wing mended:** 473 and 472 places, the first with one finding and the second with none. The finding is the tool's: set down on the raft's ledge at 895, 98 at "all three", which turns lever3 off as that set-down did on 2026-11-30 too, the search in Node lost the exit (3 of 3 stronger searches, twice), and lost it from the raft's deck beside the lever as well; with the lever left on it lost nothing, and in the game on the GPU a body walked from the ledge onto the deck and back and had the lever on and gate three open 3.6 s on. Why the search finds the lever again in one hunt and not in another is not known.
- **The bonus section and Cascade have been played by nobody** (`plans/bonus.md`, built 2026-12-01). The title's button, the bonus grid, the readout and the cleared panel were looked at
  as stills, at 960 by 540 and at an emulated phone's 844 by 390 (the title's in dry mode, the level's and the panel's from a real pour on the GPU). Cascade's play held on the GPU (25
  checks of 25, five times, won at 47.8 to 49.5 s) and once on the CPU adapter (25 of 25, won at 47.2 s); its stuck hunt asked from 132 places and found nothing (the golden gem's stage is
  come to by no beat); its water was counted for ten minutes after a pour by `tools/water.mjs` and by the builder's own count, nothing moving. **Not known:** whether three gaps and three
  blocks is a game (the score is all or nothing unless a block is set late), whether the medals' shares (0.9, 0.75, 0.5) mean anything, whether a jar seventeen tiles tall is too tall to
  fly over, and whether the homage reads. The score is in no recording, so the watch report says nothing of it. No phone, no Safari.
- **Downpour has been played by nobody, and what its building was to prove it did not** (`plans/downpour.md`, 2026-12-01). The level in the game is the control arm's, with a
  gallery, its door beside the blocks' place, a stair back up to it and three wall pictures added by this session: the referee's script poured it three times each way (no block
  0.000; the west two blocks 0.520 to 0.521; the three 1.000, and 0.969 in a fourth pour), played it six times on the GPU, counted nothing moving from 30 s to ten minutes after a
  pour (3,376 alive, 368 gone, none in the gallery or on the stairs) and ran its proof; with the stairs' beat added its play held four times more on the GPU (29 checks, won at
  48.1 to 49.4 s, one of them at real speed) and once on the CPU adapter (29 checks, won at 48.7 s), its stuck hunt asked from 171 places in three stages and found nothing (the
  golden gem's stage is come to by no beat), and it was looked at as stills at 960 by 540 and an emulated phone's 844 by 390, the new picture in each of its four moves. **Not
  known:** whether a person finds the hop from the door as easy as the pilot does (out 15 to 47 pixels, up 25, a press, and back under a lintel into a way three tiles tall);
  whether the new picture reads as "set three planks here and the water goes to the jar"; whether the medals' shares (Cascade's) mean anything. A block set in the wrong place
  is taken back by touching it, and the play does not try that. The method arm's level, which landed first and also passed, is kept as a patch in `tmp/`, which git ignores.
  **The swap was pushed, at the user's word, before its landing run had finished** (`0c5c674`); that run, made on `main` afterwards with the level's files named, held 22 checks
  of 23 in 41 minutes and failed level sixteen's play ("the vine begins to grow", 28.8 s after the first block), while this session's referee and plays had the same GPU; played
  again alone, twice, it held (78 checks of 78, won at 377.1 and 385.3 s). **And of the experiment:** one run an arm, the control the quicker by nine minutes, so it shows nothing
  for counting the water as a way to build faster and does not show the reverse either; both arms had the score to read, which is itself a count, and a level of the main run,
  whose vessels latch or stop at one, was not tried.
- **Bonus levels B3 to B10 have been played by nobody** (`plans/bonus2.md`). Each met the bar in its builder's runs and again re-taken alone on the GPU by whoever merged
  it: the first-time player's tool silent, the pour tool's best 0.95 or more and nothing set under 0.1, a partial between, nothing moving for ten minutes, the play on the GPU
  and once on the CPU adapter, the stuck hunt (which, as for every bonus level, does not sweep the golden gem's stage: no beat comes to it). **Not known:** whether any of them
  is fun, whether the wall pictures read (the existing pictures only; none shows a fork, a tipper's throw across a chasm or a gate you cannot see); whether the progression of
  difficulty is what a player feels. **Said by their builders and left:** Balance's builder poured before running the first-time player's tool (it was silent then and on
  the final drawing); the scales in Balance take a fixed third of the tank, so "too much on the pan" is not graded; a crate in Deadweight and Waterworks is a key and not a
  timing; Catapult's and Waterworks' partials vary from pour to pour (0.42 to 0.61, 0.27 to 0.71), the tipper's throws' spread, where the other levels read alike; their jars
  hold a tenth of the tank or less, sized from a count. Phone and Safari not tried; the stills were looked at by whoever merged.
- **What the first-time player's tool said was right where the user has judged it, and what it found is mended and unplayed** (`plans/novice.md`). Held to what the user
  found by playing four versions of Downpour, it said each of those and three things more of the levels in the game, which the user, 2026-12-02, called "all correct": Downpour's
  west block the hardest hop, a walk right in its gallery ending at the valve with no block set, and in Cascade a gap left unplugged that could not be gone back to. All three
  are mended (a walkway under the blocks, the valve and exit on a dais, a stair back up) and the tool finds nothing in either level; of the mended levels the referee's script
  read Downpour 0.000, 0.521 and 1.000 three pours each and nothing in its gallery or on its stairs, the plays held four times on the GPU and once on the CPU adapter each
  (Downpour 30 checks, won at 48.8 to 50.2 s; Cascade 31, won at 82.1 to 84.5 s, its new beat climbing to the first room and back with the blocks still set), and the stuck hunts
  asked from 171 and 216 places and found nothing. **Nobody has played the mended levels.** Cascade's water was not counted again (its play's own pours hold: one gap open reads
  nought, the three plugged 0.95 or more). **Level eight has a finding nobody has judged:** the block at 33, 117 came off in 5 hops of 10 from the best place tried; it is listed
  in `tools/novice/known.json`, which `--strict` passes, and is neither mended nor called a fault. The other eighteen levels are silent (2026-12-02; the nineteen take 33 minutes
  together, Sluice ten of them, so the landing run asks only a level whose file has changed). **Not known:** hands of the first Downpour's block against the wall (7 of 10),
  since that level is gone; whether the 8 in 10, the fifth of a tank and the four-step press are the right lines (the press alone was set against something the user did by
  hand, and the 8 in 10 has called two blocks hard that a player found hard); anything past one player on keys in five sessions. The person-fine search comes to 158 of 159
  squares the recordings' players rested in; Sluice and the first Downpour had changed and were not asked. Levels with no block that are not scored are asked first contact
  alone. It reads no reaction time, no thumb, no pad; it does not know whether a picture is understood; and a block taken back at a touch is not in its hop.
- **The grown frame was seen as stills in headless Chromium alone** (2026-12-01: level one on the GPU in windows of 1500 by 900, 1920 by 1080 and 2000 by 1000).
  Not in Safari or Firefox, whose `round()` was not tried; not moving; not on a screen of two device pixels to a CSS pixel; and not with the browser zoomed, where
  no multiple is whole. Fullscreen was left to fit the screen, so on a screen that is no multiple of 480 wide its pixels are uneven, as they were.
- **Motion is unseen.** Every picture looked at was a still.
- **Two liquid checks failed the story's landing run of 2026-12-05 and are unsteady on `main` too.** Of 73 checks in 123 minutes on the GPU, `piece:tipperThrow` ("open" 0.061 for a card of 0.02 to 0.06) and
  `play:nine` ("with no block the yellow is lost through the gap": the wheel that wants yellow at 0.027 after 30 s for a bar of 0.02). Alone, each failed 1 run of 3 (the tipper 0.062; nine's vine had drunk 0.009).
  Turn about with `main` at `2d96e93`: the tipper's piece failed 1 of 4 on the branch and 3 of 4 on `main` ("caught" 0.171, 0.191 and 0.171 for a card of 0.12 to 0.17, "open" 0.065), so its card is narrower
  than its throws' spread and nothing of the story's; level nine held 12 of 12 on each, the wheel reading 0 to 0.007 on both. Neither is mended, and no cause for nine's two is known.
- **The story's pages have been seen moving by nobody** (`plans/story.md`, 2026-12-05). Stills of it in headless Chromium in dry mode alone, at 960 by 540, an emulated phone's 844 by 390 and a window of
  1500 by 900: never over the post pass on a GPU, on no phone, in no Safari, with no real pad. The comic's clock held under a phone's upright card is written and not checked. What a frame of it costs, and
  how long an install takes with the paintings in it, are not measured. The focus point and the motion of each panel of the five later pages were chosen from the paintings as stills and two were moved by a check; the gallery's `4 OF 6` is dim over a painting; a pad's RB is button 5 of a stand-in; the measuring tool does not fit coldstore's bent gutter and says so, and has measured no painting but these six and no layout but two by two. Whether the staging and the timing are good to watch is the user's to say (part 5).
- **The hints have been seen by nobody but a tool** (`plans/hints.md`, built 2026-12-04). The plate, the card and the marker were seen as stills in headless Chromium in dry mode on level one
  alone (960 by 540, an emulated phone's 844 by 390, a window of 1500 by 900), by their builder and by whoever merged; not moving, on no phone, in no Safari, with no real pad (LB is button 4 of
  a stand-in), and never over the real liquid or the post pass. Every level's steps are held to that level's play on the GPU, which says a player who plays as the play does is never pointed
  at a thing out of order; it does not say a hint helps. **Not known:** whether ninety seconds is right (five sessions of one player: the long stays were 65, 69, 91, 105 and 164 s); whether
  "what the room wants" is enough where the doing is a block (levels six to seventeen show the vessel the water must reach, never the gap); whether the card over the top of the view hides
  what the player needs; whether the shares put on ice and wells let a hint move on too soon or too late for a person. **Weak by design or by reading:** a room worked by a pipe, a tide or a
  float that reads worked from the start shows only what comes before and after it; Junction's wings in another order than its play's; a marker on ice or on a tipper stands where the thing
  was made and does not follow it as it melts or tips. No play was run on the CPU adapter with the hints in. Part 5 of the plan is the user's.
- **The help has been read by nobody** (`plans/help.md`, built 2026-12-04). It was seen as stills in headless Chromium alone: every page at 960 by 540, at an emulated phone's 844 by 390 and in a window of
  1500 by 900, and the title and the pause with their HELP plates, by `node tools/help/dry.mjs --shots`; its lessons were seen to move by the pixels of a frame, and the words not to. Not seen moving; on no
  phone (the phone is Playwright's emulation, which measures boxes and sends touches and cannot say whether a thumb finds a plate); in no Safari; with no real pad (a stand-in for `getGamepads`, and
  LB is button 4 of the standard mapping, which no real pad has been asked). **Not known:** whether the words are friendly and right, whether the eight lessons drawn for it read (`bucket`, `wheel`, `gem`,
  `exit`, `gift`, `flap`, `wants`, `jar`: each was looked at enlarged by its builder and by whoever merged it, and whether it reads is a person's to say), whether eleven pages is too many, and what a
  frame of it costs on a phone or on the GPU (`tools/help/dry.mjs` says it in dry mode on this machine). Part 4 of the plan is the user's.
- **The ending has been watched and heard by nobody.** Whoever built it and whoever merged it saw stills of the climb (its start, a third, two
  thirds, its end, the last screen, at 960 by 540 and at a phone's 844 by 390) and numbers: that the view goes up and never back, ends where the
  level says and stands there (Sluice's own play to its win with the curtain on, once on the GPU: 37.4 s, the view from y 1,170 to 5, no error;
  the great tank, thrown open for the ride, stands empty in the last view, its water in the tower). Whether thirty-seven seconds of it is good to watch, whether the list is read at that pace, whether the bands (84
  of the picture's 270 pixels) are too heavy, and whether the great valve half under the list's column matters are a person's to say. **The ear
  is measured and unheard** (`tools/hear.mjs`: the foot's wheel near and far, each side), and it is a change to how the game sounds: during the
  climb the foot's wheel fades, each cave's water is heard as the view passes it, and the tower's own streams have no voice. On no phone. On the
  CPU adapter the climb is counted in the game's steps, so it is about five times as long by the wall, and was not run there. The tuning
  panel's four numbers of the curtain are listed and changed by `tools/panel.mjs` and were not tried on a climb. Part 4 of `plans/ending.md`
  (the user watches it and hears it) is not done.
- **A film is held only by its numbers.** `tools/film/check.mjs` holds that a film is its size, its pace and its length to the frame, opens
  on what it was told to and has sound that is not over full; it is run by hand, since putting it in the quick check would change `package.json`.
  Whoever cuts a film as an agent sees it only as stills and has never heard its score: whether a cut is exciting, whether the score is music and
  whether the takes' own sound sits under it are a person's to say. The score's voices were tuned by figures (a peak, a mean), not by ear.
- **The report's thresholds were set on made-up recordings and two real sessions** (2026-11-15: a
  clean play of level one, and one with a dry tank burnt five times by the first valve). What a
  real player's hour reads like, and whether `WATCH`'s numbers call the right things, is not known
  until the user's sessions are read. No phone has posted a recording: only an emulated one.
- **Only a person can say** whether it is fun, whether it feels right in the hand, and
  whether it holds its frame rate.

## How a change lands

Merge commits. Each piece of work is built on a short branch of its own, cut from `main`:
an agent's worktree branch, or one named for the work. It is merged into `main` when it is
finished and `npm run land` is green on it, and the branch is then deleted. There is no
long-lived branch beside `main`: `juice`, where the game was grown, was deleted on
2026-11-14 once everything on it was in `main`. `origin` is `github.com/onion2k/water`,
private; `main` is not protected.

**Finished work is pushed to `main` without asking, and no pull request is ever opened.**
Given by the user on 2026-11-14 ("Push to main after work is completed. Never open prs in this
projects."), in place of the rule that taking `main` forward was asked for each time. It allows
merging a finished piece into `main` and pushing `main`. Finished is: merged up to
date with `main`, and `npm run land` green on it. It allows nothing else: work in progress is not pushed to `main`, and tagging is
still asked for each time. A builder agent in a worktree never pushes; whoever merges its part does.

**A change lands on `npm run land`, and the full check is run only when the user asks.** Given by
the user on 2026-11-18 ("Spending an hour or more to run test playthroughs for every change feels a
bit wasteful."; and, asked how often then, "Only when I ask"), in place of a full check started behind
every push. That rule was itself given on 2026-11-15 ("Building anything takes multiple hours at the
moment. That's unacceptable for small changes."), in place of `npm run full` being green before every
merge. `npm run land` is the quick check and then the checks that hold the files the change touched,
the ones with the real liquid on the GPU. `tools/touched.js` says which file asks for which
check, and a file it does not know is held by every one, so the map can make a change slow and
cannot let one through. A line is added there to make a kind of change quicker, never to get one
change past a check. Nothing is started behind a push. When the user asks for the full check it is
run on `main`, on the CPU adapter, with nothing else on that adapter, every stage run whether or not
one before it failed, and each stage's result is said; a red one is the next thing mended, before
anything else lands, and is said to the user with the check's name and its numbers. The last was on 2026-11-28, of `1480cf3`, with seventeen levels: twenty-five of its twenty-six stages held, in 126 minutes (32 of them the lens, 67 the ten kinds' checks on the liquid), and the plays of levels eleven to seventeen were then played once each on the CPU adapter, one after another with nothing else on that adapter (136 minutes: 9, 15, 14, 12, 21, 20 and 45), and every check of every play held (59, 47, 63, 53, 74, 78 and 56; won at 308.9, 253.3, 289.9, 191.2, 333.8, 382.4 and 683.5 s of the game). The stage that failed was the crate's check on the liquid, by faults of the check's own in two places, both mended (_What is not held_). The one before it was on 2026-11-21, of `71aa5ac`, with ten levels: all twenty-four stages held, in 85 minutes, 62 of them the lens and the nine kinds' checks on the liquid, which the landing runs had held on the GPU. It plays level one alone. The plays of levels two to ten were each played once on the CPU adapter on 2026-11-21, by hand, of `1233bcb`, one after another with nothing else on that adapter (98 minutes of play): two, three, five, six, seven, eight and nine held (3, 8, 9, 11, 7, 17 and 12 minutes); ten's (25 minutes) failed one check that was the play's and is mended; four's (6 minutes) fails one check there every time, which is under _What is not held_. The one before it, on 2026-11-18 of `32a8c41`, held all twenty in 69 minutes, and the run before that stopped at the house check, on a test that raced on a slow machine: that was all the slow machine found. What this
gives up: `main` may hold a change the CPU adapter would have refused (its readings come 12 steps
late, and a slow frame may have no step of the game in it) for as long as nobody asks, and a report
does not say the slow machine was tried unless it was.

**A push to `main` is a Netlify build and a public deploy,** within a few minutes: `node tools/ship.mjs` with Node pinned to 22 in `netlify.toml`, which
publishes `dist/` alone. A failed build leaves the last deploy up (Netlify's docs, cited in `netlify.toml`). After a landing that changes what ships (a file the
ship tool lists, `index.html`, the worker), the live `sw.js` is read, and `node tools/offline/dry.mjs --at https://aqua.ooer.com/` run, by whoever merges.
`npm run land` runs `tools/offline/dry.mjs` among the page checks when `index.html` or another file of the page changes, and by itself when the worker, the ship tool or the page's side of it does.

**A check that fails once and passes when run again is said, not hidden,** in a landing run or a full one. The check
that failed is named in the report and in the plan it belongs to, with its numbers, and the
push waits on the user if the failing check is in what the change touched.
