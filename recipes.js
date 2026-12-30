"use strict";
// 直接提供的英文版本，与原中文材料和营养计算分开保存。
const steamedFishEnglish={
  title:"Steamed Yellow Croaker / Pomfret",
  materials:["Yellow croaker or pomfret","A pinch of salt","1 tbsp cooking wine","Julienned ginger",
    "Julienned scallions","1–2 tbsp seasoned soy sauce for steamed fish","Hot peanut oil"],
  steps:[
    "Thaw the fish in the refrigerator. Remove the scales by scraping from tail to head, then remove the gills. Cut along the backbone and butterfly the fish, keeping the belly connected.",
    "Remove the internal organs and the black membrane inside the belly. Scrape away the bloodline along the backbone. Be careful not to rupture the green gallbladder. The yellow roe and white swim bladder may be cleaned and kept. Trimming the fins is optional.",
    "Marinate with salt and cooking wine for 10 minutes. Discard any released liquid. There is no need to rinse the fish again.",
    "Bring the water to a boil before steaming. Steam a palm-sized fish for 7–8 minutes, or a fish about twice that size for 10–12 minutes. The fish is done when the thickest part is opaque and the flesh separates easily from the bone. The internal temperature should reach 145°F (63°C).",
    "Drain the liquid from the steaming plate. Top the fish with julienned scallions and ginger. Drizzle with seasoned soy sauce, then pour hot peanut oil over the aromatics."
  ]
};
const legacyFishRecipes=["黄鱼","鲳鱼"].map((fish,i)=>({
  id:i?"builtin-pomfret":"builtin-yellow-croaker",title:"清蒸"+fish,
  materials:[fish+"1条","姜丝适量","葱丝适量","盐少许","酱油适量"],
  steps:["洗净"+fish+"，去除内脏并擦干。","鱼身两面划几刀，撒盐，放上姜丝。",
    "水烧开后放入鱼，大火蒸至鱼肉熟透。","倒掉盘中多余的水，放上葱丝，淋上酱油。","趁热上桌。"],
  notes:"清淡鲜香，趁热食用。",font:"kai",color:null,presetEnglish:JSON.parse(JSON.stringify(steamedFishEnglish))
}));
const steamedFishChinese={
  title:"清蒸黄鱼/鲳鱼",
  materials:["鱼","盐少许","料酒1勺","姜丝","葱丝","蒸鱼豉油1–2勺","热花生油"],
  steps:[
    "冷藏解冻。刮鳞（尾向头），去鳃；沿背骨开背，腹部相连摊开。",
    "去内脏和腹内黑膜，刮净脊骨血线，别弄破绿色苦胆；黄色鱼卵和白色鱼鳔可洗净保留。鱼鳍可剪可不剪。",
    "腌10分钟，倒掉汁水，不用再洗。",
    "水开后放鱼：手掌大蒸7–8分钟，两个手掌大约10–12分钟，以最厚处不透明、易离骨为准。",
    "倒掉盘中水，放葱姜丝，先淋豉油，再浇热油。"
  ]
};
const fishRecipes=[{...legacyFishRecipes[0],...JSON.parse(JSON.stringify(steamedFishChinese)),notes:"",steamedFishChineseVersion:1}];
function upgradeSteamedFishChinese(r){
  if(r.steamedFishChineseVersion===1||r.hiddenFishDuplicate)return false;
  const primary=r.id==="builtin-yellow-croaker"&&["清蒸黄鱼","清蒸黄鱼/鲳鱼"].includes(r.title);
  const solePomfret=r.id==="builtin-pomfret"&&
    (r.title==="清蒸黄鱼/鲳鱼"||(r.title==="清蒸鲳鱼"&&!state.recipes?.some(x=>x.id==="builtin-yellow-croaker")));
  if(!primary&&!solePomfret)return false;
  const old=legacyFishRecipes.find(x=>x.id===r.id);
  // 保留与已知旧版及目标版本都不同的中文内容，便于恢复个人修改。
  if(["title","materials","steps"].some(k=>JSON.stringify(r[k])!==JSON.stringify(old?.[k])&&
    JSON.stringify(r[k])!==JSON.stringify(steamedFishChinese[k]))){
    r.previousSteamedFishChinese={title:r.title,materials:JSON.parse(JSON.stringify(r.materials||[])),
      steps:JSON.parse(JSON.stringify(r.steps||[]))};
  }
  Object.assign(r,JSON.parse(JSON.stringify(steamedFishChinese)),{steamedFishChineseVersion:1});
  if(r.notes===old?.notes)r.notes="";
  // 已保存的英文版本与营养数据保持原样。
  if(!r.presetEnglish)r.presetEnglish=JSON.parse(JSON.stringify(steamedFishEnglish));
  return true;
}
function hasManualRecipeTranslation(r){
  const entries=r.contentTranslations||{};
  return Object.values(entries).flat().some(e=>e&&(e.manualEn||e.manualZh))||
    (r.ingredientMeta||[]).some(m=>m.englishName||m.note||m.noteTranslation?.manualEn||m.noteTranslation?.manualZh);
}
function attachSteamedFishPreset(r){
  const original=legacyFishRecipes.find(f=>f.id===r.id);
  if(!original||r.presetEnglish||hasManualRecipeTranslation(r))return false;
  if(["title","materials","steps","notes"].some(k=>JSON.stringify(r[k])!==JSON.stringify(original[k]))||r.intro)return false;
  r.presetEnglish=JSON.parse(JSON.stringify(steamedFishEnglish));return true;
}
function migrateSteamedFishChinese(r){
  const old=legacyFishRecipes.find(f=>f.id===r.id);
  if(!old||hasManualRecipeTranslation(r)||
    ["title","materials","steps","notes"].some(k=>JSON.stringify(r[k])!==JSON.stringify(old[k]))||
    r.intro||(r.presetEnglish&&JSON.stringify(r.presetEnglish)!==JSON.stringify(steamedFishEnglish)))return false;
  if(r.id==="builtin-pomfret"){
    if(r.nutrition)return false; // 保留含有独立营养数据的旧菜谱入口。
    if(state.recipes?.some(f=>f.id==="builtin-yellow-croaker")){
      if(r.hiddenFishDuplicate)return false;
      r.hiddenFishDuplicate=true;return true;
    }
  }
  Object.assign(r,JSON.parse(JSON.stringify(steamedFishChinese)),{notes:"",presetEnglish:JSON.parse(JSON.stringify(steamedFishEnglish))});
  return true;
}
// 粗略的每 100 克千卡值，实际以包装营养表和实际用量为准。
const kcalTable={"鸡胸肉":120,"鸡肉":120,"猪肉":242,"牛肉":250,"鸡蛋":143,"大米":365,"米饭":130,"面粉":364,"玉米淀粉":381,"淀粉":381,"小苏打":0,"洋葱粉":341,"大蒜粉":331,"白胡椒粉":296,"味精":0,"盐":0,"清水":0,"水":0,"糖":400,"油":884,"食用油":884,"番茄":18,"白菜":16,"土豆":77,"红薯":86,"苹果":52,"橘子":47,"牛奶":61,"豆腐":76};
let recipeSelected=null,recipeEditing=null,recipeDeleting=null,mealPending=null;
let recipeTranslationDraft={};
function recipeContentEntry(r,field,index){
  const saved=index===undefined?r.contentTranslations?.[field]:r.contentTranslations?.[field]?.[index];
  if(saved||field!=="materials"||r.contentTranslations)return saved;
  const source=r.materials[index],meta=r.ingredientMeta?.find(m=>m.text===source);
  if(!meta?.englishName||!hasHan(source))return saved;
  const entry=contentEntry(source),name=estimateIngredientName(source),automatic=localContentTranslation(name,"en");
  entry.en=automatic&&entry.en.includes(automatic)?entry.en.replace(automatic,meta.englishName):meta.englishName+" · "+source.replace(name,"").trim();
  entry.manualEn=true;return entry;
}
function recipeDisplay(r,field,index){
  if(uiLanguage==="zh-CN"&&r.steamedFishChineseVersion===1&&Object.hasOwn(steamedFishChinese,field)){
    const value=r[field];return index===undefined?value:(value?.[index]||"");
  }
  if(uiLanguage==="en"&&r.presetEnglish&&Object.hasOwn(r.presetEnglish,field)){
    const value=r.presetEnglish[field];return index===undefined?value:(value[index]||"");
  }
  const source=index===undefined?r[field]:r[field][index];
  const entry=recipeContentEntry(r,field,index);
  return contentDisplay(source,entry);
}
function syncRecipeTranslations(){
  const old=recipeTranslationDraft;
  recipeTranslationDraft={
    title:contentEntry($("recipe-title").value.trim(),old.title),
    intro:contentEntry($("recipe-intro").value.trim(),old.intro),
    materials:alignContentEntries($("recipe-materials").value.split(/\r?\n/).map(s=>s.trim()).filter(Boolean),old.materials),
    steps:alignContentEntries(splitRecipeSteps($("recipe-steps").value),old.steps),
    notes:contentEntry($("recipe-notes").value.trim(),old.notes)
  };
}
function drawRecipeTranslations(){
  syncRecipeTranslations();const root=$("recipe-translations");root.replaceChildren();
  function row(entry,field,index){
    if(!entry.source)return;
    const target="en",label=el("label","translation-row");
    const names={title:"菜谱名称",intro:"菜谱介绍",materials:"食材名称与用量",steps:"步骤",notes:"其他说明"};
    label.append(el("small","",names[field]+(index===undefined?"":" "+(index+1))),userEl("span","",entry.source),el("small","","英文翻译"));
    const input=el("textarea");input.rows=2;input.value=entry[target]||"";
    input.placeholder="请手动填写翻译";input.oninput=()=>setContentManual(entry,target,input.value.trim());
    if(entry.needsReview)label.append(el("small","money-note","原文已变化，请检查手动翻译。"));
    label.append(input);root.append(label);
    if(!hasHan(entry.source)){
      const zhLabel=el("label","translation-row"),zh=el("textarea");zh.rows=2;zh.value=entry.zh||"";
      zh.oninput=()=>setContentManual(entry,"zh",zh.value.trim());
      zhLabel.append(el("small","","中文翻译"),zh);root.append(zhLabel);
    }
  }
  row(recipeTranslationDraft.title,"title");row(recipeTranslationDraft.intro,"intro");
  recipeTranslationDraft.materials.forEach((e,i)=>row(e,"materials",i));
  recipeTranslationDraft.steps.forEach((e,i)=>row(e,"steps",i));row(recipeTranslationDraft.notes,"notes");
}
function recipesList(){
  const list=Array.isArray(state.recipes)?state.recipes:fishRecipes,order=state.recipeOrder||[];
  return [...list].sort((a,b)=>(order.includes(a.id)?order.indexOf(a.id):order.length+list.indexOf(a))-
    (order.includes(b.id)?order.indexOf(b.id):order.length+list.indexOf(b)));
}
function visibleRecipes(){return recipesList().filter(r=>!r.hiddenFishDuplicate);}
function reorderRecipeTab(id,target,after=false){
  const ids=visibleRecipes().map(r=>r.id),from=ids.indexOf(id);
  if(from<0||id===target||!ids.includes(target))return;
  ids.splice(from,1);ids.splice(ids.indexOf(target)+(after?1:0),0,id);
  state.recipeOrder=ids;save();renderRecipes();
}
function addNewDefaultRecipes(){
  if(!Array.isArray(state.recipes))return;
  let changed=false;
  if(state.defaultRecipeSet!==2){
    for(const r of fishRecipes)if(!state.recipes.some(x=>x.id===r.id))state.recipes.push(r);
    state.defaultRecipeSet=2;changed=true;
  }
  for(const r of state.recipes){
    if(upgradeSteamedFishChinese(r))changed=true;
    else if(migrateSteamedFishChinese(r))changed=true;
    else if(attachSteamedFishPreset(r))changed=true;
  }
  if(!changed)return;
  try{localStorage.setItem(KEY,JSON.stringify(state));}catch{}
}
function recipePrefs(){return {search:["google","bing","baidu"].includes(state.recipePrefs?.search)?state.recipePrefs.search:"google",
  ai:state.recipePrefs?.ai==="doubao"?"doubao":"chatgpt"};}
