# Installed: the game on a phone's home screen, played with no network

State: built. Parts 1 to 4 of 5 landed 2026-11-21: the live site keeps itself and plays with no network in a headless Chromium. Part 5 is the user's: no phone has seen it.

Agreed by the user in plan mode on 2026-11-21. Drawn up that day from `main` at `ed4718a`, on
Fable 5.2 (the house rule says a plan is made on `opus`; the session could not change its model,
and says so). Agreeing it is not a go-ahead to build: building is asked for apart, a part
at a time, by the `builder` agent on `sonnet`, each in a worktree cut from `main`. Levels eleven to
fifteen are being built in another session: nothing here touches `src/levels/`, `src/parts/` or a play.

## Context

The user asked on 2026-11-21 for the game to be "a proper SPA installable app with a manifest v3
json file, offline caching, etc.", installed on a device and playable offline, and for it to be
"properly fullscreen from the loading screen to the game screen. Right now the loading image isn't
scaled or clipped so there are black bars down the sides."

What is there already, read from the tree and the live site:

- **The manifest is there and is sound** (`manifest.json`: name, `display: fullscreen`, landscape,
  icons at 192 and 512 and a maskable one, every address relative), and `index.html` links it with
  the Apple tags. A web app's manifest has no version 3: "Manifest V3" is the name of Chrome's
  format for browser extensions, which this is not. Nothing of the manifest needs to change; it
  gains a check.
- **There is no service worker,** so nothing is kept for offline and the game cannot start without
  the network. This is the body of the work.
- **The game is deployed by Netlify to https://aqua.ooer.com on a merge to `main`** (the user,
  2026-11-21). There is no `netlify.toml`: Netlify publishes the repo's root as it stands. So
  `https://aqua.ooer.com/CLAUDE.md`, `/plans/watch.md`, `/tools/touched.js`, `/serve.mjs` and
  `/package.json` each answer 200 today (fetched 2026-11-21): **the private repo's files are public
  there.** Part 2 ends that.
- **The black bars are the frame's.** The picture sits in `#frame`, which is 16 by 9; on a phone of
  844 by 390 the frame is 693 wide and 75 pixels are left each side (worked out from the CSS, not
  measured). The picture is 1672 by 941.

Decided by the user in plan mode, 2026-11-21:

- The loading picture is scaled and cropped to cover the whole screen; **the game stays 16 by 9**,
  so a wide phone keeps its side bars beside the game, under the thumbs' buttons.
- It is planned and checked for **an iPhone or iPad and an Android phone**. A desk is as it was.
- Installing is offered **the browser's own way** (Chrome's install, Safari's Add to Home Screen).
  No button is added to the game.

## What is built

**A release is a folder, made by a tool.** The game in the repo stays as it is: plain modules, no
build, the dev server serving the root with nothing cached. `node tools/ship.mjs` writes `dist/`
(ignored by git): `index.html`, `manifest.json`, `icons/`, `art/`, every `src/**/*.js` but the
worker's own source, and `sw.js`. Netlify runs it and publishes `dist/`. A new level or module is
in the next release unasked, since the list is read from the tree each time, so the other
session's levels need nothing done here.

**The worker** is `src/worker.js`, a classic script with no imports that reads one constant,
`SHIP = { version, files: { '<path>': '<sha-256>' } }`. `tools/ship.mjs` writes `dist/sw.js` as
that constant followed by the file, so the worker's bytes change whenever any shipped file does.
`version` is the first 16 hex digits of a SHA-256 over every path and its bytes, in order.

- **Install** fetches every file past the HTTP cache, holds each to its hash, and keeps them in a
  cache named `sluice-<version>`. One file missing or wrong and nothing is kept: the old worker
  and its cache go on. A module graph is never half one version and half another.
- **Activate** deletes every cache named `sluice-` that is not its own, and no other. What is kept
  is one release (1.75 MB today: 1.35 MB of modules, the picture at 362 KB, the page and icons),
  two while a new one waits.
- **Fetch** answers only a GET to its own origin inside its scope: a navigation, whatever its
  query (`?level=`, `?dry`), with the kept `index.html`; a listed file from the cache, the query
  ignored; a listed file the device has thrown out, and everything else, from the network. A
  `POST` (the recording) is never answered by it.

**The page's side** is `src/offline.js`, a rule with no page of its own (it is handed the
browser's `serviceWorker` container, the address and a `reload`), wired in `src/main.js`.

- It registers `sw.js`, beside the page, only where the page is on `https:` or the address says
  `?worker` (for the check alone). The dev server and every tool are on `http://localhost`, so
  none ever runs behind a worker, and `tools/browser.mjs` blocks workers in its browser as well.
- **A new release is taken at the next launch.** It downloads behind the game and waits. A page
  that finds one waiting as it loads, and is still on the title, tells it to take over and reloads
  once, under the loading picture. A game being played is never reloaded.
- It asks the browser once to keep its storage (`navigator.storage.persist()`), so the save and
  the cache are not the first thrown out.
- `window.sluice.offline` is `{ state, version, kept }`, `state` one of `none`, `installing`,
  `ready`, `waiting`, `refused`.

