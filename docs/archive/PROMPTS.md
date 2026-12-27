> **Archived, December 27, 2026.** All of this is done. The current rules are in [AGENTS.md](../../AGENTS.md). Some paths and commands below no longer exist.

# Prompts for the local model

One prompt per task. All nine tasks are done. **Only the review fixes, round 2, are open.** The task prompts stay here for reference.

## Before the first prompt (you, once)

```
git clone https://github.com/davidwcwong1988-pixel/learnGO
cd learnGO
npm install
npm run check:tests
git checkout -b local-build
```

`check:tests` should pass with 21 tests. If it doesn't, stop there and send Claude the output.

- Use agent mode, with permission to edit files and run commands in this folder.
- Start a **new chat for every task**. Old chats fill the context window.
- Give the model at least 64k of context.

**Already started with an earlier copy of these prompts?** Commit your work, then run these three commands. The last one brings in Claude's finished files. Carry on with the next task from this version.

```
git fetch origin
git merge origin/main
npm run ready
```

If you haven't finished Task 1 yet, skip `npm run ready` for now. Task 4 runs it.

## After every task (you)

```
npm run task1
git diff --stat origin/docs/agents-update -- tests ready original.html
```

Use the number of the task you just finished. The first command must pass. The second must print nothing: if it lists a file, the model changed something it was told not to, so undo that with `git checkout origin/docs/agents-update -- tests ready original.html` and run the task again. Then `git push`. Run these before you push, because they compare your work with what is already on GitHub.

---

## Prompt for Task 1: split the page

```
You are working in the learnGO folder, a web page for the board game Go. Do Task 1 of PLAN.md and nothing else.

READ FIRST: in PLAN.md, sections 3 and 4 and "Task 1". Then tests/build.test.js.
DO NOT open original.html. It is long, and the plan gives every marker you need.

CREATE ONLY: tools/split.js and tools/build.js. Plain Node, no packages.
Skip step 1 of the task. The folder is already cloned.

WATCH OUT
- Find each marker with indexOf on the exact comment text in the plan's table. Do not use line numbers.
- The last piece starts at the LAST "})();" that is followed by a newline and "</script>". Use lastIndexOf.
- Read and write as utf8. Do not trim, reformat or add newlines. The rebuilt page must match byte for byte.
- split.js must exit with code 1 if the src folder already exists. build.js must sort the file names.
- Both scripts work from the current folder, not from their own location.

LOOP: run "npm run task1", read the first failure, fix your code, run it again.
Run one command at a time.

RULES
- Never edit anything in tests/ or ready/, original.html or PLAN.md. If a test looks wrong, stop and tell me why.
- If the same test fails three times, stop. Show me the failure and what you tried.

WHEN IT PASSES: run "node tools/split.js", then "node tools/build.js", then "npm run task1" again.
Commit with: git add -A, then git commit -m "split page into source files"
Finish by telling me: the files you created, the last test output, and anything you were unsure about.
```

---

## Prompt for Task 3: problem player

```
You are working in the learnGO folder, a web page for the board game Go. Do Task 3 of PLAN.md and nothing else.

READ FIRST: in PLAN.md, sections 3 and 4 and "Task 3". Then src/js/10-rules.js and tests/player.test.js.

CREATE ONLY: src/js/45-player.js. It holds functions and data only. It must not use document or window.
Write ES5: var and function, no import, no export, no arrow functions, no classes.

WATCH OUT
- Points in data are two letters, column then row: "ad" is x=0, y=3.
- go.play(p, colour) CHANGES the board and returns the number captured, or -1 if illegal. Always work on state.go.clone().
- For an illegal move, or when state.over is true, return the SAME state object you were given, not a copy.
- If the move is not a key in state.node, use state.node["*"].
- "cap" counts only what Black captured, not what White's reply captured.

LOOP: run "npm run task3", read the first failure, fix your code, run it again.
Run one command at a time.

RULES
- Never edit anything in tests/ or ready/, original.html or PLAN.md. If a test looks wrong, stop and tell me why.
- If the same test fails three times, stop. Show me the failure and what you tried.

WHEN IT PASSES (6 tests), commit with: git add -A, then git commit -m "add problem player"
Finish by telling me: the files you created, the last test output, and anything you were unsure about.
```

