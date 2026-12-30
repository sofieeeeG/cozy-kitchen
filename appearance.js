"use strict";
// 外观偏好与食材记录分开存放。
const APPEARANCE_KEY="little-fridge-appearance-v1";
const defaultBackgrounds={green:"#E4F4E4",purple:"#EEE1FF",pink:"#FFE1E8",cream:"#FFF5DC",blue:"#DDF2FF",dark:"#15161C"};
const woodColors={light:"#E8C993",walnut:"#936545",charcoal:"#555963",bluegray:"#596780"};
const grains=["horizontal","vertical","diagonal","plank"];
let appearancePrefs={backgrounds:{},woods:{}},woodTarget=null;
function loadAppearance(){
  try{
    const p=JSON.parse(localStorage.getItem(APPEARANCE_KEY)||"null");
    if(p&&p.backgrounds&&p.woods)appearancePrefs=p;
  }catch{}
}
function storeAppearance(){
  try{localStorage.setItem(APPEARANCE_KEY,JSON.stringify(appearancePrefs));}
  catch{notify("外观偏好未能保存。");}
}
function validHex(v){return typeof v==="string"&&/^#[0-9a-f]{6}$/i.test(v);}
function luminance(hex){
  const rgb=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);
  return rgb[0]*.2126+rgb[1]*.7152+rgb[2]*.0722;
}
function currentWood(id){
  const p=appearancePrefs.woods[state.theme+":"+id];
  return {color:p&&Object.hasOwn(woodColors,p.color)?p.color:(state.theme==="dark"?"bluegray":"light"),grain:p&&grains.includes(p.grain)?p.grain:"horizontal"};
}
function applyWood(node,id){
  const p=currentWood(id);node.dataset.wood=p.color;node.dataset.grain=p.grain;
}
function applyAppearance(){
  const root=document.documentElement,custom=appearancePrefs.backgrounds[state.theme];
  const bg=validHex(custom)?custom:defaultBackgrounds[state.theme];
  root.style.setProperty("--bg",bg);
  const themeMeta=document.querySelector('meta[name="theme-color"]');
  if(themeMeta)themeMeta.content=bg;
  root.style.setProperty("--page-ink",luminance(bg)<.32?"#f5f2ec":"#30343b");
  $("background-color").value=bg;
}
function surfaceColor(location){
  if(location==="box")return state.theme==="dark"?"#43485E":"#F4DFBB";
  if(location==="trash")return state.theme==="dark"?"#43485E":"#F1D7CE";
  const c=state.cabinets.find(x=>x.id===location);
  if(c?.section==="outside")return woodColors[currentWood(c.id).color];
  return {green:"#F4F8EE",purple:"#F6EFFA",pink:"#FFF0F3",cream:"#FFF4DF",blue:"#EDF7FC",dark:"#292D40"}[state.theme]||"#FFFFFF";
}
function colorStyle(node,hex,location){
  if(!validHex(hex))return;
  const fg=luminance(hex),bg=luminance(surfaceColor(location));
  const contrast=(Math.max(fg,bg)+.05)/(Math.min(fg,bg)+.05);
  node.style.setProperty("--food-color",hex);
  node.style.setProperty("--stroke",contrast<4.5?"2px":contrast<6?"1.4px":".7px");
  node.style.setProperty("--stroke-color",fg>.28?"#302b35":"#fff6df");
  node.style.setProperty("--text-shadow",contrast<4.5?"0 0 2px "+(fg>.28?"#302b35":"#fff6df"):"none");
}
function openWood(id){
  woodTarget=id;const p=currentWood(id);
  $("wood-color").value=p.color;$("wood-grain").value=p.grain;
  woodPreview();$("wood-dialog").showModal();
}
function woodPreview(){
  const n=$("wood-preview");n.dataset.wood=$("wood-color").value;n.dataset.grain=$("wood-grain").value;
}
function setupAppearance(){
  loadAppearance();
  if(themes.includes(appearancePrefs.theme))state.theme=appearancePrefs.theme;
  const colorSelect=$("default-food-color");colorSelect.replaceChildren();
  for(const [name,hex] of Object.entries(palette)){const o=el("option","",name);o.value=hex;colorSelect.append(o);}
  colorSelect.value=validHex(appearancePrefs.foodColor)&&Object.values(palette).includes(appearancePrefs.foodColor)?appearancePrefs.foodColor:palette.绿;
  $("default-food-font").value=fonts.includes(appearancePrefs.foodFont)?appearancePrefs.foodFont:"round";
  colorSelect.onchange=()=>{if(Object.values(palette).includes(colorSelect.value)){appearancePrefs.foodColor=colorSelect.value;storeAppearance();}};
  $("default-food-font").onchange=()=>{if(fonts.includes($("default-food-font").value)){appearancePrefs.foodFont=$("default-food-font").value;storeAppearance();}};
  $("background-color").oninput=()=>{
    const value=$("background-color").value;
    if(validHex(value)){appearancePrefs.backgrounds[state.theme]=value;applyAppearance();storeAppearance();}
  };
  $("background-reset").onclick=()=>{delete appearancePrefs.backgrounds[state.theme];applyAppearance();storeAppearance();};
  $("wood-color").onchange=woodPreview;$("wood-grain").onchange=woodPreview;
  $("wood-cancel").onclick=()=>{woodTarget=null;$("wood-dialog").close();};
  $("wood-dialog").addEventListener("cancel",()=>{woodTarget=null;});
  $("wood-form").addEventListener("submit",e=>{
    e.preventDefault();const color=$("wood-color").value,grain=$("wood-grain").value;
    if(!woodTarget||!Object.hasOwn(woodColors,color)||!grains.includes(grain))return;
    appearancePrefs.woods[state.theme+":"+woodTarget]={color,grain};storeAppearance();
    woodTarget=null;$("wood-dialog").close();render();
  });
}
function setAppearanceTheme(theme){
  if(!themes.includes(theme))return;
  state.theme=theme;appearancePrefs.theme=theme;storeAppearance();render();
}