**The picture covers.** In `index.html`'s `(pointer: coarse)` block, `#loading` is fixed to the
whole viewport (`inset: 0`, `100vw` by `100dvh`, `object-fit: cover`), over the thumbs' buttons
and under the upright card. It stays the frame's child, so `src/main.js` and the desk are
untouched; the no-WebGPU message still shows, since the picture is taken off before it. The crop
is anchored near the top (`object-position`), so the lettering, which is in the top two fifths, is
whole: a phone of 19.5 by 9 shows 82% of the picture's height and an iPad of 4 by 3 shows 75% of
its width, where the lettering takes 70% (read off the picture by eye; the builder measures it).

## Parts

Parts 1 and 2 share no file and may be built side by side. Each lands on `npm run land` green.

- [x] **1. The loading picture covers a phone's screen.** `index.html` (styles only),
  `tools/phone.mjs`. The crop is taste, so it is shown first: `tools/look.mjs --phone` with
  `?hold=8` at 844 by 390, 667 by 375 and 1180 by 820, before and after, sent to the user, and
  `object-position` set from what they say. Check: the phone check's "the loading picture, at both
  sizes" (line 735) now holds the picture's box to the whole viewport with a notch on either side
  and at an iPad's 1180 by 820, the frame still inside the safe area, and the card over the picture
  when upright; seen failing on today's styles. `tools/house.mjs` goes on holding that on a desk
  the picture is the frame's size.
  **Landed 2026-11-21.** Shown to the user at the three sizes, today's, cropped from the top and
  from the centre; they chose the centre (`object-position: 50% 50%`), which on a phone of 844 by
  390 cuts the top of the lettering's splash, and is the same picture as the top's at the other
  two sizes. The check ("the loading picture, covering the whole screen") failed 15 lines with the
  styles taken out and holds with them: the picture's box the viewport to the pixel at 667 by 375
  and 844 by 390 with no notch and one on either side, and at 1180 by 820; over the thumbs'
  buttons; under the card when upright. With no WebGPU the message shows over nothing (by hand,
  not in the check). Found and left: with a notch the frame overhangs the bottom inset by 1.4
  pixels, as it did before. Not seen on any phone: Safari's `100dvh` and a fixed picture under
  its toolbar are part 5's to say.
- [x] **2. The shipped folder, its worker, and Netlify publishing it.** New: `tools/ship.mjs`
  (exports `ship(to, { from })`; `npm run ship`), `src/worker.js`, `tools/offline.mjs`,
  `netlify.toml` (`command = "node tools/ship.mjs"`, `publish = "dist"`, Node pinned). Changed:
  `.gitignore` (`dist/`), `package.json` (the quick check runs `tools/offline.mjs`),
  `tools/touched.js`. Check, `tools/offline.mjs`, in Node: a folder shipped to a temp place holds
  the list and `sw.js` and nothing else of the repo; every file's hash is its bytes'; the version
  is the same for the same tree and another for one byte changed; the manifest's members are there,
  its addresses relative and each icon the size it says; then the real worker run in `node:vm`
  with stand-ins for `caches`, `fetch` and `self`: install all or nothing, a wrong hash refused,
  activate deleting only its own old caches, and every answer of fetch above. After it lands the
  live site is read: `/sw.js` 200, `/CLAUDE.md` and `/tools/touched.js` 404, the game loading.
  **Landed 2026-11-21, merge `5209a31`** (also `tools/land.mjs`, one line holding the map's new
  entries). `npm run land` held on the branch, every check since `package.json` asks for all, in
  53 min 13 s. The folder is the same from Node 20.17 and 24.21 (131 files, 1,745,396 bytes,
  version `a92169d8164d69ac`); Netlify's Node is pinned to 22, which was not run here. The live
  site, read after Netlify's first build: `/sw.js` 200 with that version, each of its 130 files
  fetched and equal to its hash, `/CLAUDE.md`, `/tools/touched.js`, `/plans/installed.md`,
  `/serve.mjs`, `/package.json` and `/src/worker.js` 404, and the game playing in dry mode in a
  headless browser with no request failed. Not held: the worker in a real browser (no page
  registers it until part 3; it has run only in `node:vm`, and that a response rebuilt with the
  network's headers is kept and served as it should be is part 3's page check to say).
