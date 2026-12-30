"use strict";
const fs=require("node:fs"),vm=require("node:vm");
const c=vm.createContext({localStorage:{getItem:()=>null}});
vm.runInContext(fs.readFileSync("language.js","utf8"),c);
const html=fs.readFileSync("index.html","utf8");
const labels=[...html.matchAll(/>([^<>]*[\u4e00-\u9fff][^<>]*)</g)].map(x=>x[1].trim()).filter(Boolean);
labels.push(...[...html.matchAll(/(?:aria-label|title|placeholder)="([^"]*[\u4e00-\u9fff][^"]*)"/g)].map(x=>x[1]));
let missing=0;
for(const label of new Set(labels)){
  c.label=label;
  const translated=vm.runInContext('translateUi(label,"en")',c);
  if(/[\u4e00-\u9fff]/.test(translated)){console.log(label+" => "+translated);missing++;}
}
if(missing)process.exitCode=1;
else console.log("Static interface text and accessibility labels have English translations.");
if(process.argv.includes("--dynamic")){
  const files=["app.js","money.js","stage2.js","recipes.js","recipe-nutrition.js","wellness.js","feedback.js","appearance.js"];
  const strings=new Set();
  for(const f of files){
    const src=fs.readFileSync(f,"utf8");
    for(const m of src.matchAll(/(?:textContent\s*=|notify\(|Error\(|uiConfirm\(|el\("[^"]+",\s*"[^"]*",)\s*"([^"\n]*[\u4e00-\u9fff][^"\n]*)"/g))strings.add(m[1]);
  }
  for(const label of strings){
    c.label=label;const translated=vm.runInContext('translateUi(label,"en")',c);
    if(/[\u4e00-\u9fff]/.test(translated))console.log(label+" => "+translated);
  }
}