---

## Prompt for Task 4: lessons and problems screens

```
You are working in the learnGO folder, a web page for the board game Go. Do Task 4 of PLAN.md and nothing else.

READ FIRST: in PLAN.md, sections 3, 4 and 5 and "Task 4". Then these files, in this order:
src/js/40-lessons.js and src/js/50-puzzles.js (the old screens, for the pattern), src/js/30-board.js,
src/js/45-player.js, src/js/70-route.js and tests/browser/problems.test.js.
For the data format, read "Task 2" in PLAN.md. Do not open 40-problems.js. It is long and finished.
In src/page-top.html, read only the sections v-learn and v-puzzles, the header, the tabs and the claude:search tag.

CHANGE ONLY
- Delete src/js/40-lessons.js and src/js/50-puzzles.js.
- Run "npm run ready". It copies the finished 40-problems.js and 20-bot.js into src/js. Never edit those two.
- Create src/js/50-problems-ui.js.
- Edit src/page-top.html and src/js/70-route.js.
Do not touch src/js/60-game.js. That is Task 6.

DO IT IN THIS ORDER, running "npm run task4" after each step
1. The new buttons and the wording in page-top.html.
2. problemView showing a problem, and 70-route.js starting both views. Keep newGame() and route() as they are.
   Until this step is done the page stops with a script error, so expect every test to fail before it.
3. Black's move, White's reply after 450 ms, the solved and wrong messages.
4. Take back, then Show answer.
5. Saving progress.

WATCH OUT
- All files in src/js are joined into one script, so a function name used in two files breaks the page.
  60-game.js already uses: vsAI, newGame, status, refresh, snap, name, prompt, label, gamePlay, afterMove,
  pass, computer, aiPass, finish, undo. 30-board.js uses: draw, Board, mood, say, pips.
- Keep one list of timers. Clear it when another problem is loaded and when any button is pressed.
- During White's reply, ignore taps on the board, but let Take back work.
- To show Black's stone before the reply, draw a clone of the board with only Black's move on it.
- Wrap localStorage in try/catch, for reading and for writing. Saved data may be null, a list or a number.
- Use textContent for all text.

LOOP: run "npm run task4", read the first failure, fix your code, run it again. It builds the page for you.
Run one command at a time. The browser part takes about a minute.

RULES
- Never edit anything in tests/ or ready/, original.html, index.html or PLAN.md. If a test looks wrong, stop and tell me why.
- If the same test fails three times, stop. Show me the failure and what you tried.

WHEN IT PASSES, commit with: git add -A, then git commit -m "add lesson and problem screens"
Finish by telling me: the files you changed, the last test output, and anything you were unsure about.
```

---

## Prompt for Task 5: rules, setup and saving

