> **Archived, December 27, 2026.** All of this is done. The current rules are in [AGENTS.md](../../AGENTS.md). Some paths and commands below no longer exist.

# Review, round 2

Round 1 (items 1 to 4) is fixed, and fixed well. Tasks 8 and 9 pass on a clean clone: 176 of 176 tests. The new code is clear, and correcting the contrast of the disabled Pass button was a good catch.

The page is usable as it is. These six items came from reading the review code and looking at the finished page. The tests now cover all of them.

**How to use this file:** each item has a comment in the source that starts with `REVIEW` and its number. Fix one item, delete its comment, and run `npm run review`. You are done when it passes: 71 tests, 0 failures.

| # | Where | What goes wrong for the player | Fix |
|---|---|---|---|
| 5 | `src/js/68-review-ui.js`, last listeners | After a game, just opening a setup menu closes the review | Listen for `click` on `gNew` and `gUndo` only, and for `change` on the five menus |
| 6 | `src/js/68-review-ui.js`, `hintSync` | With top moves on, a second search runs while the computer thinks. The computer plays weaker, and its own best moves show on the board | Search only on the player's turn |
| 7 | `src/js/68-review-ui.js`, `rDraw`; `src/js/60-game.js`, `gameState` | In the review, the mark on the computer's choice disappears when the mouse crosses the board | Keep the marks on `review`, let `gameState()` pass them on, and call `gBoard.render()` instead of `draw()` |
| 8 | `src/page-top.html`, `rPanel` | On a computer screen the step buttons are far below the board, so you can't see the board while stepping | Move the panel inside the `boardbox` div, right under the board, with the step buttons first |
| 9 | `src/page-top.html`, styles | On a phone the board comes after five menus and the rules | At 760px and below, show the board of `#v-play` first |
| 10 | `src/page-top.html`, styles; `src/js/60-game.js`, `refresh` | An empty record box shows, the mistake buttons touch, and Resign stays on after the game | `.rrec[hidden]{display:none}`, class `row` on `rSwings`, disable `gResign` when the game is over |

About 25 lines change, plus moving the panel. Nothing else needs rewriting.

**Good to know, nothing to fix:** a review plays at least 800 practice games per position, so that good moves are not called mistakes. A long 13x13 review takes about 2 minutes, and a long 19x19 one about 8. The player can step through the game meanwhile.

`npm test` now gives 176 passes and 9 failures, all from this review.
