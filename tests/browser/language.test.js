// The page in Traditional Chinese: complete, switchable at any moment, and remembered.
const test=require("node:test"),assert=require("node:assert/strict"),{before,after}=test;
const h=require("./harness"),{withPage,board,until,text,tap,savedGame,sleep}=h,B="#gBoard";
const data=JSON.parse(JSON.stringify(require("../load")(["40-problems.js"],["LESSONS","PUZZLES"])));
const ZH={"go-adv-lang":"zh"},okMove=n=>Object.keys(n).find(k=>n[k].r==="ok");
// words in Latin letters that a reader of the Chinese page would still see or hear
const english=page=>page.evaluate(()=>{const out=[],bad=t=>(t.replace(/SGF|Enter|English|LEARN|\(;.*|GM\[1\].*/g," ").match(/[A-Za-z]{2,}/g)||[]).length>0;
  const w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);
  while(w.nextNode()){const e=w.currentNode.parentElement,t=w.currentNode.data.trim();if(!t||e.closest("script,style,[hidden],textarea"))continue;if(e.tagName!=="OPTION"&&!e.closest("svg")&&!e.offsetParent)continue;if(bad(t))out.push(t)}
  document.querySelectorAll("[aria-label],[placeholder],[title]").forEach(e=>{if(e.getClientRects().length)for(const a of ["aria-label","placeholder","title"]){const t=e.getAttribute(a);if(t&&bad(t))out.push(a+": "+t)}});
  return [...new Set(out)]});
