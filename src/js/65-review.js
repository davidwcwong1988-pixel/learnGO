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
   handicap, then RE when there is a result, then the moves. A pass is "[]". */
function toSgf(state,result){
  var set=state.settings,hps=set.handicap>0?handicapPoints(set.size,set.handicap):[],s;
  s="(;GM[1]FF[4]CA[UTF-8]SZ["+set.size+"]KM["+state.komi+"]RU[Chinese]";
  if(hps.length){
    s+="HA["+set.handicap+"]AB";
    hps.forEach(function(q){s+="["+String.fromCharCode(97+q[0])+String.fromCharCode(97+q[1])+"]"});
  }
  if(result)s+="RE["+result+"]";
  state.moves.forEach(function(m){s+=";"+(m.c===1?"B":"W")+"["+m.s+"]"});
  return s+")";
}