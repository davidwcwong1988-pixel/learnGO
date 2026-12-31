// Opens the built page in a real browser and reads the board off the screen.
const {execFileSync}=require("node:child_process"),fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const {Pos}=require("../helpers/solver");
const root=path.join(__dirname,"../.."),URL_="https://go.test/";
let pw;try{pw=require("playwright-core")}catch(e){try{pw=require("playwright")}catch(e2){throw new Error("Run `npm install` once before the browser tests.")}}
let browser;
async function start(){
  execFileSync("node",["tools/build.js"],{cwd:root});
  const tried=[];for(const channel of [undefined,"msedge","chrome"])try{browser=await pw.chromium.launch({channel});return}catch(e){tried.push(channel||"bundled")}
  throw new Error("No browser found. Install Microsoft Edge or Chrome. Tried: "+tried.join(", "))}
const stop=()=>browser&&browser.close();
// opts: width, height, touch, locale, hash, saved:{key:text}, blockStorage, clipboard:"ok"|"blocked"
async function withPage(opts,fn){
  const ctx=await browser.newContext({viewport:{width:opts.width||1200,height:opts.height||900},hasTouch:!!opts.touch,isMobile:!!opts.touch,reducedMotion:opts.reducedMotion||"no-preference",locale:opts.locale||"en-US"});
  ctx.setDefaultTimeout(4000);
  const page=await ctx.newPage(),faults=[],html=fs.readFileSync(path.join(root,"index.html"),"utf8");
  page.requests=[];
  await page.route("**/*",r=>{const u=r.request().url();if(u.startsWith(URL_))return r.fulfill({contentType:"text/html; charset=utf-8",body:html});page.requests.push(u);return r.abort()});
  page.on("pageerror",e=>faults.push("script error: "+e.message));
  page.on("console",m=>{if(m.type()==="error"&&!/Failed to load resource/.test(m.text()))faults.push("console error: "+m.text())});
  page.on("dialog",d=>{faults.push("opened a "+d.type()+" dialog, which the published page ignores");d.dismiss()});
  if(opts.blockStorage)await page.addInitScript(()=>Object.defineProperty(window,"localStorage",{get(){throw new DOMException("blocked","SecurityError")}}));
  if(opts.clipboard==="ok")await ctx.grantPermissions(["clipboard-read","clipboard-write"],{origin:URL_});
  if(opts.clipboard==="blocked")await page.addInitScript(()=>Object.defineProperty(navigator,"clipboard",{value:{writeText:()=>Promise.reject(new Error("blocked"))}}));
  if(opts.saved)await page.addInitScript(s=>{if(!sessionStorage.seeded){sessionStorage.seeded=1;for(const k in s)localStorage.setItem(k,s[k])}},opts.saved);
  await page.goto(URL_+(opts.hash||""));
  try{await fn(page);assert.deepEqual(faults,[])}finally{await ctx.close()}}
// what is on the board, as rows of X, O and . (hover and preview stones are left out)
const board=(page,sel)=>page.$eval(sel,svg=>{const g=svg._g,r=Array.from({length:g.N},()=>Array(g.N).fill("."));
  svg.querySelectorAll("circle.sb,circle.sw").forEach(c=>{if(c.classList.contains("ghost"))return;
    r[Math.round((c.getAttribute("cy")-g.pad)/g.c)][Math.round((c.getAttribute("cx")-g.pad)/g.c)]=c.classList.contains("sb")?"X":"O"});return r.map(x=>x.join(""))});
const points=(page,sel,cls)=>page.$eval(sel,(svg,cls)=>[...svg.querySelectorAll(cls)].map(c=>{const g=svg._g,b=c.tagName==="rect"?["x","y"].map(k=>+c.getAttribute(k)+c.getAttribute("width")/2):[+c.getAttribute("cx"),+c.getAttribute("cy")];
  return String.fromCharCode(97+Math.round((b[0]-g.pad)/g.c),97+Math.round((b[1]-g.pad)/g.c))}).sort(),cls);
async function tap(page,sel,s,touch){
  await page.$eval(sel,e=>e.scrollIntoView({block:"center"}));
  const at=await page.$eval(sel,(svg,[x,y])=>{const g=svg._g,r=svg.getBoundingClientRect();return [r.left+(g.pad+x*g.c)*r.width/g.size,r.top+(g.pad+y*g.c)*r.height/g.size]},[s.charCodeAt(0)-97,s.charCodeAt(1)-97]);
  if(touch)await page.touchscreen.tap(...at);else await page.mouse.click(...at)}
async function until(what,read,ok,ms=2500){const t=Date.now();let v;do{v=await read();if(ok(v))return v;await new Promise(r=>setTimeout(r,25))}while(Date.now()-t<ms);
  assert.fail(`waited ${ms} ms for ${what}; last saw ${JSON.stringify(v)}`)}
const untilBoard=(page,sel,rows,ms)=>until("the board to be "+rows.join("/"),()=>board(page,sel),b=>b.join()===rows.join(),ms);
const stones=rows=>rows.join("").replace(/\./g,"").length;
const text=(page,sel)=>page.$eval(sel,e=>e.textContent.trim());
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
// plays moves on the tests' own rules, so expected positions never come from the page
function rowsAfter(rows,moves){const p=new Pos(rows);for(const [s,c] of moves)assert.ok(p.play(p.at(s),c)>=0,`fixture move ${s} is illegal`);
  return rows.map((r,y)=>[...r].map((_,x)=>".XO"[p.b[(y+1)*p.S+x+1]]).join(""))}
const empty=n=>Array(n).fill(".".repeat(n));
const savedGame=(moves,settings)=>({"go-adv-game":JSON.stringify({v:1,settings:{size:9,handicap:0,komi:7.5,level:0,color:1,...settings},moves})});
module.exports={start,stop,withPage,board,points,tap,until,untilBoard,stones,text,sleep,rowsAfter,empty,savedGame};
