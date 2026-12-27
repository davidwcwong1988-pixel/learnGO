/* ---------- board drawing ---------- */
var COLS="ABCDEFGHJKLMNOPQRST";
function draw(svg,o){var go=o.go,N=go.N,c=40,pad=o.coords?45:26,size=(N-1)*c+pad*2,h="",i,X=function(x){return pad+x*c};
  svg.setAttribute("viewBox","0 0 "+size+" "+size);svg._g={N:N,c:c,pad:pad,size:size};
  h+='<rect class="bd" x="1" y="1" width="'+(size-2)+'" height="'+(size-2)+'" rx="3"/><rect class="grain" x="1" y="1" width="'+(size-2)+'" height="'+(size-2)+'" rx="3"/>';
  for(i=0;i<N;i++){var e=(i===0||i===N-1)?" edge":"";
    h+='<line class="ln'+e+'" x1="'+X(0)+'" y1="'+X(i)+'" x2="'+X(N-1)+'" y2="'+X(i)+'"/><line class="ln'+e+'" x1="'+X(i)+'" y1="'+X(0)+'" x2="'+X(i)+'" y2="'+X(N-1)+'"/>'}
  var stars=N===9?[[2,2],[6,2],[4,4],[2,6],[6,6]]:N===13?[[3,3],[9,3],[3,9],[9,9],[6,6]]:N===19?[[3,3],[9,3],[15,3],[3,9],[9,9],[15,9],[3,15],[9,15],[15,15]]:N===7?[[3,3]]:[];
  stars.forEach(function(s){h+='<circle class="dot" cx="'+X(s[0])+'" cy="'+X(s[1])+'" r="3.4"/>'});
  if(o.coords)for(i=0;i<N;i++){h+='<text class="co" x="'+X(i)+'" y="12">'+COLS[i]+'</text><text class="co" x="12" y="'+X(i)+'">'+(N-i)+'</text>'}
  go.pts.forEach(function(p){var q=go.xy(p),v=go.b[p],cx=X(q.x),cy=X(q.y),t=o.terr?o.terr[p]:0;
    if(v){var dead=t&&t!==v;if(!dead)h+='<circle class="sh" cx="'+(cx+1)+'" cy="'+(cy+2.2)+'" r="18.4"/>';h+='<circle class="'+(v===1?"sb":"sw")+(dead?" dead":"")+'" cx="'+cx+'" cy="'+cy+'" r="18.4"/>'}
    if(t&&(!v||t!==v))h+='<rect class="'+(t===1?"tb":"tw")+'" x="'+(cx-6)+'" y="'+(cy-6)+'" width="12" height="12" rx="2"/>'});
  (o.risk||[]).forEach(function(p){var q=go.xy(p);h+='<circle class="risk" cx="'+X(q.x)+'" cy="'+X(q.y)+'" r="21.5"/>'});
  (o.libs||[]).forEach(function(p){var q=go.xy(p);h+='<circle class="lib" cx="'+X(q.x)+'" cy="'+X(q.y)+'" r="6"/>'});
  if(o.last>=0&&go.b[o.last]){var lq=go.xy(o.last);h+='<circle class="last '+(go.b[o.last]===1?"onb":"onw")+'" cx="'+X(lq.x)+'" cy="'+X(lq.y)+'" r="5"/>'}
  if(o.ghost&&go.b[go.pt(o.ghost.x,o.ghost.y)]===0)h+='<circle class="ghost '+(o.ghost.c===1?"sb":"sw")+'" cx="'+X(o.ghost.x)+'" cy="'+X(o.ghost.y)+'" r="18.4"/>';
  (o.marks||[]).forEach(function(mk){if(mk.p<0||go.b[mk.p]!==0)return;var mq=go.xy(mk.p);
    h+='<circle class="mk" cx="'+X(mq.x)+'" cy="'+X(mq.y)+'" r="15"/><text class="mk" x="'+X(mq.x)+'" y="'+X(mq.y)+'">'+(mk.text||"")+'</text>'});
  if(o.cursor)h+='<rect class="cur" x="'+(X(o.cursor.x)-19)+'" y="'+(X(o.cursor.y)-19)+'" width="38" height="38" rx="5"/>';
  svg.innerHTML=h}
function Board(svg,getState,onPlay){var cursor=null,ghost=null;
  function render(){var o=getState();o.cursor=cursor;o.ghost=ghost&&o.hover?{x:ghost.x,y:ghost.y,c:o.hover}:o.ghost||null;draw(svg,o)}
  function at(e){var g=svg._g,r=svg.getBoundingClientRect(),sx=(e.clientX-r.left)/r.width*g.size,sy=(e.clientY-r.top)/r.height*g.size;
    var x=Math.round((sx-g.pad)/g.c),y=Math.round((sy-g.pad)/g.c);return x>=0&&y>=0&&x<g.N&&y<g.N?{x:x,y:y}:null}
  svg.addEventListener("click",function(e){var q=at(e);cursor=null;if(q)onPlay(q.x,q.y)});
  svg.addEventListener("pointermove",function(e){if(e.pointerType!=="mouse")return;var q=at(e);
    if((q&&ghost&&q.x===ghost.x&&q.y===ghost.y)||(!q&&!ghost))return;ghost=q;render()});
  svg.addEventListener("pointerleave",function(){if(ghost){ghost=null;render()}});
  svg.addEventListener("keydown",function(e){var N=svg._g.N,k=e.key;
    if(!cursor){if(/^Arrow|^Enter$|^ $/.test(k)){cursor={x:N>>1,y:N>>1};render();e.preventDefault()}return}
    if(k==="ArrowLeft")cursor.x=Math.max(0,cursor.x-1);else if(k==="ArrowRight")cursor.x=Math.min(N-1,cursor.x+1);
    else if(k==="ArrowUp")cursor.y=Math.max(0,cursor.y-1);else if(k==="ArrowDown")cursor.y=Math.min(N-1,cursor.y+1);
    else if(k==="Enter"||k===" "){onPlay(cursor.x,cursor.y);e.preventDefault();return}else return;
    e.preventDefault();render()});
  svg.addEventListener("blur",function(){if(cursor){cursor=null;render()}});
  return {render:render}}
var CAT='<svg viewBox="0 0 64 60"><g class="tail"><path class="fig" fill="none" d="M50 47C61 46 62 32 55 27" style="stroke-width:2.4"/></g><path class="fig" d="M13 56C9 40 19 30 32 30C45 30 54 40 50 56Z"/><path class="fig" fill="none" d="M24 56V47M34 56V47"/><g class="cathead"><path class="fig" d="M13 16L12 4L22 9M28 8L37 3L37 15"/><circle class="fig" cx="25" cy="20" r="13"/><circle class="solid" cx="20.5" cy="19" r="1.7"/><circle class="solid" cx="29.5" cy="19" r="1.7"/><path class="fig" fill="none" d="M23 24.5q2 2 4 0"/></g></svg>';
Array.prototype.forEach.call(document.querySelectorAll(".coach"),function(c){c.innerHTML=CAT});
function mood(el,kind){if(!el)return;el.className="coach";void el.offsetWidth;if(kind)el.className="coach "+kind}
function say(el,text,kind){el.textContent=text;el.className="say"+(kind?" "+kind:"");mood(el.parentNode.querySelector(".coach"),kind)}
function pips(el,n,cur,done){el.textContent="";for(var i=0;i<n;i++){var li=document.createElement("li");li.className=(done[i]?"done":"")+(i===cur?" on":"");el.appendChild(li)}}

