const test=require("node:test"),assert=require("node:assert/strict");
const {fromRows,sgfToPoint,repeats,handicapPoints,newGameState,playMove,saveGame,restoreGame,shouldResign,needsConfirm,countArea,resignGame,settleGame}=
  require("./load")(["10-rules.js","45-player.js","55-setup.js"],["fromRows","sgfToPoint","repeats","handicapPoints","newGameState","playMove","saveGame","restoreGame","shouldResign","needsConfirm","countArea","resignGame","settleGame"]);
const plain=x=>JSON.parse(JSON.stringify(x));
test("a retake that restores an earlier position is a repeat even when go.ko is clear",()=>{
  const g=fromRows([".XO..","XO.O.",".XO..",".....","....."]),seen=new Set([g.key()]);
  assert.equal(g.play(sgfToPoint(g,"cb"),1),1);seen.add(g.key());g.ko=-1;
  assert.equal(repeats(g,sgfToPoint(g,"bb"),2,seen),true);
  assert.equal(repeats(g,sgfToPoint(g,"ee"),2,seen),false);
});
test("handicap stones and komi",()=>{
  assert.deepEqual(plain(handicapPoints(9,2)),[[6,2],[2,6]]);
  assert.deepEqual(plain(handicapPoints(13,5)),[[9,3],[3,9],[9,9],[3,3],[6,6]]);
  const s=newGameState({size:9,handicap:2,komi:7.5});
  assert.equal(s.turn,2);assert.equal(s.komi,0.5);assert.equal(s.go.b[sgfToPoint(s.go,"gc")],1);
  const e=newGameState({size:13,handicap:0,komi:7.5});assert.equal(e.turn,1);assert.equal(e.komi,7.5);
});
test("illegal moves name their reason and change nothing",()=>{
  const s=newGameState({size:9,handicap:0,komi:7.5});playMove(s,"ee");const k=s.go.key();
  assert.deepEqual(plain(playMove(s,"ee")),{ok:false,cap:0,reason:"occupied"});
  assert.equal(s.go.key(),k);assert.equal(s.moves.length,1);
});
test("two passes end the game; a saved game replays to the same position",()=>{
  const s=newGameState({size:9,handicap:0,komi:7.5});["ee","gc","cg",""].forEach(m=>playMove(s,m));
  const r=restoreGame(saveGame(s));assert.equal(r.go.key(),s.go.key());assert.equal(r.turn,s.turn);
  playMove(s,"");assert.equal(s.over,true);assert.equal(playMove(s,"aa").reason,"over");
});
test("after a pass the ko is over: the player who took it may fill it",()=>{
  // Black takes the stone at bb by playing cb. White passes. Black fills at bb, which repeats nothing.
  const s=newGameState({size:9,handicap:0,komi:7.5});
  for(const m of ["ba","ca","ab","db","bc","cc","ii","bb","cb"])assert.equal(playMove(s,m).ok,true,m);
  assert.equal(playMove(s,"bb").reason,"ko","White may not take straight back");
  playMove(s,"");assert.deepEqual(plain(playMove(s,"bb")),{ok:true,cap:0,reason:""});
});
test("a damaged save is ignored",()=>{for(const t of [null,"","{","{\"v\":1}","{\"v\":9}"])assert.equal(restoreGame(t),null)});
test("a save from another version is ignored even if it looks complete",()=>{
  const text=saveGame(newGameState({size:9,handicap:0,komi:7.5}));assert.ok(restoreGame(text));
  assert.equal(restoreGame(JSON.stringify({...JSON.parse(text),v:2})),null);
});
test("resign only late and only when hopeless three times running",()=>{
  assert.equal(shouldResign([.03,.02,.01],36,9),true);assert.equal(shouldResign([.03,.02,.01],20,9),false);assert.equal(shouldResign([.03,.20,.01],40,9),false);
});
test("small targets ask for a second tap",()=>{
  assert.equal(needsConfirm(9,368),false);assert.equal(needsConfirm(13,368),true);assert.equal(needsConfirm(19,368),true);assert.equal(needsConfirm(13,640),false);
});
// Black holds columns a to d, White f to i, and column e is empty. `owners` says who owns each point, row by row.
const SMALL={size:9,handicap:0,komi:7.5,level:0,color:1},ended=()=>{const s=newGameState(SMALL);["dd","fd","",""].forEach(m=>playMove(s,m));return s};
const owners=(s,f)=>{const t=new Int8Array(s.go.b.length);s.go.pts.forEach(p=>{const q=s.go.xy(p);t[p]=f(q.x,q.y)});return t};
test("area counting: owned points count for their owner, and a neutral stone counts for its own colour",()=>{
  const s=ended(),halves=owners(s,x=>x<4?1:x>4?2:0);assert.deepEqual(plain(countArea(s.go,halves)).slice(1),[36,36]);
  assert.deepEqual(plain(countArea(s.go,owners(s,()=>0))).slice(1),[1,1]);
  assert.deepEqual(plain(countArea(s.go,owners(s,()=>2))).slice(1),[0,81]);   // the Black stone is dead
});
test("a counted game knows its result",()=>{
  const a=ended();settleGame(a,owners(a,x=>x<4?1:x>4?2:0));assert.equal(a.result,"W+7.5");assert.deepEqual([a.black,a.white],[36,36]);
  const b=ended();settleGame(b,owners(b,x=>x<6?1:2));assert.equal(b.result,"B+19.5");
});
test("a level count is a draw",()=>{const s=ended();s.komi=0;settleGame(s,owners(s,x=>x<4?1:x>4?2:0));assert.equal(s.result,"0")});
test("a damaged set-up is refused",()=>{
  const save=setup=>JSON.stringify({v:1,settings:{...SMALL,setup},moves:["dd"]});
  for(const bad of [5,"x",{b:["zz"],w:[]},{b:["aa"],w:["aa"]},{b:[1],w:[]},{b:"aa"}])assert.equal(restoreGame(save(bad)),null,JSON.stringify(bad));
  assert.equal(restoreGame(save({b:["aa"],w:["ii"],first:1})).moves.length,1);
});
test("a resigned game is over, and the other side wins",()=>{
  const s=newGameState(SMALL);playMove(s,"ee");assert.equal(s.result,"");
  resignGame(s,1);assert.equal(s.over,true);assert.equal(s.result,"W+R");assert.equal(playMove(s,"cc").reason,"over");
});
test("the result is saved: a resigned game stays resigned, a counted game keeps its count and dead stones",()=>{
  const r=newGameState(SMALL);playMove(r,"ee");resignGame(r,2);const r2=restoreGame(saveGame(r));
  assert.deepEqual([r2.over,r2.result,r2.moves.length],[true,"B+R",1]);
  const c=ended(),t=owners(c,x=>x<5?1:2);settleGame(c,t);const c2=restoreGame(saveGame(c));
  assert.deepEqual([c2.over,c2.result,c2.black,c2.white],[true,c.result,c.black,c.white]);assert.deepEqual([...c2.terr],[...t]);
});
test("a save from before results were kept still opens, and is counted afresh",()=>{
  const s=restoreGame(JSON.stringify({v:1,settings:SMALL,moves:["dd","fd","",""]}));assert.deepEqual([s.over,s.result,s.terr],[true,"",null]);
});
test("a damaged result is ignored, and the game itself is kept",()=>{
  const save=(moves,more)=>JSON.stringify({v:1,settings:SMALL,moves,...more});
  for(const more of [{result:"B+99"},{result:7},{result:"<b>"}]){const s=restoreGame(save(["dd"],more));assert.deepEqual([s.over,s.result,s.moves.length],[false,"",1],JSON.stringify(more))}
  for(const terr of ["12","3".repeat(81),5,null,"1".repeat(82)]){const s=restoreGame(save(["dd","fd","",""],{terr}));assert.deepEqual([s.over,s.result,s.terr],[true,"",null],String(terr))}
  assert.equal(restoreGame(save(["dd"],{terr:"1".repeat(81)})).over,false);   // a count without an ended game
});