```
You are working in the learnGO folder, a web page for the board game Go. Do Task 5 of PLAN.md and nothing else.

READ FIRST: in PLAN.md, sections 3 and 4 and "Task 5". Then src/js/10-rules.js, src/js/45-player.js,
tests/setup.test.js and tests/bot.test.js.

CREATE ONLY: src/js/55-setup.js. It holds functions only. It must not use document or window.
Write ES5: var and function, no arrow functions, no classes.
Do not edit src/js/20-bot.js. The function "search" is finished. If src/js/20-bot.js is not the finished one,
run "npm run ready" once.

DO IT IN THIS ORDER
1. key, repeats, handicapPoints, newGameState.
2. playMove, saveGame, restoreGame.
3. shouldResign, needsConfirm.
Check with: node --test tests/setup.test.js   (8 tests)
Then: node --test tests/bot.test.js   (3 tests, they use your repeats)

WATCH OUT
- repeats(): work on a clone and set clone.ko = -1 first. Compare the key AFTER the move with the Set.
- playMove(): check in this order: over, occupied, ko, suicide. Change nothing until the move is known to be fine.
- After a pass, set go.ko = -1. After a stone, set passes back to 0 and add the new key to seen.
- With a handicap, White (2) moves first and komi is 0.5.
- restoreGame(): one try/catch around everything. Return null for any text that is not a valid version 1 save.

LOOP: run "npm run task5", read the first failure, fix your code, run it again.
Run one command at a time.

RULES
- Never edit anything in tests/ or ready/, original.html or PLAN.md. If a test looks wrong, stop and tell me why.
- If the same test fails three times, stop. Show me the failure and what you tried.

WHEN IT PASSES (11 tests), commit with: git add -A, then git commit -m "add game state, superko, handicap and saving"
Finish by telling me: the files you changed, the last test output, and anything you were unsure about.
```

---

## Prompt for Task 6: game screen

```
You are working in the learnGO folder, a web page for the board game Go. Do Task 6 of PLAN.md and nothing else.

READ FIRST: in PLAN.md, sections 3, 4 and 5 and "Task 6". Then src/js/60-game.js, src/js/55-setup.js,
src/js/30-board.js, src/js/70-route.js and tests/browser/game.test.js.
In src/page-top.html, read only the section v-play and the style block just above it.

CHANGE ONLY: src/js/60-game.js (rewrite it), src/js/30-board.js (star points and the faint stone),
src/js/70-route.js (only how the first game is started), and the section v-play in src/page-top.html.

DO IT IN THIS ORDER, running "npm run task6" after each step
1. Star points for 13 and 19 in 30-board.js.
2. The setup controls in page-top.html, with the exact ids and values in the plan's table.
3. Two players taking turns with newGameState and playMove. Pass, captures, the score at the end.
4. The computer as opponent: either colour, cancel, and names of points on any board size.
5. Undo, New game, Resign, handicap and komi, the 19x19 rule.
6. Saving and restoring. Then the second tap on small screens.

WATCH OUT
- Keep the running search in one variable. Call cancel() on it before New game, Undo, Resign and every setting change.
- In the search callback, check that the game is still the same game before you play the move.
- p === -1 from search means the computer passes.
- When White is the player's colour, the computer must open the game, also after New game and after a reload.
- settings must contain size, handicap, komi, level and color, all as numbers.
- Undo: build a new state with newGameState and replay the shorter list of moves with playMove.
- The second-tap check uses the board's width on screen: getBoundingClientRect().width.
- The old file has a function called prompt. Do not keep that name.
- All files in src/js are joined into one script, so do not reuse a function name from another file.

LOOP: run "npm run task6", read the first failure, fix your code, run it again. It builds the page for you.
Run one command at a time.

RULES
- Never edit anything in tests/ or ready/, original.html, index.html or PLAN.md. If a test looks wrong, stop and tell me why.
- If the same test fails three times, stop. Show me the failure and what you tried.

WHEN IT PASSES (28 game tests and 4 source tests), commit with: git add -A, then git commit -m "rebuild game screen"
Finish by telling me: the files you changed, the last test output, and anything you were unsure about.
```

---

## Prompt for the review fixes, round 2