before(h.start);after(h.stop);
test("one button switches the page to Chinese and back, and the choice is remembered",()=>withPage({hash:"#play"},async page=>{
  assert.match(await text(page,"#gStatus"),/Your move/);assert.equal(await page.evaluate(()=>document.documentElement.lang),"en");
  await page.click("#langBtn");assert.match(await text(page,"#gStatus"),/輪到你/);assert.equal(await page.evaluate(()=>document.documentElement.lang),"zh-Hant");
  await page.reload();assert.match(await text(page,"#gStatus"),/輪到你/);
  await page.click("#langBtn");assert.match(await text(page,"#gStatus"),/Your move/);await page.reload();assert.match(await text(page,"#gStatus"),/Your move/);
}));
test("a browser set to Chinese starts in Chinese, others in English; a choice beats both",async()=>{
  for(const [locale,saved,want] of [["zh-HK",undefined,"zh-Hant"],["zh-TW",undefined,"zh-Hant"],["en-GB",undefined,"en"],["ja-JP",undefined,"en"],["zh-HK",{"go-adv-lang":"en"},"en"],["en-US",{"go-adv-lang":"<b>"},"en"]])
    await withPage({locale,saved},async page=>assert.equal(await page.evaluate(()=>document.documentElement.lang),want,locale+JSON.stringify(saved||"")));
});
for(const [p,hash,list] of [["l","#learn",data.LESSONS],["p","#puzzles",data.PUZZLES]])test(`no English is left in any item of ${hash}: its text, a wrong answer and the right one`,()=>withPage({hash,saved:ZH},async page=>{
  for(let i=0;i<list.length;i++){await page.selectOption(`#${p}Pick`,String(i));assert.deepEqual(await english(page),[],list[i].id);
    const n=list[i].tree,wrong=Object.keys(n).find(k=>k!=="*"&&n[k].r!=="ok");
    if(wrong){await tap(page,`#${p}Board`,wrong);assert.deepEqual(await english(page),[],list[i].id+" after a wrong move");await page.selectOption(`#${p}Pick`,String(i?0:1));await page.selectOption(`#${p}Pick`,String(i))}
    let node=n;while(node){const k=okMove(node),m=node[k];await tap(page,`#${p}Board`,k);await sleep(m.w?520:20);node=m.next}
    assert.deepEqual(await english(page),[],list[i].id+" solved")}
}));
test("no English is left in a game, its messages and its review",()=>withPage({hash:"#play",saved:{...ZH,...savedGame(["ee","gc","cg","cc","gg"])}},async page=>{
  const ok=async what=>assert.deepEqual(await english(page),[],what);
  await ok("two players");await page.click("#gPass");await ok("a pass");await page.click("#gResign");await ok("resign, first tap");await page.click("#gResign");
  await until("the review",()=>text(page,"#rStatus"),t=>/完成/.test(t),40000);await ok("the review");await page.click("#rFirst");await ok("the first move");await page.click("#rNext");await ok("a move");
  await page.click("#gNew");await page.selectOption("#gLevel",{index:1});await ok("the computer");
  await page.selectOption("#gSize","19");await ok("19 lines");await page.selectOption("#gHandi","2");await ok("a handicap");
  await page.click("#gOpenBox summary");await ok("the record box");for(const t of ["x","(;SZ[7];B[aa])","(;SZ[9])","(;SZ[9];B[ee];W[ee])"]){await page.fill("#gSgf",t);await page.click("#gOpen");await ok(t)}
  for(const re of ["W+3.5","W+T","B+F","0","?"]){if(!await page.isVisible("#gSgf"))await page.click("#gOpenBox summary");await page.fill("#gSgf",`(;SZ[9]RE[${re}];B[ee];W[gc])`);await page.click("#gOpen");await ok(re)}
}));
test("ko, suicide and the second tap are explained in Chinese too",async()=>{
  for(const [moves,at,why] of [[["cc","ba","dd","ab"],"aa",/沒有氣/],[["ab","ca","ba","cc","bc","db","gg","bb","cb"],"bb",/打劫/]])
    await withPage({hash:"#play",saved:{...ZH,...savedGame(moves)}},async page=>{await tap(page,B,at);assert.match(await text(page,"#gSub"),why);assert.deepEqual(await english(page),[])});
  await withPage({hash:"#play",width:360,height:700,touch:true,saved:{...ZH,...savedGame([],{size:19})}},async page=>{await tap(page,B,"dd",true);assert.deepEqual(await english(page),[])});
});
test("switching in the middle changes the words only: the board, the lesson and a running review stay",()=>withPage({hash:"#play",saved:savedGame(["ee","gc","cg","cc","gg","",""])},async page=>{
  await until("some of the review",()=>text(page,"#rStatus"),t=>/position [2-9]/.test(t),8000);await page.click("#rPrev");await page.click("#rPrev");await page.click("#rPrev");
  const was=await board(page,B),n=()=>page.$eval("#rChart polyline.rline",e=>e.getAttribute("points").split(" ").length),done=await n();
  await page.click("#langBtn");assert.deepEqual(await board(page,B),was);assert.ok(await n()>=done);assert.match(await text(page,"#rText"),/^第 4 手/);assert.equal(await page.isVisible("#rPanel"),true);
  await page.evaluate(()=>{location.hash="#learn"});await page.selectOption("#lPick","3");const lesson=await board(page,"#lBoard");
  await page.click("#langBtn");assert.equal(await text(page,"#lTitle"),data.LESSONS[3].t);assert.deepEqual(await board(page,"#lBoard"),lesson);
}));
test("the switch works when the browser blocks saving",()=>withPage({hash:"#learn",blockStorage:true},async page=>{
  await page.click("#langBtn");assert.equal(await text(page,"#lTitle"),data.LESSONS[0].tz);
}));
for(const width of [360,1200])test(`the Chinese page fits at ${width}px, with full-size controls`,async()=>{
  for(const hash of ["#learn","#puzzles","#play"])await withPage({hash,width,saved:{...ZH,...savedGame(["ee","gc","",""])}},async page=>{
    const r=await page.evaluate(()=>({over:document.documentElement.scrollWidth-innerWidth,bad:[...document.querySelectorAll("button,select,h1,h2,summary,.tabs a")].filter(e=>e.offsetParent&&(e.scrollWidth>e.clientWidth+1||(/BUTTON|SELECT|SUMMARY/.test(e.tagName)&&e.getBoundingClientRect().height<44))).map(e=>e.id||e.textContent.trim())}));
    assert.ok(r.over<=0,`${hash} is ${r.over}px too wide`);assert.deepEqual(r.bad,[],hash)})
});
