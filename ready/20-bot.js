/* ---------- computer player: Monte Carlo tree search ---------- */
// The engine plays thousands of quick practice games from the current position and prefers the moves that win most.
// SHAPES lists 3x3 patterns worth answering near the last move: hanes, cuts and edge moves.
var SHAPES=(function(){
  var src=["XOX/.../???","XO./.../?.?","XO?/X../x.?","XOO/.../?.?|","XO?/O.x/?x?","XO?/O.X/???","?X?/O.O/ooo","OX?/o.O/???","X.?/O.?/   ","OX?/X.O/   ","?X?/x.O/   ","?XO/x.x/   ","?OX/X.O/   "],
    table=new Uint8Array(65536),slot=[0,1,2,3,5,6,7,8],all=[];
  function turn(a){return [a[6],a[3],a[0],a[7],a[4],a[1],a[8],a[5],a[2]]}
  function flip(a){return [a[2],a[1],a[0],a[5],a[4],a[3],a[8],a[7],a[6]]}
  function swap(ch){return {X:"O",O:"X",x:"o",o:"x"}[ch]||ch}
  function fits(ch,v){return ch==="?"?true:ch==="."?v===0:ch==="X"?v===1:ch==="O"?v===2:ch==="x"?v!==1:ch==="o"?v!==2:v===3}
  src.forEach(function(s){var a=s.replace("|","").split("/").join("").split("");
    for(var f=0;f<2;f++){for(var r=0;r<4;r++){all.push(a,a.map(swap));a=turn(a)}a=flip(a)}});
  for(var i=0;i<65536;i++)table[i]=all.some(function(a){return slot.every(function(k,j){return fits(a[k],(i>>(2*j))&3)})})?1:0;
  return table})();
function shapeAt(g,p){var b=g.b,S=g.S;
  return SHAPES[b[p-S-1]|b[p-S]<<2|b[p-S+1]<<4|b[p-1]<<6|b[p+1]<<8|b[p+S-1]<<10|b[p+S]<<12|b[p+S+1]<<14]===1}
// Counts the liberties of the chain at p, but stops at `max`. g.l1 is one of them, g.gn the stones seen so far.
function few(g,p,max){var b=g.b,c=b[p],st=++g.stamp,mk=g.mark,sk=g.stack,d=g.d,sp=0,n=0,l=0;sk[sp++]=p;mk[p]=st;
  while(sp){var q=sk[--sp];g.grp[n++]=q;
    for(var i=0;i<4;i++){var r=q+d[i];if(mk[r]===st)continue;var v=b[r];
      if(v===0){mk[r]=st;g.l1=r;if(++l>=max){g.gn=n;return l}}else if(v===c){mk[r]=st;sk[sp++]=r}}}
  g.gn=n;return l}
// The same rules as go.play, but it only counts as far as it must. Returns stones captured, or -1.
function put(g,p,c){var b=g.b,d=g.d,o=3-c,cap=0,at=-1,room=false,i,k,q;if(b[p]!==0||p===g.ko)return -1;b[p]=c;
  for(i=0;i<4;i++){q=p+d[i];if(b[q]===o&&few(g,q,1)===0){for(k=0;k<g.gn;k++)b[g.grp[k]]=0;cap+=g.gn;at=g.grp[0]}}
  if(cap===0){for(i=0;i<4;i++)if(b[p+d[i]]===0){room=true;break}
    if(!room&&few(g,p,1)===0){b[p]=0;return -1}g.ko=-1}
  else g.ko=cap===1&&few(g,p,2)===1&&g.gn===1?at:-1;
  return cap}
// How many of c's stones would be left with one liberty after c plays p? 0 when the move is safe.
function selfAtari(g,p,c){var b=g.b,d=g.d,e=0,i,q;for(i=0;i<4;i++)if(b[p+d[i]]===0)e++;if(e>1)return 0;
  for(i=0;i<4;i++){q=p+d[i];if(b[q]===3-c&&few(g,q,2)===1)return 0;if(b[q]===c&&few(g,q,3)>2)return 0}
  b[p]=c;var l=few(g,p,2),n=g.gn;b[p]=0;return l<2?n:0}
// Moves that answer the last move at once: take it, or save a chain it put in atari (by capturing or by running).
var NEAR=new Int16Array(400);
function urgent(g,last,c,out){var b=g.b,d=g.d,n=0,i,j,k,p,q,r,size;if(few(g,last,2)===1)out[n++]=g.l1;
  for(i=0;i<4;i++){q=last+d[i];if(b[q]!==c||few(g,q,2)!==1)continue;p=g.l1;size=g.gn;for(k=0;k<size;k++)NEAR[k]=g.grp[k];
    for(k=0;k<size;k++)for(j=0;j<4;j++){r=NEAR[k]+d[j];if(b[r]===3-c&&n<60&&few(g,r,2)===1)out[n++]=g.l1}
    if(!selfAtari(g,p,c))out[n++]=p}
  return n}
