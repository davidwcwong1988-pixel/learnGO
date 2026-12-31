# learnGO

Source for "Learn and play Go (Adv)", an interactive page for the board game Go: 17 lessons, 25 problems, games on three board sizes, a review after each game, and a reader for game records (SGF) from elsewhere. The whole page is in English and Traditional Chinese, with a button to switch.

The page is finished and in use. To change it, edit the files in `src/`, then build and test.

| Path | What it is |
|---|---|
| `src/` | The page's source. `src/js/` is joined into one script in name order |
| `index.html` | The built page. Never edit it by hand |
| `AGENTS.md` | Rules for agents, each paired with the check that enforces it |
| `tests/` | Tests for the rules, the problems, the computer player and the page in a real browser |
| `tools/` | Build, lint and problem checker |
| `.github/workflows/` | Runs the checks and all tests on Ubuntu and Windows on every push |
| `original.html` | The beginner page this one grew from. Never edit it. The tests compare against it |
| `docs/archive/` | The finished plan, prompts and reviews |

Needs Node 22 or newer, and Microsoft Edge or Chrome for the browser tests.

```
npm install          # once, for the browser tests
npm run build        # after every change in src/
npm run check        # lint, stale build, and every branch of every problem
npm test             # everything, a few minutes
npm run problems     # proves the lessons and problems with a solver
npm run match        # plays the computer player against the original one
```
