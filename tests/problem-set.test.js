// The finished set: right size, right mix, and hard enough for an advanced player.
const test=require("node:test"),assert=require("node:assert/strict");
const {LESSONS,PUZZLES}=require("./load")(["40-problems.js"],["LESSONS","PUZZLES"]);
const all=[...LESSONS,...PUZZLES],count=(list,f)=>list.filter(f).length;
const lineLength=p=>{let n=0,node=p.tree;while(node){const m=Object.values(node).find(m=>m.r==="ok");n+=m.w?2:1;node=m.next}return n};
test("eight lessons and twelve problems",()=>assert.deepEqual([LESSONS.length,PUZZLES.length],[8,12]));
test("no id is used twice within a list",()=>{for(const l of [LESSONS,PUZZLES])assert.equal(new Set(l.map(p=>p.id)).size,l.length)});
test("no position is used twice",()=>assert.equal(new Set(all.map(p=>p.rows.join("/"))).size,all.length));
test("problem mix: 4 kill, 3 live, 3 capture, 1 race, 1 endgame",()=>{
  const n=k=>count(PUZZLES,p=>p.kind===k);assert.deepEqual([n("kill"),n("live"),n("capture"),n("race"),n("endgame")],[4,3,3,1,1]);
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
test("every item has a title, a Chinese caption and at least one paragraph",()=>{
  for(const p of all){assert.ok(p.t&&p.body.length&&p.body.every(Boolean),p.id);assert.match(p.zh,/^[\u4e00-\u9fff ]+$/,p.id)}
});
