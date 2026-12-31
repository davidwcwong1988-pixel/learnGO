const test=require("node:test"),assert=require("node:assert/strict"),{before,after}=test;
const h=require("./harness"),{withPage,board,tap,until,untilBoard,text,sleep,rowsAfter}=h;
const data=JSON.parse(JSON.stringify(require("../load")(["40-problems.js"],["LESSONS","PUZZLES"])));
const VIEWS=[{name:"lessons",p:"l",hash:"#learn",list:data.LESSONS},{name:"puzzles",p:"p",hash:"#puzzles",list:data.PUZZLES}];
const L=VIEWS[0],first=L.list[0],okMove=node=>Object.keys(node).find(k=>node[k].r==="ok");
const doneCount=(page,p)=>page.$$eval(`#${p}Pips li.done`,e=>e.length);
const isBad=page=>page.$eval("#lSay",e=>e.classList.contains("bad")),isGood=page=>page.$eval("#lSay",e=>e.classList.contains("good"));
const progress=page=>page.evaluate(()=>JSON.parse(localStorage.getItem("go-adv-progress")));
async function solve(page,p,prob){let node=prob.tree,moves=[];
  while(node){const k=okMove(node),m=node[k];await tap(page,`#${p}Board`,k);moves.push([k,1]);if(m.w)moves.push([m.w,2]);
    await untilBoard(page,`#${p}Board`,rowsAfter(prob.rows,moves));node=m.next}}
before(h.start);after(h.stop);

