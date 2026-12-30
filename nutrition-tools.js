"use strict";
// 营养分类只用于饮食统计，与冰箱的存放类型无关。
const nutritionCategories={
  fruit:"水果",vegetable:"蔬菜",protein:"蛋白质",starch:"谷物及淀粉类",
  dairy:"乳制品",fat:"油脂",seasoning:"调味料",other:"其他",unknown:"未分类"
};
const foodNameDictionary=[
  ["fruit","苹果","Apple","苹果|apple"],["fruit","香蕉","Banana","香蕉|banana"],["fruit","橘子","Mandarin orange","橘子|橙子|橙|orange|mandarin"],
  ["fruit","梨","Pear","梨|pear"],["fruit","葡萄","Grapes","葡萄|grapes"],["fruit","草莓","Strawberries","草莓|strawberry|strawberries"],
  ["vegetable","番茄","Tomato","番茄|西红柿|tomato"],["vegetable","白菜","Chinese cabbage","白菜|大白菜|chinese cabbage|cabbage"],
  ["vegetable","菠菜","Spinach","菠菜|spinach"],["vegetable","胡萝卜","Carrot","胡萝卜|carrot"],
  ["vegetable","黄瓜","Cucumber","黄瓜|cucumber"],["vegetable","白萝卜","Daikon","白萝卜|萝卜|daikon"],
  ["vegetable","大葱","Scallions","大葱|葱|scallions"],["vegetable","西兰花","Broccoli","西兰花|broccoli"],
  ["starch","大米","White rice","大米|米|生米|rice|white rice"],["starch","米饭","Cooked rice","米饭|剩米饭|cooked rice"],
  ["starch","面粉","All-purpose flour","面粉|小麦粉|中筋面粉|flour|all-purpose flour"],
  ["starch","土豆","Potato","土豆|马铃薯|potato"],["starch","红薯","Sweet potato","红薯|地瓜|sweet potato"],
  ["starch","玉米","Corn","玉米|corn"],["starch","面条","Noodles","面条|noodles"],["starch","玉米淀粉","Cornstarch","玉米淀粉|cornstarch"],
  ["protein","猪肉","Pork","猪肉|pork"],["protein","牛肉","Beef","牛肉|牛肋条|beef"],
  ["protein","鸡胸肉","Chicken breast","鸡胸肉|chicken breast"],["protein","鸡肉","Chicken","鸡肉|chicken"],
  ["protein","鸡蛋","Egg","鸡蛋|蛋|egg"],["protein","豆腐","Tofu","豆腐|tofu"],["protein","鱼","Fish","鱼|fish"],["protein","虾","Shrimp","虾|shrimp"],
  ["dairy","牛奶","Whole milk","牛奶|milk|whole milk"],["dairy","酸奶","Yogurt","酸奶|yogurt"],["dairy","奶酪","Cheese","奶酪|cheese"],
  ["fat","食用油","Vegetable oil","食用油|油|植物油|vegetable oil"],["fat","黄油","Butter","黄油|butter"],
  ["seasoning","盐","Salt","盐|食盐|salt"],["seasoning","酱油","Soy sauce","酱油|生抽|老抽|soy sauce"],
  ["seasoning","糖","Sugar","糖|白糖|sugar"],["seasoning","姜","Ginger","姜|生姜|ginger"],
  ["seasoning","大蒜","Garlic","大蒜|蒜|garlic"],["seasoning","料酒","Cooking wine","料酒|cooking wine"],
  ["seasoning","洋葱粉","Onion powder","洋葱粉|onion powder"],["seasoning","大蒜粉","Garlic powder","大蒜粉|garlic powder"],
  ["seasoning","白胡椒粉","White pepper","白胡椒粉|white pepper"],["seasoning","奥尔良腌料","Cajun seasoning","奥尔良腌料"],
  ["other","小苏打","Baking soda","小苏打|baking soda"],["seasoning","味精","Monosodium glutamate","味精"]
];
function lookupFoodName(name){
  const n=(name||"").trim().toLowerCase();
  const find=key=>foodNameDictionary.find(row=>row[3].split("|").includes(key)||row[2].toLowerCase()===key);
  return find(n)||find(estimateIngredientName(n).toLowerCase())||null;
}
function categoryFor(name,explicit){
  return Object.hasOwn(nutritionCategories,explicit)&&explicit!=="unknown"?explicit:lookupFoodName(name)?.[0]||"unknown";
}
function englishFor(name,explicit=""){return explicit.trim()||lookupFoodName(name)?.[2]||"";}
function storedFoodForName(name){return state.foods.find(f=>normalizeIngredient(f.name)===normalizeIngredient(name));}
function categoryForRecordedName(name){return categoryFor(name,storedFoodForName(name)?.nutritionCategory);}
function englishForRecordedName(name){return storedFoodForName(name)?.englishName||"";}
function fillCategorySelect(select,value){
  select.replaceChildren();
  for(const [key,label] of Object.entries(nutritionCategories)){const o=el("option","",label);o.value=key;select.append(o);}
  select.value=value||"unknown";
}
function recipeMetaFor(r,text,index){
  const found=r?.ingredientMeta?.find((m,i)=>i===index&&m.text===text)||r?.ingredientMeta?.find(m=>m.text===text)||
    r?.ingredientMeta?.find(m=>normalizeIngredient(estimateIngredientName(m.text))===normalizeIngredient(estimateIngredientName(text)));
  const name=estimateIngredientName(text);
  return {text,englishName:found?.englishName||englishForRecordedName(name),category:found?.category||categoryForRecordedName(name),
    note:found?.note||"",noteTranslation:found?.noteTranslation||null};
}
function estimateIngredientName(text){
  let s=(text||"").trim();
  const prefix=s.match(/^(半|一|两|几)(个|根|片|段|勺|把|块)(.+)$/);
  if(prefix)return prefix[3];
  const suffix=s.match(/^(.+?)(半|一|两|几)(个|根|片|段|勺|把|块)$/);
  if(suffix)return suffix[1];
  return parseMaterial(s).name;
}
let recipeMetaRows=[],foodCategoryManual=false;
function drawRecipeMeta(r){
  const root=$("recipe-meta"),old=recipeMetaRows.map(x=>({text:x.text,englishName:x.english.value,category:x.category.value,note:x.note.value,noteTranslation:x.noteDraft}));
  const lines=$("recipe-materials").value.split(/\r?\n/).map(s=>s.trim()).filter(Boolean);
  root.replaceChildren();recipeMetaRows=[];
  for(const [index,text] of lines.entries()){
    const saved=old.find(m=>m.text===text)||old.find(m=>normalizeIngredient(estimateIngredientName(m.text))===normalizeIngredient(estimateIngredientName(text)))||recipeMetaFor(r,text,index);
    const row=el("div","meal-item"),label=el("label"),english=el("input");
    label.append(el("span","","英文检索名称 · "),userEl("span","",text));
    english.value=saved.englishName||"";english.placeholder=localContentTranslation(estimateIngredientName(text),"en")||"可留空";label.append(english);
    const l=el("label","","营养分类"),category=el("select");fillCategorySelect(category,saved.category);l.append(category);row.append(label,l);root.append(row);
    const noteLabel=el("label","","食材备注（可选）"),note=el("input");note.value=saved.note||"";noteLabel.append(note);
    const translationLabel=el("label","","备注英文翻译（可修改）"),translation=el("input");
    const item={text,english,category,note,noteDraft:contentEntry(note.value,saved.noteTranslation)};
    const showNoteTranslation=()=>{translation.value=item.noteDraft.en||"";};
    showNoteTranslation();
    note.oninput=()=>{item.noteDraft=contentEntry(note.value.trim(),item.noteDraft);showNoteTranslation();};
    translation.oninput=()=>setContentManual(item.noteDraft,"en",translation.value.trim());
    translationLabel.append(translation);row.append(noteLabel,translationLabel);
    recipeMetaRows.push(item);
  }
}
function readRecipeMeta(){return recipeMetaRows.map(x=>({text:x.text,englishName:x.english.value.trim(),category:x.category.value,
  note:x.note.value.trim(),noteTranslation:contentEntry(x.note.value.trim(),x.noteDraft)}));}
