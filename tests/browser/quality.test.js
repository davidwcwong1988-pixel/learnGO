// The finished page: readable, reachable and usable at any size.
const test=require("node:test"),assert=require("node:assert/strict"),{before,after}=test;
const h=require("./harness"),{withPage,savedGame}=h,TABS=["#learn","#puzzles","#play"];
before(h.start);after(h.stop);
const openReview=async page=>{await page.click("#gPass");await page.click("#gPass");await page.waitForSelector("#rPanel",{state:"visible"})};
for(const width of [360,400,700,1200])test(`no sideways scrolling or cut-off buttons at ${width}px`,async()=>{
  for(const hash of [...TABS,"review"])await withPage({hash:hash==="review"?"#play":hash,width,saved:savedGame(["ee","gc"])},async page=>{
    if(hash==="review")await openReview(page);
    const r=await page.evaluate(()=>({over:document.documentElement.scrollWidth-innerWidth,cut:[...document.querySelectorAll("button,select,h1,h2,.tabs a")].filter(e=>e.offsetParent&&e.scrollWidth>e.clientWidth+1).map(e=>e.id||e.textContent.trim())}));
    assert.ok(r.over<=0,`${hash} is ${r.over}px too wide`);assert.deepEqual(r.cut,[],hash)})
});
test("every control is at least 44px tall on a phone",async()=>{
  for(const hash of [...TABS,"review"])await withPage({hash:hash==="review"?"#play":hash,width:400,height:800,touch:true,saved:savedGame(["ee","gc"])},async page=>{
    if(hash==="review")await openReview(page);
    const small=await page.$$eval("button,select,label:has(input[type=checkbox]),.tabs a",e=>e.filter(x=>x.offsetParent&&x.getBoundingClientRect().height<44).map(x=>(x.id||x.textContent.trim())+" "+Math.round(x.getBoundingClientRect().height)));
    assert.deepEqual(small,[],hash)})
});
test("every control has a name a screen reader can say",async()=>{
  for(const hash of TABS)await withPage({hash,saved:savedGame(["ee","gc"])},async page=>{
    const none=await page.evaluate(()=>{
      // a label's words count, but not the words inside the control it wraps
      const said=l=>{const c=l.cloneNode(true);c.querySelectorAll("select,textarea,input").forEach(x=>x.remove());return c.textContent.trim()};
      return [...document.querySelectorAll("button,select,input,textarea,svg[tabindex]")].filter(e=>!e.closest("[hidden]"))
        .filter(e=>!(e.getAttribute("aria-label")||(e.tagName==="BUTTON"&&e.textContent.trim())||[...(e.labels||[])].some(said))).map(e=>e.id||e.outerHTML.slice(0,60))});
    assert.deepEqual(none,[],hash)})
});
test("all text has at least 4.5 to 1 contrast",async()=>{
  for(const hash of [...TABS,"review"])await withPage({hash:hash==="review"?"#play":hash,saved:savedGame(["ee","gc"])},async page=>{
    if(hash==="review")await openReview(page);
    const low=await page.evaluate(()=>{const rgb=s=>s.match(/[\d.]+/g).map(Number),lum=c=>{const f=c.slice(0,3).map(v=>(v/=255)<=.03928?v/12.92:((v+.055)/1.055)**2.4);return .2126*f[0]+.7152*f[1]+.0722*f[2]};
      const back=e=>{for(;e;e=e.parentElement){const c=rgb(getComputedStyle(e).backgroundColor);if(c.length<4||c[3]>0)return c}return [255,255,255]};
      const w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT),out=[];while(w.nextNode()){const e=w.currentNode.parentElement;if(!w.currentNode.data.trim()||!e.offsetParent||e.closest("svg,script,style,option")||e.closest(":disabled"))continue;
        const a=lum(rgb(getComputedStyle(e).color)),b=lum(back(e)),r=(Math.max(a,b)+.05)/(Math.min(a,b)+.05);if(r<4.5)out.push(e.textContent.trim().slice(0,30)+" "+r.toFixed(1))}return out});
    assert.deepEqual(low,[],hash)})
});
test("the page asks the network for nothing but its fonts",()=>withPage({hash:"#play"},async page=>{
  assert.deepEqual(page.requests.filter(u=>!/^https:\/\/fonts\.(googleapis|gstatic)\.com\//.test(u)),[]);
}));
test("nothing moves when the reader has asked for reduced motion",()=>withPage({reducedMotion:"reduce"},async page=>{
  assert.equal(await page.evaluate(()=>document.getAnimations().filter(a=>a.playState==="running").length),0);
}));
test("a link to each tab opens that tab only",async()=>{
  for(const hash of TABS)await withPage({hash},async page=>assert.deepEqual(await page.$$eval("main > section",s=>s.filter(x=>x.offsetParent).map(x=>"#"+x.id.slice(2))),[hash]));
});
