"use strict";
// Local dictionary and phrase matching only. No text is sent to a service.
const contentPairs=[
  ["火锅牛肉卷","Hot Pot Beef Slices"],["叶黄素","Lutein"],["苹果","Apple"],["猪油","Lard"],["黄鱼","Yellow Croaker"],["鲳鱼","Pomfret"],
  ["清蒸黄鱼","Steamed Yellow Croaker"],["清蒸鲳鱼","Steamed Pomfret"],["腌鸡胸肉-村驴","Marinated Chicken Breast - Cunlü"],
  ["鸡胸肉","Chicken Breast"],["鸡肉","Chicken"],["猪肉","Pork"],["牛肉","Beef"],["牛肋条","Beef Short Ribs"],
  ["鸡蛋","Eggs"],["大米","Rice"],["米饭","Cooked Rice"],["面粉","All-Purpose Flour"],["玉米淀粉","Cornstarch"],
  ["小苏打","Baking Soda"],["洋葱粉","Onion Powder"],["大蒜粉","Garlic Powder"],["白胡椒粉","White Pepper"],
  ["味精","MSG"],["盐","Salt"],["糖","Sugar"],["油","Oil"],["食用油","Cooking Oil"],["猪油","Lard"],
  ["芝麻油","Sesame Oil"],["酱油","Soy Sauce"],["生抽","Light Soy Sauce"],["料酒","Cooking Wine"],
  ["清水","Water"],["水","Water"],["葱","Scallions"],["大葱","Scallions"],["姜","Ginger"],["蒜","Garlic"],
  ["大蒜","Garlic"],["姜丝","Ginger Strips"],["葱丝","Scallion Strips"],["红椒","Red Pepper"],
  ["土豆","Potato"],["红薯","Sweet Potato"],["番茄","Tomato"],["西红柿","Tomato"],["白菜","Chinese Cabbage"],
  ["大白菜","Napa Cabbage"],["韭菜","Garlic Chives"],["洋葱","Onion"],["胡萝卜","Carrot"],["菠菜","Spinach"],
  ["黄瓜","Cucumber"],["白萝卜","Daikon"],["玉米","Corn"],["香蕉","Banana"],["橘子","Mandarin"],
  ["牛奶","Milk"],["豆腐","Tofu"],["奥尔良腌料","Cajun-Style Marinade"],["地三鲜","Di San Xian"],
  ["适量","To taste"],["少许","A little"],["洗净黄鱼，去除内脏并擦干。","Clean and gut the fish, then pat dry."],
  ["洗净鲳鱼，去除内脏并擦干。","Clean and gut the fish, then pat dry."],
  ["鱼身两面划几刀，撒盐，放上姜丝。","Score both sides, season with salt and add shredded ginger."],
  ["水烧开后放入鱼，大火蒸至鱼肉熟透。","Bring water to a boil, then steam the fish over high heat until cooked through."],
  ["倒掉盘中多余的水，放上葱丝，淋上酱油。","Pour off excess liquid, add scallions and drizzle with soy sauce."],
  ["趁热上桌。","Serve hot."],["清淡鲜香，趁热食用。","A light, savory dish. Serve hot."],
  ["按口味调整调味料。","Adjust the seasoning to taste."],
  ["冷藏","Chill"],["冷冻","Frozen"],["纸箱","Box"],["外置柜","Pantry"],["垃圾桶","Bin"],["速食","Instant Food"],
  ["洗净","Wash thoroughly"],["切片","Slice"],["切块","Cut into pieces"],["炒熟","Stir-fry until cooked"]
  ,["去鳞","Remove scales"],["去内脏","Gut the fish"],["切丝","Shredded"],["切碎","Chopped"],
  ["切段","Cut into sections"],["可选","Optional"],["洗净","Wash thoroughly"],["泡发","Soaked"]
];
const contentZh=new Map(contentPairs),contentEn=new Map(contentPairs.map(([z,e])=>[e.toLowerCase(),z]));
const hasHan=s=>/\p{Script=Han}/u.test(s||"");
function ordinalNumber(s){
  if(/^\d+$/.test(s))return Number(s);
  const digits="一二三四五六七八九",n=digits.indexOf(s);
  if(n>=0)return n+1;
  const m=s.match(/^([一二三四五六七八九])?十([一二三四五六七八九])?$/);
  return m?(m[1]?digits.indexOf(m[1])+1:1)*10+(m[2]?digits.indexOf(m[2])+1:0):null;
}
function localContentTranslation(source,target){
  const s=String(source||"").trim();if(!s)return "";
  if(target==="en"&&!hasHan(s))return s;
  if(target==="zh"&&hasHan(s))return s;
  if(target==="en"){
    const shelf=s.match(/^第\s*([一二三四五六七八九十\d]+)\s*层$/);
    if(shelf&&ordinalNumber(shelf[1])!==null)return "Shelf "+ordinalNumber(shelf[1]);
    if(contentZh.has(s))return contentZh.get(s);
    const note=s.match(/^(.+?)[（(]([^()（）]+)[）)]$/);
    if(note){
      const base=localContentTranslation(note[1],target),detail=localContentTranslation(note[2],target);
      if(base&&detail)return base+" ("+detail+")";
      return "";
    }
    // Preserve quantities and units verbatim when the ingredient is known.
    for(const [zh,en] of [...contentZh].sort((a,b)=>b[0].length-a[0].length)){
      if(!s.includes(zh))continue;
      const rest=s.replace(zh,"").trim();
      if(/^(?:[\d.]+\s*(?:g|kg|克|斤|毫升|ml|个|根|片|段|勺|把|块|条|瓣)?|(?:半|一|两|几)(?:个|根|片|段|勺|把|块|条|瓣)?|适量|少许)?$/i.test(rest)){
        if(rest==="适量"||rest==="少许")return en+" ("+contentZh.get(rest)+")";
        const measure=rest.match(/^(半|一|两|几|\d+(?:\.\d+)?)(个|根|片|段|勺|把|块|条|瓣)$/);
        if(measure){
          const count={半:"Half",一:"1",两:"2",几:"A few"}[measure[1]]||measure[1];
          const unit={片:"slices",段:"pieces",勺:"spoons",把:"handfuls",块:"pieces",瓣:"cloves"}[measure[2]];
          if(measure[1]==="半"&&measure[2]==="个")return "Half "+(/^[aeiou]/i.test(en)?"an ":"a ")+en;
          if(unit)return count+" "+(count==="1"?unit.replace(/s$/,""):unit)+" of "+en;
          return count+" "+en;
        }
        const units={克:"g",斤:"jin",毫升:"ml",个:"",根:"",片:"",段:"",勺:"spoon",把:"handful",块:"pieces",条:"",瓣:"cloves"};
        let q=rest.replace(/克|斤|毫升|个|根|片|段|勺|把|块|条|瓣/g,u=>" "+units[u]+" ").trim().replace(/\s+/g," ");
        q=q.replace(/^半(?:\s+)?$/,"half").replace(/^一(?:\s+)?$/,"1").replace(/^两(?:\s+)?$/,"2").replace(/^几(?:\s+)?$/,"a few");
        return en+(q?" · "+q:"");
      }
    }
  }else{
    const shelf=s.match(/^Shelf\s+(\d+)$/i);if(shelf)return "第 "+shelf[1]+" 层";
    const direct=contentEn.get(s.toLowerCase());if(direct)return direct;
    for(const [en,zh] of [...contentEn].sort((a,b)=>b[0].length-a[0].length)){
      const lower=s.toLowerCase(),i=lower.indexOf(en);if(i<0)continue;
      const rest=(s.slice(0,i)+s.slice(i+en.length)).trim();
      if(/^(?:[\d.]+\s*(?:g|kg|ml|pieces?|slices?)|half|to taste)?$/i.test(rest))return zh+(rest?" "+rest:"");
    }
    return "";
  }
  return "";
}
function contentEntry(source,previous={}){
  previous=previous||{};
  const e={source,en:previous.en||"",zh:previous.zh||"",manualEn:!!previous.manualEn,manualZh:!!previous.manualZh,
    needsReview:!!previous.needsReview||!!(previous.source&&previous.source!==source&&(previous.manualEn||previous.manualZh))};
  if(!e.manualEn)e.en=hasHan(source)?contentTranslationService.translate(source,"en"):source;
  if(!e.manualZh)e.zh=hasHan(source)?source:contentTranslationService.translate(source,"zh");
  return e;
}
function contentDisplay(source,entry,lang=uiLanguage){
  if(!source)return source||"";
  const e=entry&&entry.source===source?entry:contentEntry(source);
  return (lang==="en"?e.en:e.zh)||source;
}
function contentMissing(source,entry,lang=uiLanguage){
  if(!source)return false;
  const e=entry&&entry.source===source?entry:contentEntry(source);
  return !(lang==="en"?e.en:e.zh);
}
function alignContentEntries(lines,previous=[]){
  const used=new Set();
  return lines.map((source,i)=>{
    let j=previous.findIndex((e,k)=>!used.has(k)&&e.source===source);
    if(j<0&&previous[i]&&!used.has(i)&&(previous[i].manualEn||previous[i].manualZh))j=i;
    if(j>=0)used.add(j);
    return contentEntry(source,j>=0?previous[j]:{});
  });
}
function setContentManual(entry,lang,value){
  if(lang==="en"){entry.en=value;entry.manualEn=true;}else{entry.zh=value;entry.manualZh=true;}
  entry.needsReview=false;
}
function recordContentEntry(record){
  if(record?.contentTranslation)return record.contentTranslation;
  const entry=contentEntry(record?.name||"");
  if(record?.englishName&&record.englishName!==record.name){entry.en=record.englishName;entry.manualEn=true;}
  return entry;
}
function recordDisplay(record){
  return contentDisplay(record.name,recordContentEntry(record));
}
// Optional future adapter contract. The default implementation never calls a network service.
const contentTranslationService={
  name:"local-dictionary",translate:localContentTranslation,
  async translateBatch(texts,target,onProgress=()=>{}){
    const results=[];
    for(const text of texts){results.push(localContentTranslation(text,target));onProgress(results.length,texts.length);}
    return results;
  }
};
