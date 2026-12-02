# Checks that find what a real player would find, before the user plays

State: done 2026-12-02: the tool is in the repo, its experiment run, the user has judged what it said of the levels in the game (all three right), the three faults are mended, and the landing run asks it of any level whose file has changed.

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
- [x] **1. The hands' numbers and the person-fine search:** `tools/novice/human.js`; `tools/reach.mjs`'s search takes a least hold and can say the cells a flight passes, and with
  neither asked for is what it was. Check: every level's proof unchanged; the trust test on the recordings.
- [x] **2. Hands and a slip,** with made-up levels (`tools/novice/levels.js`), seen failing first.
- [x] **3. Eyes and first contact,** the same; a pure `viewAt` in `src/camera.js`, held against the live camera at rest.
- [x] **4. The experiment:** the four Downpours built from their commits, Sluice, one to four, Cascade; what was said against the key; every finding on the played levels.
- [x] **5. Landed:** the check in `npm run check` (its seconds said), `CLAUDE.md` (the command, what a new level owes, what is not held), `npm run land`, merge, push. A miss is
  written here as plainly as a hit.
- [x] **6. The user's:** judge the findings on the levels they have played, and play Cascade against its predictions.

## Not built

An agent that plays from screenshots (the nearest thing to a first-time player, and the next step if these four questions miss things); a filter that makes the scripted plays
clumsy (the plays ask a precision the game does not, so it would fail what a person can do); any change to a level.

## The clock

| part | began | ended | what |
|---|---|---|---|
| 0 | 22:53 | 22:54 | the session read by `tools/watch.mjs`, the method arm's level looked at as it was, the key written |
| 1 to 3 | 22:54 | 23:09 | the search's least hold, the bench, the hold lengths, the trust test; hands, a slip, eyes and first contact, and their check with a level drawn right and wrong five ways |
| 4 | 23:09 | 23:29 | the tool on four Downpours, levels one to four, Sluice (twice, ten minutes each) and Cascade |
| 5 | 23:29 | 00:44 | the results and the project file written; the landing run, every check since `package.json` changed: 45 checks held in 73 min 7 s |

## What happened

**The instrument, first.** Flying no finer than a person (no hold under 12 steps), the search comes to 158 of the 159 squares the players of the recordings rested in: all 52 of level
one, 34 of 35 of two (the one not is afloat at 512, 388, and the search with its usual flights misses it too: the proof stands no real water), 38 of 38 of three, 19 of 19 of four, 15
of 15 of Cascade. Sluice and the first Downpour have changed since they were played and were not asked. **The press was calibrated on what the user did by hand:** asked to hold the
body in a block's cell for six steps, the hop came off in only 6 or 7 goes of 10 at Cascade's first gap, which the user set in a run of 39 seconds; at four steps (the tenth part
of their own presses of `place`) it is 8 to 10 of 10 from two dozen places, and four is what the tool uses. No other number was moved after a result was seen.

**Against the key.**

| the level as it was | the key | what the tool said | |
|---|---|---|---|
| the control's as built (`33bd19c`) | eyes; hands; a slip | **hands:** all three blocks, the best place tried 0 goes of 10. **eyes:** the vessel 47 tiles below the view and no picture. And first contact: right, then left, the valve 4.9 s in | hands and eyes as the key; **a slip not said** |
| with a landing and pictures (`0c5c674`) | hands; a slip; not eyes | **hands:** all three, the best 2, 5 and 2 goes of 10 from the landing. Eyes silent. And first contact, the valve 5.1 s in | hands and eyes as the key; **a slip not said** |
| with the door and the stairs (`0894fb9`), live | none | **hands:** the west block, 7 goes of 10 from the door's sill (the other two 10 of 10). **first contact:** right, then left, then right, then left: the valve 7.4 s in, and the exit after it | **three said where the key has none** |
| the method arm's (`47574bc`), played | first contact; eyes; not hands, not a slip | **first contact:** left from the start, the exit 0.5 s in; right, the valve 0.1 s in. **eyes:** the mouth 100 tiles above the view, the vessel under it, no picture. **hands:** the block against the wall, 7 goes of 10 (the other two 8 and 10) | first contact and eyes as the key; **hands said where the key has not** |

**Every fault the user found was found:** that nothing shows where the water goes (eyes, in both levels it was true of, and silent once there were pictures), that the blocks
could not be set without falling (hands, in both versions it was true of), and the run that was over in four seconds (first contact: a walk left from the start into the exit).

**It did not say what the key says in four places, and that is written as it is.**
- *A slip* is not said of the control's first two versions. It asks whether a stand can be come back to, and those versions have no stand at all, which hands says. The key
  was written wrong for what the question was built to ask; nothing was changed to make it come out.
- *Hands on the live level's west block* (7 of 10, a stand is 8): three of the ten hops missed the doorway on the way back and fell to the floor, and others came back with under
  a fifth of a tank. *Hands on the method arm's block against the wall* (7 of 10). Both are the furthest of three blocks from where a player stands, and both sit one go under
  the line; the line is this session's number and nobody's measurement.
