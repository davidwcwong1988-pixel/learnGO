// The Chinese on the page is Traditional. A converter would also turn 征子 (a ladder) into 徵子, which is wrong for Go.
const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const root=path.join(__dirname,".."),read=f=>fs.readFileSync(path.join(root,f),"utf8");
const files=["src/page-top.html",...fs.readdirSync(path.join(root,"src/js")).map(f=>"src/js/"+f),"ready/40-problems.js"];
// characters that exist only in Simplified Chinese: the ones Go terms and page wording are likely to use
const only=/[边与气归点杀断两处块弃脱学习练对数围扑书让儿见贴赢输规则开关电脑难题过进连长门间问单双厉无为从这个们来时会样东车马鸟龙黄红蓝绿级结终给应实战术击势获胜负总计检错误说话读写译词语请谢谁调]/u;
test("no Simplified characters are left on the page",()=>{
  const hits=files.flatMap(f=>read(f).split("\n").map((l,i)=>only.test(l)?`${f}:${i+1} ${l.match(/[\u4e00-\u9fff ]+/)[0]}`:null).filter(Boolean));
  assert.deepEqual(hits,[]);
});
test("Chinese text is marked as Traditional and uses a Traditional font",()=>{
  const top=read("src/page-top.html");assert.doesNotMatch(files.map(read).join(""),/zh-Hans|Noto Serif SC|Noto\+Serif\+SC/);
  assert.match(top,/Noto\+Serif\+TC/);assert.match(top,/--han:"Noto Serif TC"/);assert.ok((top.match(/lang="zh-Hant"/g)||[]).length>=8);
});
test("the ladder keeps its Go name",()=>assert.match(read("src/js/40-problems.js"),/zh:"征子"/));
