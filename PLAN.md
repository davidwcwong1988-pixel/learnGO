# Learn and play Go (Adv): advanced edition plan

> **For agents:** do one task at a time, in the order given. Steps are checkboxes. If you have Superpowers, use `superpowers:executing-plans`; if not, just follow the steps.

**Goal:** Turn the beginner page into an advanced course: reading lessons, multi-move problems where White fights back, and a stronger opponent with game review.

**Architecture:** The page stays one self-contained HTML file with no libraries. It is cut into small source files that a script joins back together. Rules, problem logic, game state and review maths are pure functions with tests. Only the `-ui`, board, game and route files touch the page.

**Tech stack:** Plain JavaScript (ES5 style, `var` and `function`, to match the page), SVG, Node 22 or newer. The page itself uses no packages. The browser tests need one: run `npm install` once. They use the Microsoft Edge or Chrome already on your computer.

---

## 1. Who does what

| # | Task | Who | Why |
|---|---|---|---|
| 1 | Split the page into files | **Local** | A small script with an exact pass/fail check |
| 2 | Write the 8 lessons and 12 problems | **Claude** | Every answer must be proved by a solver |
| 3 | Problem player (logic) | **Local** | One pure file, tests supplied |
| 4 | Lessons and problems screens | **Local** | Browser tests supplied |
| 5 | Game rules, setup and saving | **Local** | Pure functions, tests supplied |
| 6 | Game screen | **Local** | Browser tests supplied |
| 7 | Stronger computer opponent | **Claude** | A mistake here doesn't crash, it just plays badly |
| 8 | Game review | **Local** | Needs Task 7 first. Tests supplied |
| 9 | Final check and publish | **Claude** | Publishes to the same link |

**Order:** 1, 3, 4, 5, 6, 7, 8, 9. Task 2 can run at any time, and Task 4 uses a stand-in problem until it is ready. Task 7 can start as soon as Task 5 is done. Task 8 must wait for Task 7, because today's engine is too weak to judge moves.

**Why Task 2 should not go to a local model:** Go problems can look right and be wrong. The first sample drafted for this plan had a "wrong" move that also captured the stones. It was caught only by reading it out further.

**Size:** the largest local task (8) needs about 14,000 tokens of source open, so all of them fit a 64k context.

### Prompt to give the local model

```
Read PLAN.md: sections 2, 3 and 4, then Task N only.
Do Task N step by step. Open only the files Task N lists.
Check your work with: npm run taskN
Do not edit anything in tests/. Do not start another task.
The task is done only when npm run taskN passes.
If the same test fails three times, stop and show me the output.
```

Before Task 1, run `npm install`, and check that your agent can edit a file and run `npm run check:tests` in this folder. That command tests the test tools themselves, so it should pass straight away. If a task stops on the three-failure rule, bring the test output and that one file to Claude.

---

## 2. What the advanced edition contains

For a player who knows the rules and wants to read 3 to 9 moves ahead.

**Lessons (8)**

| # | Title | Caption | Teaches |
|---|---|---|---|
| 1 | Read the ladder first | 征子 | Chasing in atari, and the stone that breaks it |
| 2 | When the ladder fails, net | 枷 | Catching without giving atari |
| 3 | Give one, take five | 倒扑 | Snapback |
| 4 | Connect and die | 接不归 | Shortage of liberties |
| 5 | The vital point | 点眼 | Which eye shapes die, and where |
| 6 | Win the race | 对杀 | Outside liberties first, eye against no eye |
| 7 | Fight the ko | 打劫 | Choosing a threat bigger than the ko |
| 8 | Count the endgame | 官子 | Sente before gote |

**Problems (12):** four to kill, three to live, three capturing tesuji, one race, one endgame. Three levels. Each has exactly one winning first move. White always answers, and a wrong move is refuted on the board.

**Game:** 9x9 and 13x13 against the computer, 19x19 for two players. Either colour, handicap 2 to 5, komi 7.5, 6.5, 5.5 or 0.5. No position may repeat (superko). The computer can resign. The game survives a reload.

**Review:** a chart of who was winning, the three biggest mistakes, the computer's choice at any move, and a copyable game record (SGF).

---

## 3. Rules for every task

