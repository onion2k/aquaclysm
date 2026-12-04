# Aquaclysm

A jetpack platformer in bright pixel art. (The game is called Aquaclysm where a player sees its
name; in its code, its saves and this folder it is still Sluice, and `water`.) Fly between platforms, fly into a valve to open a tank,
and the liquid that pours out works something that opens the next part of the level. The
first level has four mechanisms: a bucket whose weight lifts a gate, a well that powers a lift, a
waterwheel that winds a door open, and a pit that has to be flooded to float across. The levels
after it add ice to melt, blocks that turn a stream, dyes that mix, scales, vines, locks and tides,
crates and rides, most of them in tall levels worked from the top down or the foot up. The title
screen lists every level there is.

It began as a throwaway to find out whether the game is fun, and is being grown. It has no
build and no dependencies. `CLAUDE.md` says how it is changed and what is not yet held.

## Run it

    node serve.mjs          then open http://localhost:5190

Arrows or A/D to move, Up, W or Space for the jetpack, Down or S to turn the pack over and burn downwards (each can be changed in the settings, O), R to restart, H (LB on a pad) on the title or the pause for the help, which says what each thing in the game does, M for sound, B (RB on a pad) to mark a moment in the session's recording, when a server is keeping one. On a phone, landscape,
with on-screen buttons. The liquid needs WebGPU, and WebGPU needs localhost or HTTPS, so a
phone on the LAN needs the page put behind HTTPS (a tunnel will do).

- `?dry` runs with no liquid and no GPU, to look at the level and the player alone.
- `?soft` runs the liquid on the browser's CPU adapter: about a fifth of full speed, and the
  GPU is left alone. Chromium needs `--enable-unsafe-webgpu --use-webgpu-adapter=swiftshader`.
- `?flat` keeps the liquid and leaves out the post pass: the layers as they are before light and lens.

## Play it, and keep it on a phone

The game is played at https://aqua.ooer.com. It needs a browser with WebGPU: Safari on an iPhone or iPad
needs iOS or iPadOS 26 or later, and an older one is told so by the page.

There is no install button in the game. A phone puts it on its home screen the browser's own way:

- **Android, in Chrome:** open the page, tap the browser's menu (the three dots) and choose the install item
  (Chrome's help calls it "Install and create shortcut", then "Install"; the wording differs between versions and devices).
- **iPhone or iPad, in Safari:** open the page, tap Share, choose "Add to Home Screen" (scroll the list if it is not in view),
  leave "Open as Web App" on, and tap Add.

Open it once from the home screen with a network and give it a few seconds on the title: the whole game is
then kept on the phone, and it starts and plays with no network. (A visit in the browser keeps it for the browser;
on an iPhone or iPad the installed app may keep its own copy and its own save, apart from Safari's, so a save made
in a tab may not be there.) A new version is fetched behind the game and arrives on the launch after next: the
first launch finds it, the second takes it, at the title. A level being played is never reloaded.

This is built and tested in headless Chromium; no phone or Safari has run it yet.

## Tinker

- `src/tuning.js` holds every game and liquid number: jetpack, gravity, liquid stiffness, how
  much each mechanism needs. Sound, light, effects and camera keep theirs at the top of their own files.
- `src/levels/` holds the levels, a file each, drawn with rectangles of tiles; `src/levels/index.js`
  lists them in the order they are played.
- `node tools/reach.mjs --level <id>` plays a level without a browser and says whether it can still be
  finished and cannot be skipped. Run it after changing a level or a number. `--map` prints the level as text.
- `node tools/play.mjs --level <id>` plays it through in a headless browser with the real liquid, on the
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
