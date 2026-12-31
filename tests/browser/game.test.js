const test=require("node:test"),assert=require("node:assert/strict"),{before,after}=test;
const h=require("./harness"),{withPage,board,points,tap,until,untilBoard,stones,text,sleep,rowsAfter,empty,savedGame}=h;
const B="#gBoard",status=p=>text(p,"#gStatus"),sub=p=>text(p,"#gSub"),both=async p=>await status(p)+" "+await sub(p);
const options=(p,id)=>p.$$eval(`#${id} option`,o=>o.map(x=>x.value));
const friend=p=>p.selectOption("#gLevel","0"),alt=(...m)=>m.map((s,i)=>[s,i%2?2:1]);
const saved=p=>p.evaluate(()=>JSON.parse(localStorage.getItem("go-adv-game")));
// Black walls off columns a to e, White f to i. Black 45, White 36 + 7.5: Black wins by 1.5.
const col=(x,skip)=>[..."abcdefghi"].filter(y=>y!==skip).map(y=>x+y),zip=(a,b)=>a.flatMap((m,i)=>b[i]?[m,b[i]]:[m]);
const SETTLED=zip([...col("e"),...col("c")],[...col("f"),...col("h")]);
// Black has just taken the stone at bb with cb. White retaking at bb would repeat the position.
const KO=["ba","ca","ab","db","bc","cc","ii","bb","cb"];
// Loose stones with open borders: the practice games that settle ownership disagree from one count to the next.
const LOOSE=["ee","ec","gd","ge","fe","gf","ce","cd","de","dd","be","bd","hd","he","fc","fb","gb","gc","hc","eb","fd","ff","ef","eg","df","dg","cg","ch","bg","bh"];
before(h.start);after(h.stop);

test("the setup choices are all there, and the first game is 9x9 with 7.5 komi",()=>withPage({hash:"#play"},async page=>{
  assert.deepEqual(await options(page,"gSize"),["9","13","19"]);
  assert.deepEqual((await options(page,"gLevel")).sort(),["0","1000","3000","8000"]);
  assert.deepEqual(await options(page,"gHandi"),["0","2","3","4","5"]);
  assert.deepEqual(await options(page,"gKomi"),["7.5","6.5","5.5","0.5"]);
  assert.deepEqual(await options(page,"gColor"),["1","2"]);
  assert.equal(await page.inputValue("#gKomi"),"7.5");assert.deepEqual(await board(page,B),empty(9));assert.equal(await page.isChecked("#gRisk"),false);
}));
for(const [n,star] of [[9,["cc","cg","ee","gc","gg"]],[13,["dd","dj","gg","jd","jj"]],[19,["dd","dj","dp","jd","jj","jp","pd","pj","pp"]]])
  test(`${n}x${n} has the right star points and accepts a move in its far corner`,()=>withPage({hash:"#play"},async page=>{
    await friend(page);await page.selectOption("#gSize",String(n));
    assert.deepEqual(await points(page,B,"circle.dot"),star);
    const far=String.fromCharCode(96+n).repeat(2);await tap(page,B,far);await untilBoard(page,B,rowsAfter(empty(n),[[far,1]]));
  }));