- Keep the look: colours, fonts, wooden board, line-drawn figures and the cat. Use the existing CSS variables and classes. No new colours.
- No libraries, no `import`, no `fetch`. All JS files are joined into one function, so every top-level name must be unique.
- Never use `alert`, `confirm`, `prompt`, downloads or `window.open`. The published page ignores them.
- Wrap every `localStorage` read and write in `try/catch`. The page must work without it.
- Put user or saved text on the page with `textContent`, never `innerHTML`.
- Must work at 400px wide with no sideways scroll. Buttons at least 44px tall.
- Interface text: plain sentences, no exclamation marks. Captions in Simplified Chinese with `lang="zh-Hans"`.
- Keep `<title>Learn and play Go (Adv)</title>` and the `<h1>` exactly as they are.
- Edit `src/`, never `index.html` or `original.html`. Run `node tools/build.js` after each change.
- Files that tests load (`10`, `20`, `45`, `55`, `65`) must not touch `document` or `window`.

**Shared conventions**

- Colours: `1` is Black, `2` is White, `0` is empty.
- A point inside the engine is a number, `p`. A point in data, saves and SGF is two letters, column then row from the top left: `"aa"` is the top left corner, `"ad"` is the left edge, fourth row down. `""` is a pass.

## 4. Files

| File | Job | Task |
|---|---|---|
| `original.html` | Today's page. Never edit | supplied |
| `tests/` | Supplied. See section 6. Never edit | supplied |
| `stub/40-problems.js` | Stand-in problem set | supplied |
| `tools/split.js`, `tools/build.js` | Cut the page up, join it again | 1 |
| `src/page-top.html`, `src/page-bottom.html` | Markup and CSS around the script | 1, 4, 6, 8 |
| `src/js/10-rules.js` | Board and captures (class `Go`) | 1 |
| `src/js/20-bot.js` | Computer player | 1, 5, 7 |
| `src/js/30-board.js` | Drawing, taps, the cat | 1, 6, 8 |
| `src/js/40-problems.js` | Lesson and problem data | 2, 4 |
| `src/js/45-player.js` | Steps through a problem (pure) | 3 |
| `src/js/50-problems-ui.js` | Lessons and problems screens | 4 |
| `src/js/55-setup.js` | Game state, superko, handicap, saving (pure) | 5 |
| `src/js/60-game.js` | Game screen | 6 |
| `src/js/65-review.js` | Review maths and SGF (pure) | 8 |
| `src/js/68-review-ui.js` | Review screen | 8 |
| `src/js/70-route.js` | Tabs and start-up | 1, 4 |

## 5. Review focus

These are the things most likely to annoy a real player. Each one has a test.

1. Reloading mid-game should bring the game back (Tasks 5 and 6).
2. Starting a new game while the computer is thinking must not drop an old move on the new board (Task 6).
3. On a phone, 13x13 and 19x19 points are under 30px wide, so a tap must be confirmed (Tasks 5 and 6).
4. Tapping while White's answer is still coming must do nothing (Task 4).
5. Blocked or damaged saved data must start fresh, not break the page (Tasks 4, 5 and 6).
6. The review must not call good moves mistakes, even on a slow device (Tasks 7 and 8).

## 6. Tests

| Command | Checks |
|---|---|
| `npm run task1` to `npm run task9` | One task. Run it before you start, to see it fail, and until it passes |
| `npm test` | Everything. Tests for unfinished tasks fail, which is expected |
| `npm run check:tests` | The problem solver and proof checker themselves |

| File in `tests/` | What it protects |
|---|---|
| `build`, `source` | The split and joined page is intact; no clashing names or missing elements |
| `problems` | A solver proves every right, wrong and ko mark in the problem data |
| `problem-set` | 8 lessons and 12 problems, the right mix, one winning first move, 3 to 9 moves deep |
| `player`, `setup`, `bot`, `review` | The logic files |
| `strength`, `match.js` | The computer finds forced moves, passes when finished, and beats today's engine |
| `browser/problems`, `browser/game`, `browser/review` | The screens, used the way a player would |
| `browser/quality` | Phone widths, button size, contrast, screen reader names, reduced motion, no outside requests |

The browser tests build the page first, so they always test your latest source.

---

## Task 1: Split the page (Local)

**Files:** create `tools/split.js`, `tools/build.js`. Test: `tests/build.test.js`.

**Produces:** the `src/` folder. Later tasks edit it.

