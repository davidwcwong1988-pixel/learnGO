# learnGO

Source for "Learn and play Go (Adv)", an interactive page for the board game Go.

The advanced edition is planned but not built yet. [PLAN.md](PLAN.md) has the nine tasks, who does each one, and the prompt to give a local model.

| Path | What it is |
|---|---|
| `PLAN.md` | The build plan. Start here |
| `AGENTS.md` | Rules for agents, each paired with the check that enforces it |
| `original.html` | Today's page, the beginner version. Open it in a browser. Never edit it |
| `tests/` | Tests for the planned code. They fail until each task is done |
| `stub/40-problems.js` | A stand-in problem, used until the real set is written |
| `tools/check.js` | Lints `src/js`: banned APIs, duplicate names, stale references, stale build |
| `tools/verify-problems.js` | Plays out every lesson and problem branch on the rules engine |

Needs Node 22 or newer. Nothing to install.

```
node --test                     # all tests
node tools/check.js             # lint src/js (clear until Task 1 creates it)
node tools/verify-problems.js   # verify the problem data
```
