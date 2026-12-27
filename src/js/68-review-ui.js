/* ---------- the review screen ---------- */
/* Runs after a game ends: a search on every position of the finished game, one chart
   of Black's winning chance, the biggest mistakes, and a copyable SGF record.
   Reviewing only draws; it never changes game.s or the saved game. */
var review=null,reviewSeq=0,goMarks=[],hintSearch=null;
var RW=300,RH=120; /* the chart's viewBox */

/* Every position of the finished game, replayed on copies: {go, turn, last, seen}. */
function rStates(gm){
  var st=newGameState(gm.s.settings),out=[{go:st.go.clone(),turn:st.turn,last:-1,seen:new Set(st.seen)}],i,s;
  for(i=0;i<gm.s.moves.length;i++){
    s=gm.s.moves[i].s;playMove(st,s);
    out.push({go:st.go.clone(),turn:st.turn,last:s===""?-1:sgfToPoint(st.go,s),seen:new Set(st.seen)});
  }
  return out;
}

function rSgfLabel(s){var go=review.states[0].go;return COLS[s.charCodeAt(0)-97]+(go.N-(s.charCodeAt(1)-97))}
function rLabel(p){return rSgfLabel(pointToSgf(review.states[0].go,p))}

function onGameOver(gm){
  rStop();
  var states=rStates(gm),n=states.length-1;
  review={id:++reviewSeq,gm:gm,states:states,n:n,moves:gm.s.moves,rates:[],losses:[],prefs:[],
    done:false,view:n,search:null,ms:reviewMs(gm.s.settings.size,Math.max(1,n))};
  $("rPanel").hidden=false;
  $("rRecord").hidden=true;
  $("rSwings").textContent="";
  $("rChart").querySelector("polyline").setAttribute("points","");
  rDraw();rText();rButtons();
  reviewRun();
}

/* One search per position, in turn, inside the review budget. */
function reviewRun(){
  var rv=review,j=0;
  function step(){
    if(!review||review!==rv)return;
    if(j>rv.n){
      rv.done=true;rv.search=null;
      $("rStatus").textContent="Review finished.";
      rChart();rSwingsList();return;
    }
    var st=rv.states[j],mv=j<rv.n?rv.moves[j]:null;
    $("rStatus").textContent="Reviewing position "+(j+1)+" of "+(rv.n+1)+".";
    var opts={seen:st.seen,least:800},also=(mv&&mv.s!=="")?sgfToPoint(st.go,mv.s):-1;
    if(also>=0)opts.also=also;
    rv.search=search(st.go,st.turn,rv.gm.s.komi,rv.ms,function(r){
      if(!review||review!==rv)return;
      rv.rates[j]=st.turn===1?r.rate:1-r.rate;
      if(j<rv.n){
        /* the loss is measured against the best move from the same position */
        rv.losses[j]=(mv.s===""||!r.also)?0:Math.max(0,r.also.best-r.also.played);
        rv.prefs[j]=(r.top&&r.top.length&&r.top[0].p>=0)?r.top[0].p:-1;
      }
      rChart();
      j++;step();
    },opts);
  }
  step();
}

function rChart(){
  var rv=review,pts=[],i,nn=rv.n+1;
  if(rv.done)pts=chartPoints(steady(rv.rates),RW,RH);
  else for(i=0;i<rv.rates.length;i++){
    if(rv.rates[i]===undefined)continue;
    pts.push([nn>1?RW*i/(nn-1):0,RH*(1-rv.rates[i])]);
  }
  $("rChart").querySelector("polyline").setAttribute("points",
    pts.map(function(p){return p[0].toFixed(1)+","+p[1].toFixed(1)}).join(" "));
}

/* The board at the position being viewed, with the computer's choice marked when it
   differs from the move played. */
/* REVIEW 7 (bug): the mark disappears as soon as the mouse moves over the board.
   Board() redraws through gameState(), which does not know these marks. Keep them on `review` (for example review.marks),
   let gameState() pass them on, and end rDraw() with gBoard.render() instead of calling draw() itself.
   Test: "the computer's choice stays marked". Delete this comment when it passes. */
function rDraw(){
  var rv=review;if(!rv)return;
  var j=rv.view,st=rv.states[j],marks=[];
  if(j>0&&rv.prefs[j-1]>=0&&rv.moves[j-1].s!==""){
    var played=sgfToPoint(rv.states[j-1].go,rv.moves[j-1].s);
    if(rv.prefs[j-1]!==played)marks.push({p:rv.prefs[j-1],text:""});
  }
  game.view=j;
  var o={go:st.go,last:st.last,coords:true,marks:marks};
  if(j===rv.n&&game.terr)o.terr=game.terr; /* the dead stones of the finished game stay marked */
  draw($("gBoard"),o);
}

