# Review of Tasks 1, 3, 4, 5 and 6

Good work: the task tests pass on a clean checkout, `tests/` was not touched, and the files are small and clear. Four bugs got past the tests. The tests had gaps there, and they now cover all four.

**How to use this file:** each item has a comment in the code that starts with `REVIEW` and its number. Fix one item, delete its comment, and run `npm run review`. You are done when it passes: 64 tests, 0 failures.

| # | File | What goes wrong for the player | Fix |
|---|---|---|---|
| 1 | `src/js/55-setup.js`, `playMove` | Black takes a ko and White passes. Black then cannot fill the ko: the move is refused as a repeat | A pass ends the ko. Set `state.go.ko = -1` when a pass is played |
| 2 | `src/js/50-problems-ui.js`, `play` | After solving, one more tap replaces the good message with "You cannot play there." | Ignore taps when `st.over` is true, with no message |
| 3 | `src/js/50-problems-ui.js`, `show` | After Show answer finishes, Take back is disabled, and a tap is judged against the start position while the board shows the end | When the answer has finished: ignore taps, enable Take back, and let it return to the start. Solving then works as usual. The answer itself still doesn't count as solved |
| 4 | `src/js/60-game.js`, `computer` | In a hopeless game the computer passes and never resigns | End the game the way `resign()` does, with the human as the winner. Put the shared lines in one function, `endByResign(loser)`. Message: `You win by resignation.` |

About ten lines change in total. Nothing else needs rewriting.

## What else changed in this branch

- Tasks 2 and 7 are finished. The files are in `ready/` and already copied into `src/js`. Do not edit `src/js/20-bot.js` or `src/js/40-problems.js`.
- `stub/` is gone. The tests in `tools/` now use `ready/40-problems.js`.
- `npm test` now gives 146 passes and 26 failures: 6 from this review, 14 from Task 8, and 6 page-quality tests that Claude finishes in Task 9.

## Next

After this review passes, do Task 8. It no longer has to wait for anything.
