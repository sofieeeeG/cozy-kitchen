"use strict";
const fs=require("node:fs"),vm=require("node:vm"),assert=require("node:assert/strict");
const ctx=vm.createContext({state:{recipes:[{id:"saved-chicken",title:"我的鸡胸肉",materials:[],steps:[]}]},
  KEY:"test",localStorage:{getItem:()=>null,setItem(){}},console});
for(const file of ["content-translation.js","language.js","recipes.js","money.js"])
  vm.runInContext(fs.readFileSync(file,"utf8"),ctx,{filename:file});
const run=s=>vm.runInContext(s,ctx);
assert.equal(run('localContentTranslation("火锅牛肉卷","en")'),"Hot Pot Beef Slices");
assert.equal(run('localContentTranslation("苹果","en")'),"Apple");
assert.equal(run('localContentTranslation("猪油","en")'),"Lard");
assert.equal(run('localContentTranslation("半个苹果","en")'),"Half an Apple");
assert.equal(run('localContentTranslation("盐适量","en")'),"Salt (To taste)");
assert.equal(run('localContentTranslation("Apple","zh")'),"苹果");
assert.equal(run('localContentTranslation("自家秘制酱","en")'),"");
assert.equal(run('contentDisplay("自家秘制酱",null,"en")'),"自家秘制酱");
run('globalThis.entry=contentEntry("苹果");setContentManual(entry,"en","Green Apple");entry=contentEntry("苹果",entry)');
assert.equal(run("entry.en"),"Green Apple");
run('entry=contentEntry("红苹果",entry)');
assert.equal(run("entry.en"),"Green Apple");
assert.equal(run("entry.needsReview"),true);
assert.equal(run('contentDisplay("红苹果",entry,"zh")'),"红苹果");
run('addNewDefaultRecipes()');
assert.equal(run("state.recipes.length"),2);
assert.equal(run("state.recipes[0].title"),"我的鸡胸肉");
run('state.recipes=state.recipes.filter(r=>r.id!=="builtin-yellow-croaker");addNewDefaultRecipes()');
assert.equal(run("state.recipes.length"),1);
assert.equal(run('translateUi("今日摄入热量 500 kcal / 每日热量目标 2000 kcal","en")'),"Calories consumed today: 500 kcal / Daily calorie goal: 2000 kcal");
assert.equal(run('translateUi("整道菜约 120 kcal · 蛋白质 5g · 碳水 8g · 脂肪 3g · 每份 60 kcal","en")'),
  "Whole dish: approx. 120 kcal · Protein 5g · Carbohydrates 8g · Fat 3g · Per serving: 60 kcal");
assert.equal(run('translateUi("预计份数 2 · 每份约 60 kcal，蛋白质 2.5g，碳水 4g，脂肪 1.5g","en")'),
  "Estimated servings: 2 · Per serving: approx. 60 kcal, Protein 2.5g, Carbohydrates 4g, Fat 1.5g");
assert.equal(run('translateUi("本地近似值 · 常见份量估算 · 置信度 中","en")'),
  "Local estimate · Estimated typical portion · Medium confidence");
run('uiLanguage="en";globalThis.food={name:"火锅牛肉卷",price:88,date:"2026-11-01",quantity:2,contentTranslation:contentEntry("火锅牛肉卷"),expenseEdit:{name:"火锅牛肉卷",price:89,date:"2026-11-02"}}');
assert.equal(run('expenseDisplayName(food,food.expenseEdit,"food")'),"Hot Pot Beef Slices");
run('setContentManual(food.contentTranslation,"en","My Beef Slices")');
assert.equal(run('expenseDisplayName(food,food.expenseEdit,"food")'),"My Beef Slices");
run('globalThis.historyFood=JSON.parse(JSON.stringify(food));historyFood.expenseTranslation={...expenseNameEntry(historyFood,historyFood.expenseEdit,"history")};setContentManual(historyFood.expenseTranslation,"en","Lutein");');
assert.equal(run('expenseDisplayName(historyFood,historyFood.expenseEdit,"history")'),"Lutein");
assert.equal(run('historyFood.expenseEdit.price'),89);
assert.equal(run('historyFood.expenseEdit.date'),"2026-11-02");
assert.equal(run('historyFood.quantity'),2);
assert.equal(run('historyFood.name'),"火锅牛肉卷");
assert.equal(run('contentEntry("火锅牛肉卷",historyFood.expenseTranslation).en'),"Lutein");
run('uiLanguage="zh-CN"');
assert.equal(run('expenseDisplayName(historyFood,historyFood.expenseEdit,"history")'),"火锅牛肉卷");
const fields={"expense-english":{value:"Lutein"},"expense-english-dialog":{close(){}}};
ctx.$=id=>fields[id];ctx.save=()=>{};
run('globalThis.removed={name:"叶黄素",price:12,date:"2026-11-01",quantity:3};expenseEnglishTarget={source:removed,kind:"history"};saveExpenseEnglish()');
assert.equal(run('removed.expenseTranslation.en'),"Lutein");
assert.equal(run('removed.expenseTranslation.manualEn'),true);
assert.equal(run('removed.price + ":" + removed.date + ":" + removed.quantity'),"12:2026-11-01:3");
Object.assign(fields,{"recipe-title":{value:"清蒸黄鱼"},"recipe-intro":{value:"清淡鲜香，趁热食用。"},
  "recipe-materials":{value:"盐少许\n酱油适量"},"recipe-steps":{value:"趁热上桌。"},"recipe-notes":{value:""}});
run('syncRecipeTranslations();setContentManual(recipeTranslationDraft.materials[0],"en","A pinch of salt");setContentManual(recipeTranslationDraft.steps[0],"en","Serve immediately.");syncRecipeTranslations()');
assert.equal(run('recipeTranslationDraft.title.en'),"Steamed Yellow Croaker");
assert.equal(run('recipeTranslationDraft.intro.en'),"A light, savory dish. Serve hot.");
assert.equal(run('recipeTranslationDraft.materials[0].en'),"A pinch of salt");
assert.equal(run('recipeTranslationDraft.steps[0].en'),"Serve immediately.");
assert.equal(run('localContentTranslation("叶黄素","en")'),"Lutein");
console.log("Local translations, manual preservation, defaults and migration checks passed.");