function rText(){
  var rv=review,j=rv.view,el=$("rText");
  if(j===0){el.textContent="The game starts here.";return}
  var m=rv.moves[j-1],t;
  if(m.s==="")t="Move "+j+": "+name(m.c)+" passes.";
  else t="Move "+j+": "+name(m.c)+" "+rLabel(sgfToPoint(rv.states[j-1].go,m.s))+".";
  if(m.s!==""&&rv.prefs[j-1]>=0&&rv.prefs[j-1]!==sgfToPoint(rv.states[j-1].go,m.s))
    t+=" The computer preferred "+rLabel(rv.prefs[j-1])+".";
  el.textContent=t;
}

function rButtons(){
  var rv=review,j=rv.view;
  $("rFirst").disabled=j===0;$("rPrev").disabled=j===0;
  $("rNext").disabled=j===rv.n;$("rLast").disabled=j===rv.n;
}

function rGo(j){
  var rv=review;if(!rv)return;
  rv.view=Math.max(0,Math.min(rv.n,j));
  rDraw();rText();rButtons();
}

function rSwingsList(){
  var rv=review,box=$("rSwings"),list=swings(rv.losses,rv.moves);
  box.textContent="";
  if(!list.length){
    var p=document.createElement("p");p.className="sub";
    p.textContent="No big swings in this game.";box.appendChild(p);return;
  }
  list.forEach(function(sw){
    var b=document.createElement("button");b.type="button";b.className="btn";
    b.textContent="Move "+sw.move+", "+rSgfLabel(sw.s)+": "+Math.round(sw.loss*100)+" points of winning chance lost.";
    b.addEventListener("click",function(){rGo(sw.move)});
    box.appendChild(b);
  });
}

/* Cancels a running review and hides the panel. New game and Undo call it, so the
   review never outlives the game it describes. */
function rStop(){
  if(review){if(review.search)review.search.cancel();review=null}
  $("rPanel").hidden=true;
  $("rRecord").hidden=true;
  if(game)game.view=null;
}

/* The computer's top moves on the board while the hint box is checked. */
/* REVIEW 6 (bug): this also searches while the computer is thinking. The two searches share the time,
   so the computer plays weaker, and the board shows ITS best moves to the player.
   Search only when it is the player's turn: not while game.thinking, and not on the computer's turn.
   Test: "top moves appear only on your turn". Delete this comment when it passes. */
function hintSync(){
  if(hintSearch){hintSearch.cancel();hintSearch=null}
  goMarks=[];
  if(!$("gHint").checked||game.s.over){gBoard.render();return}
  var id=game.id,st=game.s;
  hintSearch=search(st.go,st.turn,st.komi,1500,function(r){
    hintSearch=null;
    if(game.id!==id||game.s.over||!$("gHint").checked)return;
    goMarks=r.top.filter(function(t){return t.p>=0}).slice(0,3)
      .map(function(t){return {p:t.p,text:Math.round(t.rate*100)+"%"}});
    gBoard.render();
  },{seen:st.seen});
}

$("rFirst").addEventListener("click",function(){rGo(0)});
$("rPrev").addEventListener("click",function(){if(review)rGo(review.view-1)});
$("rNext").addEventListener("click",function(){if(review)rGo(review.view+1)});
$("rLast").addEventListener("click",function(){if(review)rGo(review.n)});
$("rChart").addEventListener("click",function(e){
  var rv=review;if(!rv)return;
  var r=this.getBoundingClientRect();
  rGo(Math.round((e.clientX-r.left)/r.width*rv.n));
});
$("rChart").addEventListener("keydown",function(e){
  if(!review)return;
  if(e.key==="ArrowRight"){rGo(review.view+1);e.preventDefault()}
  else if(e.key==="ArrowLeft"){rGo(review.view-1);e.preventDefault()}
});
$("rCopy").addEventListener("click",function(){
  if(!review)return;
  var text=toSgf(review.gm.s,review.gm.result),rec=$("rRecord");
  function show(){rec.value=text;rec.hidden=false}
  var pr;
  try{pr=navigator.clipboard.writeText(text)}catch(e){show();return}
  if(pr&&pr.then)pr.then(function(){rec.hidden=true},function(){show()});
  else show();
});
/* REVIEW 5 (bug): a click only OPENS a menu, but it already closes the review here.
   Listen for "click" on the two buttons (gNew, gUndo) and for "change" on the five menus.
   Tests: "opening a setup menu" and "changing the board size after a game". Delete this comment when they pass. */
["gNew","gUndo","gSize","gLevel","gColor","gKomi","gHandi"].forEach(function(id){
  $(id).addEventListener("click",rStop);
  $(id).addEventListener("change",rStop);
});
$("gHint").addEventListener("change",hintSync);