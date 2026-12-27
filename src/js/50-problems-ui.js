/* ---------- lessons and problems screens ---------- */
function readProgress(){try{var d=JSON.parse(localStorage.getItem("go-adv-progress"));
  if(d&&typeof d==="object"&&!Array.isArray(d)&&d.lessons&&typeof d.lessons==="object"&&!Array.isArray(d.lessons)
    &&d.puzzles&&typeof d.puzzles==="object"&&!Array.isArray(d.puzzles))return d}
  catch(e){}
  return {lessons:{},puzzles:{}}}
function writeProgress(d){try{localStorage.setItem("go-adv-progress",JSON.stringify(d))}catch(e){}}

function problemView(prefix,list,storeKey,words){
  var i=0,st=null,disp=null,hist=[],pend=null,showT=null,showing=false,lastPt=-1;
  var done=readProgress()[storeKey];
  var board=Board($(prefix+"Board"),function(){return {go:disp,last:lastPt,hover:1}},play);
  function sayMsg(t,kind){say($(prefix+"Say"),t,kind)}
  function renderPips(){pips($(prefix+"Pips"),list.length,i,list.map(function(p){return !!done[p.id]}))}
  function refreshButtons(){$(prefix+"Undo").disabled=hist.length===0&&!showing;$(prefix+"Back").disabled=i===0}
  function cancelAll(){if(pend){clearTimeout(pend);pend=null}if(showT){clearTimeout(showT);showT=null}showing=false}
  function load(n){cancelAll();i=n;st=startProblem(list[n]);disp=st.go.clone();hist=[];lastPt=-1;
    $(prefix+"Count").textContent=words.count+" "+(n+1)+" of "+list.length;
    $(prefix+"Next").textContent=n===list.length-1?words.lastLabel:words.nextLabel;
    $(prefix+"Title").textContent=list[n].t;
    $(prefix+"Zh").textContent=list[n].zh;
    var body=$(prefix+"Body");body.textContent="";
    list[n].body.forEach(function(t){var p=document.createElement("p");p.textContent=t;body.appendChild(p)});
    sayMsg(words.start);renderPips();refreshButtons();board.render()}
  /* REVIEW 2 (bug): ignore taps when the line is finished (st.over), silently.
     Now a tap after solving replaces the good message with "You cannot play there."
     Test: "a tap after solving changes nothing". Delete this comment when it passes. */
  function play(x,y){if(showing||pend)return;
    var g=disp.clone(),s=pointToSgf(g,g.pt(x,y)),res=stepProblem(list[i],st,s);
    if(res.result==="illegal"){sayMsg(res.text,"bad");return}
    hist.push({st:st,go:disp,last:lastPt});refreshButtons();
    var sp=sgfToPoint(g,s);g.play(sp,1);disp=g;lastPt=sp;
    board.render();st=res.st;
    if(res.result==="solved"){done[list[i].id]=true;var d=readProgress();d[storeKey][list[i].id]=true;writeProgress(d);
      renderPips();sayMsg(res.text,"good")}
    else if(res.result==="failed"||res.result==="ko")sayMsg(res.text,"bad");
    else sayMsg(res.text);
    if(res.reply)pend=setTimeout(function(){pend=null;
      var wp=sgfToPoint(disp,st.last),g2=disp.clone();g2.play(wp,2);disp=g2;lastPt=wp;
      board.render()},450)}
  function undo(){cancelAll();
    if(hist.length){var h=hist.pop();st=h.st;disp=h.go;lastPt=h.last;
      board.render();sayMsg(words.start);refreshButtons()}
    else load(i)}
  function show(){cancelAll();load(i);showing=true;refreshButtons();
    var moves=mainLine(list[i]),j=0;
    (function step(){if(!showing)return;
      /* REVIEW 3 (bug): the answer is on the board (disp), but st is still the start position and hist is empty.
         So Take back is disabled, and the next tap is judged against the wrong position.
         When the answer has finished: taps do nothing, Take back is enabled and returns to the start,
         and the problem can then be solved normally. It must still not count as solved.
         Tests: the two that start "after Show answer has finished" and "a tap after Show answer". Delete this comment when they pass. */
      if(j>=moves.length){showing=false;refreshButtons();return}
      var k=j++,g=disp.clone(),sp=sgfToPoint(g,moves[k]);g.play(sp,k%2?2:1);disp=g;lastPt=sp;
      board.render();showT=setTimeout(step,700)})()}
  $(prefix+"Back").addEventListener("click",function(){if(i>0)load(i-1)});
  $(prefix+"Next").addEventListener("click",function(){if(i<list.length-1)load(i+1);else location.hash=words.nextHash});
  $(prefix+"Undo").addEventListener("click",undo);
  $(prefix+"Show").addEventListener("click",show);
  return {load:load}}

var lessonView=problemView("l",LESSONS,"lessons",{count:"Lesson",start:"You are Black. Tap the point you want to play.",nextLabel:"Next lesson",lastLabel:"Try the problems",nextHash:"puzzles"});
var puzzleView=problemView("p",PUZZLES,"puzzles",{count:"Problem",start:"You are Black. Tap the point you want to play.",nextLabel:"Next puzzle",lastLabel:"Play a game",nextHash:"play"});