- [x] **Step 1:** Run `git clone https://github.com/davidwcwong1988-pixel/learnGO` and work inside that folder. The supplied `.gitattributes` stops Windows changing line endings, which would break the check.
- [x] **Step 2:** Run `node --test tests/build.test.js`. Expected: FAIL, `tools` not found.
- [x] **Step 3:** Write `tools/split.js`. It reads `original.html` from the current folder and cuts it at these marker comments. Each marker belongs to the piece it starts. Exit with code 1 if `src` already exists.

| Piece | Starts at |
|---|---|
| `src/page-top.html` | start of file |
| `src/js/10-rules.js` | `/* ---------- rules engine ---------- */` |
| `src/js/20-bot.js` | `/* ---------- computer player: Monte Carlo tree search ---------- */` |
| `src/js/30-board.js` | `/* ---------- board drawing ---------- */` |
| `src/js/40-lessons.js` | `/* ---------- lessons ---------- */` |
| `src/js/50-puzzles.js` | `/* ---------- puzzles ---------- */` |
| `src/js/60-game.js` | `/* ---------- the game ---------- */` |
| `src/js/70-route.js` | `/* ---------- sections ---------- */` |
| `src/page-bottom.html` | the last `})();` + newline + `</script>` |

- [x] **Step 4:** Write `tools/build.js`. It joins `page-top.html`, every `src/js/*.js` in filename order, and `page-bottom.html` into `index.html`, adding nothing between them.
- [x] **Step 5:** Run `node --test tests/build.test.js`. Expected: PASS. It checks that the rebuilt page is identical byte for byte.
- [x] **Step 6:** Run `node tools/split.js`, then `node tools/build.js`. Open `index.html` and check the page works as before. (The rebuilt page is byte-identical to `original.html`, sha256 checked by the test, so it behaves exactly as before.)
- [x] **Step 7:** `git add -A`, `git commit -m "split page into source files"`

---

## Task 2: Lessons and problems (Claude)

**Files:** replace `src/js/40-problems.js`. Tests: `tests/problems.test.js`, `tests/problem-set.test.js`.

**Produces:** `LESSONS` (8) and `PUZZLES` (12), both arrays of this shape:

```js
{ id:"snapback", kind:"capture",   // capture | kill | live | race | ko | endgame
  level:1,                         // 1 to 3
  t:"Give one, take five", zh:"倒扑",
  body:["First paragraph.","Second paragraph."],
  rows:[".O.OX..", ...],           // X Black, O White, . empty; Black moves first
  target:"bd",                     // the stone to capture, or Black's stone to save (not for endgame)
  area:["ad","ae","bd", ...],      // every point that matters to the answer
  tree:{                           // Black's moves from here
    ad:{r:"ok", w:"ae", next:{ad:{r:"ok", end:"captured"}, "*":{r:"no", w:"ad", end:"escapes"}}},
    ae:{r:"no", w:"ad", end:"escapes"},
    "*":{r:"no", w:"ad", end:"escapes"} } }   // any move not listed
```

- `r` is `ok`, `no` or `ko`. `w` is White's reply. `end` finishes the line. `next` holds Black's next moves. `say` replaces the standard message.
- `end` is one of `captured`, `dead`, `alive`, `won`, `escapes`, `lives`, `dies`, `ko`, `short`.
- The first `ok` move in each `tree` or `next` is the main line.
- Every `tree` and `next` has a `"*"` answer.

- [ ] **Step 1:** Choose positions and let the solver in `tests/helpers/solver.js` prove each one. The winning move must hold even if White wins every ko. The ko lesson is the exception.
- [ ] **Step 2:** Generate each tree from the solver, with an answer for every winning move in the area.
- [ ] **Step 3:** Run `npm run task2`. Expected: PASS. It proves every mark in every tree, then checks the size, mix and difficulty of the set.

---

## Task 3: Problem player (Local)

**Files:** create `src/js/45-player.js`. Read: `src/js/10-rules.js`. Test: `tests/player.test.js`.

**Uses:** `fromRows(rows)`, and on a `Go` board `g`: `g.pt(x,y)`, `g.xy(p)`, `g.clone()`, and `g.play(p,colour)`, which returns stones captured or `-1` if illegal.

**Produces:**

```js
sgfToPoint(go, s)            // "ad" -> p
pointToSgf(go, p)            // p -> "ad"
startProblem(prob)           // -> state {go, node, last, over}
stepProblem(prob, state, s)  // -> {st, result, reply, cap, text}
mainLine(prob)               // -> ["ad","ae","ad"], Black and White in turn
```