- *First contact on the live level:* a player who drops into the gallery and walks right falls down the stairs, and at the foot a walk left meets the valve, 7.4 s from the start,
  having never stood at the door.

Whether those last three are false alarms or what a player will find is not known: nobody has played the live level. They are written down as predictions for the user's play.

**The levels the user has played without complaint.** One, two, three and four: nothing found (none has a block, and none is scored, so hands, a slip and eyes had nothing to
ask of them: first contact alone ran). Sluice: nothing found, on the second run. **The first run said two things of Sluice that were the tool's fault:** two of a gate's cells,
listed in the block's plan so that the rules' flood takes them as shut, were taken for places a player sets a block, because their gate is open in the stages after the great
valve; a planned place is now the player's only if nothing stands in it in any stage. That is one mend to the tool after a result, of a level outside the key. **Cascade,
a prediction:** three slips, one a block: once a player has dropped to the next room, the gap above can no longer be plugged (from 92, 70 and 47 of 241 resting places), and its
water is lost, so they begin again. Its three gaps are each a hop of 10 goes in 10, its pictures are in sight, and nothing is touched by walking first.

**By what was said beforehand:** not "it works" (the rows are not all as the key has them) and not "it does not" (no fault the user found is missed, and the played levels are not
buried: none, none, none, none and none). It finds what was found and says a little more, and the more is unjudged.

**What it costs.** A level of three stages takes about ten seconds; Sluice, of sixteen, ten minutes, nearly all of it the search of each stage twice over. Its own check takes six
seconds of the quick check.

**Not built, or changed from the plan:** the view a player has from a place is a function in the tool (`viewAt` in `tools/novice/eyes.js`, held against the live camera by the
check) and not in `src/camera.js`, so that nothing of the game is touched. Eyes is asked only of a scored level, and counts any picture a player can stand before, wherever it is.
First contact follows walking and falling alone. The hop does not model a set block being taken back at a touch.

**The user's judgement, 2026-12-02.** Told the three things the tool said of the levels in the game that the key had not allowed (the live Downpour's west block is the hardest to
set and to come back from; a walk right in its gallery falls down the stairs, and a walk left at the foot opens the valve with no block set; in Cascade a gap left unplugged cannot
be gone back to from the room below), the user said: "Those points are all correct." So the key was wrong of the live level and the tool was right: every finding of it that a
person has judged was real, and after the one mend (a gate's cells) it has raised nothing false on a level in the game. What stays unjudged is hands of the method arm's block
against the wall, at 7 goes of 10, since that level is gone; and the line of 8 in 10 has now called two blocks hard that a player found hard, which is two cases and no proof.
**The three faults are found and not mended:** no level was changed by this plan.

**The three faults mended, 2026-12-02** ("Yes, fix them"), each asked again of the tool, which found two faults in the mends themselves.
- *Downpour's west block:* a walkway of grate from the door's sill out under the three places, so each block is a hop straight up from under it. Hands: all three 10 goes of 10.
  The referee's pours are what they were: 0.000, 0.521 and 1.000, three each.
- *Downpour's walk to the valve:* first a curb a tile high before the stairs' hole, which did nothing (a player who drops in holding right arrives in the air, and a plain walk
  traced in Node showed it); then the valve and the exit on a dais a tile high at the foot, which a walk stops at. First contact: silent. The dais was first drawn under where a
  player lands off the walkway's end, and the play landed on its edge; it is three tiles further west.
- *Cascade's gap that cannot be gone back to:* a hole in the third room's floor to the hall, and a stair of six ledges in the rock from the third room to the first. A slip:
  silent. **The tool then found** that the stairs' door let a player who dropped into the first room and walked west reach the exit in 10.6 s; each door has a sill a tile high.
- Of both: the plays four times on the GPU and once on the CPU adapter (Downpour 30 checks, won at 48.8 to 50.2 s; Cascade 31, won at 82.1 to 84.5 s), the stuck hunts 171 and
  216 places, nothing found. From the user's "fix them" to the last of those measurements was 06:53 to 07:30, with the ways of working below written in the same stretch; the
  rework of 2026-12-01, found by playing, was 16:51 to 19:35.

**The other twelve levels, asked for the first time:** eleven silent, and level eight one finding (hands, the block at 33, 117, 5 goes of 10), judged by nobody and listed as
known. The nineteen levels take 33 minutes together.

**Written into the ways of working** (the user: "Yes, write them"): the order a level is made in, with the tool asked before anything is poured; that what the user finds by
playing becomes a check that would have found it; that a mend is asked again by the tool that found the fault; that a landing run has the GPU to itself. The referee's script
is kept as `tools/scored.mjs`. The landing run asks `tools/novice.mjs --strict` of a level whose own file has changed (`novice:<id>` in `tools/touched.js`), passing what
`tools/novice/known.json` lists. Not written here, and the user's to take up: the rules among these that are no game's in particular belong in the guardrails kit.