var PICK=new Int16Array(400),OPEN=new Int16Array(400),WHERE=new Int16Array(500);
// One practice game to the end. `first`, if given, notes who first played each point. Returns Black's area minus White's.
function playout(g,c,last,first){var b=g.b,pts=g.pts,d=g.d,dd=g.dd,pass=0,moves=0,max=pts.length*2.5,m=0,i,n,p,q,r,w,done,cap,sa;
  function list(){m=0;for(var i=0;i<pts.length;i++)if(b[pts[i]]===0){OPEN[m]=pts[i];WHERE[pts[i]]=m++}}
  if(last===undefined)last=-1;list();
  while(pass<2&&moves<max){done=-1;cap=0;
    if(last>=0&&b[last]){n=urgent(g,last,c,PICK);
      while(n>0&&done<0){r=(Math.random()*n)|0;p=PICK[r];PICK[r]=PICK[--n];if(b[p]===0&&!g.eye(p,c)&&(cap=put(g,p,c))>=0)done=p}
      if(done<0&&Math.random()<.9){n=0;for(i=0;i<4;i++){p=last+d[i];if(b[p]===0&&shapeAt(g,p))PICK[n++]=p;p=last+dd[i];if(b[p]===0&&shapeAt(g,p))PICK[n++]=p}
        while(n>0&&done<0){r=(Math.random()*n)|0;p=PICK[r];PICK[r]=PICK[--n];if(!selfAtari(g,p,c)&&(cap=put(g,p,c))>=0)done=p}}}
    if(done<0)for(w=m;w>0;){r=(Math.random()*w)|0;p=OPEN[r];q=OPEN[--w];OPEN[r]=q;WHERE[q]=r;OPEN[w]=p;WHERE[p]=w;
      if(g.eye(p,c))continue;sa=selfAtari(g,p,c);if(sa>5||(sa>0&&w>0&&Math.random()<.8))continue;
      if((cap=put(g,p,c))>=0){done=p;break}}
    if(done<0){pass++;g.ko=-1}
    else{pass=0;if(first&&!first[done])first[done]=c;
      if(cap>0)list();else{r=WHERE[done];q=OPEN[--m];OPEN[r]=q;WHERE[q]=r}}
    last=done;c=3-c;moves++}
  return g.area()}
// A position in the tree. n and w count practice games through it; rn and rw also count games where the move came later.
function Node(p,c){this.p=p;this.c=c;this.w=0;this.n=0;this.rw=0;this.rn=0;this.kids=null}
function lend(k,v,n){k.rn+=n;k.rw+=v*n}
function legal(g,p,c){var b=g.b,i,q,v;if(p===g.ko)return false;
  for(i=0;i<4;i++){q=p+g.d[i];v=b[q];if(v===0||(v===c&&few(g,q,2)>1)||(v===3-c&&few(g,q,2)===1))return true}return false}
function lonely(g,x,y){for(var j=Math.max(0,y-2);j<=Math.min(g.N-1,y+2);j++)for(var i=Math.max(0,x-2);i<=Math.min(g.N-1,x+2);i++)if(g.b[g.pt(i,j)]!==0)return false;return true}
// Lists the moves from here, with a head start for captures, rescues and good shape, and a handicap for self-atari.
function grow(node,g,c,last){node.kids=[];var N=g.N,b=g.b,lx=last>=0?last%g.S-1:0,ly=last>=0?(last/g.S|0)-1:0;
  for(var i=0;i<g.pts.length;i++){var p=g.pts[i];if(b[p]!==0||g.eye(p,c)||!legal(g,p,c))continue;
    var x=p%g.S-1,y=(p/g.S|0)-1,e=Math.min(x,y,N-1-x,N-1-y),cap=0,save=false,touch=false,atari=false;
    for(var k=0;k<4;k++){var q=p+g.d[k];if(b[q]===3-c){touch=true;var l=few(g,q,3);if(l===1)cap+=g.gn;else if(l===2)atari=true}else if(b[q]===c){touch=true;if(few(g,q,2)===1)save=true}}
    if(!touch&&e<2&&lonely(g,x,y))continue;
    var kid=new Node(p,c),sa=selfAtari(g,p,c),near=last>=0?Math.max(Math.abs(lx-x),Math.abs(ly-y)):9;
    lend(kid,.5,10);if(cap)lend(kid,1,cap>1?30:15);if(save&&!sa)lend(kid,1,15);if(sa)lend(kid,sa>1?0:.25,sa>1?20:8);if(atari&&!sa)lend(kid,1,4);
    if(near<=2){lend(kid,1,5);if(shapeAt(g,p))lend(kid,1,10)}
    if(!touch){if(e===0)lend(kid,0,40);else if(e===1)lend(kid,0,25);else lend(kid,1,e===2?10:6)}
    node.kids.push(kid)}
  var stay=new Node(-1,c);lend(stay,.05,20);node.kids.push(stay)}
