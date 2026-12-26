/* ---------- the game ---------- */
var KOMI=5.5, game=null;
var gBoard=Board($("gBoard"),function(){var risk=[];
  if($("gRisk").checked&&!game.over){var seen={};game.go.pts.forEach(function(p){if(game.go.b[p]&&!seen[p]){var f=game.go.info(p);f.stones.forEach(function(s){seen[s]=1});if(f.n===1)risk=risk.concat(f.stones)}})}
  return {go:game.go,last:game.last,coords:true,risk:risk,terr:game.terr,hover:game.over||game.thinking||(vsAI()&&game.turn!==1)?0:game.turn}},gamePlay);
function vsAI(){return +$("gLevel").value>0}
function newGame(){game={go:new Go(9),turn:1,last:-1,passes:0,caps:[0,0,0],hist:[],over:false,thinking:false,terr:null,id:(game?game.id:0)+1};
  status("Your move. You are Black.",vsAI()?"Tap a point to place a stone.":"Two players, one screen. Black starts.","");refresh()}
function status(a,b,k){$("gStatus").textContent=a;$("gSub").textContent=b||"";if(k!==undefined)mood($("gCoach"),k)}
function refresh(){$("gB").textContent=game.caps[1]+" captured";$("gW").textContent=game.caps[2]+" captured";
  $("gPass").disabled=game.over||game.thinking;$("gUndo").disabled=game.thinking||!game.hist.length;gBoard.render()}
function snap(){game.hist.push({b:game.go.b.slice(),ko:game.go.ko,turn:game.turn,last:game.last,passes:game.passes,caps:game.caps.slice()})}
function name(c){return c===1?"Black":"White"}
function prompt(){if(game.over)return;
  if(vsAI())status("Your move. You are Black.",game.last>=0?"White played "+label(game.last)+".":game.passes?"White passed.":"");
  else status(name(game.turn)+" to play.",game.passes?name(3-game.turn)+" passed.":"")}
function label(p){var q=game.go.xy(p);return COLS[q.x]+(9-q.y)}
function gamePlay(x,y){if(game.over||game.thinking||(vsAI()&&game.turn!==1))return;
  var g=game.go,p=g.pt(x,y);if(g.b[p]!==0)return;
  if(p===g.ko){status(name(game.turn)+" to play.","Ko. You cannot retake that stone straight away. Play somewhere else first.","bad");return}
  snap();var cap=g.play(p,game.turn);
  if(cap<0){game.hist.pop();status(name(game.turn)+" to play.","You cannot play there. The stone would have no liberties.","bad");return}
  mood($("gCoach"),cap>0&&(!vsAI()||game.turn===1)?"good":"");game.caps[game.turn]+=cap;game.last=p;game.passes=0;game.turn=3-game.turn;afterMove()}
function afterMove(){if(game.passes>=2){finish();return}
  if(vsAI()&&game.turn===2)computer();else{prompt();refresh()}}
function pass(){if(game.over||game.thinking)return;snap();game.passes++;game.last=-1;game.go.ko=-1;game.turn=3-game.turn;afterMove()}
function computer(){game.thinking=true;status("White is thinking.","");refresh();var id=game.id,ms=+$("gLevel").value;
  setTimeout(function(){
    if(game.passes===1){var est=ownership(game.go,2,120);if(est.w+KOMI>est.b){aiPass(id);return}}
    search(game.go,2,KOMI,ms,function(r){if(game.id!==id||game.over)return;
      if(r.p<0||(game.passes===1&&r.rate<.2)){aiPass(id);return}
      var cap=game.go.play(r.p,2);if(cap<0){aiPass(id);return}
      if(cap>0)mood($("gCoach"),"bad");game.caps[2]+=cap;game.last=r.p;game.passes=0;game.turn=1;game.thinking=false;prompt();refresh()})},30)}
function aiPass(id){if(game.id!==id)return;game.passes++;game.last=-1;game.go.ko=-1;game.turn=1;game.thinking=false;
  if(game.passes>=2)finish();else{prompt();refresh()}}
function finish(){game.over=true;game.thinking=false;var s=ownership(game.go,game.turn,300);game.terr=s.terr;
  var w=s.w+KOMI,diff=Math.abs(s.b-w),bw=s.b>w;
  status((vsAI()?(bw?"You win":"White wins"):(bw?"Black wins":"White wins"))+" by "+diff+".","Black "+s.b+". White "+s.w+" plus "+KOMI+" komi makes "+w+". Faded stones were counted as captured.",vsAI()&&!bw?"bad":"good");refresh()}
function undo(){if(game.thinking||!game.hist.length)return;var h;
  do{h=game.hist.pop()}while(vsAI()&&h.turn!==1&&game.hist.length);
  game.go.b.set(h.b);game.go.ko=h.ko;game.turn=h.turn;game.last=h.last;game.passes=h.passes;game.caps=h.caps;game.over=false;game.terr=null;prompt();refresh()}
$("gPass").addEventListener("click",pass);$("gUndo").addEventListener("click",undo);$("gNew").addEventListener("click",newGame);
$("gLevel").addEventListener("change",newGame);$("gRisk").addEventListener("change",function(){gBoard.render()});