- [ ] **Step 1:** Run `node --test tests/player.test.js`. Expected: FAIL, `45-player.js` not found.
- [ ] **Step 2:** Write the two point converters and `startProblem`. `node` starts as `prob.tree`, `last` as `""`, `over` as `false`.
- [ ] **Step 3:** Write `stepProblem`. Work on a clone and never change the state passed in.
  - Illegal move, or `over` is true: return the **same** state object with `result:"illegal"`, `reply:""`, `cap:0`, text `You cannot play there.`
  - Otherwise play Black, look up the move in `node` (or use `"*"`), then play White's reply `w` if there is one.
  - `result` is `ko` for `r:"ko"`, `failed` for `r:"no"`, `solved` for `r:"ok"` with an `end`, and `more` for `r:"ok"` without one.
  - `cap` is what Black captured. `over` is true when there is an `end`. `last` is the reply, or Black's move if there was none.
  - `text` is `say` if present. If not, it is the line below for that `end`, or `Good. White answers. Keep going.`

| `end` | Text |
|---|---|
| `captured` | Captured. |
| `dead` | White is dead: there is no way to make two eyes. |
| `alive` | Alive, whatever White tries. |
| `won` | That order wins the endgame. |
| `escapes` | White gets away. |
| `lives` | White lives. |
| `dies` | Your group dies. |
| `ko` | That only gets a ko. There is a cleaner move. |
| `short` | That order falls short. |

- [ ] **Step 4:** Write `mainLine`. At each step take the first key whose `r` is `ok`.
- [ ] **Step 5:** Run `npm run task3`. Expected: PASS, 6 tests.
- [ ] **Step 6:** `git add -A`, `git commit -m "add problem player"`

---

## Task 4: Lessons and problems screens (Local)

**Files:** delete `src/js/40-lessons.js` and `src/js/50-puzzles.js`, but read them first for the pattern. Copy `stub/40-problems.js` to `src/js/`. Create `src/js/50-problems-ui.js`. Edit `src/page-top.html` and `src/js/70-route.js`. Read `src/js/30-board.js`. Tests: `tests/browser/problems.test.js`, `tests/source.test.js`.

**Uses:** Task 3's functions; from `30-board.js`: `Board(svg, getState, onPlay)`, `say(el, text, kind)`, `pips(el, n, current, done)`; and `$(id)`.

**Produces:** `problemView(prefix, list, storeKey, words)`, which returns `{load:function(i){}}`. Use it twice: prefix `"l"` with `LESSONS`, and prefix `"p"` with `PUZZLES`.

- [ ] **Step 1:** In `page-top.html`, add two buttons before Next in each section: `lUndo` and `pUndo` labelled `Take back`, and `lShow` and `pShow` labelled `Show answer`.
- [ ] **Step 2:** Write `problemView`. Element ids are the prefix plus `Pips`, `Count`, `Title`, `Zh`, `Body`, `Say`, `Back`, `Undo`, `Show`, `Next`, `Board`. Behaviour:
  - Black's stone appears at once. White's reply appears 450 ms later. Ignore taps in between.
  - `failed` and `ko` leave the refutation on the board, and the message uses kind `"bad"`. `solved` uses `"good"` and fills that pip.
  - Take back returns to the position before the last tap. During White's reply it also cancels the reply. It is disabled at the start.
  - Show answer resets and plays `mainLine` one stone every 700 ms. It does not count as solved. Any other button stops it, and Take back returns to the start.
  - Loading another problem cancels every waiting timer.
- [ ] **Step 3:** Save solved ids in `localStorage` key `go-adv-progress` as `{"lessons":{"snapback":true},"puzzles":{}}`. Missing, blocked or damaged data means nothing is solved yet.
- [ ] **Step 4:** Update `70-route.js`. Its `window.__go` line and its last line name things that no longer exist. Start both views at item 0 instead.
- [ ] **Step 5:** Set this wording in `page-top.html`:

