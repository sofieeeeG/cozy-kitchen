"use strict";
const DAY_MS=86400000;
let expiryManual=false,kindManual=false,expiryOriginal=null,expiryLocation="",urgentOpen=false,activePage="fridge",openingShown=false;
let shelfTouched=false,shelfReset=false,shelfFieldKey="";
const leftoverKinds=["leftover","leftmeat","leftrice"];
const isLeftover=k=>leftoverKinds.includes(k);
const meatWords=/猪肉|牛肉|羊肉|鸡肉|鸡翅|鸡腿|鸭肉|鱼|虾|牛排|排骨|肉末|肉片|肉馅|鸡胸|beef|pork|chicken|fish|shrimp|lamb/i;
const vegWords=/白菜|青菜|菠菜|生菜|西兰花|花菜|胡萝卜|土豆|番茄|西红柿|黄瓜|茄子|芹菜|豆角|青椒|韭菜|蔬菜|葱|香菜|lettuce|spinach|broccoli|carrot|tomato|cabbage|vegetable/i;
const preparedWords=/饺子|包子|肉包|菜包|馄饨|汤圆|披萨|早点|烧卖|馒头|油条|手抓饼|dumpling|pizza|wonton/i;
// 冷藏粗略参考天数。蔬菜在表内基础天数上加 1 天，仍需观察实际状态。
const freshTable=[
  ["大白菜|napa cabbage",13,true],["番茄|西红柿|tomato",6,true],
  ["韭菜|chives",2,true],["菠菜|生菜|青菜|香菜|lettuce|spinach",2,true],
  ["西兰花|花菜|broccoli",4,true],["胡萝卜|carrot",6,true],
  ["黄瓜|茄子|芹菜|豆角|青椒|cucumber",4,true],["白菜|小白菜|cabbage",6,true],
  ["苹果|梨|橙|柠檬|apple|pear|orange",7,false],["鸡蛋|鸭蛋|egg",14,false],
  ["猪肉|牛肉|羊肉|鸡肉|鸡翅|鸡腿|鸭肉|鱼|虾|牛排|排骨|肉末|肉片|肉馅|鸡胸|beef|pork|chicken|fish|shrimp|lamb",2,false]
];
function isFrozen(location){return state.cabinets.some(c=>c.id===location&&c.section==="frozen");}
function isCold(location){return state.cabinets.some(c=>c.id===location&&c.section==="cold");}
function inferKind(name){
  if(/剩米饭|剩饭|leftover rice/i.test(name))return "leftrice";
  if(/剩肉/i.test(name))return "leftmeat";
  if(/剩菜/i.test(name))return "leftover";
  if(/药片|药品|药物|片剂|胶囊|维生素|维他命|叶黄素片|medicine|tablet/i.test(name))return "medicine";
  if(/包装|速食|罐头|饼干|方便面|牛奶|酸奶|泡面|面包|canned|milk|cookie/i.test(name))return "packaged";
  return "fresh";
}
function frozenKind(f){
  const k=f.expiry?.freezeKind||"auto";
  if(k!=="auto")return k;
  if(isLeftover(f.expiry?.kind)||preparedWords.test(f.name))return "other";
  if(meatWords.test(f.name))return "meat";
  if(vegWords.test(f.name))return "vegetable";
  return "other";
}
function validDay(s){return typeof s==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&Number.isFinite(Date.parse(s+"T00:00:00Z"))&&new Date(s+"T00:00:00Z").toISOString().slice(0,10)===s;}
function dayNumber(s){return validDay(s)?Date.parse(s+"T00:00:00Z")/DAY_MS:null;}
function addDays(s,n){const d=dayNumber(s);return d===null?null:new Date((d+n)*DAY_MS).toISOString().slice(0,10);}
function daysBetween(a,b){const x=dayNumber(a),y=dayNumber(b);return x===null||y===null?null:y-x;}
function freshDays(name){
  const key=name.trim().toLowerCase().replace(/^(新鲜|冷藏)/,"").trim();
  const row=freshTable.find(([aliases])=>aliases.split("|").includes(key));
  return row?row[1]+(row[2]?1:0):null;
}
const ambientTable={"洋葱":20,"姜":30,"生姜":30,"土豆":20,"马铃薯":20,"红薯":21,"苹果":14,"橘子":10,"橙子":10,"onion":20,"ginger":30,"potato":20,"sweet potato":21,"apple":14,"orange":10};
function shelfName(name){return (name||"").trim().toLowerCase().replace(/^(新鲜|冷藏)/,"").trim();}
function shelfPlace(location,ambient="cool"){
  if(isFrozen(location))return null;
  if(isCold(location))return "cold";
  return ambient==="cool"?"ambient":null;
}
function shelfKey(name,location,ambient="cool"){
  const place=shelfPlace(location,ambient),key=shelfName(name);
  return place&&key?place+"|"+key:null;
}
function tableDays(name,location,ambient="cool"){
  const place=shelfPlace(location,ambient);
  if(place==="cold")return freshDays(name);
  const key=shelfName(name);return place==="ambient"&&Object.hasOwn(ambientTable,key)?ambientTable[key]:null;
}
function shelfDays(name,location,ambient="cool"){
  const key=shelfKey(name,location,ambient),value=key&&state.shelfDays?.[key];
  return Number.isInteger(value)&&value>=0&&value<=3650?value:tableDays(name,location,ambient);
}
function suggestedDate(name,kind,purchased,cooked,location,ambient="cool",daysOverride=null){
  if(isFrozen(location))return null;
  if(isLeftover(kind))return addDays(cooked,{leftover:2,leftmeat:3,leftrice:1}[kind]);
  if(kind!=="fresh"||!validDay(purchased)||!shelfPlace(location,ambient))return null;
  const days=daysOverride??shelfDays(name,location,ambient);return days===null?null:addDays(purchased,days);
}
function dateAlert(date,leftover=false,medicine=false){
  const days=daysBetween(today(),date);
  if(days===null)return null;
  if(days<0)return {type:"expired",label:(medicine?"已过期 · 不要再吃":leftover?"已过期 · 建议扔掉":"已过期")+" · "+date,icon:medicine?"⏰":"☹"};
  if(days<=(medicine?7:2))return {type:"soon",label:(medicine?"药片快到期":"快过期")+" · "+date,icon:"⏰"};
  return null;
}
function expiryInfo(f){
  const e=f.expiry,kind=e?.kind||inferKind(f.name);
  if((f.longTerm&&kind!=="medicine")||/^(生的?|未煮的)?大米$/.test(f.name.trim()))return null;
  if(e?.enabled===false)return null;
  if(isFrozen(f.location)){
    if(e?.dateMode!=="auto"&&e?.date){const info=dateAlert(e.date,isLeftover(kind),kind==="medicine");if(info)return info;}
    if(e?.muteFrozen||!["meat","vegetable"].includes(frozenKind(f)))return null;
    const since=e?.frozenOn||f.date||f.enteredDate,age=daysBetween(since,today());
    return age!==null&&age>=21?{type:"frozen",label:"冷冻已满 "+age+" 天 · 快吃我",icon:"❄"}:null;
  }
  let date=e?.date;
  if(!e||e.dateMode==="auto"||(!e.dateMode&&!e.date))date=suggestedDate(f.name,kind,f.date,e?.cookedOn,f.location,e?.ambientKind||"cool");
  if(kind==="fresh"&&shelfPlace(f.location,e?.ambientKind||"cool")==="ambient"&&Object.hasOwn(ambientTable,shelfName(f.name))){
    const days=daysBetween(today(),date);
    if(days!==null&&days<=0)return {type:"check",label:"检查一下 · "+date,icon:"🔎"};
    return null;
  }
  return dateAlert(date,isLeftover(kind),kind==="medicine");
}
function renderExpirySummary(){
  const alerts=state.foods.map(f=>({f,info:expiryInfo(f)})).filter(x=>x.info&&x.info.type!=="check");
  $("urgent-toggle").textContent="要赶紧吃 ("+alerts.length+")";
  const list=$("urgent-list");list.hidden=!urgentOpen;
  $("urgent-toggle").setAttribute("aria-expanded",String(urgentOpen));list.replaceChildren();
  if(!urgentOpen)return;
  if(!alerts.length){list.append(el("p","","暂时没有需要提醒的食材。"));return;}
  for(const {f,info} of alerts){
    const row=el("button","urgent-row");row.append(userEl("span","",recordDisplay(f)),el("span",""," · "+info.label));row.type="button";row.onclick=()=>openFood(f.id);list.append(row);
  }
}
function updateExpiryFields(){
  const enabled=$("reminder-enabled").checked&&(!$("long-term").checked||$("food-kind").value==="medicine");
  const kind=$("food-kind").value,location=$("location").value,frozen=isFrozen(location);
  $("food-kind").disabled=!enabled;$("expiry-date").disabled=!enabled;
  $("cooked-field").hidden=!isLeftover(kind);$("cooked-date").disabled=!enabled;
  $("freeze-fields").hidden=!frozen;$("freeze-fields").disabled=!enabled;
  $("freeze-now").hidden=!(expiryOriginal&&isLeftover(kind)&&!frozen);
  const ambient=$("ambient-kind").value||"cool",place=shelfPlace(location,ambient);
  $("ambient-field").hidden=kind!=="fresh"||isCold(location)||frozen;
  const key=kind==="fresh"?shelfKey($("name").value,location,ambient):null;
  $("shelf-field").hidden=!key||!enabled;
  $("shelf-days").disabled=!key||!enabled;
  if(key!==shelfFieldKey){shelfFieldKey=key||"";shelfTouched=false;shelfReset=false;}
  if(!shelfTouched)$("shelf-days").value=key?(shelfDays($("name").value,location,ambient)??""):"";
  const enteredDays=$("shelf-days").value===""?null:Number($("shelf-days").value);
  const override=shelfTouched&&Number.isInteger(enteredDays)&&enteredDays>=0&&enteredDays<=3650?enteredDays:null;
  const suggested=suggestedDate($("name").value,kind,$("use-date").checked?$("date").value:null,$("cooked-date").value,location,ambient,override);
  if(!expiryManual)$("expiry-date").value=enabled?(suggested||""):"";
  $("expiry-help").textContent=!enabled?"提醒已关闭。":frozen?"冷冻肉类和蔬菜满 21 天提示；其他默认长期。可手填到期日。":
    isLeftover(kind)?"按做好的日期计算，剩菜 2 天、剩肉 3 天、剩米饭 1 天。":
    kind!=="fresh"?"请按包装填写日期，也可以留空。":suggested?"按"+(place==="ambient"?"常温阴凉处":"冷藏")+"保存天数粗略建议，手填日期优先。":
    "没有可用的保存建议或购买日期，请手动填写，也可以留空。";
}
function openExpiry(f){
  expiryOriginal=f;kindManual=false;expiryLocation=$("location").value;
  shelfTouched=false;shelfReset=false;shelfFieldKey="";
  const e=f?.expiry,kind=e?.kind||inferKind(f?.name||"");
  expiryManual=!!e&&(e.dateMode==="manual"||(!e.dateMode&&!!e.date));
  $("reminder-enabled").checked=e?.enabled!==false;
  $("food-kind").value=kind;$("expiry-date").value=e?.date||"";
  $("cooked-date").value=e?.cookedOn||"";
  $("ambient-kind").value=e?.ambientKind||"cool";
  $("freeze-kind").value=e?.freezeKind||"auto";
  $("freeze-date").value=e?.frozenOn||(f&&isFrozen(f.location)?f.date||f.enteredDate||"":today())||"";
  $("mute-frozen").checked=!!e?.muteFrozen;
  updateExpiryFields();
}
function readExpiry(old,f){
  const frozen=isFrozen(f.location),wasFrozen=old&&isFrozen(old.location);
  return {...(old?.expiry||{}),kind:$("food-kind").value,enabled:$("reminder-enabled").checked,
    date:validDay($("expiry-date").value)?$("expiry-date").value:null,dateMode:expiryManual?"manual":"auto",
    cookedOn:validDay($("cooked-date").value)?$("cooked-date").value:null,ambientKind:$("ambient-kind").value||"cool",
    freezeKind:$("freeze-kind").value||"auto",frozenOn:frozen?($("freeze-date").value||today()):(wasFrozen?null:old?.expiry?.frozenOn||null),
    muteFrozen:$("mute-frozen").checked};
}
function commitShelfDays(f){
  if(!shelfTouched||$("food-kind").value!=="fresh")return;
  const key=shelfKey(f.name,f.location,$("ambient-kind").value||"cool");
  if(!key||key!==shelfFieldKey)return;
  const n=Number($("shelf-days").value);
  if(shelfReset){if(state.shelfDays)delete state.shelfDays[key];}
  else if($("shelf-days").value!==""&&Number.isInteger(n)&&n>=0&&n<=3650){
    if(!state.shelfDays)state.shelfDays={};state.shelfDays[key]=n;
  }
}
function onExpiryMove(f,oldLocation){
  if(isFrozen(f.location)&&!isFrozen(oldLocation)){
    const e=f.expiry||{kind:inferKind(f.name)};
    f.expiry={...e,frozenOn:today(),freezeKind:e.freezeKind||"auto"};
  }
}
function showOpeningAlert(){
  if(openingShown)return;openingShown=true;
  const count=state.foods.filter(f=>{const info=expiryInfo(f);return info&&info.type!=="check";}).length;
  if(count){$("opening-text").textContent="有 "+count+" 份食材需要留意，可以在冰箱顶部查看。";$("opening-alert").showModal();}
}
function setupStage2(){
  for(const button of document.querySelectorAll("[data-page]"))button.onclick=()=>showPage(button.dataset.page);
  $("urgent-toggle").onclick=()=>{urgentOpen=!urgentOpen;renderExpirySummary();};
  $("opening-close").onclick=()=>$("opening-alert").close();
  $("sound-enabled").checked=state.soundEnabled!==false;
  $("sound-enabled").onchange=()=>{state.soundEnabled=$("sound-enabled").checked;save();};
  $("expiry-date").addEventListener("input",()=>{expiryManual=true;});
  $("shelf-days").addEventListener("input",()=>{shelfTouched=true;shelfReset=false;updateExpiryFields();});
  $("shelf-reset").onclick=()=>{
    const location=$("location").value,ambient=$("ambient-kind").value;
    $("shelf-days").value=tableDays($("name").value,location,ambient)??"";
    shelfTouched=true;shelfReset=true;updateExpiryFields();
  };
  $("ambient-kind").onchange=updateExpiryFields;
  $("food-kind").onchange=()=>{kindManual=true;expiryManual=false;$("expiry-date").value="";if(isLeftover($("food-kind").value)&&!$("cooked-date").value)$("cooked-date").value=today();updateExpiryFields();};
  for(const id of ["long-term","reminder-enabled","use-date","date","name","cooked-date"])$(id).addEventListener("change",updateExpiryFields);
  $("location").addEventListener("change",()=>{
    const next=$("location").value;
    if(isFrozen(next)&&!isFrozen(expiryLocation))$("freeze-date").value=today();
    expiryLocation=next;updateExpiryFields();
  });
  $("name").addEventListener("input",()=>{
    if(!expiryOriginal&&!expiryManual&&!kindManual){const kind=inferKind($("name").value);if(kind!==$("food-kind").value){$("food-kind").value=kind;if(isLeftover(kind)&&!$("cooked-date").value)$("cooked-date").value=today();}}
    updateExpiryFields();
  });
  $("freeze-now").onclick=()=>{
    const f=expiryOriginal,zone=state.cabinets.find(c=>c.section==="frozen");
    if(!f||!zone)return;
    if(expiryInfo(f)?.type==="expired"||dateAlert($("expiry-date").value,true)?.type==="expired"){
      $("expiry-help").textContent="已过期，建议扔掉。";return;
    }
    $("location").value=zone.id;$("freeze-date").value=today();
    $("food-form").requestSubmit();
  };
  $("money-period").value=today().slice(0,7);$("money-period").onchange=()=>renderMoney();
  showPage("fridge",false);
  let lastDay=today();
  const refreshDay=()=>{if(today()!==lastDay){const previous=lastDay;lastDay=today();if($("money-period").value===previous.slice(0,7))$("money-period").value=lastDay.slice(0,7);render();}};
  if(typeof window.setInterval==="function")window.setInterval(refreshDay,60000);
  document.addEventListener?.("visibilitychange",refreshDay);
}
function showPage(page,scroll=true){
  if(!["fridge","money","eating","nutrition","health","friends","settings"].includes(page))return;
  if(page==="health"&&privateData.preferences.healthVisible===false)return;
  activePage=page;
  for(const p of ["fridge","money","eating","nutrition","health","friends","settings"])$("page-"+p).hidden=p!==page;
  for(const b of document.querySelectorAll("[data-page]")){
    if(b.dataset.page===page)b.setAttribute("aria-current","page");else b.removeAttribute("aria-current");
  }
  if(scroll)window.scrollTo(0,0);
  if(page==="money")renderMoney();
  if(page==="fridge")renderExpirySummary();
  if(page==="eating")renderRecipes();
  if(page==="nutrition"){renderNutritionPage();showDailyReward();}
  if(page==="health")renderHealthPage();
  if(page==="friends"&&typeof renderFriendsPage==="function")renderFriendsPage();
}