- [x] **3. The page keeps itself and takes a new release at the title.** New: `src/offline.js`,
  `tools/offline/dry.mjs`. Changed: `src/main.js` (wiring, `sluice.offline`), `serve.mjs` (a
  `root` to serve, the repo's if not said), `tools/browser.mjs` (workers blocked unless asked,
  a `root`), `tools/offline.mjs` (the rule with a stand-in container: no worker in the browser,
  `http` without `?worker`, a waiting one on the title, one while playing), `package.json` (`full`
  runs the page check), `tools/touched.js` (`offline` among the page checks). Check,
  `tools/offline/dry.mjs`, in a real browser in dry mode, the folder served from a sub-path: the
  page reaches `ready`; the network is cut and the page reloaded, and the title comes up, a level
  is started by a press, the tuning panel opens (a module fetched late), with no request failed;
  then a second folder with one byte changed is served, and two loads later the page runs the new
  version with one cache left. `--at <address>` runs the first half against a live address.
  **Landed 2026-11-21, merge `32892cb`** (also `tools/land.mjs`, the map's new entries). `npm run
  land` held on the branch merged up to `main`, every check, in 55 min 18 s. What a real browser
  showed that Node's stand-ins had not:
  - **A new release is found only after the page has loaded,** so the launch that finds it runs
    the old one and the next launch takes it at the title and reloads once: the plan's "two loads
    later". A level started between the take and the change of control is not reloaded either.
  - **A response kept with the network's own headers is served back right** in Chromium: a kept
    module says `content-encoding` and the compressed length over a decoded body, and every file
    fetched through the worker is its hash, gzipped by the check's server and by Netlify (which
    sends brotli). The worker is as it was. Safari is not tried.
  - **A browser that blocks workers refuses the registration,** so a tool's page says `refused`
    where it is asked with `?worker`, and `none` everywhere else.
  - `serve.mjs` answers `index.html` for any path ending in `/`, and takes `compress`;
    `tools/browser.mjs`'s `open` takes `workers`, `root`, `base`, `compress` and `address`.
  The live site, with `node tools/offline/dry.mjs --at https://aqua.ooer.com/` after Netlify's
  build (18 lines, all held): `ready` with version `6091a17ac94aaa35`, one cache holding 138 of
  138 files; then with the network cut the title, a level started by a press, the panel, and
  level two by its address, 265 of 265 responses the worker's and none failed. 5.7 s to
  `window.sluice` from the network and 0.09 s from the cache, headless and dry. `persist()`
  answered false there, as headless Chromium does. Not held: any phone, Safari, two tabs at once.
- [x] **4. The project file and the README say it.** `CLAUDE.md`: the commands, the layout (the
  worker, the shipped folder, Netlify, that a merge to `main` is a deploy), the test API, the edge
  cases (a file the page loads from outside `src/`, `art/` and `icons/` is added to the list; no
  tool runs behind a worker; `?worker`), and under _What is not held_ what part 5 has not yet said.
  `README.md`: how it is installed on each phone. Then `tools/offline/dry.mjs --at
  https://aqua.ooer.com/` against the live site.
  **Landed 2026-11-21.** `CLAUDE.md` has the commands, _The release_ under Layout, `sluice.offline`
  and `open`'s new options in the test API, five edge cases, a paragraph under _How a change lands_
  and a bullet under _What is not held_; `README.md` has "Play it, and keep it on a phone", a
  draft for the user to edit. Looked up that day, each with its source in `CLAUDE.md`: WebGPU is
  in Safari from iOS and iPadOS 26 (WebKit); a Home Screen web app has its own counter for the
  seven-day cap (WebKit); that its storage is apart from Safari's, and that iOS ignores
  `orientation` and `display: fullscreen`, are a third party's table and a WebKit bug, not Apple's
  word. Chrome's install wording is Google's help page's and was seen on no device. Seen by the
  one who merged: the dev server's page asked for a worker says `refused`. `node
  tools/offline/dry.mjs --at https://aqua.ooer.com/` held again, 19 lines, against version
  `6091a17ac94aaa35`, which this part does not change (nothing it touches is shipped).
- [ ] **5. The user installs it** on an iPhone or iPad and an Android phone, turns the network
  off, and plays a level; and says whether the picture's crop is right on the device.

## Out of scope

Each named so it is not built by the way: the game's view widening to the screen (a plan of its
own, if wanted); painting the bars beside the game; an INSTALL button; a desk (the 960 cap, an
installed window); iOS launch pictures (`apple-touch-startup-image`, one PNG a device size); the
version shown on a screen; security headers in `netlify.toml`; minifying; recordings on the live
site (Netlify answers the post 404 and the page stops, as now).

## Verification

- `npm run check` with `tools/offline.mjs` in it; `npm run land` on each part (`index.html` asks
  for the page checks; the new files ask for `offline`).
- `node tools/offline/dry.mjs`, then again with `--at https://aqua.ooer.com/` once part 3 is live.
- Each new check seen to fail with its bug put back: a file left off the list; install keeping
  what it has when one fetch fails; the hash not asked; activate deleting nothing; a reload made
  while playing; the picture left in the frame.
- Said in the report, not gated: the seconds to `window.sluice` from the network and from the
  worker's cache, and the bytes a first visit fetches (every file twice: the page's load and the
  worker's own).
- **Looked up on the day it is built, with its source, not recalled:** Netlify's Node versions and
  how one is pinned; that a failed build leaves the last deploy up; whether iOS gives a home-screen
  app storage apart from Safari's (a save made in a tab may not follow); which iOS has WebGPU.
- **Not verifiable here, and said so:** Netlify's build, until the first push shows it (read from
  the live site, and the deploy log is the user's); anything on a real phone (part 5); iOS
  ignoring `orientation` and `display: fullscreen`, where the upright card and the home-screen
  window stand in.
