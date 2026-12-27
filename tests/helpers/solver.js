// Reads Go positions out exhaustively. Shares no code with the page, so it can catch the page's mistakes.
// Points are two letters, column then row from the top left ("aa"). Rows use X Black, O White, . empty.
const DIRS=(S)=>[1,-1,S,-S];
class Pos{
  constructor(rows){this.N=rows.length;this.S=this.N+2;this.b=new Int8Array(this.S*this.S).fill(3);this.ko=-1;this.d=DIRS(this.S);
    rows.forEach((r,y)=>[...r].forEach((ch,x)=>{this.b[(y+1)*this.S+x+1]=ch==="X"?1:ch==="O"?2:0}))}
  copy(){const q=Object.create(Pos.prototype);q.N=this.N;q.S=this.S;q.d=this.d;q.b=this.b.slice();q.ko=this.ko;return q}
  at(s){return (s.charCodeAt(1)-96)*this.S+s.charCodeAt(0)-96}
  name(p){return String.fromCharCode(96+p%this.S,96+(p/this.S|0))}
  chain(p){const b=this.b,c=b[p],seen=new Set([p]),libs=new Set(),todo=[p];
    while(todo.length){const q=todo.pop();for(const k of this.d){const r=q+k;if(b[r]===0)libs.add(r);else if(b[r]===c&&!seen.has(r)){seen.add(r);todo.push(r)}}}
    return {stones:seen,libs}}
  // stones captured, or -1 if the move is illegal. freeKo lets a side ignore the ko ban.
  play(p,c,freeKo){const b=this.b;if(b[p]!==0||(p===this.ko&&!freeKo))return -1;b[p]=c;let cap=0,one=-1;
    for(const k of this.d){const q=p+k;if(b[q]===3-c){const g=this.chain(q);if(!g.libs.size){for(const s of g.stones)b[s]=0;cap+=g.stones.size;one=q}}}
    const own=this.chain(p);if(!own.libs.size){b[p]=0;return -1}
    this.ko=cap===1&&own.stones.size===1&&own.libs.size===1?one:-1;return cap}
  key(){let s="";for(const v of this.b)if(v!==3)s+=v;return s+this.ko}
}
// chains of colour c that can never be captured even if c always passes (Benson's method)
function safeStones(pos,c){
  const b=pos.b,chains=[],of=new Map(),regions=[],inReg=new Map();
  for(let p=0;p<b.length;p++)if(b[p]===c&&!of.has(p)){const g=pos.chain(p);g.id=chains.length;chains.push(g);for(const s of g.stones)of.set(s,g.id)}
  for(let p=0;p<b.length;p++)if(b[p]!==c&&b[p]!==3&&!inReg.has(p)){const r={pts:[p],near:new Set()};inReg.set(p,1);
    for(let i=0;i<r.pts.length;i++)for(const k of pos.d){const q=r.pts[i]+k;if(b[q]===c)r.near.add(of.get(q));else if(b[q]!==3&&!inReg.has(q)){inReg.set(q,1);r.pts.push(q)}}
    r.vital=new Set([...r.near].filter(id=>r.pts.every(q=>b[q]!==0||pos.d.some(k=>of.get(q+k)===id))));regions.push(r)}
  let live=new Set(chains.map(g=>g.id)),regs=regions,again=true;
  while(again){again=false;for(const id of [...live])if(regs.filter(r=>r.vital.has(id)).length<2){live.delete(id);again=true}
    const keep=regs.filter(r=>[...r.near].every(id=>live.has(id)));if(keep.length!==regs.length){regs=keep;again=true}}
  return {has:p=>of.has(p)&&live.has(of.get(p))}
}
// Can the side attacking `target` capture it? koTo names who wins every ko: "attacker" or "defender".
function canCapture(pos,{target,area,toMove,koTo="defender",depth=26}){
  const T=pos.at(target),D=pos.b[T],A=3-D,pts=area.map(s=>pos.at(s)),open=new Set(pts),memo=new Map();
  if(D!==1&&D!==2)return true;
  function go(q,c,passes,left){
    if(q.b[T]!==D)return true;
    if(passes===2||left===0)return false;
    for(const l of q.chain(T).libs)if(!open.has(l))return false;   // a liberty outside the area can never be filled
    const key=q.key()+c+passes;let m=memo.get(key);if(!m)memo.set(key,m={yes:1e9,no:0,best:-2,safe:undefined});
    if(m.yes<=left)return true;if(m.no>=left)return false;
    if(m.safe===undefined)m.safe=safeStones(q,D).has(T);
    if(m.safe){m.no=1e9;return false}
    const free=koTo===(c===A?"attacker":"defender"),near=q.chain(T).libs;
    const list=pts.filter(p=>q.b[p]===0).sort((x,y)=>(y===m.best)-(x===m.best)||near.has(y)-near.has(x));list.push(-1);
    let res=c!==A;
    for(const p of list){const n=q.copy();if(p<0)n.ko=-1;else if(n.play(p,c,free)<0)continue;
      const r=go(n,3-c,p<0?passes+1:0,left-1);
      if(c===A&&r){res=true;m.best=p;break}if(c!==A&&!r){res=false;m.best=p;break}}
    if(res)m.yes=Math.min(m.yes,left);else m.no=Math.max(m.no,left);
    return res}
  for(let d=2;d<=depth;d+=4)if(go(pos,toMove,0,d))return true;
  return go(pos,toMove,0,depth)
}
// Black's best final margin before komi, area counting, both sides playing perfectly inside `area`.
function bestMargin(pos,{area,toMove}){
  const pts=area.map(s=>pos.at(s)),memo=new Map();
  const count=q=>{const seen=new Set();let s=0;for(let p=0;p<q.b.length;p++){const v=q.b[p];if(v===1)s++;else if(v===2)s--;else if(v===0&&!seen.has(p)){
    const reg=[p];seen.add(p);let who=0;for(let i=0;i<reg.length;i++)for(const k of q.d){const r=reg[i]+k,w=q.b[r];if(w===0&&!seen.has(r)){seen.add(r);reg.push(r)}else if(w===1||w===2)who|=w}
    if(who===1)s+=reg.length;else if(who===2)s-=reg.length}}return s};
  function go(q,c,passes,left){if(passes===2||left===0)return count(q);const key=q.key()+c+passes+"/"+left;if(memo.has(key))return memo.get(key);
    let best=c===1?-1e9:1e9;const pick=c===1?Math.max:Math.min;
    for(const p of [...pts.filter(p=>q.b[p]===0),-1]){const n=q.copy();if(p<0)n.ko=-1;else if(n.play(p,c)<0)continue;best=pick(best,go(n,3-c,p<0?passes+1:0,left-1))}
    memo.set(key,best);return best}
  return go(pos,toMove,0,pts.length+4)
}
module.exports={Pos,canCapture,bestMargin,safeStones};
