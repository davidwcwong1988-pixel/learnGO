const test=require("node:test"),assert=require("node:assert/strict");
const {swings,steady,chartPoints,reviewMs,toSgf,newGameState,playMove,packReview,unpackReview}=
  require("./load")(["10-rules.js","45-player.js","55-setup.js","65-review.js"],["swings","steady","chartPoints","reviewMs","toSgf","newGameState","playMove","packReview","unpackReview"]);
const plain=x=>JSON.parse(JSON.stringify(x));
test("swings lists the costliest moves, biggest first, 0.10 and up, three at most",()=>{
  const moves=["ee","gc","cg","cc","gg"].map((s,i)=>({c:i%2?2:1,s})),pick=r=>plain(r.map(x=>[x.move,x.c,x.s,x.loss]));
  assert.deepEqual(pick(swings([0,.28,.25,.02,.09],moves)),[[2,2,"gc",.28],[3,1,"cg",.25]]);
  assert.deepEqual(pick(swings([.1,.4,.2,.3,.5],moves)).map(x=>x[0]),[5,2,4]);
  assert.deepEqual(plain(swings([],[])),[]);
});
test("steady removes the zigzag from whose turn it is, and keeps a real change",()=>{
  const r=a=>plain(steady(a)).map(x=>Math.round(x*100)/100);
  assert.deepEqual(r([.6,.4,.6,.4]),[.5,.5,.5,.5]);assert.deepEqual(r([.2,.2,.2,.8,.8,.8]),[.2,.2,.35,.65,.8,.8]);
  assert.deepEqual(r([.7]),[.7]);assert.deepEqual(r([]),[]);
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
const PART={rates:[.5,.45678,.6],losses:[0,.12345,0],prefs:[24,-1,30]},KEY="(;GM[1]SZ[9];B[ee];W[gc];B[cg])";
test("a kept review comes back unchanged, and for the same game only",()=>{
  const text=packReview(KEY,PART);
  assert.deepEqual(plain(unpackReview(text,KEY,3)),PART);
  assert.equal(unpackReview(text,KEY+" ",3),null);
});
test("a finished review has one more rate than moves",()=>{
  const full={rates:[.5,.4,.6,.7],losses:[0,.1,0],prefs:[24,-1,30]};assert.deepEqual(plain(unpackReview(packReview(KEY,full),KEY,3)),full);
});
test("a damaged review is ignored",()=>{
  const good=JSON.parse(packReview(KEY,PART)),bad=o=>assert.equal(unpackReview(typeof o==="string"||o===null?o:JSON.stringify({...good,...o}),KEY,3),null,JSON.stringify(o));
  for(const t of [null,"","{","[]","null","7"])bad(t);
  bad({v:2});bad({rates:"x"});bad({rates:[.5,null,.6]});bad({rates:[.5,2,.6]});bad({losses:[0]});bad({prefs:[24,"a",30]});bad({rates:[1,1,1,1,1],losses:[0,0,0,0,0],prefs:[1,1,1,1,1]});
});
