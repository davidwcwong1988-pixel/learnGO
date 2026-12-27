/* ---------- problems (stand-in until Task 2 delivers the real set) ---------- */
var SNAP={id:"snapback",kind:"capture",level:1,t:"Give one, take five",zh:"倒扑",
  body:["White's four stones on the left look connected to the living group above. They are not, yet.","Black to play and capture them."],
  rows:[".O.OX..","OOOOX..","OXXXX..",".OOX...",".OOX...","XXXX...","......."],
  target:"bd",area:["ad","ae","bd","cd","be","ce"],
  tree:{ad:{r:"ok",w:"ae",next:{ad:{r:"ok",end:"captured",say:"Snapback. You gave one stone and took five."},
        "*":{r:"no",w:"ad",end:"escapes"}}},
        ae:{r:"no",w:"ad",end:"escapes"},"*":{r:"no",w:"ad",end:"escapes"}}};
var LESSONS=[SNAP],PUZZLES=[SNAP];
