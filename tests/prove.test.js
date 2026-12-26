// Tests the proof checker: a sound problem passes, and each kind of authoring mistake is caught.
const test=require("node:test"),assert=require("node:assert/strict"),prove=require("./helpers/prove");
const good=()=>({id:"snap",kind:"capture",target:"bd",area:["ad","ae","bd","cd","be","ce"],
  rows:[".O.OX..","OOOOX..","OXXXX..",".OOX...",".OOX...","XXXX...","......."],
  tree:{ad:{r:"ok",w:"ae",next:{ad:{r:"ok",end:"captured"},"*":{r:"no",w:"ad",end:"escapes"}}},ae:{r:"no",w:"ad",end:"escapes"},"*":{r:"no",w:"ad",end:"escapes"}}});
const faultsAfter=change=>{const p=good();change(p);return prove(p).join("; ")};
test("a sound problem has no faults",()=>assert.equal(faultsAfter(()=>{}),""));
test("a losing move marked as right is caught",()=>assert.match(faultsAfter(p=>{p.tree.ae={r:"ok",end:"captured"}}),/ae is marked ok but is really no/));
test("a winning move marked as wrong is caught",()=>assert.match(faultsAfter(p=>{p.tree.ad={r:"no",w:"ae",end:"escapes"}}),/ad is marked no but is really ok/));
test("a winning move left out of the answers is caught",()=>assert.match(faultsAfter(p=>{delete p.tree.ad;}),/ad is not listed, but it is ok/));
test("a White reply that does not refute is caught",()=>assert.match(faultsAfter(p=>{p.tree.ae.w="ca"}),/reply ca does not refute/));
test("an illegal White reply is caught",()=>assert.match(faultsAfter(p=>{p.tree.ad.w="bd"}),/reply bd is illegal/));
test("a claim of capture with the stones still there is caught",()=>assert.match(faultsAfter(p=>{p.tree.ad={r:"ok",end:"captured"}}),/still there/));
test("a missing answer for other moves is caught",()=>assert.match(faultsAfter(p=>{delete p.tree["*"]}),/no "\*" answer/));
test("a sample that is wrong in a way that looks right is caught",()=>{
  // The first draft for the plan. White's stones have no living group to join, so Black's "wrong" move also wins.
  const p=good();p.rows=[".....","..X..","OXXX.",".OOX.",".OOX."];p.area=["aa","ba","ab","bb","ad","ae"];
  assert.match(prove(p).join("; "),/ae is marked no but is really ok/);
});
test("a move that only gets a ko must be marked ko",()=>{
  const p={id:"koeye",kind:"kill",target:"bb",area:["aa","ca","da"],rows:[".O.OX","OOOXX","XXX..",".....","....."],
    tree:{ca:{r:"ok",w:"da",end:"dead"},"*":{r:"no",end:"lives"}}};
  assert.match(prove(p).join("; "),/ca is marked ok but is really ko/);
});
