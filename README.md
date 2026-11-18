# Aquaclysm

A jetpack platformer in bright pixel art. (The game is called Aquaclysm where a player sees its
name; in its code, its saves and this folder it is still Sluice, and `water`.) Fly between platforms, fly into a valve to open a tank,
and the liquid that pours out fills something that opens the next part of the level. One
level, four mechanisms: a bucket whose weight lifts a gate, a well that powers a lift, a
waterwheel that winds a door open, and a pit that has to be flooded to float across.

It began as a throwaway to find out whether the game is fun, and is being grown. It has no
build and no dependencies. `CLAUDE.md` says how it is changed and what is not yet held.

## Run it

    node serve.mjs          then open http://localhost:5190

Arrows or A/D to move, Up, W or Space for the jetpack, Down or S to turn the pack over and burn downwards (each can be changed in the settings, O), R to restart, M for sound. On a phone, landscape,
with on-screen buttons. The liquid needs WebGPU, and WebGPU needs localhost or HTTPS, so a
phone on the LAN needs the page put behind HTTPS (a tunnel will do).

- `?dry` runs with no liquid and no GPU, to look at the level and the player alone.
- `?soft` runs the liquid on the browser's CPU adapter: about a fifth of full speed, and the
  GPU is left alone. Chromium needs `--enable-unsafe-webgpu --use-webgpu-adapter=swiftshader`.
- `?flat` keeps the liquid and leaves out the post pass: the layers as they are before light and lens.

## Tinker

- `src/tuning.js` holds every game and liquid number: jetpack, gravity, liquid stiffness, how
  much each mechanism needs. Sound, light, effects and camera keep theirs at the top of their own files.
- `src/level.js` is the level, drawn with rectangles of tiles.
- `node tools/reach.mjs` plays the level without a browser and says whether it can still be
  finished and cannot be skipped. Run it after changing either file. `--map` prints the level as text.
- `node tools/play.mjs` plays it through in a headless browser with the real liquid, on the
  CPU adapter, and `node tools/look.mjs` takes a picture at a place. Both borrow Playwright
  from the game template's install.
- In the browser console, `sluice.teleport(x, y)`, `sluice.hold({ right: true, jet: true })`
  and `sluice.game` are there for poking at it.

## How it is made

- `src/game.js` is the game without its picture: player, valves, mechanisms. It runs in Node,
  and says what happened each step as a list of events.
- `src/liquid.js` is the liquid: particles simulated and drawn by WebGPU compute shaders. The
  game sees it only as sensors (particles counted inside a few boxes), a few steps late.
- `src/draw.js` is the pixel art, on 2D canvases either side of the liquid. A level says where
  it is open to the sky (`sky`, read by `src/places.js`): there it is a sunny works under a blue
  sky, and everywhere else the dark cave lit by its lamps. Things in front of the liquid are
  drawn with a dark outline (`src/ink.js`). `art/title.webp` is shown while it loads
  (`src/loading.js`). `src/fx.js` is
  the sparks, `src/lights.js` what gives light, `src/post.js` the last pass that lights and
  glows the lot, and `src/sound.js` the sound, all synthesised.
- `src/main.js` wires them together and owns the clock.

What is not held is in `CLAUDE.md`.
