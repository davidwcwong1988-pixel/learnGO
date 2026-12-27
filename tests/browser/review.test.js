const test=require("node:test"),assert=require("node:assert/strict"),{before,after}=test;
const h=require("./harness"),{withPage,board,points,tap,until,untilBoard,stones,text,sleep,rowsAfter,empty,savedGame}=h;
const B="#gBoard",alt=m=>m.map((s,i)=>[s,i%2?2:1]).filter(x=>x[0]);
// Two three-stone lines, each one move from capture, with Black to move. Black plays J1 (ii) instead of capturing at ge.
const FIGHT=["dd","de","ed","ee","fd","fe","df","dc","ef","ec","ff","fc","ce","cd"],BLUNDER=[...FIGHT,"ii","gd"];
const resign=async page=>{await page.click("#gResign");await page.click("#gResign");await page.waitForSelector("#rPanel",{state:"visible",timeout:5000})};
const SHORT=["ee","gc","cg","gg"];
const finish=async page=>{await page.click("#gPass");await page.click("#gPass");await page.waitForSelector("#rPanel",{state:"visible",timeout:5000})};
const line=page=>page.$eval("#rChart polyline.rline",e=>e.getAttribute("points").trim().split(/\s+/).map(p=>p.split(",").map(Number)));
const reviewed=(page,n)=>until("the review to finish",()=>page.$$eval("#rChart polyline.rline",e=>e.length?e[0].getAttribute("points").trim().split(/\s+/).length:0),k=>k===n,40000);
before(h.start);after(h.stop);

