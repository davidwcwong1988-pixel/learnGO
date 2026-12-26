const test=require("node:test"),assert=require("node:assert/strict");
const {Go,fromRows,sgfToPoint,search}=require("./load")(["10-rules.js","20-bot.js","45-player.js","55-setup.js"],["Go","fromRows","sgfToPoint","search"]);
const run=(g,c,ms,opts)=>new Promise(r=>search(g,c,7.5,ms,r,opts));
test("search reports up to three candidates, most searched first",async()=>{
  const r=await run(new Go(9),1,200);assert.equal(r.p,r.top[0].p);assert.ok(r.top.length<=3&&r.top[0].n>=r.top[1].n);
});
test("a cancelled search never calls back",async()=>{
  let called=false;search(new Go(9),1,7.5,80,()=>{called=true}).cancel();
  await new Promise(r=>setTimeout(r,250));assert.equal(called,false);
});
test("search never offers a move that repeats an earlier position",async()=>{
  const g=fromRows([".XO..","XO.O.",".XO..",".....","....."]),seen=new Set([g.key()]);
  g.play(sgfToPoint(g,"cb"),1);seen.add(g.key());g.ko=-1;
  const r=await run(g,2,200,{seen});assert.ok(!r.top.some(t=>t.p===sgfToPoint(g,"bb")));
});
