const test=require("node:test"),assert=require("node:assert/strict");
const {Go,startProblem,stepProblem,mainLine,sgfToPoint}=require("./load")(["10-rules.js","45-player.js"],["Go","startProblem","stepProblem","mainLine","sgfToPoint"]);
const SNAP={id:"snapback",kind:"capture",t:"Give one, take five",zh:"倒扑",
  rows:[".O.OX..","OOOOX..","OXXXX..",".OOX...",".OOX...","XXXX...","......."],
  tree:{ad:{r:"ok",w:"ae",next:{ad:{r:"ok",end:"captured"},"*":{r:"no",w:"ad",end:"escapes"}}},ae:{r:"no",w:"ad",end:"escapes"},"*":{r:"no",w:"ad",end:"escapes"}}};
const at=(st,s)=>st.go.b[sgfToPoint(st.go,s)];
test("the winning line is played out with White's reply",()=>{
  const s=startProblem(SNAP),a=stepProblem(SNAP,s,"ad");
  assert.equal(a.result,"more");assert.equal(a.reply,"ae");
  assert.equal(at(a.st,"ad"),0);assert.equal(at(a.st,"ae"),2);
  const b=stepProblem(SNAP,a.st,"ad");
  assert.equal(b.result,"solved");assert.equal(b.cap,5);
  assert.equal(at(s,"ad"),0);assert.equal(at(s,"bd"),2);           // the first state was not changed
});
test("a listed wrong move and an unlisted one are both refuted",()=>{
  for(const m of ["ae","gg"]){const r=stepProblem(SNAP,startProblem(SNAP),m);
    assert.equal(r.result,"failed");assert.equal(r.reply,"ad");assert.equal(r.st.over,true)}
});
test("a wrong second move is refuted too",()=>{
  const a=stepProblem(SNAP,startProblem(SNAP),"ad"),r=stepProblem(SNAP,a.st,"gg");
  assert.equal(r.result,"failed");assert.equal(r.reply,"ad");assert.equal(at(r.st,"ad"),2);
});
test("a ko answer is reported as ko, and custom text replaces the standard text",()=>{
  const p={...SNAP,tree:{ae:{r:"ko",w:"ad",end:"ko"},gg:{r:"no",w:"ad",end:"escapes",say:"Too slow."},"*":{r:"no",w:"ad",end:"escapes"}}};
  assert.equal(stepProblem(p,startProblem(p),"ae").result,"ko");
  assert.equal(stepProblem(p,startProblem(p),"gg").text,"Too slow.");
});
test("occupied, suicidal and finished positions are illegal and change nothing",()=>{
  const s=startProblem(SNAP);
  for(const m of ["bd","aa"]){const r=stepProblem(SNAP,s,m);assert.equal(r.result,"illegal");assert.equal(r.st,s)}
  const done=stepProblem(SNAP,s,"ae").st;assert.equal(stepProblem(SNAP,done,"gg").result,"illegal");
});
test("mainLine follows the first ok move at each step",()=>assert.deepEqual([...mainLine(SNAP)],["ad","ae","ad"]));
