// Verifies a problems file (LESSONS / PUZZLES) against the real rules engine.
// PLAN.md line 29 records why this exists: "The first sample drafted for this plan had a
// 'wrong' move that also captured the stones. It was caught only by reading it out further."
// This script plays every branch out on the engine, so that class of error fails a command
// instead of a careful reader.
//
// Usage:  node tools/verify-problems.js [file.js]
// Default file: src/js/40-problems.js if it exists, else ready/40-problems.js.
// The engine comes from src/js/10-rules.js when present, else from original.html.
"use strict";
const fs = require("fs"), path = require("path"), vm = require("vm");
const root = path.join(__dirname, "..");

const KINDS = ["capture", "kill", "live", "race", "ko", "endgame"];
const ENDS = ["captured", "dead", "alive", "won", "escapes", "lives", "dies", "ko", "short"];

function loadEngine() {
  let src;
  const rules = path.join(root, "src", "js", "10-rules.js");
  if (fs.existsSync(rules)) {
    src = fs.readFileSync(rules, "utf8");
  } else {
    const html = fs.readFileSync(path.join(root, "original.html"), "utf8");
    const a = html.indexOf("/* ---------- rules engine ---------- */");
    const b = html.indexOf("/* ---------- computer player");
    if (a < 0 || b < 0) throw new Error("cannot find the rules engine in original.html");
    src = html.slice(a, b);
  }
  const ctx = vm.createContext({ console });
  vm.runInContext(src + "\n;this.__out={Go:Go,fromRows:fromRows};", ctx);
  return ctx.__out;
}

function loadProblems(file) {
  const ctx = vm.createContext({ console });
  vm.runInContext(fs.readFileSync(file, "utf8") + "\n;this.__out={LESSONS:LESSONS,PUZZLES:PUZZLES};", ctx);
  return ctx.__out;
}

// "ad" -> point number: column then row from the top left, "aa" is the top left corner.
function pointOf(code, N) {
  if (typeof code !== "string" || code.length !== 2) return -1;
  const x = code.charCodeAt(0) - 97, y = code.charCodeAt(1) - 97;
  if (x < 0 || x >= N || y < 0 || y >= N) return -1;
  return (y + 1) * (N + 2) + x + 1;
}

// verify(lessons, puzzles, engine, options) -> list of error strings, empty when sound.
// options.counts: [lessons, puzzles] expected sizes, checked only when given.
function verify(lessons, puzzles, engine, options) {
  const errors = [];
  options = options || {};
  if (!Array.isArray(lessons) || !Array.isArray(puzzles)) {
    return ["the file must define LESSONS and PUZZLES as arrays"];
  }
  if (options.counts) {
    if (lessons.length !== options.counts[0]) errors.push("LESSONS has " + lessons.length + " entries, expected " + options.counts[0]);
    if (puzzles.length !== options.counts[1]) errors.push("PUZZLES has " + puzzles.length + " entries, expected " + options.counts[1]);
  }
  // Ids must not repeat inside each list. LESSONS and PUZZLES may share one
  // (the stand-in file reuses the snapback problem in both).
  [["LESSONS", lessons], ["PUZZLES", puzzles]].forEach(([label, list]) => {
    const seen = new Set();
    list.forEach((p, i) => {
      if (!p || typeof p.id !== "string" || !p.id) errors.push(label + "[" + i + "]: missing id");
      else if (seen.has(p.id)) errors.push(label + ": repeated id \"" + p.id + "\"");
      else seen.add(p.id);
    });
  });

  lessons.concat(puzzles).forEach(prob => verifyProblem(prob, engine, errors));
  return errors;
}