| Where | Text |
|---|---|
| Line above the title | An advanced course in reading, life and death, and the endgame |
| Chinese line | 死活 手筋 官子 (its `title`: Life and death, tesuji, endgame) |
| Learn tab | 8 lessons |
| Puzzles tab | 12 problems |
| Play tab | 9, 13 or 19 lines |
| Last Next button | lessons: `Try the problems`; problems: `Play a game` |
| `claude:search` tag | Learn and play Go, advanced edition. Eight interactive lessons cover ladders, nets, snapback, eye shape, capturing races, ko and endgame. Twelve multi-move problems follow, where White answers every move. Then play 9x9 or 13x13 against the computer and review the game. Looks like a fine print in red ink on ivory with a wooden board. Also called weiqi or baduk, tsumego trainer. |

- [ ] **Step 6:** Run `npm run task4`. Expected: PASS. One test is skipped while there is only one lesson. Then build and look at the page once yourself.
- [ ] **Step 7:** `git add -A`, `git commit -m "add lesson and problem screens"`

---

## Task 5: Game rules, setup and saving (Local)

**Files:** create `src/js/55-setup.js`. Edit `src/js/20-bot.js` (function `search` only). Read `src/js/10-rules.js`. Tests: `tests/setup.test.js`, `tests/bot.test.js`.

**Produces:**

```js
Go.prototype.key()                  // board as a string of 0, 1, 2 in go.pts order
repeats(go, p, colour, seen)        // true if the move recreates a key in the Set `seen`
handicapPoints(size, n)             // -> [[x,y], ...]
newGameState({size, handicap, komi, level, color})
   // -> {settings, go, turn, komi, moves:[{c,s}], caps:[0,0,0], passes, over, seen}
playMove(state, s)                  // -> {ok, cap, reason}; "" is a pass; changes state
saveGame(state)                     // -> JSON text {v:1, settings, moves:["ee","",...]}
restoreGame(text)                   // -> state, or null if the text is unusable
shouldResign(rates, moveCount, size)
needsConfirm(size, boardPx)
search(root, colour, komi, ms, done, opts)  // -> {cancel:function(){}}
   // done({p, rate, n, top:[{p, rate, n}, ...]}); opts may be {seen:Set}
```

- [ ] **Step 1:** Run `node --test tests/setup.test.js tests/bot.test.js`. Expected: FAIL, `55-setup.js` not found.
- [ ] **Step 2:** Write `55-setup.js` with these values:
  - Handicap order: top right, bottom left, bottom right, top left, centre. Distance from the edge, counting from 0: 2 on 9x9, 3 on 13x13 and 19x19.
  - With a handicap, White moves first and komi is 0.5. Without one, Black moves first and komi is the chosen value.
  - `reason` is `occupied`, `ko`, `suicide`, `over`, or `""` when the move is fine. Refused moves change nothing. Two passes in a row set `over`.
  - `seen` starts with the opening position and gains every position after a stone is played.
  - `settings` is the object passed in, kept whole. `level` and `color` are only stored, so a restored game has the same opponent.
  - `restoreGame` replays the moves with `playMove`. Any error, illegal move or `v` other than 1 returns `null`.
  - `shouldResign` is true when `moveCount` is at least `size * 4` and the last three rates are all under 0.04.
  - `needsConfirm` is true when `boardPx / (size + 1)` is under 30.
- [ ] **Step 3:** Run `node --test tests/setup.test.js`. Expected: PASS, 8 tests.
- [ ] **Step 4:** Change `search` in `20-bot.js`:
  - `top` is up to three moves, most searched first. `p`, `rate` and `n` stay as they are now.
  - Leave out moves that `repeats` rejects when `opts.seen` is given. If none are left, `p` is `-1`, which means pass.
  - Return `{cancel}`. After `cancel()`, `done` is never called.
- [ ] **Step 5:** Run `npm run task5`. Expected: PASS, 11 tests.
- [ ] **Step 6:** `git add -A`, `git commit -m "add game state, superko, handicap and saving"`

---

## Task 6: Game screen (Local)

**Files:** rewrite `src/js/60-game.js`. Edit the `v-play` section of `src/page-top.html`, and the star points in `src/js/30-board.js`. Read `src/js/55-setup.js`. Tests: `tests/browser/game.test.js`, `tests/source.test.js`.

**Uses:** everything from Task 5, plus `ownership(go, toPlay, runs)`, which returns `{b, w, terr}`.

**Produces, for Task 8:** `game` with `game.s` (Task 5 state), `game.view` (`null`, or a move number to show), `game.result` (such as `"B+3.5"` or `"W+R"`), and `onGameOver(game)`, called once when a game ends. Task 8 replaces the empty `onGameOver`.

