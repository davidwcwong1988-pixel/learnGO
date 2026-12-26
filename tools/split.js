// tools/split.js — cut original.html into small source files under src/.
// Zero dependencies. Binary (Buffer) I/O only, so line endings survive byte for byte.
"use strict";
const fs = require("fs");
const path = require("path");

const ROOT = path.join(__dirname, "..");           // sandbox root (folder holding original.html)
const SRC = path.join(ROOT, "src");
const SRCJS = path.join(SRC, "js");

function die(msg) {
  console.error("split.js: " + msg);
  process.exit(1);
}

// Refuse to run twice: src/ already exists.
if (fs.existsSync(SRC)) {
  die("src/ already exists — split.js refuses to overwrite an existing src folder.");
}

// Read original.html as raw bytes.
const ORIG = path.join(ROOT, "original.html");
if (!fs.existsSync(ORIG)) die("original.html not found at " + ORIG);
const buf = fs.readFileSync(ORIG);

// All markers are pure ASCII, so we can search the Buffer directly.
// Each marker belongs to the piece it starts; pieces tile the file with no gaps.
const pieces = [
  { out: "page-top.html", marker: "(start of file)" },
  { out: "js/10-rules.js", marker: "/* ---------- rules engine ---------- */" },
  { out: "js/20-bot.js",   marker: "/* ---------- computer player: Monte Carlo tree search ---------- */" },
  { out: "js/30-board.js", marker: "/* ---------- board drawing ---------- */" },
  { out: "js/40-lessons.js", marker: "/* ---------- lessons ---------- */" },
  { out: "js/50-puzzles.js", marker: "/* ---------- puzzles ---------- */" },
  { out: "js/60-game.js",  marker: "/* ---------- the game ---------- */" },
  { out: "js/70-route.js", marker: "/* ---------- sections ---------- */" },
  { out: "page-bottom.html", marker: "})();" }, // last occurrence
];

// Find every occurrence of a marker in the buffer.
function findAll(hay, needle) {
  const hits = [];
  let i = hay.indexOf(needle);
  while (i !== -1) { hits.push(i); i = hay.indexOf(needle, i + 1); }
  return hits;
}

// Locate every cut point. All positions must be unique (except the })();
// which must exist and take its LAST occurrence) and in strictly increasing order.
const starts = [0]; // page-top starts at 0
for (let k = 1; k < pieces.length; k++) {
  const marker = Buffer.from(pieces[k].marker, "utf8");
  const hits = findAll(buf, marker);
  if (hits.length === 0) {
    die('marker not found in original.html: "' + pieces[k].marker + '" (needed for ' + pieces[k].out + ")");
  }
  if (hits.length > 1 && pieces[k].marker !== "})();") {
    die('marker appears ' + hits.length + " times, expected exactly 1: \"" + pieces[k].marker + "\" (needed for " + pieces[k].out + ")");
  }
  // For "})();" we deliberately want the LAST occurrence.
  const pos = hits[hits.length - 1];
  if (pos <= starts[k - 1]) {
    die('marker "' + pieces[k].marker + '" (needed for ' + pieces[k].out + ") appears before the previous cut point; the pieces are out of order.");
  }
  starts.push(pos);
}

// Write the pieces. start[k] .. start[k+1] (last piece runs to EOF).
fs.mkdirSync(SRCJS, { recursive: true });
for (let k = 0; k < pieces.length; k++) {
  const from = starts[k];
  const to = (k + 1 < pieces.length) ? starts[k + 1] : buf.length;
  fs.writeFileSync(path.join(SRC, pieces[k].out), buf.subarray(from, to));
  console.log("wrote src/" + pieces[k].out + "  (" + (to - from) + " bytes)");
}

// Self-check: the pieces must concatenate back to the original, byte for byte.
const joined = Buffer.concat(pieces.map(p => fs.readFileSync(path.join(SRC, p.out))));
if (!joined.equals(buf)) die("internal error: joined pieces differ from original.html");
console.log("split.js: " + pieces.length + " pieces, all rejoin to original.html (" + buf.length + " bytes, sha256 " +
  require("crypto").createHash("sha256").update(buf).digest("hex") + ")");