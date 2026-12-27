// Each test below replays a mistake that is documented in docs/archive/PLAN.md or original.html,
// so every check is proved to fail on a real past error, not an invented one.
const test = require("node:test"), assert = require("node:assert/strict");
const fs = require("node:fs"), path = require("node:path");
const { lintSources, checkBuild } = require("./check");
const root = path.join(__dirname, "..");

const lint = (files) => lintSources(files.map(f => typeof f === "string" ? { name: "x.js", code: f } : f));
const has = (errs, word) => errs.some(e => e.includes(word));

test("a banned API is refused, and the error names the fix", () => {
  // docs/archive/PLAN.md section 3: "Never use alert, confirm, prompt, downloads or window.open."
  for (const bad of ['alert("hi")', 'confirm("q")', 'prompt("p")', 'window.open("u")',
    'el.innerHTML = t', 'fetch("/x")', 'require("fs")', 'import "x"']) {
    const errs = lint([{ name: "60-game.js", code: bad }]);
    assert.ok(has(errs, "60-game.js"), "no error for: " + bad);
  }
  // innerHTML: section 3 says saved text goes on with textContent.
  assert.ok(has(lint([{ name: "68-review-ui.js", code: 'box.innerHTML = record' }]), "textContent"));
});

test("a banned word inside a comment or a string is not an error", () => {
  // The scan must look at code, not at prose, or agents will work around it.
  const errs = lint([{ name: "30-board.js", code:
    '// never call alert("x") here\nvar note = "do not use innerHTML for this";\nvar a = 1;' }]);
  assert.deepEqual(errs, []);
});

test("a banned use inherited byte-for-byte from original.html is a note, a new one is an error", () => {
  // split.js migrates the page byte for byte, so legacy uses cannot be edited in src/
  // without breaking tests/build.test.js. The check must accept them but still refuse new ones.
  const legacyLine = "svg.innerHTML=h}"; // original.html:419, migrated verbatim into 30-board.js
  const notes = [];
  assert.deepEqual(lintSources([{ name: "30-board.js", code: legacyLine }], notes), []);
  assert.ok(notes.some(n => n.includes("innerHTML")), JSON.stringify(notes));
  const errs = lint([{ name: "30-board.js", code: "svg.innerHTML=h+extra" }]);
  assert.ok(has(errs, "innerHTML"), JSON.stringify(errs));
});

test("names declared at any depth are not stale references", () => {
  // original.html keeps everything inside one IIFE, so real declarations like search's
  // `done` callback and its nested functions are indented; the stale-ref scan must not
  // flag calls to them, but must still flag a name declared nowhere (gamePlay above).
  assert.deepEqual(lint([{ name: "20-bot.js",
    code: "function search(root,color,komi,ms,done){\n  function iterate(){done(1)}\n  iterate();\n}" }]), []);
});

test("a pure file that touches the page is refused", () => {
  // docs/archive/PLAN.md section 3: files 10, 20, 45, 55, 65 must not touch document or window.
  const errs = lint([{ name: "55-setup.js", code: "function saveGame(s){localStorage.setItem(\"k\",s);document.title=\"x\"}" }]);
  assert.ok(has(errs, "55-setup.js") && has(errs, "pure"), JSON.stringify(errs));
  // The same localStorage use in a UI file is fine.
  assert.deepEqual(lint([{ name: "60-game.js", code: "function save(){localStorage.setItem(\"k\",\"v\")}" }]), []);
});

test("a top-level name declared twice is refused, naming both files", () => {
  // Section 3: "All JS files are joined into one function, so every top-level name must be unique."
  // A second `var` would silently replace the first at runtime - nothing else would fail.
  const errs = lint([
    { name: "10-rules.js", code: "function search(a){return a}" },
    { name: "55-setup.js", code: "var search = 2;\nvar komi = 7.5, other = 1;" },
  ]);
  assert.ok(has(errs, "55-setup.js") && has(errs, "10-rules.js") && has(errs, "search"), JSON.stringify(errs));
});

test("a call to a name no file declares is refused", () => {
  // original.html:572 exports window.__go with names like gamePlay and playout;
  // docs/archive/PLAN.md Task 4 Step 4: after deleting them, the leftover line "names things that no longer exist".
  const errs = lint([
    { name: "70-route.js", code: "function go(){gamePlay(3)}" },
    { name: "10-rules.js", code: "function Go(n){}" },
  ]);
  assert.ok(has(errs, "gamePlay") && has(errs, "70-route.js"), JSON.stringify(errs));
  // Declared names, built-ins and method calls stay quiet.
  assert.deepEqual(lint([
    { name: "70-route.js", code: "function go(){var t=setTimeout(function(){Go(9).play(1,1)},10);console.log(t)}" },
    { name: "10-rules.js", code: "function Go(n){this.play=function(){}}" },
  ]), []);
});

test("the finished problem file passes the lint", () => {
  const data = fs.readFileSync(path.join(root, "src", "js", "40-problems.js"), "utf8");
  assert.deepEqual(lint([{ name: "40-problems.js", code: data }]), []);
});

test("the real src folder passes when it exists, and index.html is never stale", (t) => {
  if (!fs.existsSync(path.join(root, "src", "js"))) return t.skip("src/js not created yet (Task 1)");
  const errs = lint(fs.readdirSync(path.join(root, "src", "js")).filter(f => f.endsWith(".js"))
    .map(f => ({ name: f, code: fs.readFileSync(path.join(root, "src", "js", f), "utf8") })));
  assert.deepEqual(errs, []);
  const build = checkBuild();
  assert.equal(build, null, build && build.join("; "));
});