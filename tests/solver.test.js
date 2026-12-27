// Tests the tester. Every answer here is a textbook result, not something the solver told us.
const test=require("node:test"),assert=require("node:assert/strict");
const {Pos,canCapture,bestMargin}=require("./helpers/solver");
// White group with one eye space, sealed in by Black with no outside liberties.
const SHAPES=[
  {name:"two in a row",      rows:[".......","XXXXXX.","XOOOOX.","XO..OX.","XOOOOX.","XXXXXX.","......."],eye:"cd dd",blackFirst:"dead",whiteFirst:"dead"},
  {name:"straight three",    rows:[".......","XXXXXXX","XOOOOOX","XO...OX","XOOOOOX","XXXXXXX","......."],eye:"cd dd ed",blackFirst:"dead",whiteFirst:"alive",vital:"dd"},
  {name:"bent three",        rows:[".......","XXXXXX.","XOOOOX.","XO..OX.","XO.OOX.","XOOOX..","XXXXX.."],eye:"cd dd ce",blackFirst:"dead",whiteFirst:"alive",vital:"cd"},
  {name:"square four",       rows:[".......","XXXXXX.","XOOOOX.","XO..OX.","XO..OX.","XOOOOX.","XXXXXX."],eye:"cd dd ce de",blackFirst:"dead",whiteFirst:"dead"},
  {name:"T four",            rows:[".......","XXXXXXX","XOOOOOX","XO...OX","XOO.OOX","XXOOOXX",".XXXXX."],eye:"cd dd ed de",blackFirst:"dead",whiteFirst:"alive",vital:"dd"},
  {name:"bulky five",        rows:[".......","XXXXXXX","XOOOOOX","XO...OX","XO..OOX","XOOOOXX","XXXXXX."],eye:"cd dd ed ce de",blackFirst:"dead",whiteFirst:"alive",vital:"dd"},
  {name:"straight four",     rows:[".........","XXXXXXXX.","XOOOOOOX.","XO....OX.","XOOOOOOX.","XXXXXXXX.",".........",".........","........."],eye:"cd dd ed fd",blackFirst:"alive",whiteFirst:"alive"},
  {name:"zigzag four",       rows:[".........","XXXXXXX..","XOOOOOX..","XO..OOX..","XOO..OX..","XOOOOOX..","XXXXXXX..",".........","........."],eye:"cd dd de ee",blackFirst:"alive",whiteFirst:"alive"}
];
const status=(rows,eye,toMove)=>canCapture(new Pos(rows),{target:"bc",area:eye.split(" "),toMove})?"dead":"alive";
for(const s of SHAPES)test(`${s.name}: ${s.blackFirst} if Black starts, ${s.whiteFirst} if White starts`,()=>{
  assert.equal(status(s.rows,s.eye,1),s.blackFirst);
  assert.equal(status(s.rows,s.eye,2),s.whiteFirst);
  if(s.vital)for(const m of s.eye.split(" ")){const q=new Pos(s.rows);q.play(q.at(m),1);
    assert.equal(canCapture(q,{target:"bc",area:s.eye.split(" "),toMove:2}),m===s.vital,`Black at ${m}`)}
});
test("an eye that depends on a ko dies only if Black wins the ko",()=>{
  // White has a real eye at aa. Black at ca takes the stone at da; White can take back at da.
  const at=(koTo)=>canCapture(new Pos([".O.OX","OOOXX","XXX..",".....","....."]),{target:"bb",area:["aa","ca","da"],toMove:1,koTo});
  assert.equal(at("attacker"),true);assert.equal(at("defender"),false);
});
test("outside liberties decide the six-point corner: dead with none, alive with two",()=>{
  const area="aa ba ca ab bb cb".split(" ");
  const kill=(row,more)=>canCapture(new Pos(["...OX..","...OX..","OOOOX..",row,".......",".......","......."]),{target:"ac",area:area.concat(more),toMove:1});
  assert.equal(kill("XXXXX..",[]),true);
  assert.equal(kill("..XXX..",["ad","bd"]),false);
});
test("neutral points are shared out one each, so the first player gets one more",()=>{
  const rows=Array(7).fill("XXX.OOO"),area=["da","db","dc","dd","de","df","dg"];
  assert.equal(bestMargin(new Pos(rows),{area,toMove:1}),1);
  assert.equal(bestMargin(new Pos(rows),{area,toMove:2}),-1);
});
