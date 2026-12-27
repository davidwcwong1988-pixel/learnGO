// Mistakes in the source files that would only show up as odd behaviour in the page.
const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const src=path.join(__dirname,"../src"),files=fs.readdirSync(path.join(src,"js")).filter(f=>f.endsWith(".js")).sort();
const read=f=>fs.readFileSync(path.join(src,"js",f),"utf8"),top=fs.readFileSync(path.join(src,"page-top.html"),"utf8");
test("the joined script compiles",()=>{new vm.Script("(function(){"+files.map(read).join("")+"})")});
test("no top-level name is defined in two files, where the later one would silently win",()=>{
  const owner=new Map(),clash=[];
  for(const f of files)for(const m of read(f).matchAll(/^(?:function (\w+)|(?:var|let|const) (\w+))/gm)){const n=m[1]||m[2];if(owner.has(n)&&owner.get(n)!==f)clash.push(`${n}: ${owner.get(n)} and ${f}`);owner.set(n,f)}
  assert.deepEqual(clash,[]);
});
test("every element the script looks up by id exists once in the page",()=>{
  const ids=[...top.matchAll(/\sid="([^"]+)"/g)].map(m=>m[1]),dup=ids.filter((x,i)=>ids.indexOf(x)!==i);
  const used=new Set(files.flatMap(f=>[...read(f).matchAll(/\$\("([\w-]+)"\)/g)].map(m=>m[1])));
  assert.deepEqual(dup,[]);assert.deepEqual([...used].filter(x=>!ids.includes(x)),[]);
});
test("tested logic files run without a page",()=>{
  for(const f of files.filter(f=>/^(10|20|40|45|55|65)-/.test(f)&&!/40-lessons/.test(f)))
    assert.doesNotThrow(()=>vm.runInContext((f.startsWith("10")?"":read("10-rules.js"))+read(f),vm.createContext({})),f);
});
test("no review comment is still open in the source",()=>{
  const open=[...files,"page-top.html"].flatMap(f=>(f==="page-top.html"?top:read(f)).split("\n").map((l,i)=>/\bREVIEW \d/.test(l)?`${f}:${i+1} ${l.trim().slice(0,70)}`:null).filter(Boolean));
  assert.deepEqual(open,[]);
});
