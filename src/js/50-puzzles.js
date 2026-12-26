/* ---------- puzzles ---------- */
var PUZZLES=[
 {t:"On the edge",need:1,rows:[".....",".....",".....",".....",".XOX."],say:"Capture the white stone in one move."},
 {t:"In the corner",need:1,rows:["OX...",".....","..X..",".....","....."],say:"A corner stone starts with two liberties. One is already gone."},
 {t:"Two at once",need:2,rows:[".....",".XX..","XOO..",".XX..","....."],say:"Capture both white stones with a single move."},
 {t:"Pick the right group",need:2,rows:[".XOX.",".XO..","..X..","XO...",".X..."],say:"Only one white group can be captured this turn. Find it."},
 {t:"Capture to survive",need:1,rows:[".....","..X..","OXOX.",".O...","....."],say:"Your stone on the left is one move from capture. So is a white stone. Strike first."},
 {t:"A bigger catch",need:4,rows:[".......","..XX...",".XOOX..",".XOO...","..XX...",".......","......."],say:"Four stones, one liberty. Find it."}
];
var puz={i:0,go:null,last:-1,done:[]};
var pBoard=Board($("pBoard"),function(){return {go:puz.go,last:puz.last,hover:1}},puzzlePlay);
function loadPuzzle(i){var P=PUZZLES[i];puz.i=i;puz.go=fromRows(P.rows);puz.last=-1;
  $("pCount").textContent="Puzzle "+(i+1)+" of "+PUZZLES.length;$("pTitle").textContent=P.t;$("pZh").textContent=PUZZLE_ZH[i];
  var body=$("pBody");body.textContent="";var p=document.createElement("p");p.textContent="Black to play. "+P.say;body.appendChild(p);
  say($("pSay"),puz.done[i]?"Solved. Tap a point to try it again.":"You are Black. Tap the point you want to play.",puz.done[i]?"good":"");
  $("pBack").disabled=i===0;$("pNext").textContent=i===PUZZLES.length-1?"Play a game":"Next puzzle";
  pips($("pPips"),PUZZLES.length,i,puz.done);pBoard.render()}
function puzzlePlay(x,y){var P=PUZZLES[puz.i],el=$("pSay");
  if(puz.last>=0){loadPuzzle(puz.i);return}
  var g=puz.go,p=g.pt(x,y);if(g.b[p]!==0)return;
  var t=g.clone(),cap=t.play(p,1);
  if(cap<0){say(el,"You cannot play there. The stone would have no liberties.","bad");return}
  if(cap<P.need){say(el,cap?"That captures something, but not what the puzzle asks for. Try again.":"Nothing is captured. Count the liberties of each white group and try again.","bad");return}
  puz.go=t;puz.last=p;puz.done[puz.i]=true;
  var all=PUZZLES.every(function(_,k){return puz.done[k]});
  say(el,all?"Solved, and that is all six. You are ready for a real game.":"Solved. "+cap+(cap===1?" stone":" stones")+" captured.","good");
  pips($("pPips"),PUZZLES.length,puz.i,puz.done);pBoard.render()}
$("pBack").addEventListener("click",function(){if(puz.i>0)loadPuzzle(puz.i-1)});
$("pNext").addEventListener("click",function(){if(puz.i<PUZZLES.length-1)loadPuzzle(puz.i+1);else location.hash="play"});