test("two players take turns, and a tap on a stone does nothing",()=>withPage({hash:"#play"},async page=>{
  await friend(page);await tap(page,B,"ee");assert.match(await status(page),/White/);
  await tap(page,B,"ee");await tap(page,B,"gc");await untilBoard(page,B,rowsAfter(empty(9),alt("ee","gc")));assert.match(await status(page),/Black/);
}));
test("the computer answers, and names the point it really played",()=>withPage({hash:"#play"},async page=>{
  await page.selectOption("#gLevel","1000");await page.selectOption("#gSize","13");await tap(page,B,"gg");
  await until("the computer's stone",()=>board(page,B),b=>stones(b)===2,8000);
  const b=await board(page,B),y=b.findIndex(r=>r.includes("O")),x=b[y].indexOf("O");
  assert.match(await sub(page),new RegExp(`\\b${"ABCDEFGHJKLMN"[x]}${13-y}\\b`));
}));
test("choosing White makes the computer open",()=>withPage({hash:"#play"},async page=>{
  await page.selectOption("#gLevel","1000");await page.selectOption("#gColor","2");
  const b=await until("Black's opening",()=>board(page,B),b=>stones(b)===1,8000);assert.match(b.join(""),/X/);
}));
test("a handicap places the stones, gives White the first move and fixes komi at 0.5",()=>withPage({hash:"#play"},async page=>{
  await friend(page);await page.selectOption("#gSize","13");await page.selectOption("#gHandi","3");
  await untilBoard(page,B,rowsAfter(empty(13),[["jd",1],["dj",1],["jj",1]]));assert.match(await status(page),/White/);
  assert.equal(await page.inputValue("#gKomi"),"0.5");assert.equal(await page.isDisabled("#gKomi"),true);
  await page.selectOption("#gHandi","0");assert.equal(await page.isDisabled("#gKomi"),false);assert.match(await status(page),/Black/);
}));
test("19x19 is for two players only, and says why",()=>withPage({hash:"#play"},async page=>{
  await page.selectOption("#gSize","19");assert.equal(await page.inputValue("#gLevel"),"0");
  assert.deepEqual(await page.$$eval("#gLevel option",o=>o.filter(x=>!x.disabled).map(x=>x.value)),["0"]);
  assert.match(await both(page),/two players/i);
  await page.selectOption("#gSize","9");assert.equal(await page.$$eval("#gLevel option",o=>o.filter(x=>x.disabled).length),0);
}));
for(const [what,act] of [["New game",p=>p.click("#gNew")],["a new board size",p=>p.selectOption("#gSize","13")]])
  test(`${what} while the computer is thinking leaves no stray stone`,()=>withPage({hash:"#play"},async page=>{
    await page.selectOption("#gLevel","3000");await tap(page,B,"ee");await sleep(150);await act(page);
    await sleep(3700);assert.equal(stones(await board(page,B)),0);
    await tap(page,B,"cc");assert.equal(stones(await board(page,B)),1);
  }));
