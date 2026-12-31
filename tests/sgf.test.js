// Opening a game record made by another program.
const test=require("node:test"),assert=require("node:assert/strict");
const {fromSgf,toSgf,saveGame,restoreGame,newGameState,playMove}=
  require("./load")(["10-rules.js","45-player.js","55-setup.js","65-review.js"],["fromSgf","toSgf","saveGame","restoreGame","newGameState","playMove"]);
const rows=s=>{const N=s.go.N,o=[];for(let y=0;y<N;y++){let r="";for(let x=0;x<N;x++)r+=".XO"[s.go.b[s.go.pt(x,y)]];o.push(r)}return o};
const moves=s=>s.moves.map(m=>(m.c===1?"B":"W")+m.s).join(" "),fail=t=>fromSgf(t).error;
test("a plain record: size, komi, moves and result",()=>{
  const {state:s,error}=fromSgf("(;GM[1]FF[4]SZ[9]KM[6.5]PB[An]PW[Bo]RE[B+R];B[ee];W[gc];B[cg])");
  assert.equal(error,undefined);assert.equal(moves(s),"Bee Wgc Bcg");assert.deepEqual([s.go.N,s.komi,s.over,s.result,s.opened],[9,6.5,true,"B+R",true]);
});
test("what this page copies out, it can open again",()=>{
  for(const set of [{size:9,handicap:0,komi:7.5},{size:13,handicap:3,komi:0.5}]){
    const g=newGameState({...set,level:0,color:1});for(const m of ["ee","gc","cg","","gg"])assert.equal(playMove(g,m).ok,true);
    const {state:s}=fromSgf(toSgf(g,"W+2.5"));assert.deepEqual(rows(s),rows(g));assert.equal(moves(s),moves(g));assert.equal(s.komi,g.komi);assert.equal(s.result,"W+2.5")}
});
test("only the main line is read; comments, brackets and other variations do no harm",()=>{
  const t="(;SZ[9]C[a \\] tricky (;B[aa\\]) comment];B[ee]C[good];W[gc](;B[cg];W[cc](;B[gg])(;B[dd]))(;B[aa];W[bb]))";
  assert.equal(moves(fromSgf(t).state),"Bee Wgc Bcg Wcc Bgg");
});
test("no size means 19 lines, and tt means pass on boards up to 19",()=>{
  const {state:s}=fromSgf("(;GM[1];B[pd];W[dp];B[tt];W[])");assert.equal(s.go.N,19);assert.equal(moves(s),"Bpd Wdp B W");assert.equal(s.over,true);
});
test("handicap and set-up stones are placed, also as ranges, and White moves first after a handicap",()=>{
  const {state:s}=fromSgf("(;SZ[9]HA[2]KM[0.5]AB[gc][cg];W[ee];B[cc])");assert.deepEqual([rows(s)[2],rows(s)[6]],["..X...X..","..X......"]);assert.equal(moves(s),"Wee Bcc");
  const r=fromSgf("(;SZ[9]AB[aa:ca]AW[ac][bc]PL[W];W[ee])").state;assert.deepEqual([rows(r)[0],rows(r)[2]],["XXX......","OO......."]);
});
test("two moves in a row by one side count as a pass by the other",()=>assert.equal(moves(fromSgf("(;SZ[9];B[ee];B[gc];W[cc])").state),"Bee W Bgc Wcc"));
test("komi written the Chinese way is read right",()=>{
  for(const [t,k] of [["3.75",7.5],["375",7.5],["7.5",7.5],["6.5",6.5],["0",0],["650",6.5],["-5.5",-5.5]])assert.equal(fromSgf(`(;SZ[9]KM[${t}];B[ee])`).state.komi,k,t);
  assert.equal(fromSgf("(;SZ[9];B[ee])").state.komi,7.5);assert.equal(fromSgf("(;SZ[9]KM[abc];B[ee])").state.komi,7.5);
});
test("results: by points, resignation, time, a draw, or not given",()=>{
  for(const [t,r] of [["W+3.5","W+3.5"],["b+r","B+R"],["B+Resign","B+R"],["W+T","W+T"],["W+Time","W+T"],["B+F","B+F"],["0","0"],["Draw","0"],["?",""],["Void",""],["<b>",""],["B+",""]])
    assert.equal(fromSgf(`(;SZ[9]RE[${t}];B[ee])`).state.result,r,t);
});
test("a file that can't be used says why",()=>{
  for(const t of ["","hello","[]",null,undefined,"(;","{}"])assert.equal(fail(t),"format",String(t));
  assert.equal(fail("(;GM[2]SZ[8];B[aa])"),"format");
  for(const z of ["7","21","19:13","x"])assert.equal(fail(`(;SZ[${z}];B[aa])`),"size",z);
  assert.equal(fail("(;SZ[9]C[nothing played])"),"empty");
  const r=fromSgf("(;SZ[9];B[ee];W[ee])");assert.equal(r.error,"move");assert.equal(r.move,2);
  assert.equal(fromSgf("(;SZ[9];B[ee];W[zz])").error,"move");
  assert.equal(fail("(;SZ[9]AB[ee]AW[ee];B[aa])"),"format");
});
test("very long input is refused quickly",()=>{const t=Date.now();assert.equal(fail("(;SZ[9]"+"C[x]".repeat(600000)),"format");assert.ok(Date.now()-t<1500)});
test("an opened game is saved and comes back the same",()=>{
  for(const t of ["(;SZ[9]KM[6.5]AB[aa]AW[ii]PL[W]RE[W+T];W[ee];B[gc])","(;SZ[9]RE[?];B[ee])"]){
    const a=fromSgf(t).state,b=restoreGame(saveGame(a));assert.deepEqual(rows(b),rows(a));assert.deepEqual([b.over,b.result,b.komi,b.opened,moves(b)],[a.over,a.result,a.komi,true,moves(a)]);assert.equal(toSgf(b,b.result),toSgf(a,a.result))}
});
test("set-up stones are written out again",()=>{
  const s=fromSgf("(;SZ[9]KM[6.5]AB[aa][ba]AW[ii]PL[W]RE[B+R];W[ee])").state;assert.equal(toSgf(s,s.result),"(;GM[1]FF[4]CA[UTF-8]SZ[9]KM[6.5]RU[Chinese]AB[aa][ba]AW[ii]PL[W]RE[B+R];W[ee])");
});
