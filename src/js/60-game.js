/* ---------- the game ---------- */
var game=null,lastKomi=null,confirmPt=null,resignT=null;
var TWO_PLAYERS="19 lines is for two players. The computer is too slow there to be worth playing.";
var gBoard=Board($("gBoard"),gameState,gamePlay);
function gameState(){
  var st=game.s,go=st.go,risk=[];
  if(review&&game.view!==null){
    /* the review screen is open: show the position being looked at, not the live game */
    var rs=review.states[game.view],ov={go:rs.go,last:rs.last,coords:true};
    if(goMarks.length)ov.marks=goMarks;
    if(game.view===review.n&&game.terr)ov.terr=game.terr;
    return ov
  }
  if($("gRisk").checked&&!st.over){var seen={};go.pts.forEach(function(p){if(go.b[p]&&!seen[p]){var f=go.info(p);f.stones.forEach(function(s){seen[s]=1});if(f.n===1)risk=risk.concat(f.stones)}})}
  var idle=!st.over&&!game.thinking&&(!vsAI()||st.turn===humanColor());
  var o={go:go,last:game.last,coords:true,risk:risk,terr:game.terr,hover:idle?st.turn:0};
  if(goMarks.length)o.marks=goMarks;
  if(confirmPt&&!st.over)o.ghost={x:confirmPt.x,y:confirmPt.y,c:st.turn};
  return o
}
function vsAI(){return +$("gLevel").value>0}
function humanColor(){return +$("gColor").value}
function name(c){return c===1?"Black":"White"}
function status(a,b,k){$("gStatus").textContent=a;$("gSub").textContent=b||"";if(k!==undefined)mood($("gCoach"),k)}
function label(p){var q=game.s.go.xy(p);return COLS[q.x]+(game.s.go.N-q.y)}
function save(){try{localStorage.setItem("go-adv-game",saveGame(game.s))}catch(e){}}
function readSettings(){var size=+$("gSize").value;
  return {size:size,handicap:+$("gHandi").value,komi:+$("gKomi").value,level:size===19?0:+$("gLevel").value,color:humanColor()}}
