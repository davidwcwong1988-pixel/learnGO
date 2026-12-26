# AGENTS.md

Rules for agents working in this repo. Every rule below is paired with the check that
enforces it. If a rule has no enforcement yet, it is marked *review focus* — apply it by
hand and, when you slip, move the rule up to a check in the same change.

## Rule table

| Rule (from PLAN.md §3 and repo history) | Enforced by |
|---|---|
| Never edit `index.html` or `original.html`; edit `src/`, then run `node tools/build.js` | `tools/check.js` rebuilds and compares `index.html` byte for byte; `tests/build.test.js` proves split+build is exact |
| Every top-level name must be unique (all `src/js/*.js` are joined into one function) | `tools/check.js` reports a redeclared name and the file that declared it first (`tools/check.test.js`) |
| No `alert` / `confirm` / `prompt` / `window.open` / downloads | `tools/check.js` banned-API scan, error names the alternative |
| No `innerHTML` for saved or user text; use `textContent` | `tools/check.js` refuses `.innerHTML` anywhere in `src/js` |
| No `import` / `export` / `require` / `fetch` / `XMLHttpRequest` — the page is self-contained | `tools/check.js` banned-API scan |
| `10`, `20`, `45`, `55`, `65` files stay pure: no `document`, no `window` | `tools/check.js` purity scan; `tests/load.js` runs them in a bare vm as a second net |
| No stale references after deleting or renaming a function (see the old `window.__go` line, `original.html:572`) | `tools/check.js` refuses calls to names no `src/js` file declares |
| Problem data must be proved by the engine, never by reading (PLAN.md line 29: a "wrong" move that captured stones) | `node tools/verify-problems.js` replays every branch on the rules engine; run it after every edit to `40-problems.js` |
| Windows line endings must not change (`* -text` in `.gitattributes`) | `.gitattributes` + the byte-identical check in `tests/build.test.js` |

## Review focus (no cheap mechanical check yet)

- Wrap every `localStorage` read and write in `try/catch`; damaged data must start fresh.
- Work at 400px wide with no sideways scroll; buttons at least 44px tall.
- Don't copy old assumptions: `label(p)` in the original page hardcodes nine rows; use the real board size.
- Interface text: plain sentences, no exclamation marks; keep `<title>` and `<h1>` as they are.
- If the same test fails three times, stop and show the output (PLAN.md §1).

## Commands

```
node --test                     # all tests (tests/ plus tools/)
node tools/check.js             # lint src/js and the build freshness
node tools/verify-problems.js   # replay every problem branch on the engine
node tools/build.js             # rebuild index.html after editing src/ (Task 1 creates it)
```