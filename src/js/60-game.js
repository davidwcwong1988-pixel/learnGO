/* ---------- the game ---------- */
var game=null,lastKomi=null,confirmPt=null,resignT=null;
var TWO_PLAYERS="19 lines is for two players. The computer is too slow there to be worth playing.";
var gBoard=Board($("gBoard"),gameState,gamePlay);
function gameState(){
  var st=game.s,go=st.go,risk=[];
  if(review){
    /* the review screen is open: show the position being looked at, not the live game */
    var rs=review.states[review.view];
    return {go:rs.go,last:rs.last,coords:true,marks:review.marks,terr:review.view===review.n?game.s.terr:null}
  }
  if($("gRisk").checked&&!st.over){var seen={};go.pts.forEach(function(p){if(go.b[p]&&!seen[p]){var f=go.info(p);f.stones.forEach(function(s){seen[s]=1});if(f.n===1)risk=risk.concat(f.stones)}})}
  var o={go:go,last:lastPoint(st),coords:true,risk:risk,marks:goMarks,hover:playersTurn()?st.turn:0};
  if(confirmPt&&!st.over)o.ghost={x:confirmPt.x,y:confirmPt.y,c:st.turn};
  return o
}
function vsAI(){return game.s.settings.level>0}
function humanColor(){return game.s.settings.color}
function computersTurn(){return !game.s.over&&vsAI()&&game.s.turn!==humanColor()}
function playersTurn(){return !game.s.over&&!game.thinking&&!computersTurn()}
function lastPoint(st){var m=st.moves[st.moves.length-1];return m?sgfToPoint(st.go,m.s):-1}
function stopSearch(){if(game.search){game.search.cancel();game.search=null}game.thinking=false}
function name(c){return c===1?"Black":"White"}
function status(a,b,k){$("gStatus").textContent=a;$("gSub").textContent=b||"";if(k!==undefined)mood($("gCoach"),k)}
function label(go,p){var q=go.xy(p);return COLS[q.x]+(go.N-q.y)}
function save(){try{localStorage.setItem("go-adv-game",saveGame(game.s))}catch(e){}}
function readSettings(){var size=+$("gSize").value;
  return {size:size,handicap:+$("gHandi").value,komi:+$("gKomi").value,level:size===19?0:+$("gLevel").value,color:+$("gColor").value}}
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
  if(game){stopSearch();rStop()}
  disarmResign();
  if(!fresh){try{text=localStorage.getItem("go-adv-game");if(text)st=restoreGame(text)}catch(e){}}
  if(!st)st=newGameState(readSettings());
  syncControls(st.settings);
  game={s:st,thinking:false,search:null,rates:[],id:(game?game.id:0)+1};
  confirmPt=null;
  nextTurn()
}
/* After anything that changes the game: save it, then end it, let the computer move, or wait for you. */
function nextTurn(){
  if(game.s.over){finish();return}
  save();
  if(computersTurn())computer();
  else{promptTurn();refresh()}
}
function promptTurn(){
  var st=game.s;
  if(vsAI()){
    var you=humanColor(),last=lastPoint(st);
    var sub=last>=0?name(3-you)+" played "+label(st.go,last)+".":st.passes?name(3-you)+" passed.":"";
    status("Your move. You are "+name(you)+".",sub)
  }else{
    status(name(st.turn)+" to play.",st.settings.size===19?TWO_PLAYERS:st.passes?name(3-st.turn)+" passed.":"")
  }
}
function refresh(){
  $("gB").textContent=game.s.caps[1]+" captured";
  $("gW").textContent=game.s.caps[2]+" captured";
  $("gPass").disabled=game.s.over||game.thinking;
  $("gResign").disabled=game.s.over; /* Resign stays on while the computer is thinking */
  $("gUndo").disabled=game.thinking||!game.s.moves.length;
  hintSync();
  gBoard.render()
}
function gamePlay(x,y){
  var st=game.s;
  if(!playersTurn())return;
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
  if(r.cap>0)mood($("gCoach"),"good");
  nextTurn()
}
function pass(){
  if(!playersTurn())return;
  playMove(game.s,"");
  confirmPt=null;
  nextTurn()
}
function computer(){
  var id=game.id,ms=game.s.settings.level;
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
      if(!playMove(game.s,s).ok)playMove(game.s,"");
      nextTurn()
    },{seen:game.s.seen})
  },30)
}
/* Undo rebuilds the state by replaying a shorter list. Against the computer, back to your last turn. */
function doUndo(){
  var st=game.s;
  if(game.thinking||!st.moves.length)return;
  stopSearch();rStop();
  var you=humanColor(),t0=st.settings.handicap?2:1;
  function turnAfter(n){var t=t0,i;for(i=0;i<n;i++)t=3-t;return t}
  var moves=st.moves.slice();
  if(!/R$/.test(st.result)){ /* a resignation is taken back on its own, before any move is */
    moves.pop();
    if(vsAI())while(moves.length&&turnAfter(moves.length)!==you)moves.pop();
  }
  game.s=newGameState(st.settings);
  moves.forEach(function(m){playMove(game.s,m.s)});
  game.rates=[];confirmPt=null;
  game.id++;
  nextTurn()
}
function endByResign(loser){resignGame(game.s,loser);finish()}
function disarmResign(){clearTimeout(resignT);resignT=null;$("gResign").textContent="Resign"}
function resign(){
  if(game.s.over)return;
  if(!resignT){
    $("gResign").textContent="Tap again to resign";
    resignT=setTimeout(disarmResign,3000);
    return
  }
  disarmResign();
  endByResign(vsAI()?humanColor():game.s.turn)
}
/* The end of a game, both when it ends and when a finished game is opened again. Only a new end is counted. */
function finish(){
  var st=game.s;
  stopSearch();confirmPt=null;
  if(!st.result)settleGame(st,ownership(st.go,st.turn,300).terr);
  var winner=st.result.charAt(0)==="B"?1:2,you=vsAI()&&winner===humanColor();
  if(st.terr)status(name(winner)+" wins by "+st.result.slice(2)+".","Black "+st.black+". White "+st.white+" plus "+st.komi+" komi makes "+(st.white+st.komi)+".",vsAI()?(you?"good":"bad"):undefined);
  else status(you?"You win by resignation.":name(winner)+" wins by resignation.","",you?"good":undefined);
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