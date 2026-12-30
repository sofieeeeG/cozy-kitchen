"use strict";
const fs=require("node:fs"),vm=require("node:vm"),assert=require("node:assert/strict");
const files=["content-translation.js","recipes.js"];
function session(saved){
  const store=new Map(saved?[["test",JSON.stringify(saved)]]:[]);
  const ctx=vm.createContext({KEY:"test",uiLanguage:"zh-CN",
    state:saved?JSON.parse(store.get("test")):{},
    localStorage:{setItem:(k,v)=>store.set(k,v),getItem:k=>store.get(k)||null}});
  for(const f of files)vm.runInContext(fs.readFileSync(f,"utf8"),ctx,{filename:f});
  return {ctx,store,run:s=>vm.runInContext(s,ctx)};
}
const fresh=session();
assert.equal(fresh.run('recipeDisplay(fishRecipes[0],"materials",6)'),"热花生油");
assert.equal(fresh.run('recipeDisplay(fishRecipes[0],"steps",4)'),"倒掉盘中水，放葱姜丝，先淋豉油，再浇热油。");
const old={id:"builtin-yellow-croaker",title:"清蒸黄鱼/鲳鱼",
  materials:["黄鱼1条","姜丝适量","葱丝适量","盐少许","酱油适量"],
  steps:["洗净黄鱼，去除内脏并擦干。","趁热上桌。"],notes:"",
  presetEnglish:JSON.parse(JSON.stringify(fresh.run("steamedFishEnglish"))),
  contentTranslations:{title:{source:"清蒸黄鱼/鲳鱼",zh:"旧中文",manualZh:true}},
  ingredientMeta:[{text:"黄鱼1条",englishName:"Yellow Croaker"}],
  nutrition:{materialText:"旧材料",items:[{kcal:12}]}};
const existing=session({defaultRecipeSet:2,recipes:[old,{id:"custom",title:"自定义",materials:["盐"],steps:["煮"]}]});
assert.equal(existing.run('migrateSteamedFishChinese(state.recipes[0])'),false);
existing.run("addNewDefaultRecipes()");
assert.equal(existing.run('state.recipes[0].id'),old.id);
assert.equal(existing.run('recipeDisplay(state.recipes[0],"materials",6)'),"热花生油");
assert.equal(existing.run('recipeDisplay(state.recipes[0],"steps",4)'),"倒掉盘中水，放葱姜丝，先淋豉油，再浇热油。");
assert.equal(existing.run('recipeDisplay(state.recipes[0],"title")'),"清蒸黄鱼/鲳鱼");
assert.equal(existing.run('state.recipes[0].nutrition.items[0].kcal'),12);
assert.equal(existing.run('state.recipes[1].title'),"自定义");
assert.equal(existing.run('state.recipes[0].previousSteamedFishChinese.materials[0]'),"黄鱼1条");
existing.run('uiLanguage="en"');
assert.equal(existing.run('recipeDisplay(state.recipes[0],"materials",6)'),"Hot peanut oil");
assert.equal(existing.run('recipeDisplay(state.recipes[0],"steps",3).includes("145°F")'),true);
const persisted=JSON.parse(existing.store.get("test"));
const reopened=session(persisted);
reopened.run("addNewDefaultRecipes()");
assert.equal(reopened.run('recipeDisplay(state.recipes[0],"materials",6)'),"热花生油");
assert.equal(reopened.store.get("test"),JSON.stringify(persisted),"重复打开不重复写入");
console.log("Fresh, mixed legacy, English preservation and reload checks passed.");
