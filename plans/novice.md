# Checks that find what a real player would find, before the user plays

State: agreed 2026-12-01; part 0 (the user's session read, the answer key written) done; the tool, its experiment and the landing are to come.

Agreed by the user on 2026-12-01 in plan mode. It follows `plans/downpour.md`: Downpour passed every check twice over, and the user then found by playing what none of them held (a
first-time player cannot tell where the water will fall; nobody could set three blocks without falling), and the rework cost more than both builds. The user's direction: "I found the
fault by playing rather than watching. I want to get as close to a working playable level as possible before I test it, so the focus should be on automated checks that discover what a
real player might find."

## Where it stands now

- Every check plays with a scripted pilot that knows the level, changes its controls every sixtieth of a second and makes no mistake; the proof asks only whether a level can be
  finished. Nothing asks what a person who knows nothing, with a person's hands, runs into.
- **Real play is on disk:** `recordings/` holds five sessions, about 15 minutes, on levels one to four, seventeen, Cascade and the first Downpour.
- **A person's hands, from them** (holds paired on and off, 2026-12-01): the jet 12 steps at the tenth part and 50 at the middle (421 holds); a sideways hold 6 and 18; a press of
  `place` 4 and 8 (33 presses). The pilot changes its mind every step.
- The proof's search flies in holds of 4 to 33 steps between resting places, the tank filled at each (`search`, `exploreFrom` in `tools/reach.mjs`), and has no notion of a point in
  the air. What is on screen is a formula in `src/camera.js` (480 by 270, placed on the player, held to the level) with no function for it in Node.

## What is built: `node tools/novice.mjs --level <id>`

A report in Node, no GPU: sentences that name places, as the lint's do. Four questions a first-time player answers by playing, asked of the level without its script.

1. **Hands: is every action a hop from somewhere to stand, and back?** An action point is a place the level plans a block. With flights no finer than a person's, from each resting
   place: does a flight pass through the place's cell on under a set share of a tank, and end standing somewhere the place can be tried from again?
2. **A slip: is a fall a restart?** From every resting place of a stage, can a stand of every action point still be come to?
3. **Eyes: can they see what the action is for?** From each stand, is the water's mouth in view, and the vessel it is for? What is out of view wants a wall picture in view of the
   stand or on the way to it.
4. **First contact: what does walking and falling touch?** From the start, with left, right or nothing held: is the exit, or a valve whose water is lost, touched before any stand
   has been come to?

A report and not a gate until it has shown it can be trusted; `--strict` exits non-zero. Its working parts have a Node check with made-up levels, each seen to fail with the fault put
in, and that check joins `npm run check`.

## The answer key, written before the tool exists

What a real player did and said. The first three rows are the user's words of 2026-12-01; the fourth is read off their recorded session of that afternoon
(`recordings/2026-12-01T16-46-03-wvht.json`, by `node tools/watch.mjs`: one run of Cascade and four of the first Downpour, the method arm's level at `47574bc`, 3 min 21 s of play).

| the level as it was | what the user found | the tool must say |
|---|---|---|
| Downpour, the control's as built (`33bd19c`) | cannot tell where the water goes; cannot set the blocks without falling | eyes; hands; a slip |
| the same with a landing and pictures (`0c5c674`) | cannot set the blocks without falling | hands; a slip; not eyes |
| the same with the door and the stairs (`0894fb9`) | nothing yet | none of the four |
| Downpour, the method arm's (`47574bc`), played | "the player has no idea where the water will fall the first time they play the level"; and see below | first contact; eyes; not hands, not a slip |

**What the recording shows of the method arm's level.** It began the player on the hall's floor at tile 12, with the exit on the same floor at tile 4 and nothing on any wall. Run 1
ended by a win after 4 seconds: a walk left from the start into the exit, the tank never opened. So **first contact** must say that a walk from the start touches the exit before
anything is done. In run 4 (72 s) the player pressed the jet 15 times by (91, 1194), ran out of fuel 9 times within four tiles of (43, 1049), fell from (32, 1036) to (80, 1266) four
times and pressed `place` six times within two tiles of (32, 1037): they were setting blocks against the west wall at rows 129 to 131, a whole tank's burn over the apron, where the
level planned them at rows 142 to 146, seven rows over it. The planned places were a hop from a stand, so **hands** must not flag them and **a slip** must not either; what was wrong is
that nothing showed where the blocks go or where the water falls, the mouth 114 rows over the view and no picture on any wall: **eyes** must say so. Runs 2 and 3 (59 s and 27 s, 6 and
2 presses of `place`) are not read further.

**Cascade** was played once and won in 39 seconds with four presses of `place`; the user has said nothing against it. What the tool says of Cascade is written down as a prediction
for their next play of it, and is neither a hit nor a miss.

## What would count

Said before any of it is run.

- **The instrument is trusted first.** Where the user really came to rest in the recorded levels, the person-fine search must also come: 95 in 100 of the squares they rested in, or
  the tool is too strict and is mended before its findings are read.
- **It works:** every row of the key is said as the key has it, and on levels the user has played without complaint (Sluice, one to four) it raises no more than two findings a level
  that cannot be defended as real. Every finding there is listed for the user to judge.
- **It does not:** a fault the user found is missed, or the played levels are buried in findings.
- **Limits:** the key is one level in four versions; the hands are hold lengths alone (a reaction time cannot be read off a recording); eyes is geometry and wall pictures, not
  whether a picture is understood; a block touched again is taken back, and the hop's search does not model it.

## Parts

- [x] **0. The user's session read,** and the key above written before any of the tool exists.
- [ ] **1. The hands' numbers and the person-fine search:** `tools/novice/human.js`; `tools/reach.mjs`'s search takes a least hold and can say the cells a flight passes, and with
  neither asked for is what it was. Check: every level's proof unchanged; the trust test on the recordings.
- [ ] **2. Hands and a slip,** with made-up levels (`tools/novice/levels.js`), seen failing first.
- [ ] **3. Eyes and first contact,** the same; a pure `viewAt` in `src/camera.js`, held against the live camera at rest.
- [ ] **4. The experiment:** the four Downpours built from their commits, Sluice, one to four, Cascade; what was said against the key; every finding on the played levels.
- [ ] **5. Landed:** the check in `npm run check` (its seconds said), `CLAUDE.md` (the command, what a new level owes, what is not held), `npm run land`, merge, push. A miss is
  written here as plainly as a hit.
- [ ] **6. The user's:** judge the findings on the levels they have played, and play Cascade against its predictions.

## Not built

An agent that plays from screenshots (the nearest thing to a first-time player, and the next step if these four questions miss things); a filter that makes the scripted plays
clumsy (the plays ask a precision the game does not, so it would fail what a person can do); any change to a level.

## The clock

| part | began | ended | what |
|---|---|---|---|
| 0 | 22:53 | 22:54 | the session read by `tools/watch.mjs`, the method arm's level looked at as it was, the key written |
