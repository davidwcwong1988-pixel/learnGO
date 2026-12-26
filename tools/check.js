// Lint for src/js/*.js. Catches the mistakes agents keep making in this repo:
//   1. banned APIs (alert/confirm/prompt, window.open, innerHTML, import, fetch, ...)
//   2. top-level names declared twice (every src/js file is joined into ONE function,
//      so a repeat silently overwrites the first)
//   3. calls to names no file declares (stale references left after a rename or delete,
//      like the old window.__go line in original.html)
//   4. index.html out of date (edited by hand, or src/ changed without running build.js)
// Run from anywhere:  node tools/check.js
// Tests:              node --test tools/check.test.js
"use strict";
const fs = require("fs"), path = require("path");
const root = path.join(__dirname, "..");
const SRC = path.join(root, "src", "js");

// Files the tests load in a bare vm: they must not touch the page.
const PURE = ["10-rules.js", "20-bot.js", "45-player.js", "55-setup.js", "65-review.js"];

// Names the engine may call without any file declaring them.
const BUILTIN = new Set(("console Math JSON Object Array String Number Boolean Date RegExp Error " +
  "TypeError RangeError Set Map WeakSet WeakMap Promise parseInt parseFloat isNaN isFinite " +
  "encodeURIComponent decodeURIComponent setTimeout clearTimeout setInterval clearInterval " +
  "requestAnimationFrame cancelAnimationFrame queueMicrotask performance Intl Symbol Proxy Reflect " +
  "Uint8Array Uint8ClampedArray Int8Array Uint16Array Int16Array Uint32Array Int32Array " +
  "Float32Array Float64Array ArrayBuffer DataView TextEncoder TextDecoder URL URLSearchParams " +
  "Blob FileReader navigator document window localStorage sessionStorage location history " +
  "matchMedia getComputedStyle alert confirm prompt fetch").split(" "));

const KEYWORDS = new Set(("if for while switch catch with return typeof instanceof in of new delete " +
  "void do else function super await yield case").split(" "));

// Remove comments and blank out string contents, so the scans below only see code.
function strip(src) {
  let out = "", i = 0, n = src.length;
  while (i < n) {
    const c = src[i];
    if (c === "/" && src[i + 1] === "/") { while (i < n && src[i] !== "\n") i++; continue }
    if (c === "/" && src[i + 1] === "*") { i += 2; while (i < n && !(src[i] === "*" && src[i + 1] === "/")) i++; i += 2; out += " "; continue }
    if (c === '"' || c === "'" || c === "`") { const q = c; out += " "; i++; while (i < n && src[i] !== q) { if (src[i] === "\\") i++; i++ } i++; continue }
    out += c; i++;
  }
  return out;
}

// Top-level declared names of one file: `var` and `function` lines that start at column 0.
// Runs on stripped code, so strings and comments cannot fake a declaration.
function declaredNames(strippedSrc) {
  const names = new Set();
  strippedSrc.split(/\r?\n/).forEach(line => {
    if (/^\s/.test(line)) return; // indented: inside a function or block
    let m;
    if ((m = line.match(/^var\s+(.+)/))) {
      // "a=1, b=[2,3]" -> a, b. Commas inside brackets belong to one declarator.
      let depth = 0, cur = "";
      const parts = [];
      for (const ch of m[1]) {
        if ("([{".includes(ch)) depth++;
        if (")]}".includes(ch)) depth--;
        if (ch === "," && depth === 0) { parts.push(cur); cur = ""; } else cur += ch;
      }
      parts.push(cur);
      parts.forEach(p => { const id = p.match(/^\s*([A-Za-z_$][\w$]*)/); if (id) names.add(id[1]) });
    }
    if ((m = line.match(/^function\s+([A-Za-z_$][\w$]*)/))) names.add(m[1]);
  });
  return names;
}

