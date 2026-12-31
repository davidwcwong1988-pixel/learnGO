// The finished set: right size, right mix, and hard enough for an advanced player.
const test=require("node:test"),assert=require("node:assert/strict");
const {LESSONS,PUZZLES}=require("./load")(["40-problems.js"],["LESSONS","PUZZLES"]);
const all=[...LESSONS,...PUZZLES],count=(list,f)=>list.filter(f).length;
const lineLength=p=>{let n=0,node=p.tree;while(node){const m=Object.values(node).find(m=>m.r==="ok");n+=m.w?2:1;node=m.next}return n};
test("17 lessons and 25 problems, and the page says so in both languages",()=>{
  assert.deepEqual([LESSONS.length,PUZZLES.length],[17,25]);const top=require("node:fs").readFileSync(require("node:path").join(__dirname,"../src/page-top.html"),"utf8");
  for(const t of [">17 lessons<",">25 problems<",'data-zh="17 課"','data-zh="25 題"'])assert.ok(top.includes(t),t);
});
test("each lesson teaches a technique of its own",()=>assert.equal(new Set(LESSONS.map(p=>p.zh)).size,LESSONS.length));
test("no id is used twice within a list",()=>{for(const l of [LESSONS,PUZZLES])assert.equal(new Set(l.map(p=>p.id)).size,l.length)});
test("no position is used twice",()=>assert.equal(new Set(all.map(p=>p.rows.join("/"))).size,all.length));
test("problem mix: 8 kill, 6 live, 8 capture, 2 race, 1 endgame",()=>{
  const n=k=>count(PUZZLES,p=>p.kind===k);assert.deepEqual([n("kill"),n("live"),n("capture"),n("race"),n("endgame")],[8,6,8,2,1]);
});
test("every problem has exactly one winning first move",()=>{
  for(const p of PUZZLES)assert.equal(count(Object.values(p.tree),m=>m.r==="ok"),1,p.id);
});
test("every problem takes 3 to 9 moves of reading, and at least four take 5 or more",()=>{
  const n=PUZZLES.map(lineLength);PUZZLES.forEach((p,i)=>assert.ok(n[i]>=3&&n[i]<=9,`${p.id} is ${n[i]} moves`));
  assert.ok(n.filter(x=>x>=5).length>=4,`lengths ${n}`);
});
test("levels rise from 1 to 3 through the problems",()=>{
  const l=[...PUZZLES.map(p=>p.level)];assert.deepEqual(l,[...l].sort());assert.deepEqual([...new Set(l)],[1,2,3]);
});
test("every item is complete in Chinese: title, each paragraph and each message",()=>{
  const says=(n,out=[])=>{for(const m of Object.values(n||{})){if(m.say||m.sayz)out.push([m.say,m.sayz]);says(m.next,out)}return out},han=/[\u4e00-\u9fff]/;
  for(const p of all){assert.match(p.tz||"",han,p.id);assert.equal((p.bodyz||[]).length,p.body.length,p.id);for(const t of p.bodyz)assert.match(t,han,p.id);
    for(const [a,b] of says(p.tree)){assert.ok(a,p.id);assert.match(b||"",han,p.id+": "+a)}
    for(const t of [p.tz,...p.bodyz,...says(p.tree).map(x=>x[1])])assert.doesNotMatch(t,/[A-Za-z]{2,}/,p.id)}
});
test("every item has a title, a Chinese caption and at least one paragraph",()=>{
  for(const p of all){assert.ok(p.t&&p.body.length&&p.body.every(Boolean),p.id);assert.match(p.zh,/^[\u4e00-\u9fff ]+$/,p.id)}
});