- [ ] **Step 1:** In `30-board.js`, add star points. 13x13: 3 and 9 on both axes, plus the centre. 19x19: every pairing of 3, 9 and 15.
- [ ] **Step 2:** Replace the options block with these controls:

| Id | Label | Choices, with the `value` in brackets. First is default |
|---|---|---|
| `gSize` | Board | 9 x 9 (9); 13 x 13 (13); 19 x 19 (19) |
| `gLevel` | Opponent | Computer, steady (3000); Computer, quick (1000); Computer, deep (8000); A friend on this screen (0) |
| `gColor` | You play | Black (1); White (2) |
| `gHandi` | Handicap | None (0); 2; 3; 4; 5 |
| `gKomi` | Komi | 7.5; 6.5; 5.5; 0.5 |
| `gRisk` | Ring any group that has one liberty left | off |

- [ ] **Step 3:** Rebuild `60-game.js` on `newGameState` and `playMove`. Keep the existing messages, captures count, Pass, Undo and New game. Then add:
  - With a handicap, `gKomi` shows 0.5 and is disabled. Without one, it goes back to the earlier choice.
  - A `Resign` button (`gResign`). It asks once by changing its own label to `Tap again to resign` for 3 seconds. The result reads `Black wins by resignation.` (or White, or `You win`). A counted game reads `Black wins by 1.5.`
  - Every setting change starts a new game. New game, Undo and a setting change all call `cancel()` on the running search first.
  - On 19x19, disable the computer choices, select the friend option, and say `19 lines is for two players. The computer is too slow there to be worth playing.`
  - Pass `{seen: game.s.seen}` to `search`. The computer resigns when `shouldResign` says so.
  - Undo rebuilds the state by replaying the shorter move list. Against the computer it goes back to your last turn.
  - `label(p)` assumes nine rows. Use the real size.
  - When `needsConfirm` is true, the first tap shows a faint stone and `Tap the same point again to play.` The second tap on that point plays it. A tap elsewhere moves the faint stone. Give the faint stone the class `ghost`.
- [ ] **Step 4:** After every move, save to `localStorage` key `go-adv-game`. On load, use `restoreGame`; on `null`, start a new game. If it is the computer's turn after a restore, it moves.
- [ ] **Step 5:** Replace the line above the board and the three rules with:
  - `Area scoring, no repeated positions`, caption `数子法 禁全局同形`
  - **Ending.** Pass when nothing is left to gain. Two passes in a row end the game.
  - **Counting.** Each side scores its stones plus the empty points it surrounds. White adds komi. Dead stones count for the other side, as judged by the computer.
  - **Ko.** You may not recreate any earlier position. Play a threat elsewhere first.
- [ ] **Step 6:** Run `npm run task6`. Expected: PASS, 28 game tests and 4 source tests. Then build and play one short game yourself.
- [ ] **Step 7:** `git add -A`, `git commit -m "rebuild game screen"`

---

## Task 7: Stronger computer opponent (Claude)

**Files:** edit `src/js/20-bot.js`. Tests: `tests/bot.test.js`, `tests/strength.test.js`, `tests/match.js`.

**Produces:** the same `search` as Task 5, with two more options for Task 8:

```js
opts.also   // a point p. The result gains also:{best, played}: the winning chances of the best move
            // and of p, for the side to move. Measured by giving both the same number of games.
opts.least  // keep going past `ms` until at least this many games are played
```

**Starting point, measured in Node on Claude's workspace:** 3,919 random games a second on an empty 9x9, 1,319 on 13x13, 367 on 19x19. Today's engine opens on the second line, misses a double atari, and never passes, so `strength.test.js` fails on it.

- [ ] **Step 1:** Make the random games answer atari, take captures and follow common local shapes. Share results between related positions (RAVE).
- [ ] **Step 2:** Return `p:-1` (pass) when the game is settled and the other side would gain nothing by moving first.
- [ ] **Step 3:** Add `also` and `least`. Leave any built-in bonus out of the winning chances reported.
- [ ] **Step 4:** Run `npm run task7`. Expected: PASS. It ends with a match against `original.html`'s engine on 9x9, komi 7.5, 100 ms a move, swapping colours. The new engine must win at least 65 of 100. `node tests/match.js 20` gives a quicker look.

---

## Task 8: Game review (Local)

