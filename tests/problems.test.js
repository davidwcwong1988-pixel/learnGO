// Proves the lesson and problem data. Works on the stand-in problem and on the full set.
const test=require("node:test"),assert=require("node:assert/strict");
const {LESSONS,PUZZLES}=require("./load")(["40-problems.js"],["LESSONS","PUZZLES"]);
const prove=require("./helpers/prove");
for(const [list,items] of [["lesson",LESSONS],["problem",PUZZLES]])items.forEach((p,i)=>
  test(`${list} ${i+1}, ${p.id}: every right and wrong answer is proved`,()=>assert.deepEqual(prove(JSON.parse(JSON.stringify(p))),[])));
