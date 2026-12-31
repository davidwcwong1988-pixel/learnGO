/* ---------- the review screen ---------- */
/* Runs after a game ends: a search on every position of the finished game, one chart
   of Black's winning chance, the biggest mistakes, and a copyable SGF record.
   Reviewing only draws; it never changes game.s or the saved game. */
var review=null,goMarks=[],hintSearch=null;
var RW=300,RH=120; /* the chart's viewBox */

/* Every position of the finished game, replayed on copies: {go, turn, last, seen}. */
function rStates(gm){
  var st=newGameState(gm.s.settings),out=[];
  function keep(){out.push({go:st.go.clone(),turn:st.turn,last:lastPoint(st),seen:new Set(st.seen)})}
  keep();gm.s.moves.forEach(function(m){playMove(st,m.s);keep()});
  return out;
}

function rLabel(p){return label(review.states[0].go,p)}
/* The computer's choice for move j when it differs from the move played, or -1. */
function rPreferred(j){var p=j>0&&review.states[j].last>=0?review.prefs[j-1]:-1;return p>=0&&p!==review.states[j].last?p:-1}

function onGameOver(gm){
  rStop();
  var states=rStates(gm),n=states.length-1,key=toSgf(gm.s,""),kept=null;
  try{kept=unpackReview(localStorage.getItem("go-adv-review"),key,n)}catch(e){}
  if(!kept)kept={rates:[],losses:[],prefs:[]};
  review={gm:gm,key:key,states:states,n:n,moves:gm.s.moves,rates:kept.rates,losses:kept.losses,prefs:kept.prefs,
    marks:[],view:n,search:null,ms:reviewMs(gm.s.settings.size,Math.max(1,n))};
  $("rPanel").hidden=false;
  $("rRecord").hidden=true;
  $("rSwings").textContent="";
  setText($("rStatus"),"","");
  rChart();
  rDraw();rText();rButtons();
  reviewRun();
}

/* One search per position, in turn, inside the review budget. Each answer is kept, so a reload goes on from there.
   It only runs while Play is open: route() calls it again when you come back. */
function reviewRun(){
  var rv=review;
  if(!rv||rv.search||$("v-play").hidden)return;
  var j=rv.rates.length;
  if(j>rv.n){setText($("rStatus"),"Review finished.","覆盤完成。");rSwingsList();return}
  var st=rv.states[j],mv=j<rv.n?rv.moves[j]:null;
  setText($("rStatus"),"Reviewing position "+(j+1)+" of "+(rv.n+1)+".","正在分析第 "+(j+1)+" 個局面，共 "+(rv.n+1)+" 個。");
  var opts={seen:st.seen,least:800},also=mv?sgfToPoint(st.go,mv.s):-1;
  if(also>=0)opts.also=also;
  rv.search=search(st.go,st.turn,rv.gm.s.komi,rv.ms,function(r){
    rv.search=null;
    rv.rates.push(st.turn===1?r.rate:1-r.rate);
    if(mv){
      /* the loss is measured against the best move from the same position */
      rv.losses.push(also<0||!r.also?0:Math.max(0,r.also.best-r.also.played));
      rv.prefs.push(r.top.length?r.top[0].p:-1);
    }
    try{localStorage.setItem("go-adv-review",packReview(rv.key,rv))}catch(e){}
    rChart();
    if(rv.view===j+1){rDraw();rText()} /* the move on screen now has its answer */
    reviewRun();
  },opts);
}

/* The line is smoothed once every position has its answer. */
function rChart(){
  var rv=review,pts=chartPoints(rv.rates.length>rv.n?steady(rv.rates):rv.rates,RW,RH,rv.n+1);
  $("rChart").querySelector("polyline").setAttribute("points",
    pts.map(function(p){return p[0].toFixed(1)+","+p[1].toFixed(1)}).join(" "));
}

/* The board at the position being viewed, with the computer's choice marked when it
   differs from the move played. The marks live on `review` so gameState() can pass
   them on to every redraw, including the hover redraws. */
function rDraw(){
  var p=rPreferred(review.view);
  review.marks=p<0?[]:[{p:p,text:""}];
  gBoard.render();
}

function rText(){
  var rv=review,j=rv.view,el=$("rText");
  if(j===0){setText(el,"The game starts here.","對局從這裡開始。");return}
  var at=rv.states[j].last,p=rPreferred(j),c=rv.moves[j-1].c;
  setText(el,"Move "+j+": "+name(c)+(at<0?" passes.":" "+rLabel(at)+".")+(p<0?"":" The computer preferred "+rLabel(p)+"."),
    "第 "+j+" 手："+nameZ(c)+(at<0?"虛手。":" "+rLabel(at)+"。")+(p<0?"":"電腦認為 "+rLabel(p)+" 較好。"));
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
    setText(p,"No big swings in this game.","這局沒有明顯的失誤。");box.appendChild(p);return;
  }
  list.forEach(function(sw){
    var b=document.createElement("button");b.type="button";b.className="btn";
    var at=rLabel(rv.states[sw.move].last),n=Math.round(sw.loss*100);
    setText(b,"Move "+sw.move+", "+at+": "+n+" points of winning chance lost.","第 "+sw.move+" 手 "+at+"：勝率少了 "+n+" 個百分點");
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
}

/* The computer's top moves on the board while the hint box is checked.
   Search only on the player's turn: not while the computer is thinking, not on its turn. */
function hintSync(){
  if(hintSearch){hintSearch.cancel();hintSearch=null}
  goMarks=[];
  if(!$("gHint").checked||!playersTurn())return;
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
  var text=toSgf(review.gm.s,review.gm.s.result),rec=$("rRecord");
  function show(){rec.value=text;rec.hidden=false}
  var pr;
  try{pr=navigator.clipboard.writeText(text)}catch(e){show();return}
  if(pr&&pr.then)pr.then(function(){rec.hidden=true},function(){show()});
  else show();
});
$("gHint").addEventListener("change",refresh);