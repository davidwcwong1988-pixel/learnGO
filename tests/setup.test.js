const test=require("node:test"),assert=require("node:assert/strict");
const {fromRows,sgfToPoint,repeats,handicapPoints,newGameState,playMove,saveGame,restoreGame,shouldResign,needsConfirm}=
  require("./load")(["10-rules.js","45-player.js","55-setup.js"],["fromRows","sgfToPoint","repeats","handicapPoints","newGameState","playMove","saveGame","restoreGame","shouldResign","needsConfirm"]);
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
