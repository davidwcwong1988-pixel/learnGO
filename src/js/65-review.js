/* ---------- review maths and SGF (pure) ---------- */
/* The biggest mistakes: losses[i] is what move i+1 gave up (best chance minus played
   chance, both measured from the same position by the search's "also"). Losses under
   0.10 are noise. Biggest first, three at most. */
function swings(losses,moves){
  var out=[],i;
  for(i=0;i<losses.length&&i<moves.length;i++)
    if(losses[i]>=0.10)out.push({move:i+1,c:moves[i].c,s:moves[i].s,loss:losses[i]});
  out.sort(function(a,b){return b.loss-a.loss});
  return out.slice(0,3);
}
/* Smooths out the zigzag from whose turn it is: each point becomes half itself plus
   a quarter of each neighbour. The first and last points average with their one neighbour. */
function steady(rates){
  var n=rates.length,out=[],i;
  if(n===1)return [rates[0]];
  for(i=0;i<n;i++){
    if(i===0)out.push((rates[0]+rates[1])/2);
    else if(i===n-1)out.push((rates[n-1]+rates[n-2])/2);
    else out.push(rates[i]/2+rates[i-1]/4+rates[i+1]/4);
  }
  return out;
}
/* Chart points inside a w by h box; y is 0 when Black is certain to win, h when White is.
   count is how many points fill the whole width, when more are still to come. */
function chartPoints(rates,w,h,count){
  var n=count||rates.length,out=[],i;
  for(i=0;i<rates.length;i++)out.push([n>1?w*i/(n-1):0,h*(1-rates[i])]);
  return out;
}
/* Milliseconds to spend on each position: 30 s on 9x9, 60 s on larger boards, shared
   across the positions, kept between 150 and 600. */
function reviewMs(size,count){
  var budget=size===9?30000:60000,ms=count>0?budget/count:600;
  if(ms<150)ms=150;
  if(ms>600)ms=600;
  return ms;
}
/* A review as text to save, and back. key is the game's own SGF, so a review never shows for another game.
   A half-done review is fine. Anything unusable comes back as null. */
function packReview(key,rv){return JSON.stringify({v:1,key:key,rates:rv.rates,losses:rv.losses,prefs:rv.prefs})}
function unpackReview(text,key,moves){
  function chance(x){return typeof x==="number"&&x>=0&&x<=1}
  try{
    var t=JSON.parse(text),n=Math.min(t.rates.length,moves);
    if(t.v!==1||t.key!==key||t.rates.length>moves+1||t.losses.length!==n||t.prefs.length!==n)return null;
    if(!t.rates.every(chance)||!t.losses.every(chance)||!t.prefs.every(function(p){return typeof p==="number"}))return null;
    return {rates:t.rates,losses:t.losses,prefs:t.prefs};
  }catch(e){return null}
}
/* The game as SGF text. Tags in order: GM FF CA SZ KM RU, then HA and AB with a
   handicap or AB, AW and PL from an opened record, then RE when there is a result,
   then the moves. A pass is "[]". */
function toSgf(state,result){
  var set=state.settings,hps=set.handicap>0?handicapPoints(set.size,set.handicap):[],s;
  s="(;GM[1]FF[4]CA[UTF-8]SZ["+set.size+"]KM["+state.komi+"]RU[Chinese]";
  if(hps.length){
    s+="HA["+set.handicap+"]AB";
    hps.forEach(function(q){s+="["+String.fromCharCode(97+q[0])+String.fromCharCode(97+q[1])+"]"});
  }
  if(set.setup){
    [["b","AB"],["w","AW"]].forEach(function(k){if(set.setup[k[0]].length)s+=k[1]+"["+set.setup[k[0]].join("][")+"]"});
    if(set.setup.first===2)s+="PL[W]";
  }
  if(result)s+="RE["+result+"]";
  state.moves.forEach(function(m){s+=";"+(m.c===1?"B":"W")+"["+m.s+"]"});
  return s+")";
}