for(const v of VIEWS)test(`every item in ${v.name} can be solved on screen, and each one is ticked off`,()=>withPage({hash:v.hash},async page=>{
  for(let i=0;i<v.list.length;i++){
    assert.match(await text(page,`#${v.p}Count`),new RegExp(`\\b${i+1} of ${v.list.length}$`));
    assert.equal(await text(page,`#${v.p}Title`),v.list[i].t);
    await solve(page,v.p,v.list[i]);
    await until(`${v.list[i].id} to be ticked`,()=>doneCount(page,v.p),n=>n===i+1);
    if(i<v.list.length-1)await page.click(`#${v.p}Next`)}
}));
test("a wrong move is answered on the board and marked wrong; Take back undoes both stones",()=>withPage({hash:L.hash},async page=>{
  const [k,m]=Object.entries(first.tree).find(([k,m])=>m.r==="no"&&k!=="*"&&m.w);
  await tap(page,"#lBoard",k);await untilBoard(page,"#lBoard",rowsAfter(first.rows,[[k,1],[m.w,2]]));
  assert.equal(await isBad(page),true);assert.equal(await doneCount(page,"l"),0);
  await page.click("#lUndo");await untilBoard(page,"#lBoard",first.rows);assert.equal(await isBad(page),false);
}));
test("White answers after a short pause, not in the same instant",()=>withPage({hash:L.hash},async page=>{
  const k=okMove(first.tree),t=Date.now();await tap(page,"#lBoard",k);
  assert.deepEqual(await board(page,"#lBoard"),rowsAfter(first.rows,[[k,1]]));
  await untilBoard(page,"#lBoard",rowsAfter(first.rows,[[k,1],[first.tree[k].w,2]]));
  const ms=Date.now()-t;assert.ok(ms>=300&&ms<1200,`reply took ${ms} ms`);
}));
test("taps while White is answering do nothing",()=>withPage({hash:L.hash},async page=>{
  const k=okMove(first.tree),want=rowsAfter(first.rows,[[k,1],[first.tree[k].w,2]]),free=[];
  first.rows.forEach((r,y)=>[...r].forEach((c,x)=>{const s=String.fromCharCode(97+x,97+y);if(c==="."&&s!==k&&s!==first.tree[k].w)free.push(s)}));
  await tap(page,"#lBoard",k);await tap(page,"#lBoard",free.at(-1));await tap(page,"#lBoard",free.at(-2));
  await sleep(1000);assert.deepEqual(await board(page,"#lBoard"),want);
}));
test("Take back during White's answer cancels the answer",()=>withPage({hash:L.hash},async page=>{
  assert.equal(await page.isDisabled("#lUndo"),true);
  await tap(page,"#lBoard",okMove(first.tree));await page.click("#lUndo");
  await sleep(900);assert.deepEqual(await board(page,"#lBoard"),first.rows);
}));
test("moving to another item during White's answer leaves the new board clean",async t=>{
  if(L.list.length<2)return t.skip("needs two lessons");
  await withPage({hash:L.hash},async page=>{await tap(page,"#lBoard",okMove(first.tree));await page.click("#lNext");await sleep(900);assert.deepEqual(await board(page,"#lBoard"),L.list[1].rows)});
});
test("Show answer plays the winning line but does not count as solved",()=>withPage({hash:L.hash},async page=>{
  const moves=[];for(let n=first.tree;n;){const k=okMove(n);moves.push([k,1]);if(n[k].w)moves.push([n[k].w,2]);n=n[k].next}
  await page.click("#lShow");await untilBoard(page,"#lBoard",rowsAfter(first.rows,moves),moves.length*700+2000);
  await sleep(300);assert.equal(await doneCount(page,"l"),0);
}));
const answer=()=>{const m=[];for(let n=first.tree;n;){const k=okMove(n);m.push([k,1]);if(n[k].w)m.push([n[k].w,2]);n=n[k].next}return m};
const freePoint=rows=>{let s;rows.forEach((r,y)=>[...r].forEach((c,x)=>{if(c===".")s=String.fromCharCode(97+x,97+y)}));return s};
test("after Show answer has finished, Take back returns to the start so you can try it yourself",()=>withPage({hash:L.hash},async page=>{
  await page.click("#lShow");await untilBoard(page,"#lBoard",rowsAfter(first.rows,answer()),answer().length*700+2000);await sleep(900);
  assert.equal(await page.isDisabled("#lUndo"),false);await page.click("#lUndo");await untilBoard(page,"#lBoard",first.rows);
  await solve(page,"l",first);
}));
test("a tap after Show answer has finished changes nothing",()=>withPage({hash:L.hash},async page=>{
  const end=rowsAfter(first.rows,answer());await page.click("#lShow");await untilBoard(page,"#lBoard",end,answer().length*700+2000);await sleep(900);
  await tap(page,"#lBoard",freePoint(end));await sleep(700);assert.deepEqual(await board(page,"#lBoard"),end);assert.equal(await doneCount(page,"l"),0);
}));
test("a tap after solving changes nothing and keeps the good message",()=>withPage({hash:L.hash},async page=>{
  await solve(page,"l",first);const end=await board(page,"#lBoard");await tap(page,"#lBoard",freePoint(end));
  assert.equal(await isGood(page),true);assert.deepEqual(await board(page,"#lBoard"),end);
}));
test("Take back stops Show answer",()=>withPage({hash:L.hash},async page=>{
  await page.click("#lShow");await until("the first stone",()=>board(page,"#lBoard"),b=>b.join()!==first.rows.join());
  await page.click("#lUndo");await sleep(1700);assert.deepEqual(await board(page,"#lBoard"),first.rows);
}));
test("a tap on a stone changes nothing and says so",()=>withPage({hash:L.hash},async page=>{
  await tap(page,"#lBoard",first.target);assert.equal(await isBad(page),true);assert.deepEqual(await board(page,"#lBoard"),first.rows);
}));
test("solving shows the good message, and the tick survives a reload",()=>withPage({hash:L.hash},async page=>{
  await solve(page,"l",first);assert.equal(await isGood(page),true);
  assert.deepEqual(await progress(page),{lessons:{[first.id]:true},puzzles:{}});
  await page.reload();assert.equal(await doneCount(page,"l"),1);
}));
for(const bad of ["{","null","[]",'{"lessons":5}'])test(`damaged progress ${bad} starts fresh`,()=>withPage({hash:L.hash,saved:{"go-adv-progress":bad}},async page=>{
  assert.equal(await doneCount(page,"l"),0);await solve(page,"l",first);assert.equal(await doneCount(page,"l"),1);
}));
test("lessons still work when the browser blocks saving",()=>withPage({hash:L.hash,blockStorage:true},async page=>{
  await solve(page,"l",first);assert.equal(await doneCount(page,"l"),1);
}));
test("Back and Next stop at the ends: Back is off on the first item, the last Next opens the next tab",()=>withPage({hash:L.hash},async page=>{
  assert.equal(await page.isDisabled("#lBack"),true);
  for(let i=1;i<L.list.length;i++)await page.click("#lNext");
  await page.click("#lNext");await until("the problems tab",()=>page.isVisible("#v-puzzles"),Boolean);assert.equal(await page.isVisible("#v-learn"),false);
  for(let i=0;i<data.PUZZLES.length;i++)await page.click("#pNext");
  await until("the game tab",()=>page.isVisible("#v-play"),Boolean);
}));
test("a problem can be played with the keyboard alone",()=>withPage({hash:L.hash},async page=>{
  const k=okMove(first.tree),mid=first.rows.length>>1,dx=k.charCodeAt(0)-97-mid,dy=k.charCodeAt(1)-97-mid;
  await page.focus("#lBoard");await page.keyboard.press("ArrowLeft");
  for(let i=0;i<Math.abs(dx);i++)await page.keyboard.press(dx<0?"ArrowLeft":"ArrowRight");
  for(let i=0;i<Math.abs(dy);i++)await page.keyboard.press(dy<0?"ArrowUp":"ArrowDown");
  await page.keyboard.press("Enter");await untilBoard(page,"#lBoard",rowsAfter(first.rows,[[k,1],[first.tree[k].w,2]]));
}));
// ---- choosing an item, and the ones you got wrong
const wrongMove=p=>Object.entries(p.tree).find(([k,m])=>k!=="*"&&m.r!=="ok")?.[0]||(()=>{const f=freePoint(p.rows);return f})(),missed=page=>page.isVisible("#pMissed").then(v=>v?text(page,"#pMissed"):"");
const P=data.PUZZLES,open=(page,i)=>page.selectOption("#pPick",String(i));
test("the menu opens any problem, and its list ticks the solved ones",()=>withPage({hash:"#puzzles"},async page=>{
  assert.equal(await page.$$eval("#pPick option",e=>e.length),P.length);await open(page,P.length-1);assert.equal(await text(page,"#pTitle"),P.at(-1).t);assert.deepEqual(await board(page,"#pBoard"),P.at(-1).rows);
  await open(page,1);await solve(page,"p",P[1]);assert.match(await text(page,"#pPick option:nth-child(2)"),/✓/);await page.click("#pNext");assert.equal(await page.inputValue("#pPick"),"2");
}));
test("a problem you got wrong comes back until you solve it with no mistake",()=>withPage({hash:"#puzzles"},async page=>{
  assert.equal(await missed(page),"");await open(page,1);await tap(page,"#pBoard",wrongMove(P[1]));await until("the count",()=>missed(page),t=>/1/.test(t));
  await page.click("#pUndo");await solve(page,"p",P[1]);assert.equal(await doneCount(page,"p"),1);assert.match(await missed(page),/1/,"solved after a mistake: it still comes back");
  await open(page,4);await page.reload();await page.click("#pMissed");assert.equal(await text(page,"#pTitle"),P[1].t);assert.deepEqual(await board(page,"#pBoard"),P[1].rows);
  await solve(page,"p",P[1]);assert.equal(await missed(page),"");await page.reload();assert.equal(await missed(page),"");assert.equal(await doneCount(page,"p"),1);
}));
test("asking for the answer counts as missed, and the button goes round all the missed ones",()=>withPage({hash:"#puzzles"},async page=>{
  for(const i of [0,3]){await open(page,i);await page.click("#pShow");await page.click("#pUndo")}
  await solve(page,"p",P[3]);assert.match(await missed(page),/2/,"solved after seeing the answer: it still comes back");
  for(const i of [0,3,0]){await page.click("#pMissed");assert.equal(await text(page,"#pTitle"),P[i].t)}
}));
test("each tab opens at the first item you haven't solved",()=>withPage({hash:"#puzzles",saved:{"go-adv-progress":JSON.stringify({lessons:{},puzzles:{[P[0].id]:true,[P[1].id]:true,[P[3].id]:true}})}},async page=>{
  assert.equal(await text(page,"#pTitle"),P[2].t);assert.equal(await doneCount(page,"p"),3);
}));
