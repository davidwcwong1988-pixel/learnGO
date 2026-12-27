# learnGO

Source for "Learn and play Go (Adv)", an interactive page for the board game Go.

The advanced edition is being built. [PLAN.md](PLAN.md) has the nine tasks and who does each one. [PROMPTS.md](PROMPTS.md) has a ready-to-paste prompt for each local task.

| Path | What it is |
|---|---|
| `PLAN.md` | The build plan. Start here |
| `REVIEW.md` | Open review comments. Fix these before Task 8 |
| `AGENTS.md` | Rules for agents, each paired with the check that enforces it |
| `original.html` | Today's page, the beginner version. Open it in a browser. Never edit it |
| `tests/` | Tests for every task. They fail until each task is done |
| `ready/` | Claude's finished files: the lessons and problems, and the computer opponent |
| `tools/check.js` | Lints `src/js`: banned APIs, duplicate names, stale references, stale build |
| `tools/verify-problems.js` | Plays out every lesson and problem branch on the rules engine |

Needs Node 22 or newer, and Microsoft Edge or Chrome for the browser tests.

```
npm install
npm run check:tests    # the test tools themselves, passes now
npm run task1          # one task, up to task9
npm run ready          # after Task 1: copy the finished files into src/js
npm test               # everything

node --test                     # all tests, same as npm test
node tools/check.js             # lint src/js
node tools/verify-problems.js   # verify the problem data
```