function verifyProblem(prob, engine, errors) {
  const tag = (prob && prob.id) || "(unnamed)";
  const err = (msg) => errors.push(tag + ": " + msg);
  if (!prob || typeof prob !== "object") return err("not an object");
  if (!KINDS.includes(prob.kind)) err("kind \"" + prob.kind + "\" is not one of " + KINDS.join(", "));
  if (!(prob.level >= 1 && prob.level <= 3)) err("level must be 1, 2 or 3");
  if (typeof prob.t !== "string" || !prob.t) err("missing title t");
  if (typeof prob.zh !== "string" || !prob.zh) err("missing Chinese caption zh");
  if (!Array.isArray(prob.body) || !prob.body.length || !prob.body.every(s => typeof s === "string" && s)) {
    err("body must be a non-empty array of paragraphs");
  }
  if (!Array.isArray(prob.rows) || !prob.rows.length) return err("missing rows");
  const N = prob.rows[0].length;
  if (!prob.rows.every(r => typeof r === "string" && r.length === N && /^[.XO]+$/.test(r))) {
    return err("rows must be equal-length strings of . X and O");
  }
  let black = 0, white = 0;
  prob.rows.join("").split("").forEach(ch => { if (ch === "X") black++; if (ch === "O") white++ });
  if (!black) err("no Black stones on the board");
  if (!white) err("no White stones on the board");

  if (prob.tree && typeof prob.tree === "object") {
    const board = engine.fromRows(prob.rows);
    let rootOk = false;
    for (const key of Object.keys(prob.tree)) if (key !== "*" && prob.tree[key] && prob.tree[key].r === "ok") rootOk = true;
    if (!rootOk && prob.tree["*"]) err("no winning first move: the tree has only \"*\"");
    walk(prob.tree, board, N, tag, "", engine, errors);
  } else {
    err("missing tree");
  }
}

function walk(node, board, N, tag, where, engine, errors) {
  const err = (msg, at) => errors.push(tag + ": " + (at ? at + " - " : "") + msg);
  if (!node || typeof node !== "object") return err("tree node at" + where + " is not an object");
  Object.keys(node).forEach(key => {
    const v = node[key];
    if (key === "*") {
      if (!v || !["ok", "no", "ko"].includes(v.r)) err("\"*\" node needs r: ok, no or ko", where);
      if (v && v.w !== undefined && v.w !== "" && pointOf(v.w, N) < 0) err("\"*\" reply \"" + v.w + "\" is not a point on the board", where);
      return;
    }
    const at = where + " after " + key;
    if (!v || !["ok", "no", "ko"].includes(v.r)) return err("move \"" + key + "\" needs r: ok, no or ko", at);
    if (v.end !== undefined && !ENDS.includes(v.end)) err("move \"" + key + "\" ends \"" + v.end + "\", which is not one of " + ENDS.join(", "), at);
    if (v.say !== undefined && typeof v.say !== "string") err("say must be a string", at);
    const p = pointOf(key, N);
    if (p < 0) return err("\"" + key + "\" is not a point on a " + N + "x" + N + " board", at);
    const g = board.clone();
    const capB = g.play(p, 1);
    if (capB === -1) return err("Black \"" + key + "\" is illegal there (occupied, suicide or ko)", at);
    // The mistake from the plan's first draft: a refuted move that captures anyway.
    if (v.r === "no" && capB > 0) {
      err("Black \"" + key + "\" is marked no but captures " + capB + " stone(s) - a losing move cannot capture", at);
    }
    let capW = 0;
    if (v.w !== undefined && v.w !== "") {
      const wp = pointOf(v.w, N);
      if (wp < 0) return err("White reply \"" + v.w + "\" is not a point on the board", at);
      capW = g.play(wp, 2);
      if (capW === -1) return err("White reply \"" + v.w + "\" is illegal after Black \"" + key + "\"", at);
    }
    if (v.end === "captured" && capB + capW === 0) {
      err("end \"captured\" but no stone is taken on this move", at);
    }
    if (v.next) walk(v.next, g, N, tag, at, engine, errors);
  });
}

function main() {
  const srcDefault = path.join(root, "src", "js", "40-problems.js");
  const ready = path.join(root, "ready", "40-problems.js");
  const file = process.argv[2] || (fs.existsSync(srcDefault) ? srcDefault : ready);
  if (!fs.existsSync(file)) { console.error("no problems file at " + file); process.exit(1) }
  const isReal = path.resolve(file) === path.resolve(srcDefault);
  const engine = loadEngine();
  const { LESSONS, PUZZLES } = loadProblems(file);
  const errors = verify(LESSONS, PUZZLES, engine, isReal ? { counts: [8, 12] } : {});
  if (errors.length) {
    errors.forEach(e => console.error("FAIL  " + e));
    console.error(errors.length + " problem(s) in " + path.relative(root, file));
    process.exit(1);
  }
  console.log("verify-problems: " + path.relative(root, file) + " - " +
    LESSONS.length + " lessons, " + PUZZLES.length + " problems, all branches legal.");
}

if (require.main === module) main();
module.exports = { verify, loadEngine, loadProblems, pointOf };