/* Komi as other programs write it: 7.5, or in stones 3.75, or without the point 375 and 650. */
function sgfKomi(v){
  var k=parseFloat(v);
  if(!isFinite(k))return 7.5;
  if(Math.abs(k)>=100)k/=100;
  return k===3.75||k===3.25||k===2.75?k*2:k;
}
function sgfResult(v){
  var m=/^([BW])\+(R|T|F|\d+(\.\d+)?)/i.exec(v||"");
  if(/^(0|draw)$/i.test(v||""))return "0";
  return m?m[1].toUpperCase()+"+"+(m[3]!==undefined||/\d/.test(m[2])?String(+m[2]):m[2].toUpperCase()):"";
}
/* The nodes of a record's main line, each {tag: [values]}, or null. The first branch is always the main line,
   so it ends at the first ")". */
function sgfNodes(text){
  var i=text.indexOf("("),out=[],node=null,tag="",open=false,ch,v;
  if(i<0)return null;
  for(;i<text.length;i++){
    ch=text.charAt(i);
    if(ch===")")return out;
    if(ch===";"){node={};out.push(node);tag="";open=false}
    else if(ch>="A"&&ch<="Z"){if(!open){tag="";open=true}tag+=ch}
    else if(ch==="["){
      if(!node||!tag)return null;
      open=false;v="";
      for(i++;i<text.length&&text.charAt(i)!=="]";i++){if(text.charAt(i)==="\\")i++;v+=text.charAt(i)}
      (node[tag]=node[tag]||[]).push(v);
    }
  }
  return null;
}
/* Opens a game record. Returns {state}, a finished game for two players, or {error}:
   "format" (not a Go record), "size", "empty" (no moves), or "move" with the number of the move. */
function fromSgf(text){
  if(typeof text!=="string"||text.length>1000000)return {error:"format"};
  var nodes=sgfNodes(text),root=nodes&&nodes[0];
  if(!root||(root.GM&&root.GM[0].trim()!=="1"))return {error:"format"};
  var size=root.SZ?root.SZ[0].trim():"19";
  if(size!=="9"&&size!=="13"&&size!=="19")return {error:"size"};
  size=+size;
  var stones={AB:[],AW:[]},plays=[],bad=false;
  nodes.forEach(function(nd){
    ["AB","AW"].forEach(function(k){(nd[k]||[]).forEach(function(v){
      if(plays.length)bad=true;                          /* stones put down in mid-game are not a game */
      var a=v.split(":"),b=a[1]||a[0],x,y;               /* "aa:ca" is a filled rectangle */
      for(y=a[0].charCodeAt(1);y<=b.charCodeAt(1);y++)for(x=a[0].charCodeAt(0);x<=b.charCodeAt(0);x++)
        if(stones[k].length<=361)stones[k].push(String.fromCharCode(x)+String.fromCharCode(y));
    })});
    if(nd.B)plays.push({c:1,s:nd.B[0]});
    if(nd.W)plays.push({c:2,s:nd.W[0]});
  });
  if(bad)return {error:"format"};
  if(!plays.length)return {error:"empty"};
  var set={size:size,handicap:0,komi:sgfKomi(root.KM&&root.KM[0]),level:0,color:1},state,i,m;
  if(stones.AB.length||stones.AW.length||plays[0].c===2)set.setup={b:stones.AB,w:stones.AW,first:plays[0].c};
  try{state=newGameState(set)}catch(e){return {error:"format"}}
  for(i=0;i<plays.length&&!state.over;i++){
    m=plays[i].s.trim();
    if(m==="tt"&&size<=19)m="";
    if(state.turn!==plays[i].c)playMove(state,"");       /* one side moved twice: the other passed */
    if(!playMove(state,m).ok)return {error:"move",move:i+1};
  }
  state.over=state.opened=true;
  state.result=sgfResult(root.RE&&root.RE[0]);
  return {state:state};
}
