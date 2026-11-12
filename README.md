# Sluice (prototype)

A jetpack platformer in pixel art. Fly between platforms, fly into a valve to open a tank,
and the liquid that pours out fills something that opens the next part of the level. One
level, four mechanisms: a bucket whose weight lifts a gate, a well that powers a lift, a
waterwheel that winds a door open, and a pit that has to be flooded to float across.

This is a throwaway to find out whether the game is fun. It has no build, no dependencies
and no gates. Once the design settles it is rebuilt on the game template.

## Run it

    node serve.mjs          then open http://localhost:5190

Arrows or A/D to move, Up, W or Space for the jetpack, R to restart. On a phone, landscape,
with on-screen buttons. The liquid needs WebGPU, and WebGPU needs localhost or HTTPS, so a
phone on the LAN needs the page put behind HTTPS (a tunnel will do).

- `?dry` runs with no liquid and no GPU, to look at the level and the player alone.
- `?soft` runs the liquid on the browser's CPU adapter: about a fifth of full speed, and the
  GPU is left alone. Chromium needs `--enable-unsafe-webgpu --use-webgpu-adapter=swiftshader`.

## Tinker

- `src/tuning.js` holds every number: jetpack, gravity, liquid stiffness, how much each mechanism needs.
- `src/level.js` is the level, drawn with rectangles of tiles.
- `node tools/reach.mjs` plays the level without a browser and says whether it can still be
  finished and cannot be skipped. Run it after changing either file. `--map` prints the level as text.
- In the browser console, `sluice.teleport(x, y)`, `sluice.hold({ right: true, jet: true })`
  and `sluice.game` are there for poking at it.

## How it is made

- `src/game.js` is the game without its picture: player, valves, mechanisms. It runs in Node.
- `src/liquid.js` is the liquid: particles simulated and drawn by WebGPU compute shaders. The
  game sees it only as sensors (particles counted inside a few boxes), a few steps late.
- `src/draw.js` is the pixel art, on two 2D canvases either side of the liquid.
- `src/main.js` wires them together and owns the clock.

## What is not held

- Nothing is measured: no frame budget, no load budget, no picture tests.
- The same seed does not give the same run. The game reads the liquid back from the GPU when
  it arrives, and when that is depends on the machine.
- There is no sound, no save, and no test beyond `tools/reach.mjs`.
