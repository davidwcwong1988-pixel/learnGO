const fs=require("fs"),path=require("path"),vm=require("vm");
module.exports=(files,names)=>{const c={console,performance,setTimeout,clearTimeout};vm.createContext(c);
 const src=files.map(f=>fs.readFileSync(path.join(__dirname,"../src/js",f),"utf8")).join("\n");
 vm.runInContext(src+"\n;this.__out={"+names.join(",")+"};",c);return c.__out};
