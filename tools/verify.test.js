// Proves the verifier fails on the documented past mistake (docs/archive/PLAN.md line 29: a "wrong"
// move that also captured the stones) and on other bad data, and passes the stand-in file.
const test = require("node:test"), assert = require("node:assert/strict");
const fs = require("node:fs"), path = require("node:path");
const { verify, loadEngine, loadProblems, pointOf } = require("./verify-problems");
const root = path.join(__dirname, "..");

const engine = loadEngine();
const has = (errs, word) => errs.some(e => e.includes(word));

// A square position where Black's only capture move wins: W (1,0) has the single liberty at (0,0).
// Marking "aa" as a losing move is exactly the plan's first-draft mistake.
const TRAP = { id: "trap", kind: "capture", level: 1, t: "t", zh: "征",
  body: ["p"], rows: [".OX", "XX.", "..."],
  tree: { cb: { r: "ok", w: "" }, aa: { r: "no", end: "escapes" }, "*": { r: "no", w: "cb", end: "escapes" } } };
const one = (p) => verify([p], [], engine);

test("the finished problem file verifies clean", () => {
  const { LESSONS, PUZZLES } = loadProblems(path.join(root, "src", "js", "40-problems.js"));
  assert.deepEqual(verify(LESSONS, PUZZLES, engine), []);
});

test("a refuted move that captures stones is caught (the plan's first-draft mistake)", () => {
  // aa captures the white stone; marking it "no" is the error a careful reader once caught by hand.
  const errs = one(TRAP);
  assert.ok(has(errs, "captures"), JSON.stringify(errs));
  // The same tree with aa marked ko (a capture is allowed as a ko lesson) has no capture error.
  const ko = JSON.parse(JSON.stringify(TRAP));
  ko.tree.aa.r = "ko"; ko.tree.aa.end = "ko";
  assert.ok(!has(one(ko), "captures"), JSON.stringify(one(ko)));
});

test("illegal Black moves and White replies are caught", () => {
  const a = JSON.parse(JSON.stringify(TRAP));
  a.tree.ca = { r: "no" };                          // (2,0) holds a Black stone
  assert.ok(has(one(a), "illegal"), JSON.stringify(a));
  const b = JSON.parse(JSON.stringify(TRAP));
  b.tree.cb.w = "aa";                               // occupied, so White cannot answer there
  assert.ok(has(one(b), "illegal"));
  const c = JSON.parse(JSON.stringify(TRAP));
  c.tree.zz = { r: "no" };                          // off the board
  assert.ok(has(one(c), "not a point"));
});

test("an end of captured with no capture is caught", () => {
  const a = JSON.parse(JSON.stringify(TRAP));
  a.tree.cb.end = "captured";                       // cb takes nothing
  assert.ok(has(one(a), "no stone is taken"));
});

test("bad shape data is caught: kind, level, counts, repeated id", () => {
  const a = JSON.parse(JSON.stringify(TRAP)); a.kind = "nope"; a.level = 9;
  const errs = one(a);
  assert.ok(has(errs, "kind") && has(errs, "level"), JSON.stringify(errs));
  const errs2 = verify([TRAP, TRAP], [], engine);
  assert.ok(has(errs2, "repeated id"));
  const errs3 = verify([TRAP], [], engine, { counts: [8, 12] });
  assert.ok(has(errs3, "LESSONS has 1") && has(errs3, "PUZZLES has 0"));
});

test("a tree with no winning first move is caught", () => {
  const a = JSON.parse(JSON.stringify(TRAP));
  delete a.tree.cb;
  assert.ok(has(one(a), "winning first move"), JSON.stringify(a));
});

test("point mapping matches the plan: aa top left, ad left edge fourth row", () => {
  const g = engine.fromRows(["....", "....", "....", "...."]);
  assert.equal(g.b[pointOf("aa", 4)], 0);
  const q = g.xy(pointOf("ad", 4));
  assert.deepEqual({ x: q.x, y: q.y }, { x: 0, y: 3 }); // plain object: the engine's comes from another realm
});