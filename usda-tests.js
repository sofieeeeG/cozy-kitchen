"use strict";
// Run with USDA_TEST_URL=http://localhost:8767 to exercise a configured server.
const fs=require("node:fs"),vm=require("node:vm"),assert=require("node:assert/strict");
class Element{
  constructor(){this.value="";this.dataset={};this.children=[];this.listeners={};this.style={setProperty(){}};this.classList={add(){},remove(){}};}
  append(...x){this.children.push(...x);} replaceChildren(...x){this.children=x;}
  addEventListener(k,f){this.listeners[k]=f;} setAttribute(){} removeAttribute(){}
  showModal(){this.open=true;} close(){this.open=false;} reset(){} click(){} focus(){} setSelectionRange(){}
}
const ids=new Map(),stored=new Map(),box=new Element();
const document={documentElement:new Element(),getElementById(id){if(!ids.has(id))ids.set(id,new Element());return ids.get(id);},
  createElement(){return new Element();},createElementNS(){return new Element();},querySelector(){return box;},querySelectorAll(){return [];}};
const base=process.env.USDA_TEST_URL;
const fixture={fdcId:123,description:"Test food",foodNutrients:[{nutrient:{id:1008},amount:900},{nutrient:{id:1003},amount:2},{nutrient:{id:1005},amount:3},{nutrient:{id:1004},amount:95}]};
let lastQuery="";
const ctx=vm.createContext({document,localStorage:{getItem:k=>stored.get(k)||null,setItem:(k,v)=>stored.set(k,v)},navigator:{},
  location:{protocol:"http:"},window:{},console,Date,Math,Number,Set,Map,JSON,Error,AbortSignal,setTimeout,clearTimeout,
  confirm:()=>false,fetch:async(path,opts)=>{
    if(base)return fetch(base+"/"+path.replace(/^\.\//,""),opts);
    if(path.endsWith("search")){lastQuery=JSON.parse(opts.body).query;return {ok:true,json:async()=>({foods:[{fdcId:123,description:lastQuery,dataType:"Foundation"}]})};}
    return {ok:true,json:async()=>({...fixture,description:lastQuery})};
  }});
for(const f of ["content-translation.js","money.js","appearance.js","stage2.js","feedback.js","recipes.js","nutrition-tools.js","recipe-nutrition.js","wellness.js","language.js","app.js"])
  vm.runInContext(fs.readFileSync(f,"utf8"),ctx,{filename:f});
const run=s=>vm.runInContext(s,ctx);
(async()=>{
  assert.equal(run('translateUi("冰箱","en")'),"Fridge");
  assert.equal(run('translateUi("苹果 Coco","en")'),"苹果 Coco");
  assert.equal(run('uiDate("2026-12-30",true)'),"12-30");
  assert.equal(run('rewardEligible([],2000)'),false);
  assert.equal(run('rewardEligible(["早","中","晚"].map(type=>({type,total:{kcal:650}})),2000)'),true);
  assert.equal(run('rewardEligible(["早","中","晚"].map(type=>({type,total:{kcal:200}})),2000)'),false);
  assert.equal(run('rewardEligible(["早","中","晚"].map(type=>({type,total:{kcal:1000}})),2000)'),false);
  assert.equal(run('rewardEligible(["早","中","晚"].map(type=>({type,partial:true,total:{kcal:650}})),2000)'),false);
  run(`globalThis.manualTest={item:{manualFields:["protein"],source:"手动填写"},
    fields:Object.fromEntries(["kcal","protein","carbs","fat"].map(k=>[k,{value:k==="protein"?77:0}])),source:{}};
    applyUsdaFood(manualTest,{fdcId:1,description:"Test",foodNutrients:[
      {nutrient:{id:1008},amount:100},{nutrient:{id:1003},amount:5},{nutrient:{id:1004},amount:2}]});`);
  assert.equal(run('manualTest.fields.protein.value'),77);
  assert.equal(run('manualTest.fields.kcal.value'),100);
  run('applyUsdaFood(manualTest,{fdcId:1,description:"Test",foodNutrients:[{nutrient:{id:1003},amount:5}]},true)');
  assert.equal(run('manualTest.fields.protein.value'),5);
  assert.equal(run('manualTest.fields.kcal.value'),100);
  for(const q of ["lard","sesame oil","pork","ground pork","all-purpose flour"]){
    ctx.testQuery=q;
    run(`globalThis.testRecipe={id:"usda-test",title:"Test",materials:[testQuery+" 10g"],steps:["Test"]};
      state.recipes=[testRecipe];nutrientRecipe=testRecipe;
      globalThis.testEntry={item:{...estimateIngredient(testQuery+" 10g"),englishName:testQuery},
        english:{value:testQuery},fields:Object.fromEntries(["grams","kcal","protein","carbs","fat"].map(k=>[k,{value:k==="grams"?10:0}])),
        source:{},choices:new (Object.getPrototypeOf($("x")).constructor)()};`);
    await run("queryFdcRow(testEntry)");
    const entry=run("testEntry");
    const select=entry.choices.children[0];assert.ok(select&&typeof select.onchange==="function",q+" search candidates");
    select.value="0";await select.onchange();
    assert.ok(entry.item.source.startsWith("USDA FDC"),q+" details");
    run(`nutrientRows=[{...testEntry,group:{value:"other"}}];$("nutrient-servings").value="1";
      $("nutrient-form").onsubmit({preventDefault(){}});`);
    const saved=run("state.recipes[0].nutrition.items[0]");
    assert.equal(saved.grams,10);
    assert.ok(saved.kcal>0,q+" calories");
    const total=run("nutritionTotals(state.recipes[0].nutrition.items).total.kcal");
    assert.ok(Math.abs(total-saved.kcal/10)<1e-8,q+" weight conversion");
    assert.ok(stored.has("little-fridge-v1"),q+" saved");
    console.log(q,base?"live":"fixture","kcal/100g",saved.kcal,"kcal/10g",total.toFixed(1));
  }
  console.log("USDA search, detail, conversion and save tests passed.");
})().catch(e=>{console.error(e);process.exitCode=1;});
