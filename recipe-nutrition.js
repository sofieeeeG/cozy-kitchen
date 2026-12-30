"use strict";
// 每 100 克的离线近似值，适用于常见原料。数据库和手动值会单独标记。
const nutrientLibrary={
  "鸡胸肉":[120,22.5,0,2.6,"chicken breast raw",200],
  "鸡肉":[120,22.5,0,2.6,"chicken breast raw",200],
  "牛肉":[250,19,0,19,"beef raw",200],"牛肋条":[260,17,0,21,"beef short ribs raw",200],
  "猪肉":[242,17,0,18,"pork raw",200],"鸡蛋":[143,12.6,0.7,9.5,"egg whole raw",50],
  "苹果":[52,0.3,13.8,0.2,"apple raw",182],"大葱":[32,1.8,7.3,0.2,"scallions raw",15],
  "玉米":[86,3.3,19,1.4,"corn sweet raw",90],"白萝卜":[18,0.6,4.1,0.1,"daikon raw",200],
  "番茄":[18,0.9,3.9,0.2,"tomato raw",120],"白菜":[16,1.2,3.2,0.2,"chinese cabbage raw",200],
  "土豆":[77,2,17,0.1,"potato raw",170],"红薯":[86,1.6,20,0.1,"sweet potato raw",180],
  "姜":[80,1.8,18,0.8,"ginger raw",5],"大蒜":[149,6.4,33,0.5,"garlic raw",3],
  "盐":[0,0,0,0,"salt",1],"酱油":[53,5.6,4.9,0.1,"soy sauce",15],
  "料酒":[75,0,3,0,"cooking wine",15],"油":[884,0,0,100,"vegetable oil",10],
  "食用油":[884,0,0,100,"vegetable oil",10],"糖":[400,0,100,0,"sugar",5],
  "大米":[365,7,80,0.7,"rice white raw",100],"米饭":[130,2.7,28,0.3,"rice cooked",150],
  "面粉":[364,10.3,76.3,1,"all purpose flour",100],
  "牛奶":[61,3.2,4.8,3.3,"whole milk",200],"豆腐":[76,8,1.9,4.8,"tofu",100],
  "小苏打":[0,0,0,0,"baking soda",2],"洋葱粉":[341,10,79,1,"onion powder",2],
  "大蒜粉":[331,17,73,1,"garlic powder",2],"白胡椒粉":[296,10,69,2,"white pepper",1],
  "味精":[0,0,0,0,"monosodium glutamate",2],"玉米淀粉":[381,0.3,91,0.1,"cornstarch",10],
  "水":[0,0,0,0,"water",250],"清水":[0,0,0,0,"water",250],
  "胡萝卜":[41,0.9,9.6,0.2,"carrot raw",100],"菠菜":[23,2.9,3.6,0.4,"spinach raw",100],
  "黄瓜":[15,0.7,3.6,0.1,"cucumber raw",200],"香蕉":[89,1.1,22.8,0.3,"banana raw",118],
  "橘子":[47,0.9,12,0.3,"mandarin raw",80],"鸡翅":[203,18,0,14,"chicken wing raw",80]
};
const veggieNames=new Set(["大葱","白萝卜","番茄","白菜","土豆","红薯","姜","大蒜","胡萝卜","菠菜","黄瓜"]);
const fruitNames=new Set(["苹果","香蕉","橘子"]);
const nutrientAliases={"西红柿":"番茄","葱":"大葱","牛里脊":"牛肉","玉米棒":"玉米","清水":"水","apple":"苹果","beef":"牛肉","chicken":"鸡肉","salt":"盐","tomato":"番茄"};
function nutrientName(name){const n=(name||"").trim();return Object.hasOwn(nutrientAliases,n.toLowerCase())?nutrientAliases[n.toLowerCase()]:n;}
function ingredientGroup(name){
  return categoryFor(name);
}
function estimateIngredient(text){
  let s=text.trim(),name=s,amount=null,unit="";
  const prefix=s.match(/^(半|一|两|几|适量|少许)(个|根|片|段|勺|把|块)?(.+)$/);
  const suffix=s.match(/^(.+?)(半|一|两|几)(个|根|片|段|勺|把|块)$/);
  const parsed=parseMaterial(s);
  if(prefix){name=prefix[3];amount=prefix[1]==="半"?.5:prefix[1]==="一"?1:null;unit=prefix[2]||"";}
  else if(suffix){name=suffix[1];amount=suffix[2]==="半"?.5:suffix[2]==="一"?1:null;unit=suffix[3];}
  else if(parsed.amount!==null){name=parsed.name;amount=parsed.amount;unit=parsed.unit;}
  else if(/(?:适量|少许)$/.test(s)){name=s.replace(/(?:适量|少许)$/,"");unit="适量";}
  name=nutrientName(name);
  const lib=Object.hasOwn(nutrientLibrary,name)?nutrientLibrary[name]:null,grams=materialGrams({amount,unit});
  let weight=grams,confidence="高",weightSource="明确重量";
  if(weight===null){
    confidence="低";weightSource="常见份量估算";
    const base=lib?.[5]||null;
    if(amount!==null&&["个","根","块","段"].includes(unit)&&base!==null){weight=amount*base;confidence="中";}
    else if(unit==="毫升"||unit.toLowerCase()==="ml"){weight=amount;confidence="低";weightSource="按 1 克/毫升粗估";}
    else if(base!==null)weight=unit==="适量"?(name==="盐"?2:name.includes("油")||name==="酱油"?10:veggieNames.has(name)||fruitNames.has(name)?100:base>=100?100:5):Math.min(base,10);
  }
  return {name,grams:weight,kcal:lib?.[0]??0,protein:lib?.[1]??0,carbs:lib?.[2]??0,fat:lib?.[3]??0,
    confidence,weightSource,source:lib?"本地近似值":"暂按0计算，尚未匹配数据",unmatched:!lib,
    unverifiedFields:lib?[]:["kcal","protein","carbs","fat"],category:ingredientGroup(name),original:text};
}
function recipeEstimatedItems(r){
  return r.materials.map((text,i)=>{
    const item=estimateIngredient(text),meta=r.ingredientMeta?.find((m,j)=>j===i&&m.text===text)||r.ingredientMeta?.find(m=>m.text===text);
    return {...item,englishName:meta?.englishName||"",category:meta?.category||item.category};
  });
}
function nutritionTotals(items){
  const total={kcal:0,protein:0,carbs:0,fat:0,vegetables:0,fruit:0};let complete=items.length>0,unmatched=false,categoryIncomplete=false;
  for(const i of items){
    if(i.unmatched)unmatched=true;
    const category=categoryFor(i.name,i.category);
    if(category==="unknown")categoryIncomplete=true;
    if(Number.isFinite(i.grams)&&i.grams>=0){
      if(category==="vegetable")total.vegetables+=i.grams;
      if(category==="fruit")total.fruit+=i.grams;
    }
    if(!Number.isFinite(i.grams)||i.grams<0){if(!i.unmatched)complete=false;continue;}
    for(const key of ["kcal","protein","carbs","fat"]){
      if(i.unmatched&&(!Array.isArray(i.unverifiedFields)||i.unverifiedFields.includes(key)))continue;
      if(!Number.isFinite(i[key])||i[key]<0){complete=false;continue;}
      total[key]+=i.grams*i[key]/100;
    }
  }
  return {total,complete,unmatched,categoryIncomplete};
}
function nutritionCurrent(r){return !!r.nutrition&&r.nutrition.materialText===r.materials.join("\n");}
function formatNutrient(n){return Number.isFinite(n)?String(Math.round(n*10)/10):"待填写";}
let nutrientRecipe=null,nutrientRows=[],aiNutritionUrl="";
function nutrientDisplayName(item,recipe,typedName){
  if(uiLanguage!=="en")return item.original||item.name;
  const index=recipe?.materials?.findIndex(s=>s===item.original)??-1;
  const translation=index>=0?recipe.contentTranslations?.materials?.[index]:null;
  const meta=recipe?.ingredientMeta?.find(m=>m.text===item.original);
  const manual=translation?.manualEn&&translation.en?.trim();
  return manual||typedName?.trim()||meta?.englishName?.trim()||item.englishName?.trim()||
    localContentTranslation(item.name,"en")||item.original||item.name;
}
function refreshNutrientDisplayNames(){
  for(const entry of nutrientRows){
    if(entry.nameLabel)entry.nameLabel.textContent=nutrientDisplayName(entry.item,nutrientRecipe,entry.typedName);
  }
}
function appendRecipeNutrition(note,r){
  const panel=el("section","recipe-nutrition"),current=nutritionCurrent(r);
  panel.append(el("h3","","营养估算"));
  if(current){
    const result=nutritionTotals(r.nutrition.items),t=result.total,s=r.nutrition.servings;
    panel.append(el("p","","整道菜约 "+formatNutrient(t.kcal)+" kcal"+(result.complete?"":"（数据不完整）")));
    if(result.unmatched||result.categoryIncomplete)panel.append(el("p","money-note","部分食材尚未匹配或分类，合计可能偏低。"));
    panel.append(el("p","money-note","预计份数 "+(s||"未填写")+" · "+(s&&result.complete?
      "每份约 "+formatNutrient(t.kcal/s)+" kcal，蛋白质 "+formatNutrient(t.protein/s)+"g，碳水 "+formatNutrient(t.carbs/s)+"g，脂肪 "+formatNutrient(t.fat/s)+"g":"填写份数和完整数据后显示每份营养。")));
  }else panel.append(el("p","money-note",r.nutrition?"材料已修改，请重新估算。":"尚未估算营养。"));
  const b=el("button","mini",current?"查看 / 修改营养":"估算营养");b.type="button";b.onclick=()=>openNutrient(r.id);panel.append(b);note.append(panel);
}
function openNutrient(id){
  nutrientRecipe=recipesList().find(r=>r.id===id);if(!nutrientRecipe)return;
  const old=nutritionCurrent(nutrientRecipe)?nutrientRecipe.nutrition:null;
  const items=old?old.items.map(i=>({...i})):recipeEstimatedItems(nutrientRecipe);
  $("nutrient-servings").value=old?.servings||privateData.preferences.defaultServings||"";
  $("servings-default").checked=false;$("nutrient-message").textContent="本地估算，重量及营养值可编辑。";
  drawNutrientRows(items);$("nutrient-dialog").showModal();
}
function drawNutrientRows(items){
  nutrientRows=[];const root=$("nutrient-items");root.replaceChildren();
  for(const item of items){
    const row=el("div","meal-item"),fields={};
    const nameLabel=userEl("strong","",nutrientDisplayName(item,nutrientRecipe));row.append(nameLabel);
    for(const [key,label] of [["grams","估计重量 g"],["kcal","每100g 千卡"],["protein","每100g 蛋白质 g"],["carbs","每100g 碳水 g"],["fat","每100g 脂肪 g"]]){
      const l=el("label","",label),input=el("input");input.type="number";input.min="0";input.step="any";input.value=item[key]??"";l.append(input);row.append(l);fields[key]=input;
    }
    const source=el("small","money-note",item.source+" · "+item.weightSource+" · 置信度 "+item.confidence);
    row.append(source);
    const groupLabel=el("label","","营养分类"),group=el("select");fillCategorySelect(group,categoryFor(item.name,item.category||(!lookupFoodName(item.name)&&["fruit","vegetable"].includes(item.group)?item.group:undefined)));
    groupLabel.append(group);row.append(groupLabel);
    const englishLabel=el("label","","英文检索名称（可选）"),english=el("input");english.value=item.englishName||"";english.placeholder=englishFor(item.name);englishLabel.append(english);row.append(englishLabel);
    const query=el("button","mini","查此项 USDA");query.type="button";query.onclick=()=>queryFdcRow(nutrientRows.find(x=>x.row===row));row.append(query);
    const choices=el("div","fdc-choices");row.append(choices);
    const entry={row,fields,group,english,nameLabel,item:{...item},source,choices};nutrientRows.push(entry);
    english.addEventListener("input",()=>{entry.typedName=english.value;refreshNutrientDisplayNames();});
    row.addEventListener("input",e=>{
      const changed=Object.entries(fields).find(([k,f])=>k!=="grams"&&f===e.target);
      if(changed){
        entry.item.manualFields=[...new Set([...(entry.item.manualFields||[]),changed[0]])];
        entry.item.unverifiedFields=(entry.item.unverifiedFields||[]).filter(k=>k!==changed[0]);
        entry.item.unmatched=entry.item.unverifiedFields.length>0;
        entry.item.source=entry.item.unmatched?"部分手动填写，其余暂按0":"手动填写";
        source.textContent=entry.item.source+" · "+entry.item.weightSource;
      }
      updateNutrientTotal();
    });
    root.append(row);
  }
  updateNutrientTotal();
}
function readNutrientRows(){
  return nutrientRows.map(({item,fields,group,english})=>({...item,category:group.value,englishName:english.value.trim(),...Object.fromEntries(Object.entries(fields).map(([k,v])=>[k,numberField(v)]))}));
}
function updateNutrientTotal(){
  const {total,complete,unmatched,categoryIncomplete}=nutritionTotals(readNutrientRows()),s=Number($("nutrient-servings").value);
  $("nutrient-total").textContent=(complete?"整道菜约 "+formatNutrient(total.kcal)+" kcal · 蛋白质 "+formatNutrient(total.protein)+"g · 碳水 "+formatNutrient(total.carbs)+"g · 脂肪 "+formatNutrient(total.fat)+"g"+(s>0?" · 每份 "+formatNutrient(total.kcal/s)+" kcal":""):"数据不完整，请检查已填写的数值。")+(unmatched?" · 部分食材暂按0计算，尚未匹配数据。":"")+(categoryIncomplete?" · 部分食材未分类。":"");
}
async function usdaApi(path,options={}){
  if(location.protocol==="file:")throw Error("请使用本地服务打开网页，纯文件模式无法查询 USDA。");
  let response;
  try{response=await fetch("./api/usda/"+path,{...options,signal:AbortSignal.timeout(25000)});}catch{throw Error("请求失败，请检查本地服务和网络。");}
  let data;try{data=await response.json();}catch{throw Error("未找到 USDA 服务，请使用本地服务或部署同源接口。");}
  if(!response.ok){
    if(data.error==="key_missing")throw Error("缺少 USDA API Key，请在服务端设置 USDA_API_KEY 后重启服务。");
    if(data.error==="upstream_http"){
      if(data.status===429)throw Error("USDA 请求次数已达上限，请稍后重试。");
      if(data.status===401||data.status===403)throw Error("USDA 拒绝请求，请检查服务端 API Key。");
      throw Error("USDA 返回错误 HTTP "+data.status+"，请检查服务端配置。");
    }
    if(data.error==="upstream_request")throw Error("服务端无法连接 USDA，请检查网络后重试。");
    throw Error("USDA 请求失败："+(data.error||response.status));
  }
  return data;
}
async function checkUsdaService(){
  $("usda-server-status").textContent="正在检查 USDA 服务……";
  try{
    const data=await usdaApi("status");
    $("usda-server-status").textContent=data.configured?"USDA 服务已配置，查询时将连接数据库。":"未配置 USDA_API_KEY，请在服务端配置后重启。";
    return !!data.configured;
  }catch(e){$("usda-server-status").textContent=e.message;return false;}
}
function usdaNutrients(food){
  const result={},missing=[],rows=food.foodNutrients||[];
  const ids={kcal:[1008,2048,2047],protein:[1003],carbs:[1005],fat:[1004]};
  for(const [key,choices] of Object.entries(ids)){
    let value=null;
    for(const id of choices){
      const n=rows.find(r=>(r.nutrient?.id??r.nutrientId??r.id)===id);
      const v=n?.amount??n?.value;
      if(Number.isFinite(v)&&v>=0){value=v;break;}
    }
    result[key]=value??0;if(value===null)missing.push(key);
  }
  return {values:result,missing};
}
function applyUsdaFood(entry,food,overwrite=false){
  const {values,missing}=usdaNutrients(food);
  const manual=new Set(entry.item.manualFields||((entry.item.source||"").includes("手动")?["kcal","protein","carbs","fat"]:[]));
  for(const key of Object.keys(values)){
    if(manual.has(key)&&!overwrite)continue;
    if(missing.includes(key))continue;
    entry.fields[key].value=values[key];if(overwrite)manual.delete(key);
  }
  entry.item.manualFields=[...manual];
  entry.item.unverifiedFields=missing.filter(k=>!manual.has(k)&&!(Number(entry.fields[k].value)>0));
  entry.item.unmatched=entry.item.unverifiedFields.length>0;
  entry.item.source="USDA FDC "+food.fdcId+" · "+food.description+(manual.size?" · 保留手动值":"")+(entry.item.unmatched?" · 缺项暂按0":"");
  entry.source.textContent=entry.item.source+" · "+entry.item.weightSource;updateNutrientTotal();
}
async function queryFdcRow(entry){
  if(!entry)return;
  const query=entry.english.value.trim()||englishFor(entry.item.name)||nutrientLibrary[entry.item.name]?.[4]||entry.item.name;
  entry.choices.textContent="正在搜索 USDA · "+query;
  try{
    const data=await usdaApi("search",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({query})});
    if(!Array.isArray(data.foods)||!data.foods.length){entry.choices.textContent="没有搜索结果，请修改英文检索名称。";return;}
    entry.choices.replaceChildren();const select=el("select");
    const blank=el("option","","选择匹配的数据库条目");blank.value="";select.append(blank);
    for(const [index,f] of data.foods.entries()){
      const o=el("option","",f.description+" · "+f.dataType+" · FDC "+f.fdcId);o.value=String(index);select.append(o);
    }
    entry.choices.append(select);
    select.onchange=async()=>{
      if(select.value==="")return;
      const id=data.foods[Number(select.value)].fdcId;
      const message=el("p","money-note","正在获取完整营养详情……");entry.choices.append(message);
      try{
        const food=await usdaApi("food/"+id);
        const {missing}=usdaNutrients(food);
        if(missing.length===4){message.textContent="详情缺少营养数据，已保留原值。";return;}
        const hasManual=(entry.item.manualFields||[]).length>0||(entry.item.source||"").includes("手动");
        const overwrite=hasManual?uiConfirm("此食材有手动填写的营养值。是否覆盖这些值？取消将保留手动值。"):false;
        applyUsdaFood(entry,food,overwrite);
          message.textContent=missing.length?"已更新可用数据，缺项保留原值，请核对。":"已获取营养详情，请检查重量。";
      }catch(e){message.textContent=e.message+" 原值已保留。";}
    };
  }catch(e){entry.choices.textContent=e.message+" 原值已保留。";}
}
async function requestAiNutrition(){
  if(!aiNutritionUrl){$("nutrient-message").textContent="尚未配置 AI 接口。可在设置中查看配置说明，当前使用本地规则。";return;}
  $("nutrient-message").textContent="正在向已配置的 AI 接口发送食材和份量……";
  try{
    const response=await fetch(aiNutritionUrl,{method:"POST",headers:{"Content-Type":"application/json"},
      body:JSON.stringify({materials:nutrientRecipe.materials}),signal:AbortSignal.timeout(15000)});
    if(!response.ok)throw Error();
    const data=await response.json();
    if(!Array.isArray(data.items)||data.items.length!==nutrientRows.length)throw Error();
    const updated=readNutrientRows().map((r,i)=>{
      const a=data.items[i];if(!a||!["grams","kcal","protein","carbs","fat"].every(k=>Number.isFinite(a[k])&&a[k]>=0))throw Error();
      return {...r,...Object.fromEntries(["grams","kcal","protein","carbs","fat"].map(k=>[k,a[k]])),unmatched:false,unverifiedFields:[],source:"AI 估算",weightSource:"AI 估算",confidence:"低"};
    });
    drawNutrientRows(updated);$("nutrient-message").textContent="AI 返回的是估算值，请逐项检查。";
  }catch{$("nutrient-message").textContent="AI 接口调用失败或格式不符，现有数据未改变。";}
}
function setupRecipeNutrition(){
  $("nutrient-cancel").onclick=()=>$("nutrient-dialog").close();
  $("nutrient-local").onclick=()=>{if(nutrientRecipe){drawNutrientRows(recipeEstimatedItems(nutrientRecipe));$("nutrient-message").textContent="已重新使用本地规则估算。";}};
  $("nutrient-usda").onclick=async()=>{$("nutrient-message").textContent="正在搜索各项食材，请选择匹配条目。";for(const row of nutrientRows)await queryFdcRow(row);$("nutrient-message").textContent="搜索已结束，请查看每项结果或错误提示。";};
  $("nutrient-ai").onclick=requestAiNutrition;$("nutrient-servings").oninput=updateNutrientTotal;
  $("nutrient-form").onsubmit=e=>{
    e.preventDefault();if(!nutrientRecipe)return;
    const items=readNutrientRows(),servings=numberField($("nutrient-servings"));
    if(!nutritionTotals(items).complete||(servings!==null&&servings<=0)){$("nutrient-message").textContent="请补齐每项重量和营养数据，份数须大于零。";return;}
    const list=recipesList().map(r=>r.id===nutrientRecipe.id?{...r,nutrition:{items,servings,materialText:r.materials.join("\n")}}:r);
    const updated=list.find(r=>r.id===nutrientRecipe.id);
    updated.ingredientMeta=items.map((i,j)=>({...updated.ingredientMeta?.find(m=>m.text===updated.materials[j]),
      text:updated.materials[j],englishName:i.englishName||"",category:i.category||categoryFor(i.name)}));
    state.recipes=list;
    if($("servings-default").checked&&servings)privateData.preferences.defaultServings=servings;
    $("nutrient-dialog").close();savePrivate();save();renderRecipes();
  };
}