test("the review is hidden during play and opens when the game ends",()=>withPage({hash:"#play",saved:savedGame(SHORT)},async page=>{
  assert.equal(await page.isVisible("#rPanel"),false);await finish(page);
}));
test("the chart gets one point per position and stays inside its box",()=>withPage({hash:"#play",saved:savedGame(SHORT)},async page=>{
  await finish(page);assert.match(await text(page,"#rStatus"),/\d+ of \d+/);
  await reviewed(page,SHORT.length+3); // the start, four stones, two passes
  const box=await page.$eval("#rChart",s=>({w:s.viewBox.baseVal.width||s.clientWidth,h:s.viewBox.baseVal.height||s.clientHeight})),p=await line(page);
  assert.ok(p.every(([x,y])=>x>=0&&y>=0&&x<=box.w&&y<=box.h));for(let i=1;i<p.length;i++)assert.ok(p[i][0]>p[i-1][0]);
}));
test("First, Next, Previous and Last step through the real game",()=>withPage({hash:"#play",saved:savedGame(SHORT)},async page=>{
  await finish(page);await page.click("#rFirst");await untilBoard(page,B,empty(9));
  assert.equal(await page.isDisabled("#rPrev"),true);
  await page.click("#rNext");await untilBoard(page,B,rowsAfter(empty(9),alt(SHORT.slice(0,1))));
  await page.click("#rNext");await untilBoard(page,B,rowsAfter(empty(9),alt(SHORT.slice(0,2))));
  assert.match(await text(page,"#rText"),/\b2\b.*White.*\bG7\b/);
  await page.click("#rPrev");await untilBoard(page,B,rowsAfter(empty(9),alt(SHORT.slice(0,1))));
  await page.click("#rLast");await untilBoard(page,B,rowsAfter(empty(9),alt(SHORT)));assert.equal(await page.isDisabled("#rNext"),true);
}));
test("arrow keys on the chart step through the game and stop at both ends",()=>withPage({hash:"#play",saved:savedGame(SHORT)},async page=>{
  await finish(page);await page.click("#rFirst");await page.focus("#rChart");await page.keyboard.press("ArrowRight");
  await untilBoard(page,B,rowsAfter(empty(9),alt(SHORT.slice(0,1))));await page.keyboard.press("ArrowLeft");await untilBoard(page,B,empty(9));
  await page.keyboard.press("ArrowLeft");assert.deepEqual(await board(page,B),empty(9));      // already at the start
  await page.click("#rLast");await page.focus("#rChart");await page.keyboard.press("ArrowRight");
  assert.deepEqual(await board(page,B),rowsAfter(empty(9),alt(SHORT)));                       // already at the end
}));
test("tapping the chart goes to the nearest move",()=>withPage({hash:"#play",saved:savedGame(SHORT)},async page=>{
  await finish(page);await reviewed(page,SHORT.length+3);await page.$eval("#rChart",e=>e.scrollIntoView({block:"center"}));
  const at=await page.$eval("#rChart polyline.rline",e=>{const p=e.points[2],m=e.getScreenCTM(),q=new DOMPoint(p.x,p.y).matrixTransform(m);return [q.x+2,q.y]});
  await page.mouse.click(...at);await untilBoard(page,B,rowsAfter(empty(9),alt(SHORT.slice(0,2))));
}));
test("the worst mistake heads the list, and its button opens that move",()=>withPage({hash:"#play",saved:savedGame(BLUNDER)},async page=>{
  await resign(page);await reviewed(page,BLUNDER.length+1);
  const items=await until("the list of mistakes",()=>page.$$eval("#rSwings button",b=>b.map(x=>x.textContent)),a=>a.length>0);
  assert.ok(items.length<=3);assert.match(items[0],/\b15\b/);assert.match(items[0],/\bJ1\b/);
  await page.click("#rSwings button >> nth=0");await untilBoard(page,B,rowsAfter(empty(9),alt(BLUNDER.slice(0,15))));
}));
test("the chart ends higher when Black captures than when Black blunders",async()=>{
  const last={};for(const m of ["ge","ii"])await withPage({hash:"#play",saved:savedGame([...FIGHT,m])},async page=>{await resign(page);await reviewed(page,FIGHT.length+2);last[m]=(await line(page)).at(-1)[1]});
  assert.ok(last.ge<last.ii-10,JSON.stringify(last));   // y grows downwards
});
test("Copy puts a correct game record on the clipboard",()=>withPage({hash:"#play",saved:savedGame(SHORT,{handicap:0,komi:6.5}),clipboard:"ok"},async page=>{
  await resign(page);await page.click("#rCopy");
  const got=await until("the clipboard",()=>page.evaluate(()=>navigator.clipboard.readText()),Boolean);
  assert.equal(got,"(;GM[1]FF[4]CA[UTF-8]SZ[9]KM[6.5]RU[Chinese]RE[W+R];B[ee];W[gc];B[cg];W[gg])");
}));
test("if copying is blocked, the record is shown to copy by hand",()=>withPage({hash:"#play",saved:savedGame(SHORT),clipboard:"blocked"},async page=>{
  await resign(page);await page.click("#rCopy");
  await page.waitForSelector("#rRecord",{state:"visible",timeout:3000});assert.match(await page.inputValue("#rRecord"),/^\(;GM\[1\].*W\[gg\]\)$/);
}));
test("resigning before any move still opens a working review",()=>withPage({hash:"#play"},async page=>{
  await page.selectOption("#gLevel","0");await resign(page);
  await reviewed(page,1);assert.equal(await page.$$eval("#rSwings button",b=>b.length),0);assert.equal(await page.isDisabled("#rNext"),true);assert.equal(await page.isDisabled("#rPrev"),true);
}));
test("New game stops and hides the review, and play is not disturbed by it",()=>withPage({hash:"#play",saved:savedGame(SHORT)},async page=>{
  await finish(page);await page.click("#rFirst");await page.click("#gNew");assert.equal(await page.isVisible("#rPanel"),false);
  await tap(page,B,"ee");await sleep(1500);assert.deepEqual(await board(page,B),rowsAfter(empty(9),[["ee",1]]));assert.equal(await page.isVisible("#rPanel"),false);
}));
test("reviewing never overwrites the saved game",()=>withPage({hash:"#play",saved:savedGame(SHORT)},async page=>{
  await finish(page);await page.click("#rFirst");await page.reload();await untilBoard(page,B,rowsAfter(empty(9),alt(SHORT)));
}));
const dots=page=>page.$eval("#rChart polyline.rline",e=>e.getAttribute("points").trim().split(/\s+/).filter(Boolean).length),go=(page,h)=>page.evaluate(h=>{location.hash=h},h);
const ENDED=[...SHORT,"",""];
test("a finished game is not reviewed while another tab is open, and is once Play opens",()=>withPage({hash:"#learn",saved:savedGame(ENDED)},async page=>{
  await sleep(1500);assert.equal(await dots(page),0);
  await go(page,"#play");await reviewed(page,ENDED.length+1);assert.match(await text(page,"#rStatus"),/finished/);
}));
test("leaving Play pauses the review, and coming back goes on from there",()=>withPage({hash:"#play",saved:savedGame(ENDED)},async page=>{
  await until("some of the review",()=>dots(page),n=>n>=2,8000);await go(page,"#puzzles");await sleep(1200);
  const n=await dots(page);assert.ok(n<ENDED.length+1,"paused before the end");await sleep(1500);assert.equal(await dots(page),n);
  await go(page,"#play");await reviewed(page,ENDED.length+1);
}));
test("a finished review is still there after a reload, without being worked out again",()=>withPage({hash:"#play",saved:savedGame(BLUNDER)},async page=>{
  await resign(page);await until("the review",()=>text(page,"#rStatus"),t=>/finished/.test(t),40000);
  const look=async()=>[await text(page,"#rStatus"),await page.$eval("#rChart polyline.rline",e=>e.getAttribute("points")),await page.$$eval("#rSwings *",e=>e.map(x=>x.textContent))],first=await look();
  await page.reload();assert.deepEqual(await look(),first);
  await page.click("#rSwings button >> nth=0");assert.deepEqual(await points(page,B,"circle.mk"),["ge"]);
}));
test("a half-done review goes on after a reload instead of starting over",()=>withPage({hash:"#play",saved:savedGame(ENDED)},async page=>{
  const n=await until("some of the review",()=>dots(page),n=>n>=3,8000);await page.reload();assert.ok(await dots(page)>=n);await reviewed(page,ENDED.length+1);
}));
test("a kept review is never shown for a different game",()=>withPage({hash:"#play",saved:savedGame(SHORT)},async page=>{
  await finish(page);await until("the review",()=>text(page,"#rStatus"),t=>/finished/.test(t),40000);
  await page.click("#gNew");for(const s of ["cc","gg","cg","gc"])await tap(page,B,s);await finish(page);
  assert.ok(await dots(page)<SHORT.length+3);assert.match(await text(page,"#rStatus"),/\d+ of \d+/);
}));
test("the review works when the browser blocks saving",()=>withPage({hash:"#play",blockStorage:true},async page=>{
  await page.selectOption("#gLevel","0");await tap(page,B,"ee");await finish(page);await reviewed(page,4);
}));
test("opening a setup menu without choosing anything keeps the review",()=>withPage({hash:"#play",saved:savedGame(SHORT)},async page=>{
  await resign(page);for(const id of ["#gSize","#gLevel","#gKomi"]){await page.click(id);await page.keyboard.press("Escape")}
  assert.equal(await page.isVisible("#rPanel"),true);
}));
test("changing the board size after a game closes the review and starts a clean board",()=>withPage({hash:"#play",saved:savedGame(SHORT)},async page=>{
  await resign(page);await page.click("#rFirst");await page.selectOption("#gSize","13");
  assert.equal(await page.isVisible("#rPanel"),false);assert.deepEqual(await board(page,B),empty(13));
}));
test("the computer's choice stays marked while the mouse moves over the board",()=>withPage({hash:"#play",saved:savedGame(BLUNDER)},async page=>{
  await resign(page);await reviewed(page,BLUNDER.length+1);await page.waitForSelector("#rSwings button");await page.click("#rSwings button >> nth=0");
  assert.deepEqual(await points(page,B,"circle.mk"),["ge"]);
  await page.$eval(B,e=>e.scrollIntoView({block:"center"}));const b=await page.locator(B).boundingBox();
  for(const [x,y] of [[.2,.2],[.5,.5],[.8,.3]])await page.mouse.move(b.x+b.width*x,b.y+b.height*y,{steps:4});
  assert.deepEqual(await points(page,B,"circle.mk"),["ge"]);
}));
test("on a computer screen the step buttons sit right under the board, so both are in view",()=>withPage({hash:"#play",saved:savedGame(SHORT)},async page=>{
  await resign(page);const b=await page.locator(B).boundingBox();
  for(const id of ["#rFirst","#rPrev","#rNext","#rLast","#rText"]){const r=await page.locator(id).boundingBox();
    assert.ok(r.x>=b.x-2&&r.x+r.width<=b.x+b.width+2,`${id} is not in the board's column`);
    assert.ok(r.y>=b.y+b.height&&r.y+r.height<=b.y+b.height+180,`${id} is ${Math.round(r.y+r.height-b.y-b.height)}px below the board`)}
}));
test("the record box stays hidden until copying fails",()=>withPage({hash:"#play",saved:savedGame(SHORT)},async page=>{
  await resign(page);assert.equal(await page.isVisible("#rRecord"),false);
}));
test("the mistake buttons do not touch each other",()=>withPage({hash:"#play",width:400,saved:savedGame(BLUNDER)},async page=>{
  await resign(page);await reviewed(page,BLUNDER.length+1);await page.waitForSelector("#rSwings button");
  // compare every pair, padded by 7px: with a gap of at least 8px none of them overlap
  const hit=await page.$$eval("#rSwings button, #rCopy",e=>{const r=e.map(x=>x.getBoundingClientRect());let n=0;
    for(let i=0;i<r.length;i++)for(let j=i+1;j<r.length;j++)if(r[i].left<r[j].right+7&&r[j].left<r[i].right+7&&r[i].top<r[j].bottom+7&&r[j].top<r[i].bottom+7)n++;return n});
  assert.equal(hit,0);
}));
test("top moves appear only on your turn, never while the computer is thinking",()=>withPage({hash:"#play",saved:savedGame(["ee","gc"],{level:3000})},async page=>{
  await page.check("#gHint");await until("marks on your turn",()=>points(page,B,"circle.mk"),a=>a.length>0,6000);await tap(page,B,"cg");
  const seen=new Set();for(;;){if(!/thinking/i.test(await text(page,"#gStatus")))break;for(const m of await points(page,B,"circle.mk"))seen.add(m);await sleep(60)}
  assert.deepEqual([...seen],[]);
  await until("marks on your next turn",()=>points(page,B,"circle.mk"),a=>a.length>0,6000);
}));
test("top moves: up to three marks with percentages on empty points, gone after a move or when switched off",()=>withPage({hash:"#play"},async page=>{
  await page.selectOption("#gLevel","0");await tap(page,B,"ee");await page.check("#gHint");
  const m=await until("the marks",()=>points(page,B,"circle.mk"),a=>a.length>0,6000);assert.ok(m.length<=3&&!m.includes("ee"));
  const t=await page.$$eval("#gBoard text.mk",e=>e.map(x=>x.textContent));assert.equal(t.length,m.length);for(const x of t){assert.match(x,/^\d{1,3}%$/);assert.ok(parseInt(x)<=100)}
  await tap(page,B,m[0]);assert.deepEqual((await points(page,B,"circle.mk")).filter(x=>x===m[0]),[]);
  await until("marks for the next turn",()=>points(page,B,"circle.mk"),a=>a.length>0,6000);
  await page.uncheck("#gHint");assert.deepEqual(await points(page,B,"circle.mk"),[]);
  await tap(page,B,"aa");await sleep(1800);assert.deepEqual(await points(page,B,"circle.mk"),[]);
}));
