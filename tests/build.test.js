const test=require("node:test"),assert=require("node:assert/strict");
const fs=require("node:fs"),os=require("node:os"),path=require("node:path"),crypto=require("node:crypto");
const {execFileSync}=require("node:child_process");
const root=path.join(__dirname,"..");
// Works in a temporary copy, so running it later never touches your edited src folder.
test("split then build gives back the same page, and split refuses to run twice",()=>{
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),"goadv-"));
  fs.cpSync(path.join(root,"tools"),path.join(dir,"tools"),{recursive:true});
  fs.copyFileSync(path.join(root,"original.html"),path.join(dir,"original.html"));
  const run=f=>execFileSync("node",["tools/"+f],{cwd:dir,stdio:"pipe"});
  run("split.js");run("build.js");
  const sha=crypto.createHash("sha256").update(fs.readFileSync(path.join(dir,"index.html"))).digest("hex");
  assert.equal(sha,"671858d513dd38c82e64498ff7245b2c1bcc76ea25e366322197f86ea15c2e53");
  assert.throws(()=>run("split.js"));
});
