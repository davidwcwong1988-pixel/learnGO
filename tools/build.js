// tools/build.js — join src/ pieces back into index.html, adding no bytes.
// Zero dependencies. Binary (Buffer) I/O only, so line endings survive byte for byte.
"use strict";
const fs = require("fs");
const path = require("path");

const ROOT = path.join(__dirname, "..");
const SRC = path.join(ROOT, "src");
const SRCJS = path.join(SRC, "js");

function die(msg) {
  console.error("build.js: " + msg);
  process.exit(1);
}

function need(file) {
  if (!fs.existsSync(file)) die("missing file: " + path.relative(ROOT, file));
  return fs.readFileSync(file); // raw Buffer, no text decoding
}

if (!fs.existsSync(SRCJS)) die("src/js not found — run tools/split.js first.");

// Order: page-top.html, then every src/js/*.js in filename order, then page-bottom.html.
// readdir order is not guaranteed, so sort explicitly. isFile() skips a stray directory
// named like "*.js", which would otherwise crash with a bare EISDIR.
const jsFiles = fs.readdirSync(SRCJS)
  .filter(f => f.endsWith(".js") && fs.statSync(path.join(SRCJS, f)).isFile())
  .sort();
if (jsFiles.length === 0) die("no .js files in src/js.");

const parts = [need(path.join(SRC, "page-top.html"))];
for (const f of jsFiles) parts.push(need(path.join(SRCJS, f)));
parts.push(need(path.join(SRC, "page-bottom.html")));

const out = path.join(ROOT, "index.html");
fs.writeFileSync(out, Buffer.concat(parts)); // overwrites any existing index.html
console.log("build.js: wrote index.html (" + fs.statSync(out).size + " bytes from " + parts.length + " pieces: page-top, " + jsFiles.join(", ") + ", page-bottom)");