test("Undo goes back one move with a friend, and to your own last turn against the computer",async()=>{
  await withPage({hash:"#play",saved:savedGame(["ee","gc","cg"])},async page=>{await page.click("#gUndo");await untilBoard(page,B,rowsAfter(empty(9),alt("ee","gc")))});
  await withPage({hash:"#play",saved:savedGame(["ee","gc"],{level:1000})},async page=>{await page.click("#gUndo");await untilBoard(page,B,empty(9));await sleep(300);assert.equal(stones(await board(page,B)),0)});
  await withPage({hash:"#play",saved:savedGame(["ee","gc","cg"],{level:1000,color:2})},async page=>{await page.click("#gUndo");await untilBoard(page,B,rowsAfter(empty(9),alt("ee")))});
});
test("Undo gives back captured stones",()=>withPage({hash:"#play",saved:savedGame(KO)},async page=>{
  assert.match(await text(page,"#gB"),/^1\b/);await page.click("#gUndo");
  await untilBoard(page,B,rowsAfter(empty(9),alt(...KO.slice(0,-1))));assert.match(await text(page,"#gB"),/^0\b/);
}));
test("a move that repeats an earlier position is refused and explained",()=>withPage({hash:"#play",saved:savedGame(KO)},async page=>{
  const now=rowsAfter(empty(9),alt(...KO));await untilBoard(page,B,now);
  await tap(page,B,"bb");assert.deepEqual(await board(page,B),now);assert.match(await both(page),/\bko\b/i);
}));
test("a suicide move is refused and explained",()=>withPage({hash:"#play",saved:savedGame(["ii","ba","ig","ab"])},async page=>{
  const now=await board(page,B);await tap(page,B,"aa");assert.deepEqual(await board(page,B),now);assert.match(await both(page),/libert/i);
}));
test("a reload brings back the position, the turn, the captures and the setup",()=>withPage({hash:"#play"},async page=>{
  await friend(page);await page.selectOption("#gSize","13");await page.selectOption("#gHandi","2");
  await tap(page,B,"gg");await tap(page,B,"cc");const now=await board(page,B),turn=await status(page);assert.equal(stones(now),4);
  await page.reload();assert.deepEqual(await board(page,B),now);assert.equal(await status(page),turn);
  assert.deepEqual([await page.inputValue("#gSize"),await page.inputValue("#gHandi"),await page.inputValue("#gLevel")],["13","2","0"]);
  assert.deepEqual((await saved(page)).moves,["gg","cc"]);
}));
test("after a reload on the computer's turn, the computer moves",()=>withPage({hash:"#play",saved:savedGame(["ee"],{level:1000})},async page=>{
  await until("the computer's stone",()=>board(page,B),b=>stones(b)===2,8000);
}));
test("a resigned game is still resigned after a reload",()=>withPage({hash:"#play",saved:savedGame(["ee","gc","cg"])},async page=>{
  await page.click("#gResign");await page.click("#gResign");const end=await status(page);assert.match(end,/Black wins by resignation/);
  await page.reload();assert.equal(await status(page),end);assert.equal(await page.isDisabled("#gPass"),true);assert.equal(await page.isVisible("#rPanel"),true);
}));
test("a finished game keeps its score and its dead stones, however often the page is opened",()=>withPage({hash:"#play",saved:savedGame(LOOSE)},async page=>{
  await page.click("#gPass");await page.click("#gPass");await until("the result",()=>status(page),t=>/wins by/.test(t),6000);
  const look=async()=>[await both(page),await points(page,B,"circle.dead"),await points(page,B,"rect.tb"),await points(page,B,"rect.tw")],first=await look();
  for(let i=0;i<8;i++){await page.reload();assert.deepEqual(await look(),first,`reload ${i+1}`)}
}));
test("Undo is remembered after a reload, also when it takes back a resignation",()=>withPage({hash:"#play",saved:savedGame(["ee","gc","cg"])},async page=>{
  await page.click("#gUndo");await page.reload();await untilBoard(page,B,rowsAfter(empty(9),alt("ee","gc")));
  await page.click("#gResign");await page.click("#gResign");await page.click("#gUndo");await page.reload();
  assert.match(await status(page),/to play/);await untilBoard(page,B,rowsAfter(empty(9),alt("ee","gc")));
}));
test("Undo after a resignation takes back the resignation only; the next Undo takes back a move",()=>withPage({hash:"#play",saved:savedGame(["ee","gc","cg"])},async page=>{
  await page.click("#gResign");await page.click("#gResign");await page.click("#gUndo");
  assert.match(await status(page),/White to play/);assert.deepEqual(await board(page,B),rowsAfter(empty(9),alt("ee","gc","cg")));
  assert.equal(await page.isDisabled("#gResign"),false);assert.equal(await page.isVisible("#rPanel"),false);
  await page.click("#gUndo");assert.deepEqual(await board(page,B),rowsAfter(empty(9),alt("ee","gc")));
}));
test("New game is remembered after a reload, with its setup",()=>withPage({hash:"#play",saved:savedGame(["ee","gc"])},async page=>{
  await page.click("#gNew");await page.reload();assert.deepEqual(await board(page,B),empty(9));
  await page.selectOption("#gSize","13");await page.reload();assert.deepEqual(await board(page,B),empty(13));
}));
for(const bad of ["{",'{"v":1}','{"v":1,"settings":{"size":9,"handicap":0,"komi":7.5,"level":0,"color":1},"moves":["ee","ee"]}'])
  test(`a damaged saved game starts a fresh one: ${bad.slice(0,12)}`,()=>withPage({hash:"#play",saved:{"go-adv-game":bad}},async page=>{
    assert.deepEqual(await board(page,B),empty(9));await friend(page);await tap(page,B,"ee");assert.equal(stones(await board(page,B)),1);
  }));
