const fs=require("fs"),path=require("path"),vm=require("vm");
module.exports=(files,names)=>{const c={console,performance,setTimeout,clearTimeout};vm.createContext(c);
 // a finished file waiting in ready/ is used until src/js has its own
 const find=f=>[path.join(__dirname,"../src/js",f),path.join(__dirname,"../ready",f)].find((p,i)=>i||fs.existsSync(p));
 const src=files.map(f=>fs.readFileSync(find(f),"utf8")).join("\n");
 vm.runInContext(src+"\n;this.__out={"+names.join(",")+"};",c);return c.__out};