```
You are working in the learnGO folder, a web page for the board game Go. Fix the review comments and nothing else.

FIRST: git checkout docs/agents-update, then git pull.
READ: AGENTS.md, then REVIEW.md. Then find the comments with: git grep -n "REVIEW [0-9]" -- src

CHANGE ONLY: src/js/68-review-ui.js, src/js/60-game.js and src/page-top.html.
Do not rewrite these files and do not change their style.

DO IT IN THIS ORDER, one item at a time, running "npm run review" after each
Items 5, 6 and 7 in 68-review-ui.js and 60-game.js. Then item 10a in 60-game.js. Then items 8, 9 and 10b in page-top.html.
Delete each REVIEW comment when its item is fixed. One test stays red until all of them are gone.

WATCH OUT
- Item 6: with a friend, every turn is the player's turn. Against the computer, only when game.s.turn is humanColor().
- Item 7: gameState() is what every redraw uses. If the marks are not in what it returns, they disappear.
- Item 8: move the panel, do not copy it. Every id must exist only once. The chart and its texts stay as they are.
- Item 9: only #v-play changes. In lessons and problems the text stays first.

LOOP: run "npm run review", read the first failure, fix your code, run it again. Run one command at a time.
It opens a real browser and takes a few minutes.

RULES
- Never edit anything in tests/ or ready/, original.html, index.html or PLAN.md. If a test looks wrong, stop and tell me why.
- If the same test fails three times, stop. Show me the failure and what you tried.

WHEN "npm run review" PASSES (71 tests, 0 failures), run: node tools/build.js, then node tools/check.js, then npm test
Tick the round 2 line in AGENTS.md. Commit with: git add -A, then git commit -m "fix review comments 5 to 10"
Then: git push. Do not merge into main.
Finish by telling me: what you changed for each item, the last test output, and anything you were unsure about.
```

---

## Prompt for Task 8: game review

```
You are working in the learnGO folder, a web page for the board game Go. Do Task 8 of PLAN.md and nothing else.

READ FIRST: in PLAN.md, sections 3, 4 and 5, the "Produces" part of Task 7, and "Task 8". Do not open src/js/20-bot.js.
Then src/js/60-game.js, src/js/55-setup.js, src/js/30-board.js, tests/review.test.js and tests/browser/review.test.js.
In src/page-top.html, read only the section v-play.

CHANGE ONLY: create src/js/65-review.js and src/js/68-review-ui.js. Edit "draw" in src/js/30-board.js,
the section v-play in src/page-top.html, and small hooks in src/js/60-game.js if the plan's onGameOver is not enough.
65-review.js holds functions only. It must not use document or window.

DO IT IN THIS ORDER
1. 65-review.js. Check it with: node --test tests/review.test.js   (5 tests)
2. Marks on the board, then the "Show the computer's top moves" checkbox.
3. The review panel and stepping through the game.
4. The chart, the list of mistakes, then Copy.

WATCH OUT
- A mistake is also.best minus also.played, from ONE search at the position before the move.
  Never compare the winning chance of one position with the next one.
- search gives the chance for the side to move. For the chart, use 1 - rate when White is to move.
- Pass least:800 to every review search. Leave out "also" when the move was a pass.
- Review one position at a time. Start the next search in the callback of the last one.
- Stepping through the review must not change or save the real game.
- New game cancels the running review search and hides the panel.
- A game can end with no moves at all.
- gameState() in 60-game.js does not use game.view yet. When it is a number, show the board after that many moves.
- Set onGameOver in 68-review-ui.js. Do not declare it a second time: assign to it.

LOOP: run "npm run task8", read the first failure, fix your code, run it again. It builds the page for you.
Run one command at a time. The browser part takes about a minute.

RULES
- Never edit anything in tests/ or ready/, original.html, index.html or PLAN.md. If a test looks wrong, stop and tell me why.
- If the same test fails three times, stop. Show me the failure and what you tried.

WHEN IT PASSES, commit with: git add -A, then git commit -m "add game review"
Finish by telling me: the files you changed, the last test output, and anything you were unsure about.
```

---

## If the model gets stuck

Paste this in the same chat once. If it doesn't help, start a new chat with the task's prompt again. If that fails too, send Claude the test output and the one file it was working on.

```
Stop editing. Run the failing test once more and show me the exact error.
Then explain in three sentences: what the test expects, what your code does instead, and why.
Only after that, make one small change and run the test again.
```