function mostPlayed(kids){return kids.filter(function(k){return k.n>0&&k.p>=0}).sort(function(a,b){return b.n-a.n})}
// done({p,rate,n,top,also}): p is the move, or -1 to pass. opts: seen (positions that may not come back),
// also (a move to compare with the best one), least (fewest practice games, however slow the device).
function search(root,color,komi,ms,done,opts){opts=opts||{};
  var off=false,seen=opts.seen,also=opts.also===undefined?-1:opts.also,least=opts.least||0,duel=null,
    top=new Node(-2,3-color),t0=performance.now(),L=root.b.length,own=new Int32Array(L),runs=0;
  function start(){grow(top,root,color,-1);if(seen)top.kids=top.kids.filter(function(k){return k.p<0||!repeats(root,k.p,color,seen)})}
  function iterate(force){var g=root.clone(),node=top,c=color,path=[top],last=-1,first=new Uint8Array(L),passes=0,i,j,k;
    function step(nd){path.push(nd);node=nd;if(nd.p<0){g.ko=-1;last=-1;passes++;return true}
      if(put(g,nd.p,c)<0)return false;if(!first[nd.p])first[nd.p]=c;last=nd.p;passes=0;return true}
    if(force){step(force);c=3-c}
    while(passes<2&&path.length<80){
      if(!node.kids){if(node.n<2)break;grow(node,g,c,last)}
      var best=null,bv=-1,ln=Math.log(node.n+1);
      for(i=0;i<node.kids.length;i++){k=node.kids[i];var be=k.rn/(k.rn+k.n+k.rn*k.n*.0012),v=(k.n?k.w/k.n:0)*(1-be)+(k.rn?k.rw/k.rn:.5)*be+.04*Math.sqrt(ln/(k.n+1));if(v>bv){bv=v;best=k}}
      if(!step(best)){best.n+=5;best.rn+=50;return 0}
      c=3-c}
    var win=(passes>1?g.area():playout(g,c,last,first))>komi?1:2;runs++;
    for(i=0;i<g.pts.length;i++){var p=g.pts[i],o=g.b[p];for(j=0;!o&&j<4;j++)if(g.b[p+g.d[j]]!==3)o=g.b[p+g.d[j]];own[p]+=o===1?1:o===2?-1:0}
    for(i=0;i<path.length;i++){node=path[i];node.n++;if(node.c===win)node.w++;
      if(node.kids)for(c=3-node.c,j=0;j<node.kids.length;j++){k=node.kids[j];if(k.p>=0&&first[k.p]===c){k.rn++;if(win===c)k.rw++}}}
    return win}
  function settled(){return root.pts.every(function(p){return root.b[p]!==0||Math.abs(own[p])>runs*.95})}
  function openDuel(){var a=mostPlayed(top.kids)[0],b=top.kids.filter(function(k){return k.p===also})[0];if(!a)return;
    if(!b){b=new Node(also,color);top.kids.push(b)}duel={a:a,b:b,n:0,wa:0,wb:0}}
  function report(pass){var t=mostPlayed(top.kids).slice(0,3).map(function(k){return {p:k.p,rate:k.w/k.n,n:k.n}});
    if(pass||!t.length)t.unshift({p:-1,rate:top.n?1-top.w/top.n:0,n:top.n});
    var r={p:t[0].p,rate:t[0].rate,n:top.n,top:t.slice(0,3)};
    if(also>=0)r.also=!duel||duel.a===duel.b?{best:r.rate,played:r.rate}:{best:duel.wa/duel.n,played:duel.wb/duel.n};
    done(r)}
  function slice(){if(off)return;var t=performance.now(),spent;
    while(performance.now()-t<12){
      if(!duel&&also>=0&&top.n>=least/2&&performance.now()-t0>=ms/2)openDuel();
      if(duel){if(iterate(duel.a)===color)duel.wa++;if(iterate(duel.b)===color)duel.wb++;duel.n++}else iterate()}
    spent=performance.now()-t0;if(spent<ms||top.n<least){setTimeout(slice,0);return}
    var best=mostPlayed(top.kids)[0];
    if(!best||also>=0||opts.probe||!settled()){report(!best);return}
    // The game looks finished. Pass only if the other side would gain nothing by moving first.
    search(root,3-color,komi,Math.max(150,ms*.3),function(r){if(!off)report(1-r.rate>=best.w/best.n-.08)},{seen:seen,probe:true})}
  start();slice();return {cancel:function(){off=true}}}
// Who owns each point at the end: the majority over many practice games.
function ownership(go,toPlay,runs){var L=go.b.length,own=new Float32Array(L),t=new Int8Array(L),bl=0,wh=0,i,k;
  for(i=0;i<runs;i++){var g=go.clone();playout(g,toPlay);
    for(k=0;k<g.pts.length;k++){var p=g.pts[k],v=g.b[p];
      if(v===0){var h=0;for(var d=0;d<4;d++){var w=g.b[p+g.d[d]];if(w!==3)h|=w}v=h===3?0:h}
      if(v===1)own[p]++;else if(v===2)own[p]--}}
  for(k=0;k<go.pts.length;k++){var q=go.pts[k],r=own[q]/runs;if(r>.2){t[q]=1;bl++}else if(r<-.2){t[q]=2;wh++}}
  return {b:bl,w:wh,terr:t}}
