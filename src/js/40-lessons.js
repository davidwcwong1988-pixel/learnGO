/* ---------- lessons ---------- */
var LESSONS=[
 {t:"A stone and its liberties",kind:"place",size:5,
  body:["Go is played on the points where the lines cross. Black goes first, then the players take turns placing one stone. Stones never move.","Tap any point to place a stone. The rings that appear are its liberties: the empty points right next to it."],
  start:"Place a stone anywhere on the board."},
 {t:"Take the last liberty",kind:"capture",need:1,show:true,
  rows:[".....","..X..",".XO..","..X..","....."],
  body:["A stone with no liberties is captured and comes off the board.","Black stones already sit on three sides of this white stone. The ring marks its last liberty."],
  start:"Play on the ring to capture the white stone.",win:"Captured. The white stone had no liberties left, so it comes off the board."},
 {t:"Stones that touch share one fate",kind:"capture",need:3,show:true,
  rows:[".XX..","XOOX.",".XOX.",".....","....."],
  body:["Stones of one colour that touch along the lines form a group. A group shares its liberties, and it is captured all at once.","These three white stones have a single liberty between them."],
  start:"Take the group's last liberty.",win:"All three come off together. Big groups die the same way small ones do."},
 {t:"The move you cannot make",kind:"capture",need:2,
  rows:[".O...","O....","....X","...XO","..XO."],
  body:["You may not place a stone where it would have no liberties. There is one exception: if the move captures something, it makes its own room.","Both empty corners here look closed off. One is forbidden and one is a capture. Try each."],
  start:"Try the top left corner, then the bottom right.",win:"Allowed, because it captures two stones and so ends up with liberties.",
  illegal:"Not allowed. A stone there would have no liberties and would capture nothing."},
 {t:"Whoever surrounds more wins",kind:"count",
  rows:["...XO..","...XO..","..XXO..","..XOO..","..XO...","..XO...","..XO..."],
  body:["The game ends when both players pass. Each side then counts its stones plus the empty points it surrounds, shown here with small squares.","White also receives 5.5 extra points, called komi, for moving second. That is the whole game."]}
];
var LESSON_ZH=["棋子与气","提子","同生共死","禁着点","围地多者胜"],PUZZLE_ZH=["边上","角上","一次吃两子","吃哪一块","先下手为强","一网打尽"];
var lesson={i:0,go:null,libs:[],done:[],terr:null,last:-1};
var lBoard=Board($("lBoard"),function(){return {go:lesson.go,libs:lesson.libs,terr:lesson.terr,last:lesson.last,hover:LESSONS[lesson.i].kind==="count"?0:1}},lessonPlay);
function whiteLibs(g){var out=[],seen={};g.pts.forEach(function(p){if(g.b[p]===2&&!seen[p]){var f=g.info(p);f.stones.forEach(function(s){seen[s]=1});if(f.n===1)out=out.concat(f.libs)}});return out}
function loadLesson(i){var L=LESSONS[i];lesson.i=i;lesson.terr=null;lesson.last=-1;lesson.libs=[];
  lesson.go=L.rows?fromRows(L.rows):new Go(L.size);
  if(L.show)lesson.libs=whiteLibs(lesson.go);
  $("lCount").textContent="Lesson "+(i+1)+" of "+LESSONS.length;$("lTitle").textContent=L.t;$("lZh").textContent=LESSON_ZH[i];
  var body=$("lBody");body.textContent="";L.body.forEach(function(t){var p=document.createElement("p");p.textContent=t;body.appendChild(p)});
  if(L.kind==="count"){var s=lesson.go.territory();lesson.terr=s.terr;lesson.done[i]=true;
    say($("lSay"),"Black has "+s.b+" and White has "+s.w+". With komi, White wins this one by "+(s.w+5.5-s.b)+".","good")}
  else say($("lSay"),L.start);
  $("lBack").disabled=i===0;$("lNext").textContent=i===LESSONS.length-1?"Try the puzzles":"Next lesson";
  pips($("lPips"),LESSONS.length,i,lesson.done);lBoard.render()}
function lessonPlay(x,y){var L=LESSONS[lesson.i],g=lesson.go,p=g.pt(x,y),el=$("lSay");
  if(L.kind==="count")return;
  if(L.kind==="place"){g=lesson.go=new Go(L.size);g.b[p]=1;var f=g.info(p);lesson.libs=f.libs;lesson.last=-1;lesson.done[lesson.i]=true;
    say(el,f.n===2?"A corner stone has only 2 liberties. Corners are easy to attack.":f.n===3?"A stone on the edge has 3 liberties.":"A stone in the open has 4 liberties. Try an edge or a corner.","good");
    pips($("lPips"),LESSONS.length,lesson.i,lesson.done);lBoard.render();return}
  if(lesson.done[lesson.i]&&lesson.last>=0)return;
  if(g.b[p]!==0)return;
  var t=g.clone(),cap=t.play(p,1);
  if(cap<0){say(el,L.illegal||"You cannot play there. The stone would have no liberties.","bad");return}
  if(cap<L.need){say(el,"That is a legal move, but it captures nothing. Look for White's last liberty.","bad");return}
  lesson.go=t;lesson.libs=[];lesson.last=p;lesson.done[lesson.i]=true;say(el,L.win,"good");
  pips($("lPips"),LESSONS.length,lesson.i,lesson.done);lBoard.render()}
$("lBack").addEventListener("click",function(){if(lesson.i>0)loadLesson(lesson.i-1)});
$("lNext").addEventListener("click",function(){if(lesson.i<LESSONS.length-1)loadLesson(lesson.i+1);else location.hash="puzzles"});

