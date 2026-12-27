/* ---------- computer player: Monte Carlo tree search ---------- */
function playout(g,c){var b=g.b,pts=g.pts,pass=0,moves=0,max=pts.length*3,cand=new Int16Array(pts.length);
  while(pass<2&&moves<max){var m=0,i;for(i=0;i<pts.length;i++)if(b[pts[i]]===0)cand[m++]=pts[i];
    var played=false;
    while(m>0){var r=(Math.random()*m)|0,p=cand[r];cand[r]=cand[--m];if(g.eye(p,c))continue;if(g.play(p,c)>=0){played=true;break}}
    if(played)pass=0;else{pass++;g.ko=-1}
    c=3-c;moves++}
  return g.area()}
function Node(p,c){this.p=p;this.c=c;this.w=0;this.n=0;this.kids=null;this.untried=null}
function prior(nd,g,p,c,cap){
  if(cap>0){nd.n=6;nd.w=6;return}
  var l=g.libs(p);if(l===1){nd.n=6;nd.w=0;return}
  var o=3-c,i,q,lone=true;
  for(i=0;i<4;i++){q=p+g.d[i];if(g.b[q]===o&&g.libs(q)===1){nd.n=4;nd.w=4;return}if(g.b[q]===1||g.b[q]===2)lone=false}
  var xy=g.xy(p),N=g.N;if(lone&&(xy.x===0||xy.y===0||xy.x===N-1||xy.y===N-1)){nd.n=5;nd.w=1}}
function search(root,color,komi,ms,done,opts){
  opts=opts||{};
  var top=new Node(-2,3-color),t0=performance.now(),cancelled=false;
  function iterate(){var g=root.clone(),node=top,c=color,path=[top],i;
    for(;;){
      if(node.untried===null){node.untried=[];node.kids=[];for(i=0;i<g.pts.length;i++){var p=g.pts[i];if(g.b[p]===0&&!g.eye(p,c))node.untried.push(p)}}
      var child=null;
      while(node.untried.length){var k=(Math.random()*node.untried.length)|0,mv=node.untried[k];
        node.untried[k]=node.untried[node.untried.length-1];node.untried.pop();
        var cap=g.play(mv,c);if(cap<0)continue;child=new Node(mv,c);prior(child,g,mv,c,cap);node.kids.push(child);break}
      if(!child&&node.kids.length===0){child=new Node(-1,c);node.kids.push(child);g.ko=-1}
      if(child){path.push(child);c=3-c;break}
      var best=null,bv=-1,ln=Math.log(node.n+1);
      for(i=0;i<node.kids.length;i++){var kd=node.kids[i],v=kd.w/kd.n+.9*Math.sqrt(ln/kd.n);if(v>bv){bv=v;best=kd}}
      node=best;if(node.p>=0)g.play(node.p,node.c);else g.ko=-1;path.push(node);c=3-c;
      if(path.length>70)break}
    var win=playout(g,c)>komi?1:2;
    for(i=0;i<path.length;i++){path[i].n++;if(path[i].c===win)path[i].w++}}
  function slice(){if(cancelled)return;
    var t=performance.now();while(performance.now()-t<12)iterate();
    if(!cancelled&&performance.now()-t0<ms){setTimeout(slice,0);return}
    if(cancelled)return;
    var seen=opts.seen,kids=[],i;
    for(i=0;i<(top.kids||[]).length;i++){var k=top.kids[i];
      if(k.p>=0&&(!seen||!repeats(root,k.p,color,seen)))kids.push(k)}
    kids.sort(function(a,b){return b.n-a.n});
    var list=[],best=null;
    for(i=0;i<kids.length;i++){if(i<3)list.push({p:kids[i].p,rate:kids[i].n?kids[i].w/kids[i].n:0,n:kids[i].n});
      if(!best)best=kids[i]}
    done(best?{p:best.p,rate:best.n?best.w/best.n:0,n:top.n,top:list}:{p:-1,rate:0,n:top.n,top:list})}
  slice();
  return {cancel:function(){cancelled=true}}}
// who owns each point at the end: majority over many random finishes
function ownership(go,toPlay,runs){var L=go.b.length,own=new Float32Array(L),i,k;
  for(i=0;i<runs;i++){var g=go.clone();playout(g,toPlay);
    for(k=0;k<g.pts.length;k++){var p=g.pts[k],v=g.b[p];
      if(v===0){var h1=false,h2=false;for(var d=0;d<4;d++){var w=g.b[p+g.d[d]];if(w===1)h1=true;else if(w===2)h2=true}v=h1&&!h2?1:h2&&!h1?2:0}
      if(v===1)own[p]++;else if(v===2)own[p]--}}
  var t=new Int8Array(L),bl=0,wh=0;
  for(k=0;k<go.pts.length;k++){var q=go.pts[k],r=own[q]/runs;if(r>.2){t[q]=1;bl++}else if(r<-.2){t[q]=2;wh++}}
  return {b:bl,w:wh,terr:t}}