function syncControls(set){
  $("gSize").value=String(set.size);
  $("gHandi").value=String(set.handicap);
  var le=$("gLevel");
  Array.prototype.forEach.call(le.options,function(o){o.disabled=set.size===19&&o.value!=="0"});
  le.value=String(set.level);
  $("gColor").value=String(set.color);
  if(set.handicap>0){$("gKomi").value="0.5";$("gKomi").disabled=true}
  else{lastKomi=String(set.komi);$("gKomi").value=lastKomi;$("gKomi").disabled=false}
  var n=set.size===9?"nine":set.size===13?"thirteen":"nineteen";
  $("gBoard").setAttribute("aria-label","Game board, "+n+" by "+n+". Use arrow keys and Enter to play.")
}
/* One entry point: on load (no argument) a saved game is restored, otherwise a new one starts. */
function newGame(fresh){
  var st=null,text=null;
  if(game&&game.search)game.search.cancel();
  if(resignT){clearTimeout(resignT);resignT=null}
  $("gResign").textContent="Resign";
  if(!fresh){try{text=localStorage.getItem("go-adv-game");if(text)st=restoreGame(text)}catch(e){}}
  if(!st)st=newGameState(readSettings());
  syncControls(st.settings);
  var lastS="";st.moves.forEach(function(m){lastS=m.s});
  game={s:st,view:null,result:"",last:lastS===""?-1:sgfToPoint(st.go,lastS),terr:null,thinking:false,search:null,rates:[],id:(game?game.id:0)+1};
  confirmPt=null;
  begin()
}
function begin(){
  var st=game.s;
  if(st.over){finish();return}
  promptTurn();refresh();
  if(vsAI()&&st.turn!==humanColor())computer()
}
function promptTurn(){
  var st=game.s;
  if(st.over)return;
  if(game.thinking){status(name(st.turn)+" is thinking.","");return}
  if(vsAI()){
    var you=humanColor();
    if(st.turn!==you){status(name(st.turn)+" is thinking.","");return}
    var sub=game.last>=0?name(3-you)+" played "+label(game.last)+".":st.passes?name(3-you)+" passed.":"";
    status("Your move. You are "+name(you)+".",sub)
  }else{
    status(name(st.turn)+" to play.",st.settings.size===19?TWO_PLAYERS:st.passes?name(3-st.turn)+" passed.":"")
  }
}
function refresh(){
  $("gB").textContent=game.s.caps[1]+" captured";
  $("gW").textContent=game.s.caps[2]+" captured";
  /* REVIEW 10a: turn gResign off as well when game.s.over is true. It must stay on while the computer is thinking.
     Test: "Resign is off once the game is over". Delete this comment when it passes. */
  $("gPass").disabled=game.s.over||game.thinking;
  $("gUndo").disabled=game.thinking||!game.s.moves.length;
  hintSync();
  gBoard.render()
}
function gamePlay(x,y){
  var st=game.s;
  if(st.over||game.thinking)return;
  if(vsAI()&&st.turn!==humanColor())return;
  var p=st.go.pt(x,y);
  if(st.go.b[p]!==0)return;
  if(needsConfirm(st.go.N,$("gBoard").getBoundingClientRect().width)&&!(confirmPt&&confirmPt.x===x&&confirmPt.y===y)){
    confirmPt={x:x,y:y};
    status(name(st.turn)+" to play.","Tap the same point again to play.");
    gBoard.render();return
  }
  doPlay(pointToSgf(st.go,p))
}
function doPlay(s){
  var st=game.s,r=playMove(st,s);
  if(!r.ok){
    var why=r.reason==="suicide"?"You cannot play there. The stone would have no liberties.":r.reason==="ko"?"Ko. You may not recreate an earlier position. Play a threat elsewhere first.":"You cannot play there.";
    confirmPt=null;
    status(name(st.turn)+" to play.",why,"bad");
    gBoard.render();return
  }
  confirmPt=null;
  game.last=sgfToPoint(st.go,s);
  if(r.cap>0)mood($("gCoach"),"good");
  afterMove()
}
function afterMove(){
  save();refresh();
  if(game.s.over){finish();return}
  if(vsAI()&&game.s.turn!==humanColor())computer();
  else{promptTurn();refresh()}
}
function pass(){
  var st=game.s;
  if(st.over||game.thinking)return;
  if(vsAI()&&st.turn!==humanColor())return;
  playMove(st,"");
  confirmPt=null;game.last=-1;
  afterMove()
}
function computer(){
  var id=game.id,ms=+$("gLevel").value||1000;
  game.thinking=true;
  status(name(game.s.turn)+" is thinking.","");
  refresh();
  setTimeout(function(){
    if(game.id!==id)return;
    game.search=search(game.s.go,game.s.turn,game.s.komi,ms,function(r){
      game.search=null;
      if(game.id!==id||game.s.over)return;
      game.rates.push(r.rate);
      game.thinking=false;
      if(shouldResign(game.rates,game.s.moves.length,game.s.go.N)){endByResign(game.s.turn);return}
      var s=r.p<0?"":pointToSgf(game.s.go,r.p);
      var played=s!==""&&playMove(game.s,s).ok;
      if(!played)playMove(game.s,"");
      game.last=played?sgfToPoint(game.s.go,s):-1;
      afterMove()
    },{seen:game.s.seen})
  },30)
}
/* Undo rebuilds the state by replaying a shorter list. Against the computer, back to your last turn. */
function doUndo(){
  var st=game.s;
  if(game.thinking||!st.moves.length)return;
  if(game.search){game.search.cancel();game.search=null}
  var you=humanColor(),t0=st.settings.handicap?2:1;
  function turnAfter(n){var t=t0,i;for(i=0;i<n;i++)t=3-t;return t}
  var moves=st.moves.slice();moves.pop();
  if(vsAI())while(moves.length&&turnAfter(moves.length)!==you)moves.pop();
  var ns=newGameState(st.settings),i,lastS="";
  for(i=0;i<moves.length;i++){if(!playMove(ns,moves[i].s).ok)break;lastS=moves[i].s}
  game.s=ns;
  game.last=lastS===""?-1:sgfToPoint(ns.go,lastS);
  game.terr=null;game.rates=[];game.view=null;game.thinking=false;confirmPt=null;
  game.id++;
  begin()
}
function endByResign(loser){
  var winner=3-loser;
  if(game.search){game.search.cancel();game.search=null}
  game.thinking=false;
  game.s.over=true;game.s.passes=2;game.last=-1;confirmPt=null;
  game.result=winner===1?"B+R":"W+R";
  status(vsAI()&&winner===humanColor()?"You win by resignation.":name(winner)+" wins by resignation.","",vsAI()&&winner===humanColor()?"good":undefined);
  save();refresh();
  onGameOver(game)
}
function resign(){
  if(game.s.over)return;
  var b=$("gResign");
  if(b.textContent==="Resign"){
    b.textContent="Tap again to resign";
    resignT=setTimeout(function(){resignT=null;$("gResign").textContent="Resign"},3000);
    return
  }
  if(resignT){clearTimeout(resignT);resignT=null}
  b.textContent="Resign";
  endByResign(vsAI()?humanColor():game.s.turn)
}
function finish(){
  var st=game.s,g=st.go;
  if(game.search){game.search.cancel();game.search=null}
  game.thinking=false;
  var s=ownership(g,st.turn,300),sb=0,sw=0;
  game.terr=s.terr;
  g.pts.forEach(function(p){var v=g.b[p],t=s.terr[p];
    if(t){if(t===1)sb++;else sw++}
    else if(v===1)sb++;
    else if(v===2)sw++});
  sw+=st.komi;
  var winner=sb>sw?1:2,diff=Math.abs(sb-sw);
  game.result=(winner===1?"B+":"W+")+diff;
  game.last=-1;
  status(name(winner)+" wins by "+diff+".","Black "+sb+". White "+(sw-st.komi)+" plus "+st.komi+" komi makes "+sw+".",vsAI()?(winner===humanColor()?"good":"bad"):undefined);
  save();refresh();
  onGameOver(game)
}
/* onGameOver is defined in 68-review-ui.js: it opens the review when a game ends. */
$("gPass").addEventListener("click",pass);
$("gUndo").addEventListener("click",doUndo);
$("gNew").addEventListener("click",function(){newGame(true)});
$("gResign").addEventListener("click",resign);
["gSize","gLevel","gColor","gKomi"].forEach(function(id){$(id).addEventListener("change",function(){newGame(true)})});
$("gHandi").addEventListener("change",function(){
  var k=$("gKomi");
  if(+$("gHandi").value>0){lastKomi=k.value;k.value="0.5";k.disabled=true}
  else{k.value=lastKomi||"7.5";k.disabled=false}
  newGame(true)});
$("gRisk").addEventListener("change",function(){gBoard.render()});