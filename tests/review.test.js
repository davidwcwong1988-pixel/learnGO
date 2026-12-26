const test=require("node:test"),assert=require("node:assert/strict");
const {swings,chartPoints,reviewMs,toSgf,newGameState,playMove}=
  require("./load")(["10-rules.js","45-player.js","55-setup.js","65-review.js"],["swings","chartPoints","reviewMs","toSgf","newGameState","playMove"]);
const plain=x=>JSON.parse(JSON.stringify(x));
test("swings charges each loss to the player who moved, biggest first, 0.10 and up",()=>{
  // rates[i] is Black's winning chance after i moves
  const r=swings([.5,.52,.80,.55,.57],[{c:1,s:"ee"},{c:2,s:"gc"},{c:1,s:"cg"},{c:2,s:"cc"}]);
  assert.deepEqual(plain(r.map(x=>[x.move,x.c,x.s,Math.round(x.loss*100)])),[[2,2,"gc",28],[3,1,"cg",25]]);
  assert.deepEqual(plain(swings([.5],[])),[]);
});
test("chart points fill the box, top is Black winning",()=>{
  assert.deepEqual(plain(chartPoints([.5,1,0],200,100)),[[0,50],[100,0],[200,100]]);
  assert.deepEqual(plain(chartPoints([.5],200,100)),[[0,50]]);
});
test("time per position stays inside the budget",()=>{
  assert.equal(reviewMs(9,60),500);assert.equal(reviewMs(13,150),400);assert.equal(reviewMs(9,20),600);assert.equal(reviewMs(9,400),150);
});
test("SGF export",()=>{
  const s=newGameState({size:9,handicap:2,komi:7.5});["ee","cc",""].forEach(m=>playMove(s,m));
  assert.equal(toSgf(s,"W+R"),"(;GM[1]FF[4]CA[UTF-8]SZ[9]KM[0.5]RU[Chinese]HA[2]AB[gc][cg]RE[W+R];W[ee];B[cc];W[])");
});
