/* ---------- lessons and problems screens ---------- */
function isMap(d){return !!d&&typeof d==="object"&&!Array.isArray(d)}
function readProgress(){try{var d=JSON.parse(localStorage.getItem("go-adv-progress"));
  if(isMap(d)&&isMap(d.lessons)&&isMap(d.puzzles))return d}
  catch(e){}
  return {lessons:{},puzzles:{}}}
function writeProgress(d){try{localStorage.setItem("go-adv-progress",JSON.stringify(d))}catch(e){}}

/* One screen of lessons or problems. words: {count, start, next, last}, each [English, Chinese], and nextHash.
   An item is "missed" after a wrong move or Show answer, and stays so until it is solved with neither. */
function problemView(prefix,list,storeKey,words){
  var i=0,st=null,disp=null,hist=[],pend=null,showT=null,showing=false,shownOver=false,lastPt=-1,clean=true;
  var missKey=storeKey+"Missed",saved=readProgress(),done=saved[storeKey],missed=isMap(saved[missKey])?saved[missKey]:{};
  var el=function(id){return $(prefix+id)};
  var board=Board(el("Board"),function(){return {go:disp,last:lastPt,hover:1}},play);
  function sayMsg(pair,kind){say(el("Say"),pair[0],pair[1],kind)}
  function store(){var d=readProgress();d[storeKey]=done;if(Object.keys(missed).length||d[missKey])d[missKey]=missed;writeProgress(d)}
  function renderList(){
    pips(el("Pips"),list.length,i,list.map(function(p){return !!done[p.id]}));
    var n=0;
    list.forEach(function(p,k){
      var o=el("Pick").options[k],mark=missed[p.id]?" ↻":done[p.id]?" ✓":"";
      if(missed[p.id])n++;
      setText(o,(k+1)+". "+p.t+mark,(k+1)+". "+p.tz+mark)});
    el("Pick").value=String(i);
    el("Missed").hidden=n===0;
    setText(el("Missed"),"Missed: "+n,"重做錯題："+n);
  }
  function miss(){clean=false;if(!missed[list[i].id]){missed[list[i].id]=true;store();renderList()}}
  function solved(){done[list[i].id]=true;if(clean)delete missed[list[i].id];store();renderList()}
  function refreshButtons(){el("Undo").disabled=hist.length===0&&!showing&&!shownOver;el("Back").disabled=i===0}
  function cancelAll(){if(pend){clearTimeout(pend);pend=null}if(showT){clearTimeout(showT);showT=null}showing=false}
  function load(n){cancelAll();shownOver=false;clean=true;i=n;var p=list[n],end=n===list.length-1?words.last:words.next;
    st=startProblem(p);disp=st.go.clone();hist=[];lastPt=-1;
    setText(el("Count"),words.count[0]+" "+(n+1)+" of "+list.length,"第 "+(n+1)+" "+words.count[1]+"，共 "+list.length+" "+words.count[1]);
    setText(el("Next"),end[0],end[1]);
    setText(el("Title"),p.t,p.tz);
    el("Zh").textContent=p.zh;
    el("Body").textContent="";
    p.body.forEach(function(t,k){var q=document.createElement("p");setText(q,t,p.bodyz[k]);el("Body").appendChild(q)});
    sayMsg(words.start);renderList();refreshButtons();board.render()}
  function play(x,y){if(showing||pend||st.over||shownOver)return;
    var g=disp.clone(),s=pointToSgf(g,g.pt(x,y)),res=stepProblem(list[i],st,s),msg=[res.text,res.textz];
    if(res.result==="illegal"){sayMsg(msg,"bad");return}
    hist.push({st:st,go:disp,last:lastPt});refreshButtons();
    var sp=sgfToPoint(g,s);g.play(sp,1);disp=g;lastPt=sp;
    board.render();st=res.st;
    if(res.result==="solved"){solved();sayMsg(msg,"good")}
    else if(res.result==="failed"||res.result==="ko"){miss();sayMsg(msg,"bad")}
    else sayMsg(msg);
    if(res.reply)pend=setTimeout(function(){pend=null;
      var wp=sgfToPoint(disp,st.last),g2=disp.clone();g2.play(wp,2);disp=g2;lastPt=wp;
      board.render()},450)}
  function undo(){cancelAll();
    if(hist.length){var h=hist.pop();st=h.st;disp=h.go;lastPt=h.last;
      board.render();sayMsg(words.start);refreshButtons()}
    else{var c=clean;load(i);clean=c}}
  function show(){cancelAll();load(i);miss();showing=true;refreshButtons();
    var moves=mainLine(list[i]),j=0;
    (function step(){if(!showing)return;
      if(j>=moves.length){showing=false;shownOver=true;refreshButtons();return}
      var k=j++,g=disp.clone(),sp=sgfToPoint(g,moves[k]);g.play(sp,k%2?2:1);disp=g;lastPt=sp;
      board.render();showT=setTimeout(step,700)})()}
  function nextMissed(){for(var k=1;k<=list.length;k++){var n=(i+k)%list.length;if(missed[list[n].id]){load(n);return}}}
  function start(){for(var n=0;n<list.length;n++)if(!done[list[n].id]){load(n);return}load(0)}
  list.forEach(function(p,k){var o=document.createElement("option");o.value=String(k);el("Pick").appendChild(o)});
  el("Pick").addEventListener("change",function(){load(+this.value)});
  el("Missed").addEventListener("click",nextMissed);
  el("Back").addEventListener("click",function(){if(i>0)load(i-1)});
  el("Next").addEventListener("click",function(){if(i<list.length-1)load(i+1);else location.hash=words.nextHash});
  el("Undo").addEventListener("click",undo);
  el("Show").addEventListener("click",show);
  return {start:start}}

var START_WORDS=["You are Black. Tap the point you want to play.","你執黑。點你想下的位置。"];
var lessonView=problemView("l",LESSONS,"lessons",{count:["Lesson","課"],start:START_WORDS,next:["Next lesson","下一課"],last:["Try the problems","去做題"],nextHash:"puzzles"});
var puzzleView=problemView("p",PUZZLES,"puzzles",{count:["Problem","題"],start:START_WORDS,next:["Next puzzle","下一題"],last:["Play a game","去下棋"],nextHash:"play"});