function syncRecipePrefs(){
  const prefs=recipePrefs();$("recipe-search").value=prefs.search;$("recipe-ai").value=prefs.ai;
}
function normalizeIngredient(name){return (name||"").trim().toLowerCase().replace(/\s+/g,"");}
function kcalFor(name){
  const key=normalizeIngredient(name),custom=state.kcalValues||{};
  if(Object.hasOwn(custom,key)&&Number.isFinite(custom[key])&&custom[key]>=0)return custom[key];
  return Object.hasOwn(kcalTable,key)?kcalTable[key]:null;
}
function parseMaterial(line){
  const s=line.trim().replace(/^[•·\-]\s*/,"");
  const m=s.match(/^(.+?)[\s：:]*([0-9]+(?:\.[0-9]+)?)\s*(kg|千克|公斤|g|克|斤|ml|毫升|个|勺|份|袋|瓶|根|片|段|把|块)?$/i);
  if(m)return {name:m[1].trim(),amount:Number(m[2]),unit:m[3]||""};
  const a=s.match(/^(.+?)(适量|少许)$/);
  return a?{name:a[1].trim(),amount:null,unit:a[2]}:{name:s,amount:null,unit:""};
}
function materialGrams(item){
  if(!Number.isFinite(item.amount))return null;
  if(/^(g|克)$/i.test(item.unit))return item.amount;
  if(/^(kg|千克|公斤)$/i.test(item.unit))return item.amount*1000;
  if(item.unit==="斤")return item.amount*500;
  return null;
}
function splitRecipeMaterials(text){
  const units="kg|千克|公斤|毫升|ml|克|斤|个|勺|份|袋|瓶|g";
  const joined=new RegExp("([0-9]+(?:\\.[0-9]+)?(?:"+units+"))(?=\\p{Script=Han})","giu");
  const tokens=text.replace(joined,"$1\n")
    .replace(/((?:几|一|两|二|三|四|半)(?:片|段|根|瓣|勺|把|块|撮)|适量|少许)(?=\p{Script=Han})/gu,"$1\n")
    .split(/[\r\n,，、;；\s]+/).map(s=>s.trim()).filter(Boolean);
  const result=[],quantity=new RegExp("^[0-9]+(?:\\.[0-9]+)?(?:"+units+")?$","i");
  const unitOnly=new RegExp("^(?:"+units+")$","i");
  for(const token of tokens){
    if(result.length&&(quantity.test(token)||/^(适量|少许|(?:半|几|一|两|二|三|四)(?:个|片|段|根|瓣|勺|把|块|撮))$/.test(token)))result[result.length-1]+=token;
    else if(result.length&&unitOnly.test(token)&&/\d$/.test(result.at(-1)))result[result.length-1]+=token;
    else result.push(token);
  }
  return result;
}
function splitRecipeSteps(text){
  const numbered=text.replace(/(^|[\s。]|(?<=\p{Script=Han}))(?:(?:\d+|[一二三四五六七八九十]+)[.、．)）](?!\d)|[①-⑳])\s*/gu,(_,before)=>before==="。"?"。\n":"\n");
  let lines=numbered.split(/\r?\n/).map(s=>s.trim()).filter(Boolean);
  if(lines.length<=1)lines=(lines[0]||"").split(/(?<=[。！？])\s*|(?<!\d)\.(?=\s|$)\s*/).map(s=>s.trim()).filter(Boolean);
  return lines;
}
function parseRecipeText(text){
  const lines=text.replace(/\r/g,"").replace(/([^\n])(?=(?:材料及用量|制作步骤|材料|食材|用料|步骤|做法|备注|安全提示)\s*[：:])/g,"$1\n")
    .split("\n").map(s=>s.trim());
  const stepHeading=/^(?:步骤|做法|制作步骤)(?:\s*[：:]\s*(.*)|\s*)$/;
  const explicitSteps=lines.some(s=>stepHeading.test(s));
  const action=/洗净|清洗|切片|切块|切丝|切丁|切碎|切成|切好|剁碎|搅拌|抓匀|拌匀|加入|倒入|放入|放油|加热|烧热|下锅|煮沸|煮至|炒熟|炒至|煎熟|煎至|蒸熟|腌制|冷藏|冷冻|解冻|翻炒|搅匀|沥干|盛出|焯水|捞出|取出/;
  const numbered=/^(?:\d+[.、．)）]|[一二三四五六七八九十]+[、.．]|[①-⑳])/;
  let title="",section="materials",materials=[],steps=[],notes=[];
  for(let line of lines){
    if(!line){
      if(!explicitSteps&&materials.length&&section==="materials")section="steps";
      continue;
    }
    if(section==="steps"){steps.push(line);continue;}
    if(!title&&!materials.length&&/^【.+】$/.test(line)){title=line.slice(1,-1);continue;}
    const heading=line.match(/^(?:【([^】]+)】\s*)?(标题|菜名|食谱|材料及用量|食材|材料|用料|步骤|做法|制作步骤|备注|安全提示)\s*[：:]?\s*(.*)$/);
    if(heading){
      const [,bracket,label,rest]=heading;if(bracket&&!title)title=bracket;
      if(["标题","菜名","食谱"].includes(label)){if(rest)title=rest;continue;}
      section=["材料及用量","食材","材料","用料"].includes(label)?"materials":["步骤","做法","制作步骤"].includes(label)?"steps":"notes";
      line=rest;if(!line)continue;
    }else if(!title&&!materials.length&&!steps.length&&section==="materials"&&!numbered.test(line)&&!action.test(line)){
      const looksLikeIngredient=splitRecipeMaterials(line).length>1||parseMaterial(line).amount!==null||
        /适量|少许|几片|一段|^(?:半|几|一|两)个/.test(line)||Object.hasOwn(kcalTable,normalizeIngredient(line))||
        /^(牛肋条|大葱|姜|蒜|料酒|酱油|蚝油|洋葱|胡椒粉)$/.test(line);
      if(/^【.+】$/.test(line)||!looksLikeIngredient){title=line.replace(/^【(.*)】$/,"$1");continue;}
    }
    if(section==="materials"&&(numbered.test(line)||(action.test(line)&&(line.length>=16||action.exec(line)?.index===0)))){
      steps.push(line);if(!explicitSteps)section="steps";continue;
    }
    if(section==="materials")materials.push(line);
    else if(section==="steps")steps.push(line);
    else if(section==="notes")notes.push(line);
    else materials.push(line);
  }
  return {title,materials:splitRecipeMaterials(materials.join("\n")),steps:splitRecipeSteps(steps.join("\n")),notes:notes.join("\n")};
}
function moveRecipeLine(from,to){
  const source=$(from),target=$(to),text=source.value,start=source.selectionStart??0;
  const begin=start===0?0:text.lastIndexOf("\n",start-1)+1,end=text.indexOf("\n",start);
  const line=text.slice(begin,end<0?text.length:end).trim();
  if(!line)return "请先点进要移动的文字行。";
  editTextLine(source,"delete");
  target.value=target.value.trimEnd()+(target.value.trim()?"\n":"")+line;
  target.focus();target.setSelectionRange(target.value.length,target.value.length);
  return "";
}
function editTextLine(input,action){
  const text=input.value,start=input.selectionStart??0;
  const begin=start===0?0:text.lastIndexOf("\n",start-1)+1,end=text.indexOf("\n",start);
  const finish=end<0?text.length:end,line=text.slice(begin,finish);
  let next=text,caret=start,message="";
  if(action==="star"){
    const changed=line.includes("★")?line.replace(/★\s*/,""):"★"+line;
    if(!line.trim())return "请先点进有文字的步骤行。";
    next=text.slice(0,begin)+changed+text.slice(finish);caret=begin+changed.length;
  }else if(action==="delete"){
    if(end>=0){next=text.slice(0,begin)+text.slice(finish+1);caret=begin;}
    else{next=text.slice(0,Math.max(0,begin-1));caret=next.length;}
  }else if(action==="split"){
    if(start<=begin||start>=finish)return "请把光标放在要拆分的文字中间。";
    next=text.slice(0,start)+"\n"+text.slice(start);caret=start+1;
  }else if(action==="merge"){
    if(begin>0){next=text.slice(0,begin-1)+text.slice(begin);caret=begin-1;}
    else if(end>=0){next=text.slice(0,end)+text.slice(end+1);caret=end;}
    else return "没有相邻行可以合并。";
  }
  input.value=next;input.focus();input.setSelectionRange(caret,caret);return "";
}
function bindRecipeTab(b,r){
  let gesture=null,suppressClick=false;
  b.addEventListener("pointerdown",e=>{
    if(e.button!==0)return;
    gesture={id:e.pointerId,x:e.clientX,y:e.clientY,drag:false,target:null,after:false};
    suppressClick=false;b.setPointerCapture?.(e.pointerId);
  });
  b.addEventListener("pointermove",e=>{
    if(!gesture||gesture.id!==e.pointerId)return;
    if(!gesture.drag&&Math.hypot(e.clientX-gesture.x,e.clientY-gesture.y)<9)return;
    gesture.drag=true;b.classList.add("tab-dragging");
    const hit=document.elementFromPoint(e.clientX,e.clientY)?.closest(".recipe-tab");
    for(const tab of document.querySelectorAll(".recipe-tab"))tab.classList.remove("tab-drop");
    if(hit&&hit!==b){
      const rect=hit.getBoundingClientRect();
      gesture.target=hit.dataset.recipeId;gesture.after=e.clientX>rect.left+rect.width/2;
      hit.classList.add("tab-drop");
    }else{gesture.target=null;}
  });
  const finish=(e,cancel=false)=>{
    if(!gesture||gesture.id!==e.pointerId)return;
    const g=gesture;gesture=null;
    b.classList.remove("tab-dragging");
    for(const tab of document.querySelectorAll(".recipe-tab"))tab.classList.remove("tab-drop");
    if(g.drag){suppressClick=true;if(!cancel&&g.target)reorderRecipeTab(r.id,g.target,g.after);}
  };
  b.addEventListener("pointerup",e=>finish(e));
  b.addEventListener("pointercancel",e=>finish(e,true));
  b.addEventListener("keydown",e=>{
    if(e.altKey&&["ArrowLeft","ArrowRight"].includes(e.key)){
      const ids=visibleRecipes().map(x=>x.id),i=ids.indexOf(r.id),next=i+(e.key==="ArrowLeft"?-1:1);
      if(ids[next]){e.preventDefault();reorderRecipeTab(r.id,ids[next],next>i);}
    }
  });
  b.onclick=e=>{
    if(suppressClick&&e.detail!==0){suppressClick=false;return;}
    recipeSelected=r.id;audioEffect("tab-pop");
    if(state.animationsEnabled!==false){
      b.classList.remove("tab-tap");void b.offsetWidth;b.classList.add("tab-tap");
    }
    renderRecipes();
    // 选中状态重绘后，在新按钮上播放轻微动画。
    if(state.animationsEnabled!==false){
      const selected=[...document.querySelectorAll(".recipe-tab")].find(t=>t.dataset.recipeId===r.id);
      selected?.classList.add("tab-tap");
    }
  };
}
function renderRecipes(){
  const list=visibleRecipes(),tabs=$("recipe-tabs"),note=$("recipe-note");
  if(!list.some(r=>r.id===recipeSelected))recipeSelected=list[0]?.id||null;
  tabs.replaceChildren();note.replaceChildren();
  for(const r of list){
    const b=userEl("button","recipe-tab",recipeDisplay(r,"title"));b.type="button";b.setAttribute("aria-pressed",String(r.id===recipeSelected));
    b.dataset.recipeId=r.id;bindRecipeTab(b,r);tabs.append(b);
  }
  const r=list.find(x=>x.id===recipeSelected);note.hidden=!r;
  if(r){
    const preset=uiLanguage==="en"?r.presetEnglish:null;
    note.className="recipe-note";const body=el("div","recipe-body font-"+(fonts.includes(r.font)?r.font:"kai"));
    if(validHex(r.color)){
      const rgb=luminance(r.color),bg=luminance(getComputedStyle(document.documentElement).getPropertyValue("--panel").trim().match(/^#[\da-f]{6}$/i)?.[0]||"#f2faef");
      const contrast=(Math.max(rgb,bg)+.05)/(Math.min(rgb,bg)+.05);
      body.style.color=contrast>=4.5?r.color:"var(--ink)";body.style.textShadow="none";
    }
    note.append(userEl("h2","recipe-title",recipeDisplay(r,"title")));
    if(r.intro)body.append(userEl("p","recipe-intro",recipeDisplay(r,"intro")));
    body.append(el("h3","","材料"));const grid=el("div","material-grid");
    (preset?.materials||r.materials).forEach((m,i)=>{
      const cell=el("span","material-cell");cell.append(userEl("span","",preset?m:recipeDisplay(r,"materials",i)));
      const meta=r.ingredientMeta?.find(x=>x.text===m);
      if(meta?.note)cell.append(userEl("small","",contentDisplay(meta.note,meta.noteTranslation)));
      grid.append(cell);
    });body.append(grid,el("h3","","步骤"));
    const ol=el("ol","recipe-steps");(preset?.steps||r.steps).forEach((s,i)=>ol.append(userEl("li",s.includes("★")?"key-step":"",preset?s:recipeDisplay(r,"steps",i))));body.append(ol);
    if(r.notes&&!preset)body.append(userEl("p","recipe-notes",recipeDisplay(r,"notes")));note.append(body);
    const entries=r.contentTranslations||{};
    if(!preset&&(contentMissing(r.title,entries.title)||contentMissing(r.intro,entries.intro)||contentMissing(r.notes,entries.notes)||
      r.materials.some((s,i)=>contentMissing(s,recipeContentEntry(r,"materials",i)))||r.steps.some((s,i)=>contentMissing(s,entries.steps?.[i])))
    )
      note.append(el("p","money-note","部分内容暂无对应翻译，暂显示原文。可在编辑中补充。"));
    appendRecipeNutrition(note,r);
    const actions=el("div","recipe-actions");
    for(const [label,fn] of [["编辑",()=>openRecipe(r.id)],["删除",()=>deleteRecipe(r.id)],["上网搜",()=>searchRecipe(r.title)],["问 AI",()=>askRecipe(r.title)]]){
      const b=el("button","mini",label);b.type="button";b.onclick=fn;actions.append(b);
    }note.append(actions);
  }
}
function openRecipe(id=null){
  recipeEditing=id;const r=recipesList().find(x=>x.id===id);$("recipe-form").reset();
  $("recipe-title").value=r?.title||"";$("recipe-intro").value=r?.intro||"";$("recipe-materials").value=r?.materials.join("\n")||"";
  $("recipe-steps").value=r?.steps.join("\n")||"";$("recipe-notes").value=r?.notes||"";
  $("recipe-preset-editor").hidden=!r?.presetEnglish;
  $("recipe-translation-details").hidden=!!r?.presetEnglish;
  $("preset-title").value=r?.presetEnglish?.title||"";
  $("preset-materials").value=r?.presetEnglish?.materials.join("\n")||"";
  $("preset-steps").value=r?.presetEnglish?.steps.join("\n")||"";
  recipeMetaRows=[];drawRecipeMeta(r);
  $("recipe-color").value=validHex(r?.color)?r.color:state.theme==="dark"?"#f2f4ff":"#304439";
  $("recipe-font").value=fonts.includes(r?.font)?r.font:"kai";$("parse-message").textContent="";
  recipeTranslationDraft=JSON.parse(JSON.stringify(r?.contentTranslations||{}));
  if(r&&!r.contentTranslations)recipeTranslationDraft.materials=r.materials.map((_,i)=>recipeContentEntry(r,"materials",i)||contentEntry(r.materials[i]));
  drawRecipeTranslations();
  $("recipe-dialog").showModal();
}
function deleteRecipe(id){recipeDeleting=id;$("recipe-delete-name").textContent=recipesList().find(r=>r.id===id)?.title||"";$("recipe-delete-dialog").showModal();}
function searchRecipe(title){
  const base={google:"https://www.google.com/search?q=",bing:"https://www.bing.com/search?q=",baidu:"https://www.baidu.com/s?wd="}[recipePrefs().search];
  window.open(base+encodeURIComponent(title+" 做法"),"_blank","noopener,noreferrer");
}
function askRecipe(title){
  const text="请给我"+title+"的家常菜谱，按标题、材料及用量、分点步骤写，重点和食品安全处标★";
  const url=recipePrefs().ai==="doubao"?"https://www.doubao.com/":"https://chatgpt.com/";
  const manual=()=>{$("ai-copy-text").value=text;$("ai-open-link").href=url;$("ai-copy-dialog").showModal();};
  let copied;try{copied=navigator.clipboard?.writeText(text);}catch{}
  const opened=window.open(url,"_blank");if(opened)opened.opener=null;
  if(copied)copied.then(()=>{notify("提问已复制，粘贴到 AI 对话框即可。");if(!opened)manual();}).catch(manual);else manual();
}
let mealRows=[];
function mealRecipes(){
  const select=$("meal-recipe");select.replaceChildren();
  const blank=el("option","","不选食谱");blank.value="";select.append(blank);
  for(const r of visibleRecipes()){const o=userEl("option","",recipeDisplay(r,"title"));o.value=r.id;select.append(o);}
}
function addMealRow(material=""){
  const parsed=parseMaterial(material),row=el("div","meal-item");
  const field=(label,type,value)=>{
    const l=el("label","",label),input=el("input");input.type=type;input.value=value??"";
    if(type==="number"){input.min="0";input.step="any";}
    l.append(input);row.append(l);return input;
  };
  const name=field("食材名称","text",parsed.name),grams=field("实际吃下（克）","number",materialGrams(parsed));
  const kcal=field("每 100 克热量（估计 kcal）","number",kcalFor(parsed.name));
  const label=el("label","","从冰箱扣减"),food=el("select");label.append(food);row.append(label);
  const none=el("option","","不扣减");none.value="";food.append(none);
  for(const f of state.foods.filter(f=>!f.level&&Number.isFinite(f.quantity)&&f.quantity>0)){
    const o=userEl("option","",f.name+" · "+f.quantity+" "+translateUi(f.unit)+" · "+translateUi(state.cabinets.find(c=>c.id===f.location)?.section==="frozen"?"冷冻":f.location==="box"?"纸箱":"冰箱"));
    o.value=f.id;food.append(o);
  }
  const match=state.foods.find(f=>normalizeIngredient(f.name)===normalizeIngredient(parsed.name)&&!f.level&&f.quantity>0);
  if(match)food.value=match.id;
  const deduction=field("扣减数量（按所选食材单位）","number","");
  function suggestDeduction(){
    const f=state.foods.find(x=>x.id===food.value),g=Number(grams.value);
    if(!f||grams.value===""||!Number.isFinite(g)){deduction.value="";return;}
    deduction.value=f.unit==="克"?g:f.unit==="斤"?g/500:"";
    if(deduction.value===""&&f.unit===parsed.unit&&parsed.amount!==null)deduction.value=parsed.amount;
  }
  suggestDeduction();food.onchange=suggestDeduction;grams.addEventListener("input",suggestDeduction);
  const item={row,name,grams,kcal,food,deduction};mealRows.push(item);
  name.addEventListener("input",()=>{kcal.value=kcalFor(name.value)??"";});
  const remove=el("button","mini","移除");remove.type="button";remove.onclick=()=>{mealRows=mealRows.filter(x=>x!==item);row.remove();updateMealEstimate();};row.append(remove);
  row.addEventListener("input",updateMealEstimate);row.addEventListener("change",updateMealEstimate);
  $("meal-items").append(row);updateMealEstimate();
}
function numberField(input){return input.value===""?null:Number(input.value);}
function mealCalculation(){
  let total=0,complete=mealRows.length>0;const items=[],deductions=new Map(),custom={};
  for(const row of mealRows){
    const name=row.name.value.trim(),grams=numberField(row.grams),kcal=numberField(row.kcal);
    if(!name){complete=false;continue;}
    if(grams===null||kcal===null||grams<0||kcal<0)complete=false;
    else total+=grams*kcal/100;
    items.push({name,grams,kcal});
    if(kcal!==null&&Number.isFinite(kcal)&&kcal>=0&&kcal!==kcalFor(name))custom[normalizeIngredient(name)]=kcal;
    if(row.food.value){
      const n=numberField(row.deduction);
      if(n===null||!Number.isFinite(n)||n<=0)return {error:"请填写每项扣减数量。"};
      deductions.set(row.food.value,(deductions.get(row.food.value)||0)+n);
    }
  }
  for(const [id,n] of deductions){
    const f=state.foods.find(x=>x.id===id);
    if(!f||f.level||n>f.quantity+1e-8)return {error:"扣减数量超过现有数量，请调整。"};
  }
  return {total:complete?total:null,items,deductions,custom};
}
function updateMealEstimate(){
  const calc=mealCalculation(),servings=Number($("meal-servings").value),manual=$("meal-manual").checked;
  $("meal-manual-field").hidden=!manual;$("meal-kcal").required=manual;
  $("meal-serving-kcal").disabled=!manual;$("meal-kcal").disabled=!manual;
  $("meal-estimate").textContent=calc.error||(!manual&&calc.total!==null&&servings>0?
    "估计值 · 总计 "+Math.round(calc.total)+" kcal · 每份 "+Math.round(calc.total/servings)+" kcal":
    manual?"请填写总热量估计值。":"请补齐每项克数和热量，或手动填写总热量。");
}
function openMeal(){
  $("meal-form").reset();mealRecipes();mealRows=[];$("meal-items").replaceChildren();
  $("meal-message").textContent="";$("meal-dialog").showModal();updateMealEstimate();
}
function prepareMeal(){
  const calc=mealCalculation(),servings=Number($("meal-servings").value),manual=$("meal-manual").checked;
  const total=manual?numberField($("meal-kcal")):calc.total,name=$("meal-name").value.trim();
  if(calc.error||!name||!Number.isFinite(servings)||servings<=0||total===null||!Number.isFinite(total)||total<0){
    $("meal-message").textContent=calc.error||"请填写菜名、份数和热量估计值。";return;
  }
  mealPending={name,type:$("meal-type").value,date:today(),servings,total,items:calc.items,deductions:[...calc.deductions],custom:calc.custom};
  $("meal-confirm-text").textContent=name+" · "+Math.round(total)+" kcal（估计值），每份 "+Math.round(total/servings)+" kcal";
  const root=$("meal-deductions");root.replaceChildren();
  if(!mealPending.deductions.length)root.append(el("p","","本次不扣减冰箱食材。"));
  for(const [id,n] of mealPending.deductions){const f=state.foods.find(x=>x.id===id),row=el("p");row.append(userEl("span","",f.name),el("span",""," · 扣减 "+n+" "+translateUi(f.unit)));root.append(row);}
  $("meal-dialog").close();$("meal-confirm-dialog").showModal();
}
function confirmMeal(){
  const p=mealPending;if(!p)return;
  for(const [id,n] of p.deductions){const f=state.foods.find(x=>x.id===id);if(!f||f.level||n>f.quantity+1e-8){
    $("meal-confirm-dialog").close();$("meal-dialog").showModal();$("meal-message").textContent="冰箱数量已变化，请重新检查。";return;
  }}
  for(const [id,n] of p.deductions){
    const f=state.foods.find(x=>x.id===id);f.quantity=Math.round((f.quantity-n)*1e8)/1e8;
    if(f.quantity<=0){state.history.push({...f,quantity:n,outcome:"吃完了",removedDate:today()});state.foods=state.foods.filter(x=>x.id!==id);}
  }
  if(!Array.isArray(state.meals))state.meals=[];
  if(!state.kcalValues)state.kcalValues={};Object.assign(state.kcalValues,p.custom);
  const {custom,deductions,...record}=p;state.meals.push({...record,id:uid()});
  mealPending=null;$("meal-confirm-dialog").close();save();renderMeals();
}
function renderMeals(){
  const root=$("meal-list");root.replaceChildren();
  const meals=(Array.isArray(state.meals)?state.meals:[]).filter(m=>m.date===today());
  if(!meals.length){root.append(el("p","money-note","今天还没有用餐记录。"));return;}
  for(const m of meals){const row=el("div","meal-record");row.append(el("span","",m.type+" · "),userEl("span","",m.name),el("span",""," · "+Math.round(m.total)+" kcal（估计值） · 每份 "+Math.round(m.total/m.servings)+" kcal"));root.append(row);}
}
function setupRecipes(){
  syncRecipePrefs();
  for(const id of ["recipe-title","recipe-intro","recipe-materials","recipe-steps","recipe-notes"])$(id).addEventListener("input",drawRecipeTranslations);
  $("recipe-retranslate").onclick=()=>{
    if(!uiConfirm("重新生成会覆盖手动修改的翻译。继续吗？"))return;
    recipeTranslationDraft={};drawRecipeTranslations();
  };
  for(const id of ["recipe-search","recipe-ai"])$(id).onchange=()=>{
    state.recipePrefs={search:$("recipe-search").value,ai:$("recipe-ai").value};save();
  };
  $("recipe-add").onclick=()=>openRecipe();$("recipe-cancel").onclick=()=>$("recipe-dialog").close();
  const fillParsedRecipe=text=>{
    const parsed=parseRecipeText(text);
    if(!parsed.title&&!parsed.materials.length&&!parsed.steps.length){$("parse-message").textContent="请先粘贴食谱。";return;}
    $("recipe-title").value=parsed.title||$("recipe-title").value;$("recipe-materials").value=parsed.materials.join("\n");
    $("recipe-steps").value=parsed.steps.join("\n");$("recipe-notes").value=parsed.notes;
    drawRecipeMeta(recipesList().find(r=>r.id===recipeEditing));
    drawRecipeTranslations();
    $("parse-message").textContent="请检查并修改识别结果，再保存。";
  };
  $("recipe-paste").addEventListener("paste",e=>{const text=e.clipboardData?.getData("text/plain");if(text)fillParsedRecipe(text);});
  $("recipe-parse").onclick=()=>fillParsedRecipe($("recipe-paste").value);
  $("recipe-materials").addEventListener("input",()=>drawRecipeMeta(recipesList().find(r=>r.id===recipeEditing)));
  for(const [id,split] of [["recipe-materials",splitRecipeMaterials],["recipe-steps",splitRecipeSteps]]){
    $(id).addEventListener("paste",e=>{
      const text=e.clipboardData?.getData("text/plain");if(!text)return;
      e.preventDefault();const input=$(id);
      input.setRangeText(split(text).join("\n"),input.selectionStart,input.selectionEnd,"end");
    });
  }
  for(const button of document.querySelectorAll("[data-material-action]")){
    button.onclick=()=>{$("line-message").textContent=editTextLine($("recipe-materials"),button.dataset.materialAction)||"材料行已更新。";};
  }
  $("step-star").onclick=()=>{$("line-message").textContent=editTextLine($("recipe-steps"),"star")||"当前步骤的重点标记已切换。";};
  $("material-to-step").onclick=()=>{$("line-message").textContent=moveRecipeLine("recipe-materials","recipe-steps")||"已移到步骤。";};
  $("step-to-material").onclick=()=>{$("line-message").textContent=moveRecipeLine("recipe-steps","recipe-materials")||"已移到材料。";};
  $("recipe-form").onsubmit=e=>{
    e.preventDefault();const title=$("recipe-title").value.trim(),materials=$("recipe-materials").value.split(/\r?\n/).map(s=>s.trim()).filter(Boolean),
      steps=splitRecipeSteps($("recipe-steps").value);
    if(!title||!materials.length||!steps.length)return;
    drawRecipeMeta(recipesList().find(r=>r.id===recipeEditing));
    syncRecipeTranslations();
    const r={...(recipesList().find(x=>x.id===recipeEditing)||{}),id:recipeEditing||uid(),title,intro:$("recipe-intro").value.trim(),materials,ingredientMeta:readRecipeMeta(),steps,notes:$("recipe-notes").value.trim(),contentTranslations:recipeTranslationDraft,color:$("recipe-color").value,font:$("recipe-font").value};
    if(r.presetEnglish){
      const lines=id=>$(id).value.split(/\r?\n/).map(s=>s.trim()).filter(Boolean);
      r.presetEnglish={title:$("preset-title").value.trim(),materials:lines("preset-materials"),steps:lines("preset-steps")};
    }
    if(r.nutrition&&r.nutrition.materialText===materials.join("\n")){
      r.nutrition={...r.nutrition,items:r.nutrition.items.map((item,j)=>({...item,category:r.ingredientMeta[j]?.category||item.category,englishName:r.ingredientMeta[j]?.englishName||item.englishName}))};
    }
    const list=[...recipesList()],i=list.findIndex(x=>x.id===r.id);if(i<0)list.push(r);else list[i]=r;
    state.recipes=list;recipeSelected=r.id;$("recipe-dialog").close();save();renderRecipes();
  };
  $("recipe-delete-cancel").onclick=()=>$("recipe-delete-dialog").close();
  $("recipe-delete-confirm").onclick=()=>{
    state.recipes=recipesList().filter(r=>r.id!==recipeDeleting);recipeDeleting=null;$("recipe-delete-dialog").close();save();renderRecipes();
  };
  $("ai-copy-close").onclick=()=>$("ai-copy-dialog").close();
  if(!$("meal-add"))return;
  $("meal-add").onclick=openMeal;$("meal-cancel").onclick=()=>$("meal-dialog").close();
  $("meal-add-item").onclick=()=>addMealRow();
  $("meal-recipe").onchange=()=>{
    const r=recipesList().find(x=>x.id===$("meal-recipe").value);if(!r)return;
    $("meal-name").value=r.title;mealRows=[];$("meal-items").replaceChildren();for(const m of r.materials)addMealRow(m);
  };
  $("meal-manual").onchange=updateMealEstimate;
  $("meal-kcal").oninput=()=>{const n=numberField($("meal-kcal")),s=Number($("meal-servings").value);$("meal-serving-kcal").value=n!==null&&s>0?n/s:"";updateMealEstimate();};
  $("meal-serving-kcal").oninput=()=>{const n=numberField($("meal-serving-kcal")),s=Number($("meal-servings").value);$("meal-kcal").value=n!==null&&s>0?n*s:"";updateMealEstimate();};
  $("meal-servings").oninput=()=>{const n=numberField($("meal-kcal")),s=Number($("meal-servings").value);$("meal-serving-kcal").value=n!==null&&s>0?n/s:"";updateMealEstimate();};
  $("meal-form").onsubmit=e=>{e.preventDefault();prepareMeal();};
  $("meal-back").onclick=()=>{$("meal-confirm-dialog").close();$("meal-dialog").showModal();};
  $("meal-confirm").onclick=confirmMeal;
}