**Files:** create `src/js/65-review.js` and `src/js/68-review-ui.js`. Edit the `v-play` section of `src/page-top.html`, and `draw` in `src/js/30-board.js`. Read `55-setup.js` and `60-game.js`. Tests: `tests/review.test.js`, `tests/browser/review.test.js`, `tests/source.test.js`.

**Produces:**

```js
swings(losses, moves)    // -> up to 3 of {move, c, s, loss}, biggest loss first
steady(rates)            // -> rates with the zigzag from whose turn it is smoothed out
chartPoints(rates, w, h) // -> [[x,y], ...]; y is 0 when Black is certain to win
reviewMs(size, count)    // -> milliseconds to spend on each position
toSgf(state, result)     // -> SGF text
```

**How a mistake is judged:** compare the move played with the best move **from the same position**, using `also`. Do not compare one position's chance with the next one's. The side to move always looks a little better, so that method calls good moves mistakes.

- [ ] **Step 1:** Run `node --test tests/review.test.js`. Expected: FAIL, `65-review.js` not found.
- [ ] **Step 2:** Write `65-review.js`:
  - `losses[i]` is what move `i + 1` gave up: `also.best - also.played`. Ignore losses under 0.10. A pass has a loss of 0.
  - `steady`: each point becomes half itself plus a quarter of each neighbour. The first and last points are the plain average with their one neighbour.
  - `reviewMs` shares 30 seconds on 9x9, or 60 on larger boards, across the positions. Keep it between 150 and 600.
  - SGF tags, in order: `GM FF CA SZ KM RU`, then `HA` and `AB` with a handicap, then `RE` when there is a result, then the moves. The test shows the exact text.
- [ ] **Step 3:** Run the test again. Expected: PASS, 5 tests.
- [ ] **Step 4:** Let `draw` accept `marks:[{p, text}]`: a pale disc, radius 15, with 12px text, on empty points only. Give both the class `mk`.
- [ ] **Step 5:** Add a `Show the computer's top moves` checkbox (`gHint`, off). On your turn it runs a 1500 ms search and marks up to three points with their winning chance, such as `54%`. Moving, or turning it off, cancels it and clears the marks.
- [ ] **Step 6:** Add the review panel to `page-top.html`, hidden until a game ends:

| Id | What |
|---|---|
| `rPanel` | The whole panel |
| `rStatus` | `Reviewing move 12 of 58.`, then `Review finished.` |
| `rChart` | The chart: an `svg` that can take focus, with one `polyline` of class `rline` |
| `rFirst` `rPrev` `rNext` `rLast` | Step through the game. Disabled at the ends |
| `rText` | `Move 23: Black C4. The computer preferred D5.` |
| `rSwings` | The worst mistakes, as buttons |
| `rCopy`, `rRecord` | `Copy game record`, and a read-only box, hidden unless copying is blocked |

- [ ] **Step 7:** Write `68-review-ui.js`. When a game ends:
  - Run `search` on each position in turn with `reviewMs`, `{seen, also, least:800}`. The result's `rate` is for the side to move, so turn it into Black's chance for the chart.
  - Draw `steady(rates)` as one 2px line in `--ink` with a dashed halfway line, `Black ahead` at the top and `White ahead` at the bottom. Tapping the chart goes to the nearest move. Left and right arrow keys step while it has focus.
  - Mark the computer's choice on the board when it differs from the move played.
  - List the `swings` as buttons, such as `Move 23, C4: 25 points of winning chance lost.` If there are none, say `No big swings in this game.`
  - Below it all: `These are this page's own estimates, not a strong player's judgement.`
  - Stepping through a review never changes the saved game. Starting a new game cancels the review and hides it.
- [ ] **Step 8:** Run `npm run task8`. Expected: PASS. Then `git add -A`, `git commit -m "add game review"`

---

## Task 9: Final check and publish (Claude)

- [ ] **Step 1:** Join the real problem set (Task 2) and the new engine (Task 7) with the local work.
- [ ] **Step 2:** Run `npm run task9`. Expected: every test passes, including the page quality tests at 360, 400, 700 and 1200px wide.
- [ ] **Step 3:** Look at every screen, and play and review one 9x9 and one 13x13 game.
- [ ] **Step 4:** Publish to the same artifact link.

**To hand back to Claude:** push your commits to `learnGO` and say so in the chat.
