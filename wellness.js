"use strict";
const PERSONAL_KEY="little-fridge-personal-v1:local";
function newPersonal(){return {version:1,preferences:{healthVisible:true,weeklySound:false,defaultServings:null},profile:{height:161,age:null,sex:"",activity:"",target:null,kcal:null},weights:[],exercise:[],meals:[],goals:{},exerciseGoal:null,lastReportWeek:null};}
function validatePersonal(raw){
  if(!raw||raw.version!==1||!Array.isArray(raw.weights)||!Array.isArray(raw.exercise)||!Array.isArray(raw.meals))throw Error("个人备份格式不正确");
  const base=newPersonal(),d={...base,...raw,preferences:{...base.preferences,...raw.preferences},profile:{...base.profile,...raw.profile},goals:{...raw.goals}};
  if(d.weights.some(w=>!w||!validDay(w.date)||!Number.isFinite(w.kg)||w.kg<=0||w.kg>500)||
    d.exercise.some(x=>!x||!validDay(x.date)||!Number.isFinite(x.minutes)||x.minutes<=0||x.minutes>1440||!Array.isArray(x.moves))||
    d.meals.some(m=>!m||!validDay(m.date)||typeof m.name!=="string"||!m.total||typeof m.total!=="object"))throw Error("个人记录格式不正确");
  return d;
}
let privateData=newPersonal();
try{const saved=localStorage.getItem(PERSONAL_KEY);if(saved)privateData=validatePersonal(JSON.parse(saved));}catch{}
function savePrivate(){try{localStorage.setItem(PERSONAL_KEY,JSON.stringify(privateData));}catch{notify("个人记录保存失败，请导出备份。");return false;}return true;}
const nutrientKeys=["kcal","protein","carbs","fat","vegetables","fruit"];
const nutrientLabels={kcal:"热量 kcal",protein:"蛋白质 g",carbs:"碳水 g",fat:"脂肪 g",vegetables:"蔬菜 g",fruit:"水果 g"};
function mondayOf(date){const n=dayNumber(date);return n===null?null:addDays(date,-((new Date(n*DAY_MS).getUTCDay()+6)%7));}
function wellMeals(){
  const legacy=(Array.isArray(state.meals)?state.meals:[]).map((m,i)=>({
    ...m,total:{kcal:m.total},legacy:true,recordKey:"legacy:"+i,...privateData.mealOverrides?.["legacy:"+i]
  })).filter(m=>validDay(m.date));
  const personal=privateData.meals.map((m,i)=>({...m,recordKey:"personal:"+i}));
  return [...legacy,...personal].map(m=>{
    let items=m.items,factor=1;
    if(!Array.isArray(items)&&m.recipeId&&Number.isFinite(m.amount)){
      const r=recipesList().find(x=>x.id===m.recipeId);
      if(r&&nutritionCurrent(r)){
        items=r.nutrition.items;factor=m.mode==="percent"?m.amount/100:r.nutrition.servings>0?m.amount/r.nutrition.servings:0;
      }
    }
    if(!Array.isArray(items)||factor<=0)return m;
    const groups={fruit:0,vegetables:0};
    for(const i of items){
      if(!Number.isFinite(i.grams)||i.grams<0)continue;
      const category=categoryFor(i.name,i.category);
      if(category==="fruit")groups.fruit+=i.grams*factor;
      if(category==="vegetable")groups.vegetables+=i.grams*factor;
    }
    const total={...m.total};let reclassified=false;
    for(const k of ["fruit","vegetables"])if(groups[k]>0&&(!Number.isFinite(total[k])||total[k]===0)){total[k]=groups[k];reclassified=true;}
    return reclassified?{...m,total,partial:true,reclassified:true}:m;
  });
}
function sumMeals(meals){
  const values={},missing={};
  for(const k of nutrientKeys){values[k]=0;missing[k]=0;for(const m of meals){const n=m.total?.[k];if(Number.isFinite(n)&&n>=0)values[k]+=n;else missing[k]++;}}
  return {values,missing};
}
function showSum(root,meals){
  root.replaceChildren();const {values,missing}=sumMeals(meals);
  const grid=el("div","well-stats");
  for(const k of nutrientKeys){const cell=el("div","well-stat");cell.append(el("span","",nutrientLabels[k]),el("strong","",meals.length&&missing[k]===meals.length?"未记录":formatNutrient(values[k])+(missing[k]?" *":"")));grid.append(cell);}
  root.append(grid);if(nutrientKeys.some(k=>missing[k]>0)||meals.some(m=>m.partial))root.append(el("p","money-note","部分餐次的数据不完整或按现有食谱重新分类，合计可能偏低。"));
}
let mealEditKey=null,mealEditOriginal=null,mealEditFields={},mealEditTranslation=null,mealEditManual=false;
let wellNameTranslation=contentEntry(""),wellNameManual=false;
function mealPortion(m){
  if(m.portionAmount!=null)return {amount:m.portionAmount,unit:m.portionUnit||"份"};
  if(m.mode==="manual"&&Number.isFinite(m.items?.[0]?.grams))return {amount:m.items[0].grams,unit:"克"};
  return {amount:m.amount??null,unit:m.mode==="percent"?"比例":"份"};
}
function openMealEdit(key){
  const m=wellMeals().find(x=>x.recordKey===key);if(!m)return;
  mealEditKey=key;mealEditOriginal=JSON.parse(JSON.stringify(m));
  mealEditTranslation={...recordContentEntry(m)};mealEditManual=!!mealEditTranslation.manualEn;
  $("meal-edit-name").value=m.name;$("meal-edit-english").value=mealEditTranslation.en||"";
  $("meal-edit-type").value=m.type||"加餐";
  const portion=mealPortion(m);
  $("meal-edit-amount").value=portion.amount??"";
  $("meal-edit-unit").value=portion.unit;
  const root=$("meal-edit-nutrients");root.replaceChildren();mealEditFields={};
  for(const k of nutrientKeys){
    const label=el("label","",nutrientLabels[k]),input=el("input");
    input.type="number";input.min="0";input.step="any";input.value=m.total?.[k]??"";
    label.append(input);root.append(label);mealEditFields[k]=input;
  }
  $("meal-edit-message").textContent="";$("meal-edit-dialog").showModal();
}
function scaleMealEdit(){
  if(!mealEditOriginal)return;
  const original=mealEditOriginal,{amount:base,unit}=mealPortion(original),
    amount=numberField($("meal-edit-amount"));
  if(!(base>0)||!(amount>0)||$("meal-edit-unit").value!==unit)return;
  for(const k of nutrientKeys){
    const n=original.total?.[k];mealEditFields[k].value=Number.isFinite(n)?Math.round(n*amount/base*100)/100:"";
  }
}
function saveMealEdit(){
  const name=$("meal-edit-name").value.trim(),amount=numberField($("meal-edit-amount"));
  const total=Object.fromEntries(nutrientKeys.map(k=>[k,numberField(mealEditFields[k])]));
  if(!mealEditKey||!name||(amount!==null&&(!Number.isFinite(amount)||amount<=0))||
    !Number.isFinite(total.kcal)||Object.values(total).some(n=>n!==null&&(!Number.isFinite(n)||n<0))){
    $("meal-edit-message").textContent="请填写名称、有效摄入量和热量；其余未知项可留空。";return;
  }
  const original=mealEditOriginal,unit=$("meal-edit-unit").value;
  const translation=contentEntry(name,mealEditTranslation);
  if(mealEditManual)setContentManual(translation,"en",$("meal-edit-english").value.trim());
  const updated={...original,name,type:$("meal-edit-type").value,total,contentTranslation:translation,
    englishName:translation.en,portionAmount:amount,portionUnit:unit};
  const {amount:base,unit:oldUnit}=mealPortion(original);
  if(amount!==null&&unit===oldUnit&&["servings","percent"].includes(original.mode))updated.amount=amount;
  if(Array.isArray(original.items)&&base>0&&amount>0&&unit===oldUnit){
    updated.items=original.items.map(i=>({...i,grams:Number.isFinite(i.grams)?i.grams*amount/base:i.grams}));
  }
  if(original.mode==="manual"&&original.items?.length===1){
    updated.items=[{...updated.items[0],name,...(unit==="克"&&amount!==null?{grams:amount}:{})}];
  }
  if(unit!==oldUnit){updated.mode="manual";updated.amount=null;}
  delete updated.recordKey;delete updated.legacy;
  const key=mealEditKey;
  if(key.startsWith("legacy:")){
    const previous=privateData.mealOverrides;
    privateData.mealOverrides={...previous,[key]:updated};
    if(!savePrivate()){privateData.mealOverrides=previous;return;}
  }else{
    const i=Number(key.split(":")[1]),previous=privateData.meals[i];
    if(!previous)return;
    privateData.meals[i]=updated;
    if(!savePrivate()){privateData.meals[i]=previous;return;}
  }
  mealEditKey=null;$("meal-edit-dialog").close();renderNutritionPage();notify("本餐已保存。");
}
function setupMealEdit(){
  $("meal-edit-name").oninput=()=>{
    mealEditTranslation=contentEntry($("meal-edit-name").value.trim(),mealEditTranslation);
    if(!mealEditManual)$("meal-edit-english").value=mealEditTranslation.en||"";
  };
  $("meal-edit-english").oninput=()=>{mealEditManual=true;setContentManual(mealEditTranslation,"en",$("meal-edit-english").value.trim());};
  $("meal-edit-amount").oninput=scaleMealEdit;
  $("meal-edit-cancel").onclick=()=>{mealEditKey=null;$("meal-edit-dialog").close();};
  $("meal-edit-form").onsubmit=e=>{e.preventDefault();saveMealEdit();};
}
function mealRecordRow(m,showDate=false){
  const row=el("div","meal-record");
  if(showDate)row.append(el("span","",(uiLanguage==="en"?uiDate(m.date):m.date)+" · "));
  const type=({早:"早餐",中:"午餐",晚:"晚餐",加餐:"加餐"})[m.type]||m.type;
  row.append(el("span","",type),el("span",""," · "),userEl("span","",recordDisplay(m)),
    el("span",""," · "+(Number.isFinite(m.total.kcal)?formatNutrient(m.total.kcal)+" kcal（估计值）":"热量未记录")+(m.partial?" · 数据需核对":"")));
  const portion=mealPortion(m);
  if(portion.amount)row.append(el("span",""," · "+portion.amount+" "),el("span","",portion.unit));
  const edit=el("button","mini","编辑");edit.type="button";edit.onclick=()=>openMealEdit(m.recordKey);row.append(edit);
  return row;
}
function renderNutritionPage(){
  const meals=wellMeals(),todayMeals=meals.filter(m=>m.date===today());
  renderGoalFields();
  renderNutritionChart();
  showSum($("nutrition-today"),todayMeals);
  const sums=sumMeals(todayMeals);
  const suggested=goalSuggestions(privateData.profile,latestWeight()).values;
  for(const k of nutrientKeys){const goal=privateData.goals[k]??suggested[k];
    if(Number.isFinite(goal)&&goal>0&&!sums.missing[k]){
      const text=k==="kcal"?"今日摄入热量 "+formatNutrient(sums.values[k])+" kcal / 每日热量目标 "+formatNutrient(goal)+" kcal":
        nutrientLabels[k]+" · 今日 "+formatNutrient(sums.values[k])+" / 自设目标 "+formatNutrient(goal);
      $("nutrition-today").append(el("p","money-note",text));
    }
  }
  for(const m of todayMeals)$("nutrition-today").append(mealRecordRow(m));
  const history=meals.filter(m=>m.date!==today()).sort((a,b)=>b.date.localeCompare(a.date));
  if(history.length){
    const details=el("details","meal-history");details.append(el("summary","","历史饮食记录"));
    for(const m of history)details.append(mealRecordRow(m,true));$("nutrition-today").append(details);
  }
  const root=$("nutrition-week"),start=mondayOf(today()),previous=addDays(start,-7);
  root.replaceChildren(el("p","money-note","本周 "+start+" 起"));const box=el("div");showSum(box,meals.filter(m=>m.date>=start&&m.date<=today()));root.append(box,el("h3","","上周 "+previous+" 至 "+addDays(start,-1)));
  const prev=el("div");showSum(prev,meals.filter(m=>m.date>=previous&&m.date<start));root.append(prev);
}
function renderGoalFields(){
  const root=$("goal-fields");root.replaceChildren();
  const suggestion=goalSuggestions(privateData.profile,latestWeight());
  $("goal-source").textContent=suggestion.personalized?"初始建议参考成人维持热量估算，可自行修改。":Number.isFinite(privateData.profile.kcal)&&privateData.profile.kcal>0?"热量参考您设置的目标，其他目标按比例估算，可自行修改。":"资料不足，使用一般成人参考示例，可自行修改；不适用于未成年人。";
  $("goal-source").textContent+=" 已保存的目标优先。";
  for(const k of nutrientKeys){const label=el("label","",nutrientLabels[k]),input=el("input");input.type="number";input.min="1";input.step="any";input.id="goal-"+k;input.value=privateData.goals[k]??suggestion.values[k];label.append(input);root.append(label);}
}
function goalSuggestions(profile,kg){
  const estimate=maintenance(profile,kg),personalized=Number.isFinite(estimate)&&estimate>0;
  const kcal=Number.isFinite(profile.kcal)&&profile.kcal>0?profile.kcal:personalized?Math.round(estimate):2000;
  return {personalized,values:{kcal,protein:Math.round(kcal*.18/4),carbs:Math.round(kcal*.55/4),fat:Math.round(kcal*.27/9),vegetables:300,fruit:200}};
}
function nutritionTrend(meals,metric,end){
  const start=addDays(end,-6);
  return Array.from({length:7},(_,i)=>{
    const date=addDays(start,i),records=meals.filter(m=>m.date===date);
    const known=records.filter(m=>Number.isFinite(m.total?.[metric])&&m.total[metric]>=0);
    return {date,value:known.length?known.reduce((sum,m)=>sum+m.total[metric],0):null,partial:known.length<records.length||known.some(m=>m.partial)};
  });
}
function rewardEligible(meals,target){
  const types=new Set(meals.filter(m=>!m.partial&&Number.isFinite(m.total?.kcal)&&m.total.kcal>0).map(m=>m.type));
  if(!["早","中","晚"].every(t=>types.has(t))||!Number.isFinite(target)||target<=0||meals.some(m=>m.partial||!Number.isFinite(m.total?.kcal)))return false;
  const kcal=meals.reduce((s,m)=>s+m.total.kcal,0);
  return kcal>=target*.9&&kcal<=target*1.25;
}
function showDailyReward(){
  const day=today();if(privateData.preferences.rewardEnabled===false||privateData.lastRewardCheck===day)return;
  privateData.lastRewardCheck=day;savePrivate();
  const yesterday=addDays(day,-1),meals=wellMeals().filter(m=>m.date===yesterday);
  const suggested=goalSuggestions(privateData.profile,latestWeight());
  const target=privateData.goals.kcal??privateData.profile.kcal??(suggested.personalized?suggested.values.kcal:null);
  if(!rewardEligible(meals,target))return;
  $("reward-dialog").showModal();
  if(privateData.preferences.rewardSound&&state.soundEnabled!==false)playBubbleChimes();
}
function renderNutritionChart(){
  const root=$("nutrition-chart"),metric=$("nutrition-chart-metric").value||"kcal",days=nutritionTrend(wellMeals(),metric,today());
  root.replaceChildren();
  const goal=privateData.goals[metric]??goalSuggestions(privateData.profile,latestWeight()).values[metric];
  const values=days.filter(d=>d.value!==null).map(d=>d.value);
  if(!values.length){root.append(el("p","money-note","最近一周暂无此项记录。"));return;}
  const ns="http://www.w3.org/2000/svg",svg=document.createElementNS(ns,"svg");
  svg.setAttribute("viewBox","0 0 340 164");svg.setAttribute("role","img");svg.setAttribute("aria-label","最近七天 "+nutrientLabels[metric]+" 记录");
  const max=Math.max(1,...values,Number.isFinite(goal)?goal:0)*1.12;
  const x=i=>28+i*48,y=v=>126-v/max*106;
  function shape(tag,attrs,text){const n=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,v);if(text!==undefined)n.textContent=text;svg.append(n);}
  shape("line",{x1:28,y1:126,x2:316,y2:126,stroke:"currentColor",opacity:.5});
  if(Number.isFinite(goal)&&goal>0)shape("line",{x1:28,y1:y(goal),x2:316,y2:y(goal),stroke:"currentColor","stroke-dasharray":"4 4",opacity:.55});
  days.forEach((d,i)=>{
    shape("text",{x:x(i),y:146,"text-anchor":"middle",fill:"currentColor","font-size":10},uiDate(d.date,true));
    if(d.value===null)return;
    if(i>0&&days[i-1].value!==null)shape("line",{x1:x(i-1),y1:y(days[i-1].value),x2:x(i),y2:y(d.value),stroke:"var(--accent)","stroke-width":2});
    shape("circle",{cx:x(i),cy:y(d.value),r:4,fill:"var(--accent)"});
    shape("text",{x:x(i),y:Math.max(10,y(d.value)-8),"text-anchor":"middle",fill:"currentColor","font-size":10},formatNutrient(d.value)+(d.partial?"*":""));
  });
  root.append(svg,el("p","money-note","虚线为目标参考。无记录日期留空。* 表示部分数据未匹配或不完整。"));
}
function showWeeklyReport(){
  const start=mondayOf(today()),previous=addDays(start,-7);
  if(privateData.lastReportWeek===start)return;
  const meals=wellMeals().filter(m=>m.date>=previous&&m.date<start);
  if(!meals.length)return;
  const root=$("weekly-content");root.replaceChildren(el("p","money-note",previous+" 至 "+addDays(start,-1)+" · 估计值"));const box=el("div");showSum(box,meals);root.append(box,el("p","money-note","每天独立记录，无需为前一天的摄入挨饿补偿。"));
  privateData.lastReportWeek=start;savePrivate();$("weekly-dialog").showModal();
  if(privateData.preferences.weeklySound)playZoneMelody("girl");
}
function bmiValue(kg,cm){return Number.isFinite(kg)&&kg>0&&Number.isFinite(cm)&&cm>0?kg/(cm/100)**2:null;}
function bmiBand(bmi){return bmi<18.5?"过轻":bmi<25?"正常":bmi<30?"超重":"肥胖";}
function bmiBuddy(bmi){
  const band=bmi===null?"normal":bmi<18.5?"low":bmi<25?"normal":bmi<30?"over":"high";
  const button=el("button","bmi-buddy bmi-buddy-"+band);button.type="button";button.setAttribute("aria-label","点击播放加油角色的泡泡声");
  const leaves={low:"M38 17Q23 7 18 12Q22 22 37 21M39 16Q47 5 57 9Q54 19 40 21",
    normal:"M38 16Q24 2 17 7Q19 19 36 21M39 16Q46 1 58 5Q56 17 40 21",
    over:"M38 17Q25 3 17 8Q19 20 36 21M39 17Q51 6 60 10Q56 21 40 21",
    high:"M38 17Q28 3 20 7Q22 19 36 21M39 17Q50 3 57 7Q55 19 40 21"};
  const faces={low:"M18 34Q18 17 38 16Q58 17 58 34Q58 50 38 51Q18 50 18 34",
    normal:"M16 33Q16 16 38 16Q60 16 60 33Q60 51 38 51Q16 51 16 33",
    over:"M14 34Q14 17 38 17Q62 17 62 34Q62 51 38 51Q14 51 14 34",
    high:"M12 34Q12 17 38 17Q64 17 64 34Q64 51 38 51Q12 51 12 34"};
  const smile=band==="low"?"M34 40Q38 43 42 40":band==="normal"?"M33 39Q38 44 43 39":"M32 39Q38 46 44 39";
  button.innerHTML='<svg viewBox="0 0 76 56" aria-hidden="true"><path class="buddy-leaf" d="'+leaves[band]+'"/><path class="buddy-face" d="'+faces[band]+'"/><circle cx="29" cy="32" r="2.3" fill="#45505a"/><circle cx="47" cy="32" r="2.3" fill="#45505a"/><path d="'+smile+'" fill="none" stroke="#45505a" stroke-width="2" stroke-linecap="round"/></svg>';
  button.onclick=()=>{if(privateData.preferences.bmiSound!==false)playBubbleChimes();};return button;
}
function maintenance(p,kg){
  if(!Number.isFinite(kg)||kg<=0||!Number.isFinite(p.height)||p.height<=0||!Number.isFinite(p.age)||p.age<20||!["female","male"].includes(p.sex)||![1.2,1.375,1.55,1.725].includes(Number(p.activity)))return null;
  return (10*kg+6.25*p.height-5*p.age+(p.sex==="male"?5:-161))*Number(p.activity);
}
function latestWeight(){return [...privateData.weights].sort((a,b)=>b.date.localeCompare(a.date))[0]?.kg??null;}
function weeklyWeights(){
  const groups=new Map();for(const w of privateData.weights){const k=mondayOf(w.date);if(!k)continue;if(!groups.has(k))groups.set(k,[]);groups.get(k).push(w.kg);}
  return [...groups].sort((a,b)=>a[0].localeCompare(b[0])).map(([date,values])=>({date,kg:values.reduce((a,b)=>a+b,0)/values.length}));
}
const exerciseMoves=[
  ["臀桥","仰卧屈膝，脚踩地，缓慢抬起臀部再放下。",10,"次"],
  ["平板支撑","前臂撑地，身体保持舒适直线，正常呼吸。",15,"秒"],
  ["跪姿俯卧撑","双膝着垫，双手撑地，缓慢屈肘再推起。",8,"次"],
  ["深蹲","双脚自然分开，臀部向后坐，再缓缓站起。",10,"次"]
];
// 初学者动作的粗略强度系数。总时长按所选动作平均分配。
const moveMet={"臀桥":3,"平板支撑":3,"跪姿俯卧撑":3.5,"深蹲":3.5};
function exerciseEnergy(moves,minutes,kg){
  if(!moves.length||!Number.isFinite(minutes)||minutes<=0||!Number.isFinite(kg)||kg<=0)return null;
  const met=moves.reduce((sum,m)=>sum+(moveMet[m.name]||3),0)/moves.length;
  return 3.5*met*kg/200*minutes;
}
function renderHealthPage(){
  const p=privateData.profile;for(const k of ["height","age","sex","activity","target","kcal"])$("profile-"+k).value=p[k]??"";
  $("weight-date").value=today();$("exercise-date").value=today();$("exercise-goal").value=privateData.exerciseGoal??"";
  const root=$("bmi-panel"),kg=latestWeight(),bmi=bmiValue(kg,p.height);root.replaceChildren();
  const header=el("div","bmi-header"),status=el("div","bmi-status");header.append(status,bmiBuddy(p.age>=20?bmi:null));root.append(header);
  if(p.age>=20&&bmi!==null){
    status.append(el("p","","BMI "+bmi.toFixed(1)+" · "+bmiBand(bmi)),el("p","money-note","加油，按自己的节奏来 ♡"));
    const bar=el("div","bmi-bar");for(const [cls,t] of [["low","过轻"],["normal","正常"],["over","超重"],["high","肥胖"]])bar.append(el("span",cls,t));
    const marker=el("i","bmi-marker");marker.style.left=Math.max(2,Math.min(98,(bmi-12)/28*100))+"%";root.append(bar,marker);
  }else root.append(el("p","money-note","填写成人年龄（20 岁及以上）和体重后显示 BMI。"));
  root.append(el("p","money-note","BMI 仅为成人筛查参考，不代表体脂率。"));
  const m=maintenance(p,kg);$("maintenance-estimate").textContent=m===null?"资料不足，暂不估算维持热量。":"每日维持热量约 "+Math.round(m)+" kcal（估计值，可自行设置目标）。";
  renderWeightChart();renderExerciseSummary();
}
function renderWeightChart(){
  const root=$("weight-chart"),history=$("weight-history"),weeks=weeklyWeights();root.replaceChildren();history.replaceChildren();
  if(!weeks.length){root.append(el("p","money-note","还没有体重记录。"));return;}
  const ns="http://www.w3.org/2000/svg",svg=document.createElementNS(ns,"svg");svg.setAttribute("viewBox","0 0 320 130");svg.setAttribute("role","img");svg.setAttribute("aria-label","每周平均体重折线图");
  const min=Math.min(...weeks.map(w=>w.kg))-1,max=Math.max(...weeks.map(w=>w.kg))+1;
  const first=dayNumber(weeks[0].date),last=dayNumber(weeks.at(-1).date);
  const points=weeks.map(w=>[20+(dayNumber(w.date)-first)/Math.max(1,last-first)*280,105-(w.kg-min)/(max-min)*85]);
  const line=document.createElementNS(ns,"polyline");line.setAttribute("points",points.map(p=>p.join(",")).join(" "));line.setAttribute("fill","none");line.setAttribute("stroke","currentColor");line.setAttribute("stroke-width","2");svg.append(line);
  for(const [x,y] of points){const dot=document.createElementNS(ns,"circle");dot.setAttribute("cx",x);dot.setAttribute("cy",y);dot.setAttribute("r","4");dot.setAttribute("fill","currentColor");svg.append(dot);}
  root.append(svg);for(const w of weeks)history.append(el("p","money-note",w.date+" 当周 · "+w.kg.toFixed(1)+" kg"));
}
function renderExerciseSummary(){
  const start=mondayOf(today()),records=privateData.exercise.filter(x=>x.date>=start&&x.date<=today()),minutes=records.reduce((a,x)=>a+x.minutes,0);
  $("exercise-summary").textContent="本周完成 "+records.length+" 次，共 "+minutes+" 分钟"+(privateData.exerciseGoal!==null?" · 目标 "+privateData.exerciseGoal+" 次":"");
  const root=$("exercise-history");root.replaceChildren(el("p","money-note","消耗热量按动作强度粗估，假设各动作均分时长，仅供参考，不用于评价运动。"));for(const x of [...privateData.exercise].sort((a,b)=>b.date.localeCompare(a.date))){
    root.append(el("p","meal-record",x.date+" · "+x.minutes+" 分钟 · "+x.moves.map(m=>m.name+" "+m.amount+m.unit).join("、")+(Number.isFinite(x.kcal)?" · 消耗约 "+Math.round(x.kcal)+" kcal（估计值）":"")));
  }
}
let wellPending=null,wellDeductionFields=[],wellManualFields={};
function recipeForMeal(){return recipesList().find(r=>r.id===$("well-meal-recipe").value);}
function mealFactor(){
  const mode=$("well-meal-mode").value,n=numberField($("well-amount")),r=recipeForMeal();
  if(mode==="manual")return null;
  if(!Number.isFinite(n)||n<=0)return null;
  if(mode==="percent")return n<=100?n/100:null;
  return r?.nutrition?.servings>0?n/r.nutrition.servings:null;
}
function calculatedMeal(){
  const r=recipeForMeal(),factor=mealFactor();
  if(!r||!nutritionCurrent(r)||factor===null)return null;
  const {total,complete}=nutritionTotals(r.nutrition.items);if(!complete)return null;
  return Object.fromEntries(nutrientKeys.map(k=>[k,Number.isFinite(total[k])?total[k]*factor:null]));
}
function makeManualFields(values={}){
  const root=$("well-manual-fields");root.replaceChildren();wellManualFields={};
  for(const k of nutrientKeys){
    const l=el("label","",nutrientLabels[k]),i=el("input");i.type="number";i.min="0";i.step="any";i.value=values[k]??"";l.append(i);root.append(l);wellManualFields[k]=i;
  }
}
function mealTotal(){
  if($("well-meal-mode").value==="manual"||$("well-edit-nutrients").checked){
    const total=Object.fromEntries(nutrientKeys.map(k=>[k,numberField(wellManualFields[k])]));
    if($("well-meal-mode").value==="manual"){
      const grams=numberField($("well-food-grams")),category=$("well-food-category").value;
      if(Number.isFinite(grams)&&grams>=0){if(category==="fruit")total.fruit=grams;if(category==="vegetable")total.vegetables=grams;}
    }
    return total;
  }
  return calculatedMeal();
}
function updateWellPreview(){
  const t=mealTotal(),r=recipeForMeal();
  $("well-meal-preview").textContent=t&&Number.isFinite(t.kcal)?"本餐约 "+formatNutrient(t.kcal)+" kcal（估计值）":
    r&&!nutritionCurrent(r)?"此食谱尚无当前营养数据，请先估算或手动记录。":"请填写摄入量或手动营养数据。";
}
function drawWellDeductions(){
  const root=$("well-deductions"),r=recipeForMeal(),factor=mealFactor();root.replaceChildren();wellDeductionFields=[];
  if(!r||factor===null){root.append(el("p","money-note","本次不关联库存。"));return;}
  const items=nutritionCurrent(r)?r.nutrition.items:r.materials.map(estimateIngredient);
  for(const item of items){
    const row=el("div","well-deduction"),label=el("label"),sel=el("select");
    label.append(userEl("span","",item.name),el("span",""," · 使用库存"));
    const none=el("option","","不扣减");none.value="";sel.append(none);
    const matches=state.foods.filter(f=>!f.level&&f.quantity>0&&normalizeIngredient(f.name)===normalizeIngredient(item.name));
    for(const f of matches){const o=userEl("option","",f.name+" · "+f.quantity+translateUi(f.unit));o.value=f.id;sel.append(o);}
    label.append(sel);row.append(label);
    const amountLabel=el("label","","扣减数量（所选库存单位）"),amount=el("input");amount.type="number";amount.min="0";amount.step="any";amountLabel.append(amount);row.append(amountLabel);
    const suggest=()=>{const f=state.foods.find(x=>x.id===sel.value);amount.value=f&&Number.isFinite(item.grams)&&f.unit==="克"?item.grams*factor:f&&Number.isFinite(item.grams)&&f.unit==="斤"?item.grams*factor/500:"";};
    sel.onchange=suggest;root.append(row);wellDeductionFields.push({sel,amount});
  }
  root.append(el("p","money-note","只显示同名库存。选择后核对数量，确认记录时才扣减。"));
}
function refreshWellMeal(reset=false){
  const r=recipeForMeal(),mode=$("well-meal-mode").value;
  $("well-amount-label").hidden=mode==="manual";
  $("well-amount-label").firstChild.textContent=mode==="percent"?"整道菜百分比（0–100）":"吃了几份";
  $("well-edit-nutrients").disabled=mode==="manual";
  const manual=mode==="manual"||$("well-edit-nutrients").checked;
  $("well-manual-fields").hidden=!manual;
  $("well-food-classification").hidden=mode!=="manual";
  if(reset)makeManualFields(manual?calculatedMeal()||{}:{});
  drawWellDeductions();updateWellPreview();
}
function openWellMeal(){
  wellNameTranslation=contentEntry("");wellNameManual=false;$("well-meal-english").value="";
  const sel=$("well-meal-recipe");sel.replaceChildren();const blank=el("option","","手动记录其他食物");blank.value="";sel.append(blank);
  for(const r of visibleRecipes()){const o=userEl("option","",recipeDisplay(r,"title"));o.value=r.id;sel.append(o);}
  sel.value="";$("well-meal-date").value=today();$("well-meal-name").value="";$("well-meal-mode").value="manual";$("well-amount").value="1";$("well-edit-nutrients").checked=false;
  $("well-food-grams").value="";fillCategorySelect($("well-food-category"),"unknown");
  refreshWellMeal(true);$("well-meal-dialog").showModal();
}
function prepareWellMeal(){
  const name=$("well-meal-name").value.trim(),total=mealTotal(),mode=$("well-meal-mode").value;
  if(!validDay($("well-meal-date").value)||!name||!total||!Number.isFinite(total.kcal)||Object.values(total).some(n=>n!==null&&(!Number.isFinite(n)||n<0))||
    (mode!=="manual"&&mealFactor()===null)){$("well-meal-preview").textContent="请填写名称、有效摄入量和热量；其余未知项可留空。";return;}
  const deductions=new Map();
  for(const {sel,amount} of wellDeductionFields){
    if(!sel.value)continue;const n=numberField(amount);if(!Number.isFinite(n)||n<=0){$("well-meal-preview").textContent="请填写所选库存的扣减数量。";return;}
    deductions.set(sel.value,(deductions.get(sel.value)||0)+n);
  }
  for(const [id,n] of deductions){const f=state.foods.find(x=>x.id===id);if(!f||f.level||n>f.quantity+1e-8){$("well-meal-preview").textContent="扣减数量超过库存，请修改。";return;}}
  const r=recipeForMeal(),partial=mode!=="manual"&&r&&nutritionCurrent(r)?nutritionTotals(r.nutrition.items).unmatched||nutritionTotals(r.nutrition.items).categoryIncomplete:false;
  const items=mode==="manual"?[{name,category:$("well-food-category").value,grams:numberField($("well-food-grams"))}]:
    r&&nutritionCurrent(r)?r.nutrition.items.map(i=>({name:i.name,category:categoryFor(i.name,i.category),grams:Number.isFinite(i.grams)?i.grams*mealFactor():null})):[];
  const translation=contentEntry(name,wellNameTranslation);
  if(wellNameManual)setContentManual(translation,"en",$("well-meal-english").value.trim());
  else if(wellNameTranslation.source===name&&wellNameTranslation.en)translation.en=wellNameTranslation.en;
  wellPending={record:{id:uid(),date:$("well-meal-date").value,type:$("well-meal-type").value,name,contentTranslation:translation,englishName:translation.en,total,recipeId:r?.id||null,mode,partial:!!partial,amount:mode==="manual"?null:numberField($("well-amount")),items},deductions};
  $("well-confirm-text").replaceChildren(userEl("span","",name),el("span",""," · 约 "+formatNutrient(total.kcal)+" kcal。请核对实际消耗。"));
  const root=$("well-confirm-deductions");root.replaceChildren();
  if(!deductions.size)root.append(el("p","","本次不扣减库存。"));
  for(const [id,n] of deductions){const f=state.foods.find(x=>x.id===id),row=el("p");row.append(userEl("span","",f.name),el("span",""," · "+n+" "+translateUi(f.unit)));root.append(row);}
  $("well-meal-dialog").close();$("well-confirm-dialog").showModal();
}
function confirmWellMeal(){
  if(!wellPending)return;
  const {record,deductions}=wellPending;
  for(const [id,n] of deductions){const f=state.foods.find(x=>x.id===id);if(!f||f.level||n>f.quantity+1e-8){
    $("well-confirm-dialog").close();$("well-meal-dialog").showModal();$("well-meal-preview").textContent="库存已变化，请重新核对。";return;
  }}
  privateData.meals.push(record);
  if(!savePrivate()){privateData.meals.pop();return;}
  for(const [id,n] of deductions){
    const f=state.foods.find(x=>x.id===id);f.quantity=Math.round((f.quantity-n)*1e8)/1e8;
    if(f.quantity<=0){state.history.push({...f,quantity:n,outcome:"吃完了",removedDate:today()});state.foods=state.foods.filter(x=>x.id!==id);}
  }
  if(deductions.size)save();
  wellPending=null;$("well-confirm-dialog").close();renderNutritionPage();notify("本餐已保存。");
}

