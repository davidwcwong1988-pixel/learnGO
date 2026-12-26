# learnGO

Source for "Learn and play Go (Adv)", an interactive page for the board game Go.

The advanced edition is planned but not built yet. [PLAN.md](PLAN.md) has the nine tasks, who does each one, and the prompt to give a local model.

| Path | What it is |
|---|---|
| `PLAN.md` | The build plan. Start here |
| `original.html` | Today's page, the beginner version. Open it in a browser. Never edit it |
| `tests/` | Tests for the planned code. They fail until each task is done |
| `stub/40-problems.js` | A stand-in problem, used until the real set is written |

Needs Node 22 or newer. Nothing to install.

```
node --test tests/build.test.js
```
