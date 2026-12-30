"use strict";
// 原价和汇率快照一起保存在本地，显示币种的变化不会重算历史汇率。
const rateRequests=new Map();
let rateTarget=null,rateRequestToken=0,expenseTarget=null,deleteTarget=null;
let expenseEnglishTarget=null;
function expenseNameEntry(source,f,kind){
  if(kind==="food")return recordContentEntry(source);
  if(source.expenseTranslation)return contentEntry(f.name,source.expenseTranslation);
  return f.name===source.name?recordContentEntry(source):recordContentEntry(f);
}
function expenseDisplayName(source,f,kind){
  const entry=expenseNameEntry(source,f,kind);
  return uiLanguage==="en"?(entry.en||f.name):f.name;
}
function openExpenseEnglish(source,kind){
  const f=source.expenseEdit||source,entry=expenseNameEntry(source,f,kind);
  expenseEnglishTarget={source,kind};
  $("expense-english-original").textContent=f.name;
  $("expense-english").value=entry.en||"";
  $("expense-english-dialog").showModal();
}
function saveExpenseEnglish(){
  if(!expenseEnglishTarget)return;
  const {source,kind}=expenseEnglishTarget,f=source.expenseEdit||source;
  const entry={...expenseNameEntry(source,f,kind)};
  setContentManual(entry,"en",$("expense-english").value.trim());
  if(kind==="food"){source.contentTranslation=entry;source.englishName=entry.en;}
  else source.expenseTranslation=entry;
  expenseEnglishTarget=null;$("expense-english-dialog").close();save();
}
function fillCurrency(select,blank=false){
  select.replaceChildren();
  if(blank){const o=el("option","","请选择原币种");o.value="";select.append(o);}
  for(const code of codes){const o=el("option","",currencies[code].name+" "+code);o.value=code;select.append(o);}
}
function priceEntries(){
  return [...state.foods.map(source=>({source,kind:"food"})),...state.history.filter(f=>f&&typeof f==="object").map(source=>({source,kind:"history"}))]
    .filter(({source})=>!source.expenseDeleted)
    .map(entry=>({...entry,f:entry.source.expenseEdit||entry.source}))
    .filter(({f})=>Number.isFinite(f.price)&&f.price>=0);
}
function formatMoney(amount,code){
  if(!codes.includes(code)||!Number.isFinite(amount))return "";
  return currencies[code].symbol+amount.toLocaleString("en-US",{minimumFractionDigits:2,maximumFractionDigits:2});
}
function rateDateFor(f){return f.date||f.rateDate||f.enteredDate||today();}
function converted(f,code){
  if(!codes.includes(f.currency))return null;
  if(f.currency===code)return f.price;
  const rate=f.snapshot?.rates?.[code];
  return Number.isFinite(rate)&&rate>0?f.price*rate:null;
}
function syncMoneyMonths(all){
  const select=$("money-period"),current=today().slice(0,7),previous=select.value;
  const months=new Set([current]);
  for(const {f} of all){if(validDay(f.date))months.add(f.date.slice(0,7));}
  select.replaceChildren();
  for(const month of [current,...[...months].filter(m=>m!==current).sort().reverse()]){
    const [year,number]=month.split("-");const o=el("option","",year+" 年 "+Number(number)+" 月"+(month===current?" · 本月":""));o.value=month;select.append(o);
  }
  select.value=months.has(previous)?previous:current;
}
function renderMoney(){
  $("default-currency").value=state.defaultCurrency;
  const list=$("price-records");list.replaceChildren();
  const all=priceEntries();syncMoneyMonths(all);const month=$("money-period").value||today().slice(0,7);
  const entries=all.filter(({f})=>validDay(f.date)&&f.date.slice(0,7)===month);
  const undated=all.filter(({f})=>!validDay(f.date));
  let total=0,missing=0;
  function addRow({f,source,kind}){
    const value=converted(f,state.defaultCurrency);
    const row=el("div","money-row");
    const text=el("div","money-detail");
    const original=f.currency?formatMoney(f.price,f.currency):String(f.price)+"（币种待确认）";
    const convertedText=value!==null&&f.currency!==state.defaultCurrency?"（约 "+formatMoney(value,state.defaultCurrency)+"）":"";
    const name=userEl("strong","",expenseDisplayName(source,f,kind));text.append(name);if(kind==="history")text.append(el("small","","已移除"));text.append(el("div","",original+convertedText));
    if(f.snapshot?.requestedDate){
      const actual=[...new Set(Object.values(f.snapshot.dates||{}))].join("、");
      text.append(el("small","", "汇率参考 "+f.snapshot.requestedDate+(f.snapshot.source==="manual"?" · 手动":" · Frankfurter"+(actual?" · 报价 "+actual:""))));
    }
    const btn=el("button","mini",f.currency?"查看 / 补填汇率":"确认原币种");btn.type="button";btn.onclick=()=>openRate(f);
    const edit=el("button","mini","编辑"),remove=el("button","mini","删除");
    edit.type=remove.type="button";edit.onclick=()=>openExpense(source);remove.onclick=()=>confirmExpenseDelete(source);
    const english=el("button","mini","编辑英文名称");english.type="button";english.onclick=()=>openExpenseEnglish(source,kind);
    const actions=el("div","expense-actions");actions.append(btn,edit,english,remove);row.append(text,actions);list.append(row);
  }
  for(const entry of entries){const value=converted(entry.f,state.defaultCurrency);if(value===null)missing++;else total+=value;addRow(entry);}
  $("total").textContent=(month===today().slice(0,7)?"本月合计 ":month+" 合计 ")+formatMoney(total,state.defaultCurrency)+(missing?"（另有 "+missing+" 笔待确认或缺汇率，未计入）":"")+" · 含已移除记录";
  if(!entries.length)list.append(el("p","money-note","这个月还没有价格记录。"));
  if(undated.length){list.append(el("h3","","日期不详"),el("p","money-note","价格仅供参考，不计入任何月份。"));for(const entry of undated)addRow(entry);}
}
function openExpense(source){
  expenseTarget=source;const f=source.expenseEdit||source;
  $("expense-name").value=f.name||"";$("expense-price").value=f.price;
  fillCurrency($("expense-currency"),true);$("expense-currency").value=f.currency||"";
  $("expense-date").value=validDay(f.date)?f.date:"";$("expense-dialog").showModal();
}
function confirmExpenseDelete(source){
  deleteTarget=source;$("expense-delete-text").textContent=(source.expenseEdit||source).name;
  $("expense-delete-dialog").showModal();
}
function setupExpenses(){
  $("expense-english-cancel").onclick=()=>{expenseEnglishTarget=null;$("expense-english-dialog").close();};
  $("expense-english-form").onsubmit=e=>{e.preventDefault();saveExpenseEnglish();};
  $("expense-cancel").onclick=()=>{expenseTarget=null;$("expense-dialog").close();};
  $("expense-form").onsubmit=e=>{
    e.preventDefault();if(!expenseTarget)return;
    const old=expenseTarget.expenseEdit||expenseTarget,price=Number($("expense-price").value),currency=$("expense-currency").value,date=$("expense-date").value;
    if(!codes.includes(currency)||!Number.isFinite(price)||price<0||!$("expense-name").value.trim())return;
    const same=old.currency===currency&&(old.date||null)===(date||null);
    const f={name:$("expense-name").value.trim(),price,currency,date:validDay(date)?date:null,
      enteredDate:old.enteredDate||null,rateDate:same?old.rateDate||null:null,snapshot:same?old.snapshot||null:null};
    expenseTarget.expenseEdit=f;expenseTarget=null;$("expense-dialog").close();save();
    if(!f.snapshot&&(f.date||f.enteredDate||f.rateDate))queueRates(f);
  };
  $("expense-delete-cancel").onclick=()=>{deleteTarget=null;$("expense-delete-dialog").close();};
  $("expense-delete-confirm").onclick=()=>{if(deleteTarget)deleteTarget.expenseDeleted=true;deleteTarget=null;$("expense-delete-dialog").close();save();};
}
async function fetchSnapshot(base,date){
  const key=base+"|"+date;
  if(rateRequests.has(key))return rateRequests.get(key);
  const request=(async()=>{
    const quotes=codes.filter(c=>c!==base);
    const url="https://api.frankfurter.dev/v2/rates?base="+base+"&quotes="+quotes.join(",")+"&date="+date;
    const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),10000);
    try{
      const response=await fetch(url,{signal:controller.signal});
      if(!response.ok)throw Error("汇率服务暂不可用");
      const rows=await response.json();
      if(!Array.isArray(rows))throw Error("汇率格式不正确");
      const rates={[base]:1},dates={};
      for(const row of rows){
        if(row.base===base&&quotes.includes(row.quote)&&Number.isFinite(row.rate)&&row.rate>0&&typeof row.date==="string"){
          rates[row.quote]=row.rate;dates[row.quote]=row.date;
        }
      }
      if(!quotes.every(c=>Number.isFinite(rates[c])&&rates[c]>0))throw Error("汇率不完整");
      return {base,requestedDate:date,rates,dates,source:"frankfurter"};
    }finally{clearTimeout(timer);}
  })();
  rateRequests.set(key,request);
  try{return await request;}finally{rateRequests.delete(key);}
}
async function queueRates(f){
  const base=f.currency,date=rateDateFor(f);
  notify("正在查询 "+date+" 的参考汇率。");
  try{
    const snapshot=await fetchSnapshot(base,date);
    if(f.currency===base&&rateDateFor(f)===date&&!f.snapshot&&priceEntries().some(e=>e.f===f)){
      f.snapshot=snapshot;save();notify("汇率已固定保存。");
    }
  }catch{
    notify("未能取得汇率。原价已保存，请在花费区手动补填汇率。");
    renderMoney();
  }
}
function manualFields(){
  const base=$("rate-currency").value,root=$("manual-rates");root.replaceChildren();
  if(!codes.includes(base))return;
  const snapshot=rateTarget?.snapshot;
  const same=snapshot&&snapshot.base===base&&snapshot.requestedDate===$("rate-date").value;
  for(const code of codes.filter(c=>c!==base)){
    const label=el("label","", "1 "+base+" = 多少 "+code);
    const input=el("input");input.type="number";input.min="0.000000001";input.step="any";input.dataset.code=code;
    if(same&&Number.isFinite(snapshot.rates[code]))input.value=String(snapshot.rates[code]);
    label.append(input);root.append(label);
  }
}
function openRate(f){
  rateTarget=f;rateRequestToken++;
  fillCurrency($("rate-currency"),true);$("rate-currency").value=f.currency||"";
  $("rate-date").value=rateDateFor(f);$("rate-date").disabled=!!f.date;
  $("rate-description").replaceChildren(userEl("span","",f.name),el("span",""," · 原价 "+f.price+(f.date?"。按购买日期查询。":"。日期不详，不计入月份。汇率参考日期仅用于换算。")));
  $("rate-message").textContent="";manualFields();$("rate-dialog").showModal();
}
function setupMoney(){
  setupExpenses();
  fillCurrency($("default-currency"));fillCurrency($("currency"),true);
  $("default-currency").onchange=()=>{
    if(codes.includes($("default-currency").value)){state.defaultCurrency=$("default-currency").value;save();
      for(const {f} of priceEntries())if(f.currency&&!f.snapshot&&(f.date||f.enteredDate||f.rateDate))queueRates(f);
    }
  };
  $("rate-currency").onchange=()=>{rateRequestToken++;manualFields();$("rate-message").textContent="";};
  $("rate-date").onchange=()=>{rateRequestToken++;manualFields();$("rate-message").textContent="";};
  $("rate-cancel").onclick=()=>{rateRequestToken++;rateTarget=null;$("rate-dialog").close();};
  $("rate-dialog").addEventListener("cancel",()=>{rateRequestToken++;rateTarget=null;});
  $("rate-fetch").onclick=async()=>{
    const base=$("rate-currency").value,date=$("rate-date").value,token=++rateRequestToken;
    if(!codes.includes(base)||!date){$("rate-message").textContent="请先选择币种和日期。";return;}
    $("rate-message").textContent="正在查询……";
    try{
      const snapshot=await fetchSnapshot(base,date);
      if(token!==rateRequestToken||!rateTarget)return;
      for(const input of $("manual-rates").querySelectorAll("input"))input.value=String(snapshot.rates[input.dataset.code]);
      $("rate-message").textContent="已查询到汇率，参考日期 "+Object.values(snapshot.dates).join("、")+"。请点击保存。";
      $("rate-form").dataset.fetched=JSON.stringify(snapshot);
    }catch{if(token===rateRequestToken)$("rate-message").textContent="查询失败，请手动填写。";}
  };
  $("rate-form").addEventListener("submit",e=>{
    e.preventDefault();const base=$("rate-currency").value,date=$("rate-date").value;
    if(!rateTarget||!codes.includes(base)||!date)return;
    const rates={[base]:1};
    for(const input of $("manual-rates").querySelectorAll("input")){
      if(input.value==="")continue;
      const value=Number(input.value);if(!Number.isFinite(value)||value<=0){$("rate-message").textContent="汇率必须大于零。";return;}
      rates[input.dataset.code]=value;
    }
    let snapshot={base,requestedDate:date,rates,dates:{},source:"manual"};
    try{
      const fetched=JSON.parse($("rate-form").dataset.fetched||"null");
      if(fetched&&fetched.base===base&&fetched.requestedDate===date&&codes.every(c=>rates[c]===fetched.rates[c]))snapshot=fetched;
    }catch{}
    rateTarget.currency=base;rateTarget.rateDate=date;rateTarget.snapshot=snapshot;
    rateRequestToken++;rateTarget=null;delete $("rate-form").dataset.fetched;$("rate-dialog").close();save();
  });
}