function syncWellnessSettings(){
  $("health-visible").checked=privateData.preferences.healthVisible!==false;
  $("weekly-sound").checked=privateData.preferences.weeklySound===true;
  $("reward-enabled").checked=privateData.preferences.rewardEnabled!==false;
  $("reward-sound").checked=privateData.preferences.rewardSound===true;
  $("bmi-sound").checked=privateData.preferences.bmiSound!==false;
  const button=document.querySelector('[data-page="health"]');if(button)button.hidden=!$("health-visible").checked;
}
function setupWellness(){
  setupMealEdit();syncWellnessSettings();renderGoalFields();
  $("nutrition-chart-metric").onchange=renderNutritionChart;
  for(const [id,key] of [["reward-enabled","rewardEnabled"],["reward-sound","rewardSound"],["bmi-sound","bmiSound"]])
    $(id).onchange=()=>{privateData.preferences[key]=$(id).checked;savePrivate();};
  $("reward-close").onclick=()=>$("reward-dialog").close();
  let manualCategoryChanged=false;
  $("well-food-category").onchange=()=>{manualCategoryChanged=true;};
  $("well-meal-name").addEventListener("input",()=>{
    const name=$("well-meal-name").value.trim();
    if(!manualCategoryChanged)$("well-food-category").value=categoryForRecordedName(name);
    wellNameTranslation=contentEntry(name,wellNameTranslation);
    if(!wellNameManual)$("well-meal-english").value=wellNameTranslation.en||"";
  });
  $("well-meal-english").oninput=()=>{wellNameManual=true;setContentManual(wellNameTranslation,"en",$("well-meal-english").value.trim());};
  $("well-meal-add").addEventListener("click",()=>{manualCategoryChanged=false;});
  $("well-food-grams").oninput=updateWellPreview;
  $("health-visible").onchange=()=>{privateData.preferences.healthVisible=$("health-visible").checked;savePrivate();syncWellnessSettings();if(!privateData.preferences.healthVisible&&activePage==="health")showPage("settings");};
  $("weekly-sound").onchange=()=>{privateData.preferences.weeklySound=$("weekly-sound").checked;savePrivate();};
  $("goals-form").onsubmit=e=>{e.preventDefault();for(const k of nutrientKeys){const n=numberField($("goal-"+k));if(n!==null&&(!Number.isFinite(n)||n<=0))return;}privateData.goals=Object.fromEntries(nutrientKeys.map(k=>[k,numberField($("goal-"+k))]));savePrivate();notify("每日目标已保存，不跨日扣减。");};
  $("profile-form").onsubmit=e=>{
    e.preventDefault();const p={height:numberField($("profile-height")),age:numberField($("profile-age")),sex:$("profile-sex").value,activity:$("profile-activity").value,target:numberField($("profile-target")),kcal:numberField($("profile-kcal"))};
    if(!Number.isFinite(p.height)||p.height<80||p.height>250)return;
    privateData.profile=p;savePrivate();renderHealthPage();notify("个人资料已保存在当前浏览器。");
  };
  $("weight-form").onsubmit=e=>{
    e.preventDefault();const date=$("weight-date").value,kg=numberField($("weight-value"));if(!validDay(date)||!Number.isFinite(kg)||kg<=0||kg>500)return;
    const existing=privateData.weights.find(w=>w.date===date);if(existing){if(!uiConfirm("这一天已有体重记录，更新为本次填写的数值吗？"))return;existing.kg=kg;}else privateData.weights.push({date,kg});
    savePrivate();$("weight-value").value="";renderHealthPage();notify("体重已记录。");
  };
  const guide=$("exercise-guide"),options=$("exercise-options");guide.replaceChildren();options.replaceChildren();
  for(const [name,description,n,unit] of exerciseMoves){
    const card=el("div","meal-record");card.append(el("strong","",name),el("p","",description),el("p","money-note","建议 "+n+unit+"，可按舒适程度调整。"));guide.append(card);
    const row=el("div","well-exercise-row"),l=el("label","check"),check=el("input");check.type="checkbox";check.dataset.move=name;l.append(check,el("span","",name));
    const a=el("label","","实际 "+unit),input=el("input");input.type="number";input.min="1";input.step="1";input.value=n;input.dataset.amount=name;a.append(input);row.append(l,a);options.append(row);
  }
  $("exercise-goal-form").onsubmit=e=>{e.preventDefault();const n=numberField($("exercise-goal"));if(n!==null&&(!Number.isInteger(n)||n<0||n>100))return;privateData.exerciseGoal=n;savePrivate();renderExerciseSummary();};
  $("exercise-form").onsubmit=e=>{
    e.preventDefault();const date=$("exercise-date").value,minutes=numberField($("exercise-minutes"));
    const moves=[...options.querySelectorAll("[data-move]")].filter(c=>c.checked).map(c=>{const spec=exerciseMoves.find(m=>m[0]===c.dataset.move);const input=[...options.querySelectorAll("[data-amount]")].find(i=>i.dataset.amount===c.dataset.move);return {name:spec[0],amount:Number(input.value),unit:spec[3]};});
    if(!validDay(date)||!Number.isFinite(minutes)||minutes<=0||minutes>1440||!$("exercise-done").checked||!moves.length||moves.some(m=>!Number.isInteger(m.amount)||m.amount<=0)){notify("请选择完成的动作，并填写实际次数或秒数。");return;}
    const kg=latestWeight(),kcal=exerciseEnergy(moves,minutes,kg);
    privateData.exercise.push({id:uid(),date,minutes,moves,kcal});savePrivate();$("exercise-done").checked=false;
    for(const c of options.querySelectorAll("[data-move]"))c.checked=false;
    renderExerciseSummary();notify("运动记录已保存。");
  };
  $("well-meal-add").onclick=openWellMeal;$("well-meal-cancel").onclick=()=>$("well-meal-dialog").close();
  $("well-meal-recipe").onchange=()=>{
    const r=recipeForMeal();$("well-meal-name").value=r?.title||"";$("well-meal-mode").value=r?(r.nutrition?.servings?"servings":"percent"):"manual";
    wellNameManual=false;wellNameTranslation=contentEntry(r?.title||"");
    if(r)wellNameTranslation.en=r.presetEnglish?.title||r.contentTranslations?.title?.en||wellNameTranslation.en;
    $("well-meal-english").value=wellNameTranslation.en||"";
    $("well-amount").value=r?.nutrition?.servings?"1":"100";$("well-edit-nutrients").checked=false;refreshWellMeal(true);
  };
  $("well-meal-mode").onchange=()=>{$("well-amount").value=$("well-meal-mode").value==="percent"?"100":"1";refreshWellMeal(true);};
  $("well-amount").oninput=()=>{if($("well-edit-nutrients").checked)makeManualFields(calculatedMeal()||{});drawWellDeductions();updateWellPreview();};
  $("well-edit-nutrients").onchange=()=>{const manual=$("well-meal-mode").value==="manual"||$("well-edit-nutrients").checked;$("well-manual-fields").hidden=!manual;if(manual)makeManualFields(calculatedMeal()||{});updateWellPreview();};
  $("well-manual-fields").oninput=updateWellPreview;
  $("well-estimate-link").onclick=()=>{const r=recipeForMeal();if(!r){$("well-meal-preview").textContent="请先选择食谱。";return;}$("well-meal-dialog").close();openNutrient(r.id);};
  $("well-meal-form").onsubmit=e=>{e.preventDefault();prepareWellMeal();};
  $("well-back").onclick=()=>{$("well-confirm-dialog").close();$("well-meal-dialog").showModal();};
  $("well-confirm").onclick=confirmWellMeal;
  $("weekly-close").onclick=()=>$("weekly-dialog").close();$("weekly-play").onclick=()=>playZoneMelody("girl");
  $("nutrition-config-save").onclick=()=>{
    const url=$("ai-nutrition-url").value.trim();
    if(url){try{const u=new URL(url);if(u.protocol!=="https:"&&!(u.protocol==="http:"&&["localhost","127.0.0.1"].includes(u.hostname)))throw Error();if(u.username||u.password)throw Error();}catch{notify("AI 地址须为 HTTPS 或本机 HTTP，且不能包含账号密码。");return;}}
    aiNutritionUrl=url;notify("AI 接口设置仅在本次打开期间有效。");
  };
  $("usda-check").onclick=checkUsdaService;
  $("private-export").onclick=()=>{
    const blob=new Blob([JSON.stringify(privateData,null,2)],{type:"application/json"}),url=URL.createObjectURL(blob),a=el("a");a.href=url;a.download="我的小冰箱-个人-"+today()+".json";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  };
  $("private-import").onclick=()=>$("private-file").click();
  $("private-file").onchange=async()=>{
    const file=$("private-file").files[0];$("private-file").value="";if(!file)return;
    try{const d=validatePersonal(JSON.parse(await file.text()));if(!uiConfirm("导入将替换当前个人营养和健康记录。继续吗？"))return;
      const old=privateData;privateData=d;if(!savePrivate()){privateData=old;return;}syncWellnessSettings();renderGoalFields();notify("个人备份已导入。");
    }catch{notify("无法导入，请选择有效的个人备份。");}
  };
}