test("a game can be played when the browser blocks saving",()=>withPage({hash:"#play",blockStorage:true},async page=>{
  await friend(page);await tap(page,B,"ee");await tap(page,B,"gc");assert.equal(stones(await board(page,B)),2);
}));
test("two passes end the game with the right winner and margin",()=>withPage({hash:"#play",saved:savedGame(SETTLED)},async page=>{
  await page.click("#gPass");await page.click("#gPass");
  await until("the result",()=>both(page),t=>/Black wins by 1\.5\b/.test(t),6000);
  assert.equal(await page.isDisabled("#gPass"),true);const end=await board(page,B);await tap(page,B,"aa");assert.deepEqual(await board(page,B),end);
}));
test("a dead stone is shown as dead and counted for the other side",()=>{
  const moves=[...SETTLED,"","dc"]; // Black passes, White drops a stone inside Black's area
  return withPage({hash:"#play",saved:savedGame(moves)},async page=>{
    await page.click("#gPass");await page.click("#gPass");
    await until("the result",()=>both(page),t=>/Black wins by 1\.5\b/.test(t),6000);
    assert.deepEqual(await points(page,B,"circle.dead"),["dc"]);
  });
});
test("a pass is not the end: play goes on after one pass",()=>withPage({hash:"#play"},async page=>{
  await friend(page);await page.click("#gPass");assert.match(await status(page),/White/);await tap(page,B,"ee");
  await page.click("#gPass");await tap(page,B,"cc");assert.equal(stones(await board(page,B)),2);
}));
test("Resign needs a second tap, forgets the first after 3 seconds, then ends the game",()=>withPage({hash:"#play"},async page=>{
  await friend(page);await tap(page,B,"ee");const label=await text(page,"#gResign");
  await page.click("#gResign");assert.notEqual(await text(page,"#gResign"),label);assert.equal(await page.isDisabled("#gPass"),false);
  await until("the button to reset",()=>text(page,"#gResign"),t=>t===label,4000);
  await page.click("#gResign");await page.click("#gResign");
  assert.match(await both(page),/Black wins by resignation/);assert.equal(await page.isDisabled("#gPass"),true);
}));
test("the computer resigns a hopeless game instead of playing or passing on",()=>{
  // Black owns three full columns and White has nothing on the board, 54 moves in.
  const moves=["c","f","h"].flatMap(x=>[..."abcdefghi"].flatMap(y=>[x+y,""]));
  return withPage({hash:"#play",saved:savedGame(moves,{level:1000})},async page=>{
    for(const s of ["aa","da","ga","ai"]){const t=await until("your turn, or the end",()=>both(page),t=>/Your move|resign/i.test(t),6000);if(/resign/i.test(t))break;await tap(page,B,s);await sleep(150)}
    await until("the computer to resign",()=>both(page),t=>/(You win|Black wins) by resignation/.test(t),6000);assert.equal(await page.isDisabled("#gPass"),true);
  });
});
test("the one-liberty rings appear only when switched on",()=>withPage({hash:"#play",saved:savedGame(["aa","ba"])},async page=>{
  assert.deepEqual(await points(page,B,"circle.risk"),[]);await page.check("#gRisk");assert.deepEqual(await points(page,B,"circle.risk"),["aa"]);
}));
test("on a phone, 13x13 previews on the first tap and plays on the second",()=>withPage({hash:"#play",width:400,height:800,touch:true},async page=>{
  await friend(page);await page.selectOption("#gSize","13");
  await tap(page,B,"gg",true);assert.equal(stones(await board(page,B)),0);assert.deepEqual(await points(page,B,"circle.ghost"),["gg"]);assert.match(await both(page),/again/i);
  await tap(page,B,"hh",true);assert.equal(stones(await board(page,B)),0);assert.deepEqual(await points(page,B,"circle.ghost"),["hh"]);
  await tap(page,B,"hh",true);await untilBoard(page,B,rowsAfter(empty(13),[["hh",1]]));
}));
test("on a phone, 9x9 plays on the first tap",()=>withPage({hash:"#play",width:400,height:800,touch:true},async page=>{
  await friend(page);await tap(page,B,"gg",true);assert.equal(stones(await board(page,B)),1);
}));
test("on a phone the board comes before the setup menus and the rules",()=>withPage({hash:"#play",width:400,height:800,touch:true},async page=>{
  const y=async id=>(await page.locator(id).boundingBox()).y;
  assert.ok(await y(B)<await y("#gPass"),"board above the Pass button");assert.ok(await y(B)<await y("#gSize"),"board above the menus");
}));
test("on a phone the result and the messages sit right under the board, before the review and the buttons",()=>withPage({hash:"#play",width:390,height:844,touch:true,saved:savedGame(["ee","gc"])},async page=>{
  const box=id=>page.locator(id).boundingBox(),under=async id=>{const b=await box(B),r=await box(id);return Math.round(r.y-b.y-b.height)};
  assert.ok(await under("#gStatus")>=0&&await under("#gStatus")<=60,`Your turn is ${await under("#gStatus")}px below the board`);
  await page.click("#gResign");await page.click("#gResign");await page.waitForSelector("#rPanel",{state:"visible"});
  assert.ok(await under("#gStatus")>=0&&await under("#gStatus")<=60,`the result is ${await under("#gStatus")}px below the board`);
  const [s,r,p]=[await box("#gSub"),await box("#rFirst"),await box("#gPass")];assert.ok(s.y+s.height<=r.y&&r.y<p.y,"result, then review, then buttons");
  assert.ok(r.y-s.y-s.height<=60,`the step buttons are ${Math.round(r.y-s.y-s.height)}px below the result`);
}));
test("Resign is off once the game is over",()=>withPage({hash:"#play"},async page=>{
  await friend(page);await tap(page,B,"ee");await page.click("#gResign");await page.click("#gResign");assert.equal(await page.isDisabled("#gResign"),true);
  await page.click("#gNew");assert.equal(await page.isDisabled("#gResign"),false);
}));
