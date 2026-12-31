/* ---------- game state, superko, handicap and saving (pure) ---------- */
/* The board as a string of 0, 1, 2 in go.pts order, so two equal boards have equal keys. */
Go.prototype.key = function () {
  var s = "", i;
  for (i = 0; i < this.pts.length; i++) s += this.b[this.pts[i]];
  return s;
};

/* True if colour playing at p recreates any position already in the Set `seen`. */
function repeats(go, p, colour, seen) {
  if (p === go.ko) return true; /* a retake always restores the position before the capture */
  var g = go.clone();
  if (g.play(p, colour) < 0) return false;
  return seen.has(g.key());
}

/* Handicap stones in order: top right, bottom left, bottom right, top left, centre. */
function handicapPoints(size, n) {
  var d = size === 9 ? 2 : 3, L = size - 1 - d, m = size >> 1;
  var ord = [[L, d], [d, L], [L, L], [d, d], [m, m]], out = [], i;
  for (i = 0; i < n && i < 5; i++) out.push([ord[i][0], ord[i][1]]);
  return out;
}

/* Stones that an opened record puts down before move one: {b, w, first}. Throws if they don't fit on the board. */
function placeSetup(go, setup) {
  [["b", 1], ["w", 2]].forEach(function (k) {
    if (!Array.isArray(setup[k[0]])) throw new Error("setup");
    setup[k[0]].forEach(function (s) {
      var p = sgfToPoint(go, s);
      if (p < 0 || go.b[p] !== 0) throw new Error("setup");
      go.b[p] = k[1];
    });
  });
  go.pts.forEach(function (p) { if (go.b[p] && !go.info(p).n) throw new Error("setup"); });
}

function newGameState(set) {
  var g = new Go(set.size), hps = set.handicap ? handicapPoints(set.size, set.handicap) : [], i;
  for (i = 0; i < hps.length; i++) g.b[g.pt(hps[i][0], hps[i][1])] = 1;
  if (set.setup !== undefined) placeSetup(g, set.setup);
  return { settings: set, go: g, turn: hps.length || (set.setup && set.setup.first === 2) ? 2 : 1, komi: hps.length ? 0.5 : set.komi,
    moves: [], caps: [0, 0, 0], passes: 0, over: false, seen: new Set([g.key()]),
    result: "", terr: null, black: 0, white: 0 };
}

/* One move on the state: "" passes. A refused move changes nothing. */
function playMove(state, s) {
  if (state.over) return { ok: false, cap: 0, reason: "over" };
  var turn = state.turn;
  if (s === "") {
    state.go.ko = -1; /* a pass ends the ko */
    state.moves.push({ c: turn, s: "" });
    state.passes++;
    if (state.passes >= 2) state.over = true;
    state.turn = 3 - turn;
    return { ok: true, cap: 0, reason: "" };
  }
  var g = state.go, p = sgfToPoint(g, s);
  if (p < 0 || g.b[p] !== 0) return { ok: false, cap: 0, reason: "occupied" };
  if (repeats(g, p, turn, state.seen)) return { ok: false, cap: 0, reason: "ko" };
  var t = g.clone(), cap = t.play(p, turn);
  if (cap < 0) return { ok: false, cap: 0, reason: "suicide" };
  state.go = t;
  state.seen.add(t.key());
  if (cap > 0) state.caps[turn] += cap;
  state.moves.push({ c: turn, s: s });
  state.passes = 0;
  state.turn = 3 - turn;
  return { ok: true, cap: cap, reason: "" };
}

/* How a game ends. state.result is the SGF text: "B+R", "W+3.5", "0" for a draw, or "" while there is no result.
   An opened record can also say "B+T" (on time) or "B+F" (forfeit), or be over with no result at all.
   A counted game also keeps terr (who owns each point) and both areas without komi. */
function resignGame(state, loser) {
  state.over = true;
  state.result = (loser === 2 ? "B" : "W") + "+R";
}
function settleGame(state, terr) {
  var n = countArea(state.go, terr), lead = n[1] - n[2] - state.komi;
  state.terr = terr; state.black = n[1]; state.white = n[2];
  state.result = lead > 0 ? "B+" + lead : lead < 0 ? "W+" + -lead : "0";
}

/* A counted game is saved as its owners, one digit per point, and counted again from them. */
function saveGame(state) {
  var t = state.terr;
  return JSON.stringify({ v: 1, settings: state.settings, moves: state.moves.map(function (m) { return m.s; }),
    opened: state.opened, result: t ? undefined : state.result || undefined,
    terr: t ? state.go.pts.map(function (p) { return t[p]; }).join("") : undefined });
}

/* Replays a saved game. An unusable game comes back as null; an unusable result is left out. */
function restoreGame(text) {
  try {
    var t = JSON.parse(text);
    if (!t || typeof t !== "object" || t.v !== 1 || !t.settings || typeof t.settings !== "object" || !Array.isArray(t.moves)) return null;
    var s = newGameState(t.settings), i;
    for (i = 0; i < t.moves.length; i++) {
      if (typeof t.moves[i] !== "string") return null;
      if (!playMove(s, t.moves[i]).ok) return null;
    }
    if (t.opened === true) {
      s.opened = s.over = true;
      if (/^(0|[BW]\+([RTF]|\d+(\.\d+)?))$/.test(t.result)) s.result = t.result;
    }
    if (!s.over) {
      if (t.result === "B+R" || t.result === "W+R") resignGame(s, t.result === "B+R" ? 2 : 1);
    } else if (s.passes >= 2 && typeof t.terr === "string" && t.terr.length === s.go.pts.length && /^[012]*$/.test(t.terr)) {
      var terr = new Int8Array(s.go.b.length);
      s.go.pts.forEach(function (p, k) { terr[p] = +t.terr.charAt(k); });
      settleGame(s, terr);
    }
    return s;
  } catch (e) { return null; }
}

/* True late in a long game when three searches in a row saw no hope. */
function shouldResign(rates, moveCount, size) {
  if (moveCount < size * 4 || rates.length < 3) return false;
  var n = rates.length;
  return rates[n - 1] < 0.04 && rates[n - 2] < 0.04 && rates[n - 3] < 0.04;
}

/* Area score without komi, as [_, black, white]. terr says who owns a point; a neutral stone counts for its own side. */
function countArea(go, terr) {
  var n = [0, 0, 0];
  go.pts.forEach(function (p) { n[terr[p] || go.b[p]]++; });
  return n;
}

/* Small points on a phone need a second tap. */
function needsConfirm(size, boardPx) {
  return boardPx / (size + 1) < 30;
}