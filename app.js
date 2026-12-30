"use strict";
const $ = id => document.getElementById(id);
const KEY = "little-fridge-v1";
const uid = () => Date.now().toString(36)+Math.random().toString(36).slice(2,10);
const today = () => {const d=new Date();return [d.getFullYear(),String(d.getMonth()+1).padStart(2,"0"),String(d.getDate()).padStart(2,"0")].join("-");};
const palette = {红:"#b63e45",橙:"#c06a22",黄:"#f4cd57",绿:"#4f844b",青:"#55b7bd",蓝:"#4878b8",紫:"#8259a8",粉:"#d479a3",薄荷绿:"#9bd8b3",深绿:"#246347",棕:"#835539",黑:"#252925"};
const colorNames = {mint:"#478260",peach:"#b85f51",cream:"#f4cd57",blue:"#4878b8",lilac:"#8259a8"};
const fontNames = {serif:"kai",mono:"sans",sans:"sans"};
const themes=["green","purple","pink","cream","blue","dark"];
const fonts=["kai","hand","round","brush","xiaowei","sans"];
const currencies={USD:{name:"美元",symbol:"$"},CNY:{name:"人民币",symbol:"¥"},GBP:{name:"英镑",symbol:"£"},MYR:{name:"马币",symbol:"RM"}};
const codes=Object.keys(currencies);
const initial = () => ({version:2,theme:"green",defaultCurrency:"USD",layoutDefaultUpdated:true,order:["frozen","cold"],cabinets:[
  ...Array.from({length:4},(_,i)=>({id:"cold"+(i+1),name:"第 "+(i+1)+" 层",section:"cold"})),
  ...Array.from({length:2},(_,i)=>({id:"frozen"+(i+1),name:"第 "+(i+1)+" 层",section:"frozen"}))
],foods:[{id:"rice-default",name:"大米",quantity:1,unit:"份",level:null,price:null,date:null,location:"box",longTerm:true,color:"#835539",size:"normal",weight:"normal",font:"round",x:.12,y:.3}],history:[]});
let state=initial(),editingFood=null,editingCabinet=null,discarding=null,pendingImport=null;
function el(tag,cls="",txt){const n=document.createElement(tag);if(cls)n.className=cls;if(txt!==undefined)n.textContent=txt;return n;}
function userEl(tag,cls,txt){const n=el(tag,cls,txt);n.dataset.i18nIgnore="";return n;}
function notify(msg){$("status").textContent=msg;}
function save(){try{if(Array.isArray(state.recipes))state.defaultRecipeSet=2;localStorage.setItem(KEY,JSON.stringify(state));notify("已保存在此浏览器。");if(typeof queueFriendSync==="function")queueFriendSync();}catch{notify("保存失败，请先导出备份。");}render();}
function levelFood(name){return ["盐","糖","油","牛奶"].includes(name.trim());}
function migrate(data){
  if(data?.version!==1)return data;
  if(!Array.isArray(data.cabinets)||!Array.isArray(data.foods)||!Array.isArray(data.history))throw Error("格式不正确");
  const result={...data,version:2,theme:"green",order:["cold","frozen"],cabinets:data.cabinets.map(c=>({...c}))};
  for(const [section,min] of [["cold",4],["frozen",2]]){
    const count=result.cabinets.filter(c=>c.section===section).length;
    for(let i=count;i<min;i++)result.cabinets.push({id:uid(),name:"第 "+(i+1)+" 层",section});
  }
  result.foods=data.foods.map((f,i)=>({...f,color:colorNames[f.color]||"#478260",font:fontNames[f.font]||"kai",date:f.date||null,...position(i)}));
  return result;
}
function position(i){return {x:[.08,.5,.92][i%3],y:Math.floor(i/3)%2===0?.18:.82};}
function validate(raw){
  const d=migrate(raw);
  if(!d||d.version!==2||!Array.isArray(d.cabinets)||!Array.isArray(d.foods)||!Array.isArray(d.history)||!themes.includes(d.theme)||!Array.isArray(d.order)||d.order.length!==2||new Set(d.order).size!==2||!d.order.every(s=>["cold","frozen"].includes(s)))throw Error("格式不正确");
  const ids=new Set(["box","trash"]);
  for(const c of d.cabinets){if(!c||typeof c.id!=="string"||ids.has(c.id)||typeof c.name!=="string"||!["cold","frozen","outside"].includes(c.section))throw Error("柜子格式不正确");ids.add(c.id);}
  if(!["cold","frozen"].every(s=>d.cabinets.some(c=>c.section===s)))throw Error("缺少冰箱层");
  const foodIds=new Set();
  for(const f of d.foods){
    if(!f||typeof f.id!=="string"||foodIds.has(f.id)||typeof f.name!=="string"||!ids.has(f.location)||f.location==="trash"||!/^#[0-9a-f]{6}$/i.test(f.color)||!["small","normal","large"].includes(f.size)||!["normal","bold","light"].includes(f.weight)||!fonts.includes(f.font)||!(f.level===null||["满","一半","快没了"].includes(f.level))||(f.level===null&&!(Number.isFinite(f.quantity)&&f.quantity>0))||!(f.price===null||Number.isFinite(f.price)&&f.price>=0)||!(f.date===null||typeof f.date==="string")||typeof f.unit!=="string"||![f.x,f.y].every(v=>Number.isFinite(v)&&v>=0&&v<=1))throw Error("食材格式不正确");
    foodIds.add(f.id);
  }
  // 旧记录没有币种时保持未知，绝不把原价当作美元。
  if(!codes.includes(d.defaultCurrency))d.defaultCurrency="USD";
  if(d.recipes!==undefined&&(!Array.isArray(d.recipes)||d.recipes.some(r=>!r||typeof r.id!=="string"||typeof r.title!=="string"||!Array.isArray(r.materials)||!r.materials.every(x=>typeof x==="string")||!Array.isArray(r.steps)||!r.steps.every(x=>typeof x==="string"))))throw Error("食谱格式不正确");
  if(d.meals!==undefined&&(!Array.isArray(d.meals)||d.meals.some(m=>!m||typeof m.name!=="string"||!Number.isFinite(m.total)||!Number.isFinite(m.servings)||m.servings<=0)))throw Error("用餐记录格式不正确");
  if(!d.layoutDefaultUpdated){d.order=["frozen","cold"];d.layoutDefaultUpdated=true;}
  for(const f of [...d.foods,...d.history]){
    if(!f||typeof f!=="object")continue;
    if(!codes.includes(f.currency))f.currency=null;
    if(!f.snapshot||!codes.includes(f.snapshot.base)||f.snapshot.base!==f.currency||!f.snapshot.rates||typeof f.snapshot.requestedDate!=="string")f.snapshot=null;
  }
  return d;
}
try{const saved=localStorage.getItem(KEY);if(saved)state=validate(JSON.parse(saved));}catch{notify("无法读取已有记录，请检查备份。");}
addNewDefaultRecipes();
const patterns={
  green:'<path d="M0 55Q40 5 100 38T160 15 M20 36q-12-18-22-12 3 13 22 12 M40 24q-2-18 11-21 5 14-11 21 M70 26q-5 16-18 18 0-14 18-18 M105 39q5-18 20-20-1 15-20 20"/>',
  purple:'<path d="M25 65 43 17 M42 21l-7-6 4-4 6 5 5-6 4 4-8 8 M37 32l-8-7 4-4 7 6 7-6 4 4-10 8 M80 62 94 24 M94 28l-7-5 3-5 6 5 5-6 4 4-9 9 M89 40l-8-6 4-5 7 5 7-5 3 4-10 8"/>',
  pink:'<path d="M18 46q14 20 29 0-8 3-15-10-8 13-14 10 M18 46q-3-12-11-14 0 14 16 21 M47 46q3-12 11-14 0 14-16 21 M87 23q-17-17-21-5-2 9 19 13-18 2-15 11 6 7 18-8 M90 23q17-17 21-5 2 9-19 13 18 2 15 11-6 7-18-8 M87 22l4 15"/>',
  cream:'<circle cx="26" cy="30" r="15"/><path d="M16 25l3 2 M30 20l3 2 M28 35l4-2 M67 43q4-22 10-25h19q7 4 11 25-18 8-40 0Z M72 29q19 5 31 0 M65 47q21 6 44 0"/>',
  blue:'<path d="M0 43q10-12 20 0t20 0 20 0 20 0 20 0 M0 52q10-12 20 0t20 0 20 0 20 0 20 0 M104 36q-3-19 12-22 15 3 12 22-12 9-24 0Z M116 16v23 M116 18l-8 18 M116 18l8 18"/>',
  dark:'<path d="M15 30q2-22 20-22t20 22q-20 8-40 0Z M29 34l-3 19q9 5 18 0l-3-19 M24 24l3-4 M39 18l3 3 M79 39q2-16 15-16t15 16q-15 6-30 0Z M90 43l-2 14q6 4 13 0l-2-14"/>'
};
function applyTheme(){
  const root=document.documentElement;root.dataset.theme=state.theme;$("theme").value=state.theme;
  applyAppearance();
  const stroke=state.theme==="dark"?"#55cfff":"#82968a";
  const dark=state.theme==="dark";
  const motif=dark?'<path d="M138 12q1-8 8-8t8 8q-8 4-16 0Z M144 14l-1 7q3 2 6 0l-1-7 M242 83q1-7 7-7t7 7q-7 4-14 0Z M247 85l-1 6q3 2 5 0l-1-6"/>':patterns[state.theme];
  const svg='<svg xmlns="http://www.w3.org/2000/svg" width="'+(dark?280:144)+'" height="'+(dark?110:72)+'" viewBox="0 0 '+(dark?280:144)+' '+(dark?110:72)+'"><g fill="none" stroke="'+stroke+'" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">'+motif+'</g></svg>';
  root.style.setProperty("--pattern",'url("data:image/svg+xml,'+encodeURIComponent(svg)+'")');
}
function appearance(node,f){node.className="food "+f.size+" "+(f.weight==="light"?"lightweight":f.weight)+" font-"+f.font;colorStyle(node,f.color,f.location);}
function render(){
  syncFeedbackSettings();syncRecipePrefs();applyTheme();const root=$("cabinets");root.replaceChildren();
  for(const section of state.order){
    const area=el("section","section");
    const head=el("div","section-title"),title=el("div","section-label");title.append(el("h2","",section==="cold"?"❄ 冷藏":"❄ 冷冻"));head.append(title);
    const controls=el("div","layer-controls"),layers=state.cabinets.filter(c=>c.section===section);
    const minus=el("button","","−"),plus=el("button","","＋");
    minus.type=plus.type="button";minus.setAttribute("aria-label","减少一层");plus.setAttribute("aria-label","增加一层");
    minus.disabled=layers.length<=1;minus.onclick=()=>changeLayers(section,-1);plus.onclick=()=>changeLayers(section,1);
    controls.append(minus,el("span","",layers.length+" 层"),plus);head.append(controls);area.append(head);
    for(const c of layers){const card=el("div","layer");card.dataset.zone=c.id;
      const header=el("div","layer-head");header.append(userEl("span","",recordDisplay(c)));
      const rename=el("button","mini","改名");rename.type="button";rename.onclick=()=>openCabinet(c.id);header.append(rename);
      card.append(header);card.append(makeCanvas(c.id));area.append(card);}
    root.append(area);
  }
  const box=document.querySelector('[data-zone="box"] .canvas');fillCanvas(box,"box");
  const external=$("external");external.replaceChildren();
  const cabinets=state.cabinets.filter(c=>c.section==="outside");
  if(cabinets.length){const title=el("h2","","外置储物柜");external.append(title);}
  for(const c of cabinets){const card=el("div","cabinet");card.dataset.zone=c.id;
    applyWood(card,c.id);
    const head=el("div","cabinet-head");head.append(userEl("strong","",recordDisplay(c)));
    const decor=el("button","mini","外观");decor.onclick=()=>openWood(c.id);head.append(decor);
    const rename=el("button","mini","改名");rename.onclick=()=>openCabinet(c.id);head.append(rename);
    card.append(head,makeCanvas(c.id));external.append(card);
  }
  renderMoney();
  renderExpirySummary();
}
function changeLayers(section,delta){
  const layers=state.cabinets.filter(c=>c.section===section);
  if(delta>0){let n=1;while(layers.some(c=>c.name==="第 "+n+" 层"))n++;state.cabinets.push({id:uid(),name:"第 "+n+" 层",section});save();return;}
  if(layers.length<=1)return;
  const last=layers[layers.length-1];
  if(state.foods.some(f=>f.location===last.id)){notify("最后一层还有食材，请先移走再减少层数。");return;}
  state.cabinets=state.cabinets.filter(c=>c.id!==last.id);
  save();
}
function makeCanvas(id){const canvas=el("div","canvas");fillCanvas(canvas,id);return canvas;}
const doodles=[
  "M20 4C12 4 6 18 6 26a14 14 0 0 0 28 0C34 18 28 4 20 4Z M15 24v2 M25 24v2 M17 30q3 3 6 0",
  "M12 14q8-5 15 3L8 36q-3 1-2-3Z M22 12q-1-8 4-10 M25 14q6-8 11-7 M13 21l5 3 M10 27l4 2",
  "M14 4h12v7l5 7v17H9V18l5-7Z M14 9h12 M10 21h20 M15 27v2 M25 27v2 M17 32q3 2 6 0",
  "M15 22q-10 0-10-8 0-7 8-8 4-6 11-2 10-1 12 8 2 10-11 12l-1 11h-9l2-12Z M15 15q4-4 8 0 M18 28v2 M23 28v2",
  "M5 15 14 20 5 26Z M14 20q11-16 22 0-11 15-22 0Z M28 18v2 M20 22q3 3 6 2"
];
function doodle(id){
  const svg=document.createElementNS("http://www.w3.org/2000/svg","svg");
  svg.setAttribute("viewBox","0 0 40 40");svg.setAttribute("aria-hidden","true");svg.setAttribute("class","doodle");
  const path=document.createElementNS("http://www.w3.org/2000/svg","path");
  const index=Array.from(id).reduce((n,c)=>n+c.charCodeAt(0),0)%doodles.length;
  path.setAttribute("d",doodles[index]);svg.append(path);return svg;
}
function fillCanvas(canvas,id){
  canvas.replaceChildren();const foods=state.foods.filter(f=>f.location===id);
  canvas.style.minHeight=Math.max(92,Math.ceil(foods.length/3)*58+18)+"px";
  if(!foods.length){canvas.append(el("span","empty","还没有食材"),doodle(id));return;}
  for(const f of foods){
    const b=el("button");b.type="button";appearance(b,f);b.dataset.food=f.id;
    if(isLeftover(f.expiry?.kind||inferKind(f.name)))b.classList.add("food-container");
    b.style.setProperty("--x",(f.x*100)+"%");b.style.setProperty("--y",(f.y*100)+"%");
    b.style.setProperty("--tx",(-f.x*100)+"%");b.style.setProperty("--ty",(-f.y*100)+"%");
    const name=el("span","food-name");fillFoodText(name,recordDisplay(f));
    const alert=expiryInfo(f);
    if(alert){b.classList.add("expiry-"+alert.type);const icon=el("span","expiry-marker",alert.icon);icon.title=alert.label;icon.setAttribute("aria-label",alert.label);name.append(icon);}
    b.append(name,el("small","",f.level||String(f.quantity)+" "+f.unit+(f.longTerm?(f.name==="大米"?" · 常备":" · 长期"):"")));
    if(contentMissing(f.name,recordContentEntry(f)))b.append(el("small","money-note","暂无对应翻译"));
    if(alert?.type==="expired"&&isLeftover(f.expiry?.kind||inferKind(f.name)))b.append(el("small","discard-note","建议扔掉"));
    if(alert?.type==="expired"&&(f.expiry?.kind||inferKind(f.name))==="medicine")b.append(el("small","discard-note","不要再吃"));
    if(alert?.type==="check")b.append(el("small","discard-note","检查一下"));
    bindFoodTap(b,f);attachDrag(b,f.id);canvas.append(b);
  }
}
function newPosition(location){
  const foods=state.foods.filter(f=>f.location===location);
  for(let i=0;i<Math.max(6,foods.length+3);i++){
    const p={x:[.08,.5,.92][i%3],y:Math.min(.9,.15+Math.floor(i/3)*.27)};
    if(!foods.some(f=>Math.abs(f.x-p.x)<.2&&Math.abs(f.y-p.y)<.18))return p;
  }
  return {x:.5,y:.5};
}
function attachDrag(button,id){
  let start=null,ghost=null,target=null,moved=false;
  function clear(){ghost?.remove();ghost=null;target?.classList.remove("drop-active");target=null;button.classList.remove("dragging");}
  button.addEventListener("pointerdown",e=>{if(e.button!==0)return;start={x:e.clientX,y:e.clientY,p:e.pointerId};moved=false;button.setPointerCapture(e.pointerId);});
  button.addEventListener("pointermove",e=>{
    if(!start||e.pointerId!==start.p)return;
    if(!moved&&Math.hypot(e.clientX-start.x,e.clientY-start.y)>8){
      moved=true;ghost=button.cloneNode(true);ghost.classList.add("ghost");document.body.append(ghost);button.classList.add("dragging");
    }
    if(!moved)return;
    ghost.style.left=e.clientX+"px";ghost.style.top=e.clientY+"px";
    const next=document.elementFromPoint(e.clientX,e.clientY)?.closest("[data-zone]")||null;
    if(next!==target){target?.classList.remove("drop-active");target=next;target?.classList.add("drop-active");}
    if(e.clientY<60)window.scrollBy(0,-12);else if(e.clientY>window.innerHeight-60)window.scrollBy(0,12);
  });
  button.addEventListener("pointerup",e=>{
    if(!start)return;const zone=target,wasMoved=moved;start=null;clear();
    if(!wasMoved)return;
    button.addEventListener("click",ev=>{ev.preventDefault();ev.stopImmediatePropagation();},{once:true,capture:true});
    if(!zone)return;
    const idTo=zone.dataset.zone;
    if(idTo==="trash"||idTo==="eat"){
      const kind=idTo==="trash"?"扔掉了":"吃完了";discarding=id;dropFeedback(kind);discard(kind);return;
    }
    const canvas=zone.querySelector(".canvas");if(!canvas)return;
    const r=canvas.getBoundingClientRect(),b=button.getBoundingClientRect();
    const clamp=v=>Math.max(0,Math.min(1,v));
    moveFood(id,idTo,{x:clamp((e.clientX-r.left-b.width/2)/Math.max(1,r.width-b.width)),y:clamp((e.clientY-r.top-b.height/2)/Math.max(1,r.height-b.height))});
  });
  button.addEventListener("pointercancel",()=>{start=null;clear();});
}
function moveFood(id,zone,pos){
  const f=state.foods.find(x=>x.id===id);
  if(!f||!(zone==="box"||state.cabinets.some(c=>c.id===zone)))return;
  if(isFrozen(zone)&&isLeftover(f.expiry?.kind||inferKind(f.name))&&expiryInfo(f)?.type==="expired"){notify("已过期，建议扔掉。");return;}
  const oldLocation=f.location;f.location=zone;onExpiryMove(f,oldLocation);Object.assign(f,pos||newPosition(zone));save();
}
function locations(selected){
  const s=$("location");s.replaceChildren();
  for(const c of state.cabinets){const label=translateUi(({cold:"冷藏",frozen:"冷冻",outside:"外置柜"})[c.section]);
    const name=recordDisplay(c);
    const o=userEl("option","",label+" · "+name);o.value=c.id;s.append(o);}
  const box=el("option","","纸箱");box.value="box";s.append(box);
  if(editingFood){const trash=el("option","","垃圾桶（选择去向）");trash.value="trash";s.append(trash);}
  s.value=selected||state.cabinets[0]?.id||"box";
}
function setupColors(){
  const s=$("color");s.replaceChildren();
  for(const [name,hex] of Object.entries(palette)){const o=el("option","",name);o.value=hex;s.append(o);}
  const o=el("option","","自定义");o.value="custom";s.append(o);
}
function selectedColor(){return $("color").value==="custom"?$("custom-color").value:$("color").value;}
function refreshFoodSuggestions(){
  const list=$("food-names");list.replaceChildren();
  for(const name of ["大米","盐","糖","油","牛奶","速食"]){
    const o=el("option");o.value=uiLanguage==="en"?(localContentTranslation(name,"en")||name):name;list.append(o);
  }
}
function preview(){
  $("custom-field").hidden=$("color").value!=="custom";
  const p=$("preview");p.className="preview "+$("size").value+" "+($("weight").value==="light"?"lightweight":$("weight").value)+" font-"+$("font").value;
  colorStyle(p,selectedColor(),$("location").value);
  const name=$("name").value.trim();if(name)fillFoodText(p,contentDisplay(name,foodTranslationDraft));else p.textContent="食材贴纸预览";
}
function fillFoodText(node,text){
  node.replaceChildren();
  for(const part of text.split(/([A-Za-z0-9]+(?:[ '’-][A-Za-z0-9]+)*)/g))if(part)node.append(userEl("span",/^[A-Za-z0-9]/.test(part)?"latin-text":"",part));
}
function updateMode(){
  const level=$("mode").value==="level";
  $("quantity-field").hidden=level;$("quantity").disabled=level;$("quantity").required=!level;
  $("level-field").hidden=!level;
}
function optionalFields(){
  for(const k of ["price","date"]){const on=$("use-"+k).checked;$(k+"-field").hidden=!on;$(k).disabled=!on;$(k).required=on;}
  $("currency").disabled=!$("use-price").checked;$("currency").required=$("use-price").checked;
}
let foodTranslationDraft={};
function openFood(id=null){
  editingFood=id;const f=state.foods.find(x=>x.id===id);$("food-form").reset();
  $("food-title").textContent=f?"编辑食材":"添加食材";$("name").value=f?.name||"";
  foodTranslationDraft=f?{...recordContentEntry(f)}:contentEntry("");updateFoodTranslation(f?.name||"");
  foodCategoryManual=!!f?.nutritionCategory&&f.nutritionCategory!==categoryFor(f.name);
  fillCategorySelect($("food-nutrition-category"),categoryFor(f?.name||"",f?.nutritionCategory));
  $("mode").value=f?.level?"level":"quantity";$("quantity").value=f?.quantity??1;
  $("unit").value=f?.unit||"个";if(!$("unit").value)$("unit").value="份";
  $("level").value=f?.level||"满";$("long-term").checked=f?.longTerm||false;
  $("use-price").checked=f?.price!=null;$("price").value=f?.price??"";
  $("currency").value=f?.price!=null?(f.currency||""):state.defaultCurrency;
  $("use-date").checked=!!f?.date;$("date").value=f?.date||today();
  const color=f?.color||(validHex(appearancePrefs.foodColor)?appearancePrefs.foodColor:palette.绿);
  $("color").value=Object.values(palette).includes(color)?color:"custom";$("custom-color").value=color;
  for(const [k,def] of Object.entries({size:"normal",weight:"normal",font:fonts.includes(appearancePrefs.foodFont)?appearancePrefs.foodFont:"round"}))$(k).value=f?.[k]||def;
  locations(f?.location);updateMode();optionalFields();openExpiry(f);openRating(f);preview();$("food-dialog").showModal();
}
$("name").addEventListener("input",()=>{
  const name=$("name").value.trim();
  updateFoodTranslation(name);
  if(!foodCategoryManual)$("food-nutrition-category").value=categoryFor(name);
  if(levelFood(name)){$("mode").value="level";updateMode();}
  else if($("mode").value==="level"&&!editingFood){$("mode").value="quantity";updateMode();}
  if(name==="大米"||name.includes("速食"))$("long-term").checked=true;
  preview();
});
function updateFoodTranslation(name){
  foodTranslationDraft=contentEntry(name,foodTranslationDraft);
  $("food-english").value=foodTranslationDraft.en;
  $("food-zh").value=foodTranslationDraft.zh;
  $("food-zh-field").hidden=!name||hasHan(name);
}
$("food-english").oninput=()=>{setContentManual(foodTranslationDraft,"en",$("food-english").value.trim());preview();};
$("food-zh").oninput=()=>{setContentManual(foodTranslationDraft,"zh",$("food-zh").value.trim());preview();};
$("food-retranslate").onclick=()=>{
  if(!uiConfirm("重新生成会覆盖手动修改的翻译。继续吗？"))return;
  foodTranslationDraft={};updateFoodTranslation($("name").value.trim());
};
$("mode").onchange=updateMode;
for(const k of ["use-price","use-date"])$(k).onchange=optionalFields;
for(const k of ["color","custom-color","size","weight","font"])$(k).addEventListener("input",preview);
$("location").addEventListener("change",preview);
$("food-form").addEventListener("submit",e=>{
  e.preventDefault();const name=$("name").value.trim();if(!name)return;
  const old=state.foods.find(f=>f.id===editingFood),location=$("location").value;
  if(!isFrozen(location)&&$("reminder-enabled").checked&&$("food-kind").value==="leftmeat"){
    const age=daysBetween($("cooked-date").value,$("expiry-date").value);
    if(age!==null&&(age<0||age>4)){$("expiry-help").textContent="冷藏剩肉到期日须在做好的当天至第 4 天之间。";return;}
  }
  if(old&&isFrozen(location)&&isLeftover($("food-kind").value)&&expiryInfo(old)?.type==="expired"){
    $("expiry-help").textContent="已过期，建议扔掉。";return;
  }
  if(location==="trash"&&old){$("food-dialog").close();discarding=old.id;showDiscard(old.id);return;}
  const level=$("mode").value==="level";
  const f={id:editingFood||uid(),name,englishName:$("food-english").value.trim(),contentTranslation:{...foodTranslationDraft},nutritionCategory:$("food-nutrition-category").value,
    quantity:level?null:Number($("quantity").value),unit:$("unit").value,level:level?$("level").value:null,
    price:$("use-price").checked?Number($("price").value):null,date:$("use-date").checked?$("date").value:null,
    currency:$("use-price").checked?$("currency").value||null:null,enteredDate:old?(old.enteredDate||(old.price==null?today():null)):today(),
    location,longTerm:$("long-term").checked||name==="大米"||name.includes("速食"),color:selectedColor(),size:$("size").value,weight:$("weight").value,font:$("font").value,rating:$("food-rating").value,
    ...(old&&old.location===location?{x:old.x,y:old.y}:newPosition(location))};
  const sameRate=old&&old.currency===f.currency&&old.date===f.date;
  f.rateDate=sameRate?old.rateDate||null:null;f.snapshot=sameRate?old.snapshot||null:null;
  f.expiry=readExpiry(old,f);
  commitShelfDays(f);
  if(old)Object.assign(old,f);else state.foods.push(f);
  $("food-dialog").close();save();if(!old)ratingFeedback(f.rating);const saved=old||f;
  if(saved.price!==null&&saved.currency&&!saved.snapshot){
    if(saved.date||saved.enteredDate||saved.rateDate)queueRates(saved);
    else notify("原价已保存，请在花费区确认汇率参考日期。");
  }
});
$("add-food").onclick=()=>openFood();$("food-cancel").onclick=()=>$("food-dialog").close();
let cabinetTranslationDraft={};
function updateCabinetTranslation(){
  const name=$("cabinet-name").value.trim();cabinetTranslationDraft=contentEntry(name,cabinetTranslationDraft);
  $("cabinet-en").value=cabinetTranslationDraft.en;$("cabinet-zh").value=cabinetTranslationDraft.zh;
  $("cabinet-zh-field").hidden=!name||hasHan(name);
}
function openCabinet(id=null){
  editingCabinet=id;const c=state.cabinets.find(x=>x.id===id);
  $("cabinet-title").textContent=c?(c.section==="outside"?"外置柜改名":"层级改名"):"添加外置柜";$("cabinet-name").value=c?.name||"";
  cabinetTranslationDraft=c?{...recordContentEntry(c)}:{};updateCabinetTranslation();$("cabinet-dialog").showModal();
}
$("cabinet-name").oninput=updateCabinetTranslation;
$("cabinet-en").oninput=()=>setContentManual(cabinetTranslationDraft,"en",$("cabinet-en").value.trim());
$("cabinet-zh").oninput=()=>setContentManual(cabinetTranslationDraft,"zh",$("cabinet-zh").value.trim());
$("cabinet-retranslate").onclick=()=>{if(uiConfirm("重新生成会覆盖手动修改的翻译。继续吗？")){cabinetTranslationDraft={};updateCabinetTranslation();}};
$("add-cabinet").onclick=()=>openCabinet();$("cabinet-cancel").onclick=()=>$("cabinet-dialog").close();
$("cabinet-form").onsubmit=e=>{e.preventDefault();const name=$("cabinet-name").value.trim();if(!name)return;
  const c=state.cabinets.find(x=>x.id===editingCabinet);if(c){c.name=name;c.contentTranslation={...cabinetTranslationDraft};}
  else state.cabinets.push({id:uid(),name,section:"outside",contentTranslation:{...cabinetTranslationDraft}});
  $("cabinet-dialog").close();save();
};
$("theme").onchange=()=>setAppearanceTheme($("theme").value);
$("swap").onclick=()=>{state.order.reverse();save();};
function showDiscard(id){$("discard-name").textContent=state.foods.find(f=>f.id===id)?.name||"";$("discard-dialog").showModal();}
function discard(kind){const f=state.foods.find(x=>x.id===discarding);
  if(f){state.history.push({...f,outcome:kind,removedDate:today()});state.foods=state.foods.filter(x=>x.id!==f.id);}
  discarding=null;$("discard-dialog").close();save();
}
$("ate").onclick=()=>discard("吃完了");$("wasted").onclick=()=>discard("扔掉了");
$("discard-cancel").onclick=()=>{discarding=null;$("discard-dialog").close();};
$("discard-dialog").addEventListener("cancel",()=>{discarding=null;});
$("export").onclick=()=>{const blob=new Blob([JSON.stringify(state,null,2)],{type:"application/json"});const url=URL.createObjectURL(blob);const a=el("a");a.href=url;a.download="我的小冰箱-"+today()+".json";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
$("import").onclick=()=>$("file").click();
$("file").onchange=async()=>{const file=$("file").files[0];$("file").value="";if(!file)return;try{pendingImport=validate(JSON.parse(await file.text()));$("import-dialog").showModal();}catch{notify("无法导入，请选择本应用导出的有效 JSON 备份。");}};
$("import-cancel").onclick=()=>{pendingImport=null;$("import-dialog").close();};
$("import-confirm").onclick=()=>{if(pendingImport){state=pendingImport;pendingImport=null;addNewDefaultRecipes();$("import-dialog").close();save();}};
setupColors();setupMoney();setupAppearance();setupStage2();setupFeedback();setupRecipes();setupRecipeNutrition();setupWellness();
$("food-nutrition-category").onchange=()=>{foodCategoryManual=true;};
refreshFoodSuggestions();render();showOpeningAlert();showWeeklyReport();setupLanguage();
if("serviceWorker" in navigator&&location.protocol!=="file:")window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(()=>{}));
