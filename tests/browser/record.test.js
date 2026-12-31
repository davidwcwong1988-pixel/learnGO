// Opening a game record from another program, on the page.
const test=require("node:test"),assert=require("node:assert/strict"),{before,after}=test;
const h=require("./harness"),{withPage,board,until,untilBoard,text,tap,rowsAfter,empty,savedGame}=h,B="#gBoard";
const REC="(;GM[1]FF[4]SZ[9]KM[6.5]PB[An]PW[Bo]RE[B+R];B[ee];W[gc];B[cg];W[cc];B[gg])",MOVES=[["ee",1],["gc",2],["cg",1],["cc",2],["gg",1]];
const status=page=>text(page,"#gStatus"),openBox=page=>page.click("#gOpenBox summary");
const paste=async(page,t)=>{await openBox(page);await page.fill("#gSgf",t);await page.click("#gOpen")};
before(h.start);after(h.stop);
test("a pasted record opens at its last position with its result, and the review starts",()=>withPage({hash:"#play",saved:savedGame(["ee"])},async page=>{
  await paste(page,REC);await untilBoard(page,B,rowsAfter(empty(9),MOVES));
  assert.match(await status(page),/Black wins by resignation/);assert.equal(await page.isVisible("#rPanel"),true);assert.match(await text(page,"#rStatus"),/of 6/);
  assert.equal(await page.isVisible("#gSgf"),false);await page.click("#rFirst");assert.deepEqual(await board(page,B),empty(9));
}));
test("a record can be chosen as a file",()=>withPage({hash:"#play"},async page=>{
  await openBox(page);await page.setInputFiles("#gFile",{name:"game.sgf",mimeType:"application/x-go-sgf",buffer:Buffer.from(REC)});
  await untilBoard(page,B,rowsAfter(empty(9),MOVES));assert.match(await status(page),/Black wins/);
}));
test("an opened game is still there after a reload",()=>withPage({hash:"#play"},async page=>{
  await paste(page,REC);const end=await status(page);await page.reload();assert.equal(await status(page),end);assert.deepEqual(await board(page,B),rowsAfter(empty(9),MOVES));
}));
test("Undo on an opened game lets two players go on from its last position",()=>withPage({hash:"#play"},async page=>{
  await paste(page,REC);await page.click("#gUndo");assert.match(await status(page),/White to play/);assert.deepEqual(await board(page,B),rowsAfter(empty(9),MOVES));
  await tap(page,B,"aa");assert.deepEqual(await board(page,B),rowsAfter(empty(9),[...MOVES,["aa",2]]));
}));
test("a record that can't be used says why and leaves the game on the board alone",()=>withPage({hash:"#play",saved:savedGame(["ee","gc"])},async page=>{
  await openBox(page);const was=await board(page,B),turn=await status(page);
  for(const [t,why] of [["hello",/game record/],["(;SZ[7];B[aa])",/9, 13 or 19/],["(;SZ[9])",/no moves/],["(;SZ[9];B[ee];W[ee])",/Move 2/],["",/game record/]]){
    await page.fill("#gSgf",t);await page.click("#gOpen");assert.match(await text(page,"#gOpenSay"),why,t);assert.deepEqual(await board(page,B),was);assert.equal(await status(page),turn)}
}));
test("results are told in words",async()=>{
  for(const [re,want] of [["W+3.5",/^White wins by 3\.5\.$/],["W+T",/White wins on time/],["B+F",/Black wins by forfeit/],["0",/draw/],["?",/^The game is over\.$/]])
    await withPage({hash:"#play"},async page=>{await paste(page,`(;SZ[9]RE[${re}];B[ee];W[gc])`);assert.match(await status(page),want,re)});
});
test("a 19 line record with a komi the menu doesn't have opens, shows its komi, and copies out again",()=>withPage({hash:"#play",clipboard:"blocked"},async page=>{
  await paste(page,"(;GM[1]SZ[19]KM[4.5]HA[2]AB[pd][dp]RE[W+R];W[dd];B[pp];W[tt];B[jj])");
  assert.equal(await page.inputValue("#gKomi"),"4.5");assert.equal(await page.inputValue("#gSize"),"19");await page.click("#rCopy");
  assert.match(await until("the record",()=>page.inputValue("#rRecord"),v=>v.length>0),/SZ\[19\]KM\[4\.5\].*AB\[pd\]\[dp\]PL\[W\]RE\[W\+R\];W\[dd\];B\[pp\];W\[\];B\[jj\]\)$/);
}));
test("a file in an older Chinese encoding opens, whatever its comments contain",async()=>{
  const big5=Buffer.from([0xa6,0xa8,0xa5,0x5c]); // 成功 in Big5, whose last byte is a backslash
  for(const ca of ["CA[Big5]","CA[no-such]",""])await withPage({hash:"#play"},async page=>{
    await openBox(page);const buffer=Buffer.concat([Buffer.from(`(;GM[1]${ca}SZ[9]KM[6.5]RE[B+R]C[`),big5,Buffer.from("]"+REC.slice(REC.indexOf(";B[")))]);
    await page.setInputFiles("#gFile",{name:"old.sgf",mimeType:"application/x-go-sgf",buffer});await untilBoard(page,B,rowsAfter(empty(9),MOVES),3000)});
});
