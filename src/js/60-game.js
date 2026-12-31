/* ---------- the game ---------- */
var game=null,lastKomi=null,confirmPt=null,resignT=null;
var TWO_PLAYERS=["19 lines is for two players. The computer is too slow there to be worth playing.","十九路只供兩人對下。電腦在這麼大的棋盤上太慢，不值得下。"];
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
function nameZ(c){return c===1?"黑方":"白方"}
/* The headline and the line under it, each [English, Chinese]. */
function status(a,b,k){setText($("gStatus"),a[0],a[1]);b=b||["",""];setText($("gSub"),b[0],b[1]);if(k!==undefined)mood($("gCoach"),k)}
function toPlay(){return [name(game.s.turn)+" to play.","輪到"+nameZ(game.s.turn)+"下。"]}
function passed(c){return [name(c)+" passed.",nameZ(c)+"虛手。"]}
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
  if(set.handicap>0){showKomi("0.5");$("gKomi").disabled=true}
  else{lastKomi=String(set.komi);showKomi(lastKomi);$("gKomi").disabled=false}
  var n=set.size===9?"nine":set.size===13?"thirteen":"nineteen";
  setLabel($("gBoard"),"Game board, "+n+" by "+n+". Use arrow keys and Enter to play.","棋盤，"+set.size+" 路。用方向鍵移動，按 Enter 落子。")
}
/* An opened record can have a komi that isn't in the menu: it gets a line of its own while that game is open. */
function showKomi(v){
  var k=$("gKomi"),x=k.querySelector("[data-extra]"),has;
  if(x)k.removeChild(x);
  has=Array.prototype.some.call(k.options,function(o){return o.value===v});
  if(!has){x=document.createElement("option");x.value=x.textContent=v;x.setAttribute("data-extra","");k.appendChild(x)}
  k.value=v;
}
/* One entry point: on load (no argument) a saved game is restored, otherwise a new one starts. */
function newGame(fresh){
  var st=null,text=null;
  if(!fresh){try{text=localStorage.getItem("go-adv-game");if(text)st=restoreGame(text)}catch(e){}}
  startGame(st||newGameState(readSettings()))
}
/* Puts a game on the board in place of the one that is there. */
function startGame(st){
  if(game){stopSearch();rStop()}
  disarmResign();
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
    var sub=last>=0?[name(3-you)+" played "+label(st.go,last)+".",nameZ(3-you)+"下在 "+label(st.go,last)+"。"]:st.passes?passed(3-you):null;
    status(["Your move. You are "+name(you)+".","輪到你下。你執"+(you===1?"黑":"白")+"。"],sub)
  }else{
    status(toPlay(),st.settings.size===19?TWO_PLAYERS:st.passes?passed(3-st.turn):null)
  }
}
function refresh(){
  setText($("gB"),game.s.caps[1]+" captured","提 "+game.s.caps[1]+" 子");
  setText($("gW"),game.s.caps[2]+" captured","提 "+game.s.caps[2]+" 子");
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
    status(toPlay(),["Tap the same point again to play.","再點同一點就會落子。"]);
    gBoard.render();return
  }
  doPlay(pointToSgf(st.go,p))
}
function doPlay(s){
  var st=game.s,r=playMove(st,s);
  if(!r.ok){
    var why=r.reason==="suicide"?["You cannot play there. The stone would have no liberties.","這裡不能下，下了沒有氣。"]
      :r.reason==="ko"?["Ko. You may not recreate an earlier position. Play a threat elsewhere first.","打劫。不可以重現之前的盤面，先到別處下一手劫材。"]
      :["You cannot play there.","這裡不能下。"];
    confirmPt=null;
    status(toPlay(),why,"bad");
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
  status([name(game.s.turn)+" is thinking.",nameZ(game.s.turn)+"正在想。"]);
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
  var you=humanColor(),t0=st.settings.handicap?2:1; /* only games against the computer need it, and opened records have none */
  function turnAfter(n){var t=t0,i;for(i=0;i<n;i++)t=3-t;return t}
  var moves=st.moves.slice();
  if(!st.over||st.passes>=2){ /* a resignation, or the end of an opened record, is taken back on its own, before any move is */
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
function disarmResign(){clearTimeout(resignT);resignT=null;setText($("gResign"),"Resign","認輸")}
function resign(){
  if(game.s.over)return;
  if(!resignT){
    setText($("gResign"),"Tap again to resign","再點一次確認");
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
  if(!st.result&&st.passes>=2)settleGame(st,ownership(st.go,st.turn,300).terr);
  var winner=st.result.charAt(0)==="B"?1:2,you=vsAI()&&winner===humanColor(),how=st.result.slice(2),w=name(winner),wz=nameZ(winner);
  status(!st.result?["The game is over.","對局結束。"]
    :st.result==="0"?["The game is a draw.","和棋。"]
    :how==="R"?(you?["You win by resignation.","對方認輸，你贏了。"]:[w+" wins by resignation.",nameZ(3-winner)+"認輸，"+wz+"勝。"])
    :how==="T"?[w+" wins on time.",nameZ(3-winner)+"超時，"+wz+"勝。"]
    :how==="F"?[w+" wins by forfeit.",nameZ(3-winner)+"棄權，"+wz+"勝。"]
    :[w+" wins by "+how+".",wz+"勝 "+how+" 目。"],
    st.terr?["Black "+st.black+". White "+st.white+" plus "+st.komi+" komi makes "+(st.white+st.komi)+".","黑 "+st.black+"，白 "+st.white+" 加貼目 "+st.komi+"，共 "+(st.white+st.komi)+"。"]
    :st.result?null:["The record gives no result.","棋譜沒有記錄結果。"],
    vsAI()?(you?"good":st.terr?"bad":undefined):undefined);
  save();refresh();
  onGameOver(game)
}
/* Opens a pasted or chosen game record, or says why it can't. */
var RECORD_ERRORS={
  format:["That is not a Go game record. It should start with (; and end with ).","這不是圍棋棋譜。棋譜以 (; 開頭，以 ) 結尾。"],
  size:["This page plays on 9, 13 or 19 lines. That record uses another size.","這裡只支援 9、13、19 路，這份棋譜是其他大小。"],
  empty:["That record has no moves in it.","這份棋譜沒有着手。"]};
function openRecord(text){
  var r=fromSgf(text),e=r.error==="move"?["Move "+r.move+" in that record can't be played here.","這份棋譜的第 "+r.move+" 手在這裡不能下。"]:RECORD_ERRORS[r.error];
  setText($("gOpenSay"),e?e[0]:"",e?e[1]:"");
  if(e)return;
  $("gSgf").value="";$("gOpenBox").open=false;
  startGame(r.state);
  $("gBoard").scrollIntoView({block:"nearest"});
}
/* Older records are often in a Chinese or Japanese encoding, where half of a character can look like the \\ or ] that
   steers the file. CA[] names the encoding; without it, anything that isn't UTF-8 is read as Chinese. */
function decodeRecord(buf){
  var ca;
  try{return new TextDecoder("utf-8",{fatal:true}).decode(buf)}catch(e){}
  ca=/CA\s*\[\s*([\w-]+)/.exec(new TextDecoder("latin1").decode(buf));
  try{return new TextDecoder(ca?ca[1]:"gb18030").decode(buf)}catch(e){return new TextDecoder("gb18030").decode(buf)}
}
$("gOpen").addEventListener("click",function(){openRecord($("gSgf").value)});
$("gFile").addEventListener("change",function(){
  var f=this.files[0],rd=new FileReader();
  this.value=""; /* so the same file can be chosen again */
  if(!f)return;
  rd.onload=function(){openRecord(decodeRecord(rd.result))};
  rd.onerror=function(){openRecord("")};
  rd.readAsArrayBuffer(f.slice(0,2000000));
});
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