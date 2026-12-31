/* ---------- problem player: steps through a problem tree (pure) ---------- */
/* Every message comes in two languages: [English, Traditional Chinese]. */
var PROBLEM_END_TEXT = {
  captured: ["Captured.", "吃掉了。"],
  dead: ["White is dead: there is no way to make two eyes.", "白棋死了，做不出兩隻眼。"],
  alive: ["Alive, whatever White tries.", "活了，白棋怎麼下都殺不掉。"],
  won: ["That order wins the endgame.", "次序正確，官子贏了。"],
  escapes: ["White gets away.", "白棋逃掉了。"],
  lives: ["White lives.", "白棋活了。"],
  dies: ["Your group dies.", "你的棋死了。"],
  seki: ["That only gets a seki. White is not captured.", "這樣只成雙活，吃不掉白棋。"],
  ko: ["That only gets a ko. There is a cleaner move.", "這樣只成打劫，有更乾淨的下法。"],
  short: ["That order falls short.", "這個次序差了一點。"]
};
var PROBLEM_ILLEGAL = ["You cannot play there.", "這裡不能下。"], PROBLEM_MORE = ["Good. White answers. Keep going.", "好。白棋應了，繼續下。"];

/* "ad" -> point number; anything not a two-letter point on this board -> -1. */
function sgfToPoint(go, s) {
  if (typeof s !== "string" || s.length !== 2) return -1;
  var x = s.charCodeAt(0) - 97, y = s.charCodeAt(1) - 97;
  if (x < 0 || y < 0 || x >= go.N || y >= go.N) return -1;
  return go.pt(x, y);
}

/* point number -> "ad"; anything off the board (including -1, a pass) -> "" */
function pointToSgf(go, p) {
  var q = go.xy(p);
  if (q.x < 0 || q.y < 0 || q.x >= go.N || q.y >= go.N) return "";
  return String.fromCharCode(97 + q.x) + String.fromCharCode(97 + q.y);
}

function startProblem(prob) {
  return { go: fromRows(prob.rows), node: prob.tree, last: "", over: false };
}

/* One step: Black plays s, then White answers from the tree.
   Never changes the state passed in. Returns {st, result, reply, cap, text, textz}. */
function stepProblem(prob, state, s) {
  if (state.over) return { st: state, result: "illegal", reply: "", cap: 0, text: PROBLEM_ILLEGAL[0], textz: PROBLEM_ILLEGAL[1] };
  var g = state.go.clone();
  var p = sgfToPoint(g, s);
  var cap = p < 0 ? -1 : g.play(p, 1);
  if (cap < 0) return { st: state, result: "illegal", reply: "", cap: 0, text: PROBLEM_ILLEGAL[0], textz: PROBLEM_ILLEGAL[1] };
  var node = state.node || {};
  var entry = node[s] || node["*"];
  if (!entry) entry = { r: "no" };              // a well-formed tree always has "*"
  var reply = "";
  if (entry.w) {
    var wp = sgfToPoint(g, entry.w);
    if (wp >= 0 && g.play(wp, 2) >= 0) reply = entry.w;
  }
  var end = entry.end || "";
  var result;
  if (entry.r === "ko") result = "ko";
  else if (entry.r === "no") result = "failed";
  else if (end) result = "solved";
  else result = "more";
  var text = entry.say ? [entry.say, entry.sayz] : end && PROBLEM_END_TEXT[end] ? PROBLEM_END_TEXT[end] : PROBLEM_MORE;
  return {
    st: { go: g, node: entry.next || node, last: reply || s, over: !!end },
    result: result, reply: reply, cap: cap, text: text[0], textz: text[1]
  };
}

/* The main line as data points: Black then White, following the first "ok" move
   in each node. Used for "Show answer". */
function mainLine(prob) {
  var out = [], node = prob.tree;
  while (node) {
    var key = null, entry = null;
    for (var k in node) {
      if (k !== "*" && node[k] && node[k].r === "ok") { key = k; entry = node[k]; break; }
    }
    if (!key) break;
    out.push(key);
    if (entry.w) out.push(entry.w);
    node = entry.next || null;
  }
  return out;
}