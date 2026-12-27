// Copies Claude's finished files into src/js, over any older version there.
const fs=require("node:fs"),path=require("node:path"),to=path.join(__dirname,"../src/js");
if(!fs.existsSync(to)){console.error("src/js does not exist yet. Finish Task 1 first.");process.exit(1)}
for(const f of fs.readdirSync(__dirname).filter(f=>/^\d\d-.*\.js$/.test(f))){fs.copyFileSync(path.join(__dirname,f),path.join(to,f));console.log("copied "+f)}
