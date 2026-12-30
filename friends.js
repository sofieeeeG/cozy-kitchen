"use strict";
// Optional cloud features. The kitchen remains usable without a session or configuration.
const FRIEND_SESSION="cozy-friends-session-v1";
const FRIEND_BINDING="cozy-friends-device-v1";
const FRIEND_DIRTY="cozy-friends-pending-v1";
const friendAvatars=["🌱","🍓","🍋","🍄","🐱","🐰","🐻","🌷"];
let friendSession=null,friendProfile=null,friendSharing=false,friendView=null;
let friendRefresh=null,friendLoad=0,friendSyncTimer=null,friendSyncChain=Promise.resolve();
const cloudUrl=typeof COZY_SUPABASE!=="undefined"?String(COZY_SUPABASE.url||"").replace(/\/$/,""):"";
const cloudKey=typeof COZY_SUPABASE!=="undefined"?String(COZY_SUPABASE.publishableKey||""):"";
function publicCloudConfig(){
  if(!/^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(cloudUrl))return false;
  if(/^sb_publishable_[a-zA-Z0-9_-]+$/.test(cloudKey))return true;
  try{return JSON.parse(atob(cloudKey.split(".")[1].replace(/-/g,"+").replace(/_/g,"/"))).role==="anon";}catch{return false;}
}
function friendStore(key,value){
  try{if(value===null)localStorage.removeItem(key);else localStorage.setItem(key,JSON.stringify(value));}catch{}
}
function friendRead(key){try{return JSON.parse(localStorage.getItem(key)||"null");}catch{return null;}}
function saveFriendSession(data){
  friendSession={project:cloudUrl,access_token:data.access_token,refresh_token:data.refresh_token,
    expires_at:data.expires_at||Math.floor(Date.now()/1000)+(data.expires_in||3600),user:data.user};
  friendStore(FRIEND_SESSION,friendSession);
}
async function cloudFetch(path,{method="GET",body,token}={}){
  if(!publicCloudConfig())throw Error("config");
  const headers={apikey:cloudKey,"Content-Type":"application/json"};
  if(token)headers.Authorization="Bearer "+token;
  let response;
  try{response=await fetch(cloudUrl+path,{method,headers,body:body===undefined?undefined:JSON.stringify(body),signal:AbortSignal.timeout(15000)});}
  catch{throw Error("network");}
  const text=await response.text();
  let data=null;try{if(text)data=JSON.parse(text);}catch{throw Error("network");}
  if(!response.ok){
    if(response.status===401||response.status===403)throw Error("auth");
    if(data?.code==="23505")throw Error("duplicate");
    if(path.startsWith("/auth/"))throw Error("login");
    throw Error("request");
  }
  return data;
}
async function friendToken(){
  if(!friendSession?.refresh_token)throw Error("auth");
  if(friendSession.expires_at>Date.now()/1000+60)return friendSession.access_token;
  if(!friendRefresh)friendRefresh=cloudFetch("/auth/v1/token?grant_type=refresh_token",{method:"POST",body:{refresh_token:friendSession.refresh_token}})
    .then(data=>{saveFriendSession(data);return friendSession.access_token;}).finally(()=>{friendRefresh=null;});
  return friendRefresh;
}
async function friendApi(path,options={}){
  const token=await friendToken();
  return cloudFetch("/rest/v1/"+path,{...options,token});
}
function friendRpc(name,body={}){return friendApi("rpc/"+name,{method:"POST",body});}
function friendQuery(table,params){return friendApi(table+"?"+new URLSearchParams(params));}
function friendText(s){return typeof translateUi==="function"?translateUi(s):s;}
function friendMessage(s){
  for(const id of ["friends-status","friend-settings-status"]){const n=$(id);if(n)n.textContent=s;}
}
function friendError(err){
  return ({config:"好友服务尚未配置。",network:"连接好友服务失败，请检查网络后重试。本地功能仍可使用。",
    auth:"登录已失效，请重新登录。",login:"登录或注册失败，请检查邮箱、密码和邮件确认状态。",
    duplicate:"申请已存在，请刷新好友列表。",request:"操作未完成，请检查权限或稍后重试。"})[err?.message]||"操作未完成，请检查权限或稍后重试。";
}
function friendNode(tag,cls="",text){return el(tag,cls,text);}
function friendButton(text,fn,cls="mini"){
  const b=friendNode("button",cls,text);b.type="button";b.onclick=()=>friendRun(fn);return b;
}
function friendField(label,type="text",value="",max=100){
  const wrap=friendNode("label","",label),input=document.createElement("input");
  input.type=type;input.value=value;input.maxLength=max;wrap.append(input);return [wrap,input];
}
function friendPanel(title){const p=friendNode("section","settings-panel friend-panel");p.append(friendNode("h2","",title));return p;}
async function friendRun(fn){
  try{friendMessage("");await fn();}catch(e){friendMessage(friendError(e));}
}
function friendForm(panel,fields,submit,action){
  const form=document.createElement("form");for(const f of fields)form.append(f);
  const b=friendNode("button","primary",submit);b.type="submit";form.append(b);
  form.onsubmit=e=>{e.preventDefault();b.disabled=true;friendRun(action).finally(()=>{b.disabled=false;});};
  panel.append(form);
}
function friendSnapshot(){
  const locations=[{id:"box",name:"纸箱",section:"box"},...state.cabinets.map(c=>({id:c.id,name:c.name,section:c.section}))];
  const ids=new Set(locations.map(c=>c.id));
  const foods=state.foods.filter(f=>ids.has(f.location)&&f.expiry?.kind!=="medicine"&&inferKind(f.name)!=="medicine")
    .map(f=>({name:String(f.name).slice(0,100),english:String(f.englishName||"").slice(0,100),
      location:f.location,color:/^#[0-9a-f]{6}$/i.test(f.color)?f.color:"#478260",
      x:Math.max(0,Math.min(1,Number(f.x)||0)),y:Math.max(0,Math.min(1,Number(f.y)||0)),
      size:f.size,weight:f.weight,font:f.font}));
  return {version:1,locations,foods};
}
function queueFriendSync(){
  if(!friendSession?.user?.id||friendRead(FRIEND_BINDING)!==friendSession.user.id)return;
  friendStore(FRIEND_DIRTY,{owner:friendSession.user.id,revision:uid()});
  if(friendSharing)scheduleFriendSync();
}
function scheduleFriendSync(){
  clearTimeout(friendSyncTimer);
  friendSyncTimer=setTimeout(()=>{
    const id=friendSession?.user?.id,pending=friendRead(FRIEND_DIRTY);
    friendSyncChain=friendSyncChain.catch(()=>{}).then(async()=>{
      if(!id||pending?.owner!==id||friendSession?.user?.id!==id||!friendSharing||friendRead(FRIEND_BINDING)!==id)return;
      try{
        await friendRpc("ck_share_save",{p_snapshot:friendSnapshot(),p_enable:false});
        if(friendRead(FRIEND_DIRTY)?.revision===pending.revision)friendStore(FRIEND_DIRTY,null);
      }catch{friendMessage("冰箱同步失败，请在设置中重试。");}
    });
  },700);
}
function clearFriendLogin(){
  clearTimeout(friendSyncTimer);friendSession=null;friendProfile=null;friendSharing=false;friendView=null;friendLoad++;
  friendStore(FRIEND_SESSION,null);
}
async function loadFriendAccount(){
  if(!friendSession)return;
  const rows=await friendQuery("ck_profiles",{select:"id,friend_code,nickname,avatar",id:"eq."+friendSession.user.id});
  if(!rows?.length)throw Error("request");
  friendProfile=rows[0];
  const shared=await friendQuery("ck_fridges",{select:"owner",owner:"eq."+friendProfile.id});
  friendSharing=!!shared.length;
  if(!friendSharing&&friendRead(FRIEND_BINDING)===friendProfile.id)friendStore(FRIEND_BINDING,null);
  renderFriendSettings();
}
function renderFriendSettings(){
  const root=$("friend-sharing-settings");if(!root)return;
  root.replaceChildren();
  if(!publicCloudConfig()){root.append(friendNode("p","money-note","好友服务尚未配置。"));return;}
  if(!friendSession||!friendProfile){root.append(friendNode("p","money-note","请先在好友页面登录。"));return;}
  root.append(friendNode("p","money-note",friendSharing?"当前账号已开放好友分享。":"当前账号未开放好友分享。"));
  if(!friendSharing||friendRead(FRIEND_BINDING)!==friendProfile.id){
    root.append(friendButton("分享此设备的冰箱",async()=>{
      if(!confirm(friendText("将当前设备的食物名称和摆放位置分享给已接受的好友？这会替换账号已有的分享内容。")))return;
      await friendRpc("ck_share_save",{p_snapshot:friendSnapshot(),p_enable:true});
      friendStore(FRIEND_BINDING,friendProfile.id);friendStore(FRIEND_DIRTY,null);friendSharing=true;renderFriendSettings();
    },"primary"));
  }else root.append(friendButton("立即同步冰箱",async()=>{
    await friendRpc("ck_share_save",{p_snapshot:friendSnapshot(),p_enable:false});friendStore(FRIEND_DIRTY,null);friendMessage("冰箱已同步。");
  }));
  if(friendSharing)root.append(friendButton("关闭好友分享",async()=>{
    if(!confirm(friendText("关闭分享后，好友将无法查看你的冰箱。继续吗？")))return;
    clearTimeout(friendSyncTimer);friendSharing=false;
    await friendSyncChain.catch(()=>{});
    try{await friendRpc("ck_share_stop");friendStore(FRIEND_BINDING,null);friendStore(FRIEND_DIRTY,null);}
    finally{await loadFriendAccount();}
  }));
}
function renderFriendLogin(root){
  const panel=friendPanel("登录或注册");
  panel.append(friendNode("p","money-note","登录仅用于好友功能，本地厨房无需账号。"));
  const [email,e]=friendField("邮箱","email","",254),[password,p]=friendField("密码","password","",128);
  e.required=p.required=true;p.minLength=8;p.autocomplete="current-password";e.autocomplete="email";
  const login=async signup=>{
    if(!e.reportValidity()||!p.reportValidity())return;
    const endpoint=signup?"/auth/v1/signup?redirect_to="+encodeURIComponent(location.origin+location.pathname):"/auth/v1/token?grant_type=password";
    const data=await cloudFetch(endpoint,{method:"POST",body:{email:e.value.trim(),password:p.value}});
    p.value="";
    const session=data.session||data;
    if(!session.access_token){friendMessage("请检查邮箱并点击确认链接，然后返回登录。");return;}
    saveFriendSession(session);await loadFriendAccount();friendView=null;await renderFriendsPage();
  };
  friendForm(panel,[email,password],"登录",()=>login(false));
  panel.append(friendButton("注册账号",()=>login(true)));
  root.append(panel);
}
function renderFriendProfile(root){
  const panel=friendPanel("我的好友资料");
  panel.append(friendNode("p","money-note","好友 ID 可发给朋友，用于发送好友申请。"));
  const code=userEl("strong","friend-code",friendProfile.friend_code);panel.append(code);
  const [label,nick]=friendField("昵称","text",friendProfile.nickname,40);nick.required=true;
  const avatarLabel=friendNode("label","","头像"),avatar=document.createElement("select");
  for(const a of friendAvatars){const option=document.createElement("option");option.value=a;option.textContent=a;avatar.append(option);}
  avatar.value=friendProfile.avatar;avatarLabel.append(avatar);
  friendForm(panel,[label,avatarLabel],"保存资料",async()=>{
    await friendRpc("ck_profile_save",{p_nickname:nick.value.trim(),p_avatar:avatar.value});await loadFriendAccount();await renderFriendsPage();friendMessage("资料已保存。");
  });
  panel.append(friendButton("退出登录",async()=>{
    const token=friendSession?.access_token;
    clearFriendLogin();renderFriendSettings();await renderFriendsPage();
    if(token)try{await cloudFetch("/auth/v1/logout?scope=local",{method:"POST",token});}catch{}
  }));
  root.append(panel);
}
async function renderFriendsPage(){
  const root=$("friends-content");if(!root)return;
  const sequence=++friendLoad;
  root.replaceChildren();
  if(!publicCloudConfig()){root.append(friendNode("p","money-note","好友服务尚未配置。"));return;}
  if(!friendSession){renderFriendLogin(root);return;}
  if(!friendProfile){
    try{await loadFriendAccount();}catch(e){friendMessage(friendError(e));root.append(friendButton("重试",renderFriendsPage),friendButton("退出登录",async()=>{clearFriendLogin();await renderFriendsPage();}));return;}
    if(sequence!==friendLoad)return;
  }
  if(friendView){await renderFriendFridge(root,friendView,sequence);return;}
  renderFriendProfile(root);
  const add=friendPanel("添加好友"),[code,input]=friendField("好友 ID","text","",16);input.required=true;
  const result=friendNode("div");
  friendForm(add,[code],"搜索好友",async()=>{
    const matches=await friendRpc("ck_find_friend",{p_code:input.value});result.replaceChildren();
    if(!matches.length){result.append(friendNode("p","money-note","未找到这个好友 ID。"));return;}
    const person=matches[0];
    result.append(userEl("p","",person.avatar+" "+person.nickname),friendButton("发送申请",async()=>{
      await friendRpc("ck_request_send",{p_code:person.friend_code});await renderFriendsPage();friendMessage("好友申请已发送。");
    },"primary"));
  });
  input.oninput=()=>result.replaceChildren();add.append(result);
  root.append(add);
  try{
    const [requests,pairs]=await Promise.all([
      friendQuery("ck_requests",{select:"id,sender,recipient,created_at"}),
      friendQuery("ck_friends",{select:"a,b"})
    ]);
    const ids=[...new Set([...requests.flatMap(r=>[r.sender,r.recipient]),...pairs.flatMap(r=>[r.a,r.b])])].filter(id=>id!==friendProfile.id);
    const profiles=ids.length?await friendQuery("ck_profiles",{select:"id,nickname,avatar,friend_code",id:"in.("+ids.join(",")+")"}):[];
    const shared=ids.length?await friendQuery("ck_fridges",{select:"owner,snapshot",owner:"in.("+ids.join(",")+")"}):[];
    if(sequence!==friendLoad)return;
    const byId=new Map(profiles.map(p=>[p.id,p]));
    const req=friendPanel("好友申请");
    if(!requests.length)req.append(friendNode("p","money-note","暂无好友申请。"));
    for(const r of requests){
      const incoming=r.recipient===friendProfile.id,p=byId.get(incoming?r.sender:r.recipient);
      const row=friendNode("div","friend-card");row.append(userEl("strong","",p?(p.avatar+" "+p.nickname):"Kitchen friend"));
      if(incoming)for(const [label,accept] of [["接受",true],["拒绝",false]])row.append(friendButton(label,async()=>{
        await friendRpc("ck_request_answer",{p_id:r.id,p_accept:accept});await renderFriendsPage();
      }));
      else row.append(friendNode("span","money-note","等待对方确认"));
      req.append(row);
    }
    root.append(req);
    const list=friendPanel("我的好友");
    list.append(friendNode("p","money-note","美食、小日常，还有远方的朋友。"));
    if(!pairs.length)list.append(friendNode("p","money-note","还没有好友。"));
    for(const pair of pairs){
      const p=byId.get(pair.a===friendProfile.id?pair.b:pair.a);if(!p)continue;
      const card=friendNode("article","friend-card");
      card.append(userEl("h3","",p.avatar+" "+p.nickname),friendNode("p","money-note","来看看好友分享的冰箱。"),
        friendButton("访问冰箱",async()=>{friendView=p;await renderFriendsPage();},"primary"),
        friendButton("删除好友",async()=>{if(confirm(friendText("确定删除这位好友吗？"))){await friendRpc("ck_friend_remove",{p_friend:p.id});await renderFriendsPage();}}));
      const preview=shared.find(s=>s.owner===p.id)?.snapshot?.foods?.slice(0,3).map(friendFoodName).filter(Boolean);
      if(preview?.length)card.insertBefore(userEl("p","friend-preview",preview.join(" · ")),card.children[2]||null);
      list.append(card);
    }
    list.append(friendButton("刷新好友列表",renderFriendsPage));root.append(list);
    const own=friendPanel("我的小纸条");own.append(friendButton("查看我的小纸条",async()=>{
      friendView=friendProfile;await renderFriendsPage();
    }));root.append(own);
  }catch(e){if(sequence===friendLoad)friendMessage(friendError(e));}
}
function friendFoodName(food){
  return uiLanguage==="en"&&food.english?food.english:food.name;
}
function friendPop(){
  if(state.soundEnabled===false)return;
  try{
    const Context=window.AudioContext||window.webkitAudioContext;if(!Context)return;
    const ctx=fxContext||(fxContext=new Context());
    if(ctx.state==="suspended")ctx.resume().catch(()=>{});
    const osc=ctx.createOscillator(),gain=ctx.createGain(),at=ctx.currentTime;
    osc.type="sine";osc.frequency.setValueAtTime(650,at);osc.frequency.exponentialRampToValueAtTime(1050,at+.07);
    gain.gain.setValueAtTime(Math.max(.0001,.035*soundVolume()),at);
    gain.gain.exponentialRampToValueAtTime(.0001,at+.12);
    osc.connect(gain);gain.connect(ctx.destination);osc.start(at);osc.stop(at+.13);
    osc.onended=()=>{osc.disconnect();gain.disconnect();};
  }catch{}
}
function friendFridgeDrawing(snapshot){
  const fridge=friendNode("div","fridge friend-readonly");
  for(const section of ["frozen","cold","outside","box"]){
    const locations=(snapshot.locations||[]).filter(l=>l.section===section);
    if(!locations.length)continue;
    const area=friendNode("section","section");
    area.append(friendNode("h3","",({frozen:"冷冻",cold:"冷藏",outside:"外置储物柜",box:"纸箱"})[section]));
    for(const location of locations){
      const layer=friendNode("div","layer"),canvas=friendNode("div","canvas");
      layer.append(userEl("div","layer-head",location.name),canvas);
      for(const f of (snapshot.foods||[]).filter(f=>f.location===location.id)){
        const sticker=userEl("span","food "+(["small","normal","large"].includes(f.size)?f.size:"normal")+" "+(f.weight==="bold"?"bold":"normal")+" font-"+(["kai","hand","round","brush","xiaowei","sans"].includes(f.font)?f.font:"sans"),
          String(friendFoodName(f)||""));
        sticker.style.left=(Math.max(0,Math.min(1,Number(f.x)||0))*100)+"%";
        sticker.style.top=(Math.max(0,Math.min(1,Number(f.y)||0))*100)+"%";
        if(/^#[0-9a-f]{6}$/i.test(f.color||""))sticker.style.color=f.color;
        canvas.append(sticker);
      }
      area.append(layer);
    }
    fridge.append(area);
  }
  return fridge;
}
async function renderFriendFridge(root,profile,sequence){
  const back=friendNode("div","actions");
  back.append(friendButton("返回好友列表",async()=>{friendView=null;await renderFriendsPage();}),
    friendButton("返回自己的冰箱",async()=>{friendView=null;showPage("fridge");}));
  root.append(back,userEl("h2","",profile.avatar+" "+profile.nickname),
    friendNode("p","money-note","只读访问 · 仅展示主人主动分享的内容。"));
  try{
    const [fridges,notes]=await Promise.all([
      friendQuery("ck_fridges",{select:"snapshot,updated_at",owner:"eq."+profile.id}),
      friendRpc("ck_list_notes",{p_owner:profile.id})
    ]);
    if(sequence!==friendLoad)return;
    if(fridges.length)root.append(friendFridgeDrawing(fridges[0].snapshot));
    else root.append(friendNode("p","money-note","这位好友尚未开放冰箱分享。"));
    const panel=friendPanel("小纸条");
    for(const note of notes){
      const card=friendNode("article","friend-note");
      card.append(userEl("strong","",note.avatar+" "+note.nickname),
        userEl("time","money-note",new Date(note.created_at).toLocaleString(uiLanguage)),
        userEl("p","friend-note-body",note.body));
      if(note.author===friendProfile.id){
        card.append(friendButton("编辑",async()=>{
          const input=document.createElement("textarea");input.value=note.body;input.maxLength=500;
          card.replaceChildren(input);
          card.append(friendButton("保存",async()=>{
            await friendRpc("ck_note_save",{p_owner:profile.id,p_body:input.value,p_id:note.id});await renderFriendsPage();
          }),friendButton("取消",renderFriendsPage));
        }));
      }
      if(note.author===friendProfile.id||profile.id===friendProfile.id)card.append(friendButton("删除",async()=>{
        if(confirm(friendText("确定删除这张小纸条吗？"))){await friendRpc("ck_note_delete",{p_id:note.id});await renderFriendsPage();}
      }));
      panel.append(card);
    }
    if(fridges.length){
      const form=document.createElement("form"),label=friendNode("label","","写一张小纸条"),input=document.createElement("textarea");
      input.required=true;input.maxLength=500;label.append(input);
      const send=friendNode("button","primary","贴上小纸条");send.type="submit";form.append(label,send);
      form.onsubmit=e=>{e.preventDefault();send.disabled=true;friendRun(async()=>{
        await friendRpc("ck_note_save",{p_owner:profile.id,p_body:input.value});friendPop();
        await renderFriendsPage();
      }).finally(()=>{send.disabled=false;});};
      panel.append(form);
    }
    root.append(panel);
  }catch(e){if(sequence===friendLoad)friendMessage(friendError(e));}
}
async function setupFriends(){
  renderFriendSettings();
  if(!publicCloudConfig())return;
  const hash=new URLSearchParams(location.hash.slice(1));
  if(hash.get("access_token")&&hash.get("refresh_token")){
    const token=hash.get("access_token"),refresh=hash.get("refresh_token");
    history.replaceState(null,"",location.pathname+location.search);
    try{
      const user=await cloudFetch("/auth/v1/user",{token});
      saveFriendSession({access_token:token,refresh_token:refresh,expires_in:Number(hash.get("expires_in"))||3600,user});
    }catch{friendMessage("登录已失效，请重新登录。");}
  }else{
    const saved=friendRead(FRIEND_SESSION);
    if(saved?.project===cloudUrl&&saved?.access_token&&saved?.refresh_token&&saved?.user?.id)friendSession=saved;
  }
  if(friendSession)try{await loadFriendAccount();}catch(e){friendMessage(friendError(e));}
  if(friendSharing&&friendRead(FRIEND_DIRTY)?.owner===friendSession?.user?.id)scheduleFriendSync();
  if(activePage==="friends")await renderFriendsPage();
}
window.addEventListener("online",async()=>{
  if(!friendSession||!publicCloudConfig())return;
  try{await loadFriendAccount();if(friendSharing&&friendRead(FRIEND_DIRTY)?.owner===friendSession.user.id)scheduleFriendSync();}catch{}
});
setupFriends().catch(()=>{});
