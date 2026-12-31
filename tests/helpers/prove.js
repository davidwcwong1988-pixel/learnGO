// Walks one problem's whole answer tree and proves every mark in it. Returns a list of plain-language faults.
const {Pos,canCapture,bestMargin}=require("./solver");
const ENDS=["captured","dead","alive","won","escapes","lives","dies","seki","ko","short"];
module.exports=function prove(prob){
  const faults=[],bad=(path,msg)=>{faults.push(`${prob.id}${path.length?" after "+path.join(" "):""}: ${msg}`)};
  const size=prob.rows.length;
  if(prob.rows.some(r=>r.length!==size||/[^XO.]/.test(r))){bad([],"rows are not a square of X, O and .");return faults}
  const pos=new Pos(prob.rows),area=prob.area;
  for(let p=0;p<pos.b.length;p++)if((pos.b[p]===1||pos.b[p]===2)&&!pos.chain(p).libs.size)bad([],`stone at ${pos.name(p)} has no liberties`);
  const endgame=!prob.target,target=prob.target;    // no target stone: judged by the final score
  if(!endgame&&!pos.b[pos.at(target)]){bad([],`target ${target} is empty`);return faults}
  const goalIsCapture=!endgame&&pos.b[pos.at(target)]===2;
  // Does Black still reach the goal? ko: "strict" means White wins every ko, "loose" means Black does.
  const wins=(q,toMove,ko)=>{
    const koTo=prob.kind==="ko"?"rule":(ko==="strict")===goalIsCapture?"defender":"attacker";
    const caught=canCapture(q,{target,area,toMove,koTo});return goalIsCapture?caught:!caught};
  const truth=(before,after)=>endgame?(bestMargin(after,{area,toMove:2})===bestMargin(before,{area,toMove:1})?"ok":"no")
    :wins(after,2,"strict")?"ok":wins(after,2,"loose")?"ko":"no";
  const reply=(q,w,path,mark,before)=>{           // White's answer must be legal and must hold
    const n=q.copy();if(n.play(n.at(w),2)<0){bad(path,`White's reply ${w} is illegal`);return null}
    if(mark!=="ok"){const still=endgame?bestMargin(n,{area,toMove:1})>=bestMargin(before,{area,toMove:1}):wins(n,1,mark==="ko"?"strict":"loose");
      if(still)bad(path,`White's reply ${w} does not refute it`)}
    return n};
  // In a race a wrong move can cost Black the group, or only leave both sides alive. The page says which, so prove it.
  if(prob.kind==="race"&&pos.b[pos.at(prob.mine||"")]!==1)bad([],"a race needs mine, a stone of Black's own group");
  const fate=(n,path,m)=>{if(prob.kind!=="race"||!prob.mine||m.r!=="no"||!n)return;
    const dies=n.b[n.at(prob.mine)]!==1||canCapture(n,{target:prob.mine,area,toMove:1,koTo:"defender"}),real=dies?"dies":"seki";
    if(m.end!==real)bad(path,`says ${m.end}, but it is ${real}`)};
  const seen=new Set();
  (function walk(q,node,path){
    const k=q.key()+JSON.stringify(node);if(seen.has(k))return;seen.add(k);
    const rest=node["*"];
    if(!rest)bad(path,'no "*" answer for other moves');
    else{if(rest.r!=="no")bad(path,'"*" must be marked no');
      const p=q.copy();p.ko=-1;if(rest.w)fate(reply(p,rest.w,path.concat("(elsewhere)"),"no",q),path.concat("(elsewhere)"),rest);
      else if(!endgame&&wins(p,2,"loose"))bad(path,'Black can play elsewhere and still win, so there is nothing to solve')}
    for(const s of Object.keys(node))if(s!=="*"&&!area.includes(s))bad(path,`${s} is not in the area`);
    if(!Object.keys(node).some(s=>node[s].r==="ok"))bad(path,"no winning move");
    for(const s of area){
      const n=q.copy(),cap=q.b[q.at(s)]===0?n.play(n.at(s),1):-1,m=node[s];
      if(cap<0){if(m)bad(path,`${s} is listed but illegal`);continue}
      const real=truth(q,n),here=path.concat(s);
      if(!m){if(real!=="no")bad(path,`${s} is not listed, but it is ${real}`);
        else if(rest&&rest.w)fate(reply(n,rest.w,here,"no",q),here,rest);continue}
      if(m.r!==real){bad(path,`${s} is marked ${m.r} but is really ${real}`);continue}
      if(m.end&&!ENDS.includes(m.end))bad(here,`unknown end "${m.end}"`);
      if(m.r!=="ok"&&!m.end)bad(here,"a wrong move must finish the line");
      if(m.end==="captured"&&n.b[n.at(target)]===2)bad(here,"says captured, but the stones are still there");
      const after=m.w?reply(n,m.w,here,m.r,q):n;fate(after,here,m);
      if(m.r==="ok"&&!m.end){if(!m.w||!m.next)bad(here,"an unfinished line needs White's reply and Black's next moves");else if(after)walk(after,m.next,here.concat(m.w))}
    }
  })(pos,prob.tree,[]);
  return faults};
