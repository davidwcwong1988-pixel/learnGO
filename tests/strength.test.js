// Does the computer play sound moves? The right answers here are forced, or basic opening sense.
const test=require("node:test"),assert=require("node:assert/strict");
const {fromRows,Go,search,pointToSgf,sgfToPoint,put,playout}=require("./load")(["10-rules.js","20-bot.js","45-player.js","55-setup.js"],["fromRows","Go","search","pointToSgf","sgfToPoint","put","playout"]);
const pick=(g,c,ms)=>new Promise(r=>search(g,c,7.5,ms,x=>r(x.p<0?"pass":pointToSgf(g,x.p)),{}));
const ask=(g,c,ms,opts)=>new Promise(r=>search(g,c,7.5,ms,r,opts));
const play=moves=>{const g=new Go(9);moves.forEach((s,i)=>assert.ok(g.play(sgfToPoint(g,s),i%2?2:1)>=0,s));return g};
async function always(g,c,want,runs=5){for(let i=0;i<runs;i++){const m=await pick(g.clone(),c,800);assert.ok([].concat(want).includes(m),`run ${i+1} chose ${m}, not ${want}`)}}
test("the engine's fast board update never disagrees with the rules",()=>{
  for(const [N,games] of [[5,400],[9,60]])for(let i=0;i<games;i++){const a=new Go(N),b=new Go(N);let c=1;
    for(let m=0;m<N*N*3;m++){const p=a.pts[Math.random()*a.pts.length|0],x=a.play(p,c),y=put(b,p,c);
      assert.equal(y,x,`captures at move ${m}`);assert.equal(b.ko,a.ko,"ko point");assert.ok(b.b.every((v,k)=>v===a.b[k]),"stones");c=3-c}}
});
test("never opens a 9x9 game on the first or second line",async()=>{
  for(let i=0;i<12;i++){const m=await pick(new Go(9),1,i%3?500:1500);assert.match(m,/^[c-g][c-g]$/,`run ${i+1} opened at ${m}`)}
});
test("when both sides can capture, it captures first",()=>
  always(play(["aa","da","ba","db","ca","gg","ab","gc","bb","ge","bd","ac","cb","hc","ad","bc"]),1,"cc"));
// On these boards everything else is settled, so with 7.5 komi only the right move wins the game.
// White's top left group has one five-point eye (bb cb db cc dc). Only cb kills it. White lives at cb, db or cc.
const BULKY=["OOOOOXXX.","O...OX.XX","OO..OX.XX","OOOOOXXXX","XXXXXXXXX","OOOOOOOOO","O..OOO..O","O..OOO..O","OOOOOOOOO"];
test("it finds the vital point of an eye shape, to kill",()=>always(fromRows(BULKY),1,"cb"));
test("it finds the vital point of an eye shape, to live",()=>always(fromRows(BULKY),2,["cb","db","cc"]));
test("it finds the snapback",()=>
  always(fromRows([".O.OXXXXX","OOOOXX..X","OXXXXX..X",".OOXXXXXX",".OOXXX.XX","XXXXXXXXX","OOOOOOOOO","O..OOO..O","OOOOOOOOO"]),1,"ad"));
test("it passes when the game is settled instead of filling its own area",()=>{
  // Every empty point sits in a two-by-two space where the other side cannot live.
  const g=fromRows(["X..XXOO..","X..XXOO..","XXXXXOOOO","XXXXXOOOO","X..XXO..O","X..XXO..O","XXXXXOOOO","XXXXXOOOO","XXXXXOOOO"]);
  return always(g,1,"pass");
});
// Two three-stone lines, each one move from capture. Black to move: ge takes three, anything else loses three.
const FIGHT=["dd","de","ed","ee","fd","fe","df","dc","ef","ec","ff","fc","ce","cd"];
test("asked about one move, it says how much worse than the best move that is",async()=>{
  const g=new Go(9);FIGHT.forEach((s,i)=>g.play(sgfToPoint(g,s),i%2?2:1));
  const cost=async m=>{const r=await ask(g.clone(),1,300,{also:sgfToPoint(g,m),least:800});return r.also.best-r.also.played};
  for(let i=0;i<3;i++){const blunder=await cost("ii"),right=await cost("ge");
    assert.ok(blunder>.12,`the blunder costs only ${blunder.toFixed(2)}`);assert.ok(right<.1,`the right move costs ${right.toFixed(2)}`)}
});
test("on a slow device it keeps going until it has played the least number of games",async()=>{
  const r=await ask(new Go(9),1,1,{least:300});assert.ok(r.n>=300,`${r.n} games`);
});
