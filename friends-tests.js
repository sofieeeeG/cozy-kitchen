// Offline checks for the optional sharing boundary. No network or user data.
const assert=require("node:assert/strict"),vm=require("node:vm"),fs=require("node:fs");
const source=fs.readFileSync("friends.js","utf8");
function context(key="sb_publishable_test"){
  const storage=new Map(),calls=[];
  const sandbox={
    COZY_SUPABASE:{url:"https://example.supabase.co",publishableKey:key},
    state:{foods:[
      {name:"苹果",englishName:"Apple",location:"cold1",x:.2,y:.3,color:"#123456",price:99,date:"2026-01-01",quantity:4},
      {name:"药片",location:"cold1",expiry:{kind:"medicine"}},
      {name:"medicine",location:"cold1",expiry:{kind:"fresh"}}
    ],cabinets:[{id:"cold1",name:"第一层",section:"cold"}],history:[{private:true}]},
    inferKind:n=>/medicine|药片/.test(n)?"medicine":"fresh",
    uid:()=>"test-revision",$:()=>null,window:{addEventListener(){}},
    localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)},
    setTimeout,clearTimeout,AbortSignal,Date,URLSearchParams,atob,
    fetch:async(url,opts)=>{calls.push({url,opts});return {ok:true,text:async()=>"[]"};}
  };
  vm.createContext(sandbox);vm.runInContext(source,sandbox);
  return {run:s=>vm.runInContext(s,sandbox),calls};
}
(async()=>{
  const c=context(),snapshot=JSON.parse(JSON.stringify(c.run("friendSnapshot()")));
  assert.equal(snapshot.foods.length,1);
  assert.equal(snapshot.foods[0].english,"Apple");
  for(const key of ["price","date","quantity","history","health"])assert.equal(snapshot.foods[0][key],undefined);
  assert.equal(snapshot.history,undefined);
  assert.equal(c.run("publicCloudConfig()"),true);
  assert.equal(context("sb_secret_never_public").run("publicCloudConfig()"),false);
  await c.run('cloudFetch("/rest/v1/ck_profiles")');
  assert.equal(c.calls.length,1);
  console.log("Friend snapshot privacy and client configuration checks passed.");
})().catch(e=>{console.error(e);process.exitCode=1;});