const BANNED = [
  [/\balert\s*\(/, "alert", "the published page ignores it; report with the say/status message instead"],
  [/\bconfirm\s*\(/, "confirm", "the published page ignores it; ask with a two-tap button instead"],
  [/\bprompt\s*\(/, "prompt", "the published page ignores it; use a field on the page instead"],
  [/\bwindow\.open\s*\(/, "window.open", "the published page ignores it"],
  [/\.innerHTML/, ".innerHTML", "use textContent; innerHTML on saved or user text is an injection hole"],
  [/\bdocument\.write\s*\(/, "document.write", "forbidden on the published page"],
  [/^\s*import[\s({]/m, "import", "no modules: all src/js files are joined into one function"],
  [/^\s*export[\s{]/m, "export", "no modules: all src/js files are joined into one function"],
  [/\brequire\s*\(/, "require", "no modules: put the code in a src/js file and the build joins it"],
  [/\bfetch\s*\(/, "fetch", "no network: the page is self-contained"],
  [/XMLHttpRequest/, "XMLHttpRequest", "no network: the page is self-contained"],
];

// Lint a set of files: [{name, code}]. Returns a list of error strings, each naming the file.
function lintSources(files) {
  const errors = [];
  const declared = new Map(); // name -> first file
  const strippedAll = [];
  files.forEach(f => {
    const code = strip(f.code);
    strippedAll.push({ name: f.name, code });
    BANNED.forEach(([re, what, fix]) => {
      const m = code.match(re);
      if (m) errors.push(f.name + ": uses " + what + " - " + fix);
    });
    if (PURE.includes(f.name) && /\b(document|window)\b/.test(code)) {
      errors.push(f.name + ": references document or window - the tests load this file without a page (keep it pure)");
    }
    declaredNames(code).forEach(name => {
      if (declared.has(name)) {
        errors.push(f.name + ": redeclares top-level name \"" + name + "\" already declared in " +
          declared.get(name) + " - every src/js file is joined into one function, so the second " +
          "declaration silently replaces the first. Pick a unique name.");
      } else declared.set(name, f.name);
    });
  });
  // Calls to names nobody declares: stale references after a delete or rename.
  strippedAll.forEach(f => {
    const seen = new Set();
    const re = /\b([A-Za-z_$][\w$]*)\s*\(/g;
    let m;
    while ((m = re.exec(f.code))) {
      const name = m[1];
      if (seen.has(name)) continue;
      if (f.code[m.index - 1] === ".") continue;              // method call
      if (KEYWORDS.has(name) || BUILTIN.has(name)) continue;
      if (declared.has(name)) continue;
      seen.add(name);
      errors.push(f.name + ": calls \"" + name + "(\" which no src/js file declares - a stale " +
        "reference left over from a rename or delete? Define it or update the call.");
    }
  });
  return errors;
}

// index.html must equal page-top + every src/js/*.js in name order + page-bottom.
// Returns null when there is nothing to check yet, else a list of problems.
function checkBuild() {
  const top = path.join(root, "src", "page-top.html");
  const bottom = path.join(root, "src", "page-bottom.html");
  const index = path.join(root, "index.html");
  if (!fs.existsSync(SRC) || !fs.existsSync(top) || !fs.existsSync(bottom) || !fs.existsSync(index)) return null;
  const parts = [fs.readFileSync(top)];
  fs.readdirSync(SRC).filter(f => f.endsWith(".js")).sort()
    .forEach(f => parts.push(fs.readFileSync(path.join(SRC, f))));
  parts.push(fs.readFileSync(bottom));
  const built = Buffer.concat(parts);
  const now = fs.readFileSync(index);
  if (!built.equals(now)) {
    return ["index.html is not the build of src/ - edit src/ and run \"node tools/build.js\"; " +
      "never edit index.html or original.html by hand"];
  }
  return null;
}

function main() {
  const errors = [];
  if (fs.existsSync(SRC)) {
    const files = fs.readdirSync(SRC).filter(f => f.endsWith(".js")).sort()
      .map(f => ({ name: f, code: fs.readFileSync(path.join(SRC, f), "utf8") }));
    errors.push(...lintSources(files));
  } else {
    console.log("src/js does not exist yet - Task 1 creates it. Nothing to lint.");
  }
  const build = checkBuild();
  if (build) errors.push(...build);
  if (errors.length) {
    errors.forEach(e => console.error("FAIL  " + e));
    console.error(errors.length + " problem(s) found.");
    process.exitCode = 1;
  } else {
    console.log("check: all clear.");
  }
}

if (require.main === module) main();
module.exports = { strip, declaredNames, lintSources, checkBuild, PURE, BUILTIN };