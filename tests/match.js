// The gate for Task 7: the new engine must win at least 65 of 100 games against the original page's engine.
// Usage: node tests/match.js [games] [ms per move]
const fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const games=+process.argv[2]||100,ms=+process.argv[3]||100,KOMI=7.5,need=Math.ceil(games*.65);
const NEW=require("./load")(["10-rules.js","20-bot.js","45-player.js","55-setup.js"],["Go","search"]);
const html=fs.readFileSync(path.join(__dirname,"../original.html"),"utf8"),cut=n=>html.indexOf("/* ---------- "+n);
const c={performance,setTimeout,Math};vm.createContext(c);vm.runInContext(html.slice(cut("rules engine"),cut("board drawing"))+";this.o={Go,search,ownership}",c);const OLD=c.o;
const move=(E,g,col,seen)=>new Promise(r=>E.search(g,col,KOMI,ms,x=>r(x.p),{seen}));
async function game(newIs){const g=new OLD.Go(9),n=new NEW.Go(9),seen=new Set([[...g.b].join()]);let turn=1,passes=0,count=0;
  while(passes<2&&count<160){const mine=turn===newIs,board=mine?n:g;board.b.set(g.b);board.ko=g.ko;
    let p=await move(mine?NEW:OLD,board,turn,undefined);
    if(p>=0){const t=g.clone();if(t.play(p,turn)<0)throw new Error((mine?"new":"old")+" engine chose an illegal move");const k=[...t.b].join();if(seen.has(k))p=-1;else{g.play(p,turn);seen.add(k)}}
    if(p<0){passes++;g.ko=-1}else passes=0;turn=3-turn;count++;
    if(count>=50&&count%10===0){const s=OLD.ownership(g,turn,300),lead=s.b-s.w-KOMI;if(Math.abs(lead)>25)return lead>0?1:2}} // clearly over
  const s=OLD.ownership(g,turn,400);return s.b-s.w>KOMI?1:2}
(async()=>{let won=0;for(let i=0;i<games;i++){const side=i%2?2:1;if(await game(side)===side)won++;
  process.stdout.write(`\rgame ${i+1} of ${games}: new engine has won ${won}   `);if(won>=need||won+games-i-1<need){break}}
  console.log(won>=need?`\nPASS: ${won} wins, ${need} needed`:`\nFAIL: ${won} wins, ${need} needed`);process.exit(won>=need?0:1)})();
