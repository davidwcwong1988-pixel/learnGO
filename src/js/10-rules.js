/* ---------- rules engine ---------- */
function Go(N){this.N=N;this.S=N+2;var L=this.S*this.S;this.b=new Int8Array(L).fill(3);this.ko=-1;
  this.d=[1,-1,this.S,-this.S];this.dd=[this.S+1,this.S-1,-this.S+1,-this.S-1];
  this.mark=new Int32Array(L);this.stamp=0;this.stack=new Int16Array(L);this.grp=new Int16Array(L);this.gn=0;this.pts=[];
  for(var y=0;y<N;y++)for(var x=0;x<N;x++){var p=(y+1)*this.S+x+1;this.b[p]=0;this.pts.push(p)}}
Go.prototype.pt=function(x,y){return (y+1)*this.S+x+1};
Go.prototype.xy=function(p){return {x:p%this.S-1,y:(p/this.S|0)-1}};
Go.prototype.clone=function(){var g=new Go(this.N);g.b.set(this.b);g.ko=this.ko;return g};
Go.prototype.libs=function(p){var b=this.b,c=b[p],st=++this.stamp,mk=this.mark,sk=this.stack,d=this.d,sp=0,n=0,l=0;
  sk[sp++]=p;mk[p]=st;
  while(sp){var q=sk[--sp];this.grp[n++]=q;for(var i=0;i<4;i++){var r=q+d[i];if(mk[r]===st)continue;var v=b[r];
    if(v===0){mk[r]=st;l++}else if(v===c){mk[r]=st;sk[sp++]=r}}}
  this.gn=n;return l};
Go.prototype.play=function(p,c){var b=this.b;if(b[p]!==0||p===this.ko)return -1;
  b[p]=c;var o=3-c,cap=0,capPt=-1,d=this.d,i,k;
  for(i=0;i<4;i++){var q=p+d[i];if(b[q]===o&&this.libs(q)===0){for(k=0;k<this.gn;k++)b[this.grp[k]]=0;cap+=this.gn;capPt=this.grp[0]}}
  if(cap===0){if(this.libs(p)===0){b[p]=0;return -1}this.ko=-1}
  else if(cap===1){var l=this.libs(p);this.ko=(this.gn===1&&l===1)?capPt:-1}
  else this.ko=-1;
  return cap};
Go.prototype.eye=function(p,c){var b=this.b,d=this.d,dd=this.dd,i,v;
  for(i=0;i<4;i++){v=b[p+d[i]];if(v!==c&&v!==3)return false}
  var o=3-c,bad=0,edge=false;for(i=0;i<4;i++){v=b[p+dd[i]];if(v===o)bad++;else if(v===3)edge=true}
  return edge?bad===0:bad<=1};
Go.prototype.area=function(){var b=this.b,d=this.d,pts=this.pts,s=0;
  for(var i=0;i<pts.length;i++){var p=pts[i],v=b[p];if(v===1)s++;else if(v===2)s--;
    else{var h1=false,h2=false;for(var k=0;k<4;k++){var w=b[p+d[k]];if(w===1)h1=true;else if(w===2)h2=true}
      if(h1&&!h2)s++;else if(h2&&!h1)s--}}
  return s};
Go.prototype.info=function(p){var l=this.libs(p),st=this.stamp,stones=[],libs=[];
  for(var i=0;i<this.gn;i++)stones.push(this.grp[i]);
  for(var k=0;k<this.pts.length;k++){var q=this.pts[k];if(this.mark[q]===st&&this.b[q]===0)libs.push(q)}
  return {stones:stones,libs:libs,n:l}};
Go.prototype.territory=function(){var b=this.b,d=this.d,L=b.length,t=new Int8Array(L),seen=new Uint8Array(L),bl=0,wh=0;
  for(var i=0;i<this.pts.length;i++){var p=this.pts[i];if(b[p]===1){bl++;continue}if(b[p]===2){wh++;continue}if(seen[p])continue;
    var st=[p],reg=[],m=0;seen[p]=1;
    while(st.length){var q=st.pop();reg.push(q);for(var k=0;k<4;k++){var r=q+d[k],v=b[r];if(v===1)m|=1;else if(v===2)m|=2;else if(v===0&&!seen[r]){seen[r]=1;st.push(r)}}}
    if(m===1||m===2){reg.forEach(function(q){t[q]=m});if(m===1)bl+=reg.length;else wh+=reg.length}}
  return {b:bl,w:wh,terr:t}};
function fromRows(rows){var g=new Go(rows.length);rows.forEach(function(r,y){r.replace(/ /g,"").split("").forEach(function(ch,x){
  if(ch==="X")g.b[g.pt(x,y)]=1;else if(ch==="O")g.b[g.pt(x,y)]=2})});return g}

