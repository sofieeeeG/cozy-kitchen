"use strict";
let ratingTouched=false,feedbackTimer=null,girlTimer=null,fxContext=null,fxMaster=null,fireFrame=0;
const clipBuffers=new Map();
let zoneNotes=[];
const bubbleTimers=new Map();
function playZoneMelody(zone){
  if(state.soundEnabled===false)return;
  try{
    const AudioCtx=window.AudioContext||window.webkitAudioContext;if(!AudioCtx)return;
    const ctx=fxContext||(fxContext=new AudioCtx());
    if(!fxMaster){fxMaster=ctx.createGain();fxMaster.connect(ctx.destination);}
    fxMaster.gain.value=soundVolume();
    if(ctx.state==="suspended")ctx.resume().catch(()=>{});
    for(const osc of zoneNotes){try{osc.stop();}catch{}}
    zoneNotes=[];
    const notes=zone==="girl"?[72,76,79,74,77,81,79,76,74,72,69,72]:[67,71,69,65,62,67,64,62,65,69,67,62];
    const start=ctx.currentTime+.02,step=.24;
    notes.forEach((note,i)=>{
      const at=start+i*step,frequency=440*Math.pow(2,(note-69)/12);
      for(const [ratio,level,decay] of [[1,.055,.38],[2.01,.018,.23],[3.92,.008,.13]]){
        const osc=ctx.createOscillator(),gain=ctx.createGain();
        osc.type="sine";osc.frequency.value=frequency*ratio;
        gain.gain.setValueAtTime(.0001,at);gain.gain.exponentialRampToValueAtTime(level,at+.012);
        gain.gain.exponentialRampToValueAtTime(.0001,at+decay);
        osc.connect(gain);gain.connect(fxMaster);osc.start(at);osc.stop(at+decay+.01);
        zoneNotes.push(osc);osc.onended=()=>{osc.disconnect();gain.disconnect();};
      }
    });
  }catch{}
}
function showZoneBubble(zone){
  const bubble=$(zone+"-bubble");bubble.hidden=false;
  bubble.classList.remove("bubble-pop");
  if(state.animationsEnabled!==false){void bubble.offsetWidth;bubble.classList.add("bubble-pop");}
  clearTimeout(bubbleTimers.get(zone));
  bubbleTimers.set(zone,setTimeout(()=>{bubble.hidden=true;bubble.classList.remove("bubble-pop");},3000));
  playZoneMelody(zone);
}
function setupZoneBubbles(){
  for(const zone of ["girl","trash"]){
    const target=$(zone+"-zone");
    target.addEventListener("click",()=>showZoneBubble(zone));
    target.addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();showZoneBubble(zone);}});
  }
}
async function playEffectClip(ctx,type){
  const path=type==="eat"?"./sounds/chew-cc0.mp3":"./sounds/boo-cc0.mp3";
  if(!clipBuffers.has(path)){
    const loading=fetch(path).then(r=>{if(!r.ok)throw Error("音效不可用");return r.arrayBuffer();})
      .then(bytes=>ctx.decodeAudioData(bytes)).catch(error=>{clipBuffers.delete(path);throw error;});
    clipBuffers.set(path,loading);
  }
  const buffer=await clipBuffers.get(path),duration=type==="eat"?2:3;
  if(state.soundEnabled===false)return;
  const source=ctx.createBufferSource(),gain=ctx.createGain(),start=ctx.currentTime+.01;
  source.buffer=buffer;if(buffer.duration<duration)source.loop=true;
  gain.gain.setValueAtTime(.0001,start);gain.gain.linearRampToValueAtTime(1,start+.04);
  gain.gain.setValueAtTime(1,start+duration-.08);gain.gain.linearRampToValueAtTime(.0001,start+duration);
  source.connect(gain);gain.connect(fxMaster);source.onended=()=>{source.disconnect();gain.disconnect();};
  source.start(start,Math.min(type==="eat"?.2:0,buffer.duration/2),duration);
}
function soundVolume(){
  const n=Number(state.soundVolume??70);return Number.isFinite(n)?Math.max(0,Math.min(100,n))/100:.7;
}
function guessRating(name,kind){
  const n=(name||"").trim();
  if(kind==="medicine"||inferKind(n)==="medicine"||/^(盐|糖|油|酱油|醋|鸡精|味精|胡椒|花椒|八角|孜然|辣椒粉|调料|调味料)$/.test(n))return "none";
  if(/饼干|薯片|糖果|巧克力|蛋糕|冰淇淋|汽水|可乐|甜甜圈|cookie|chips|candy|chocolate|cake/i.test(n))return "snack";
  if(/白菜|青菜|菠菜|生菜|西兰花|花菜|胡萝卜|番茄|西红柿|黄瓜|茄子|芹菜|豆角|韭菜|苹果|香蕉|梨|橙|鸡蛋|牛奶|豆腐|猪肉|牛肉|鸡肉|鱼|虾|大米|燕麦|土豆|tomato|apple|egg|milk|rice|spinach|fish|chicken/i.test(n))return "healthy";
  return "none";
}
function openRating(f){
  ratingTouched=false;
  $("food-rating").value=["healthy","snack","none"].includes(f?.rating)?f.rating:guessRating(f?.name||"",$("food-kind").value);
}
function updateRatingGuess(){
  if(ratingTouched)return;
  const old=state.foods.find(f=>f.id===editingFood);
  if(old?.rating)return;
  $("food-rating").value=guessRating($("name").value,$("food-kind").value);
}
function audioEffect(type,generatedOnly=false){
  if(state.soundEnabled===false)return;
  try{
    const AudioCtx=window.AudioContext||window.webkitAudioContext;if(!AudioCtx)return;
    const ctx=fxContext||(fxContext=new AudioCtx());
    if(!fxMaster){fxMaster=ctx.createGain();fxMaster.connect(ctx.destination);}
    fxMaster.gain.value=soundVolume();
    if(ctx.state==="suspended")ctx.resume().catch(()=>{});
    const t=ctx.currentTime+.015;
    if(!generatedOnly&&(type==="eat"||type==="snack")){
      playEffectClip(ctx,type).catch(()=>audioEffect(type,true));return;
    }
    function tone(start,duration,from,to,volume=.045,wave="sine",filterHz=0){
      const osc=ctx.createOscillator(),gain=ctx.createGain();osc.type=wave;
      osc.frequency.setValueAtTime(from,start);osc.frequency.exponentialRampToValueAtTime(to,start+duration);
      gain.gain.setValueAtTime(.0001,start);gain.gain.exponentialRampToValueAtTime(volume,start+.015);
      gain.gain.exponentialRampToValueAtTime(.0001,start+duration);
      if(filterHz){const filter=ctx.createBiquadFilter();filter.type="lowpass";filter.frequency.value=filterHz;osc.connect(filter);filter.connect(gain);osc.onended=()=>{osc.disconnect();filter.disconnect();gain.disconnect();};}
      else{osc.connect(gain);osc.onended=()=>{osc.disconnect();gain.disconnect();};}
      gain.connect(fxMaster);osc.start(start);osc.stop(start+duration+.01);
    }
    function noise(duration,low,high,volume,kind,delay=0){
      const start=t+delay;
      const buffer=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*duration),ctx.sampleRate),data=buffer.getChannelData(0);
      let last=0;
      for(let i=0;i<data.length;i++){const white=Math.random()*2-1;last=(last+.025*white)/1.025;data[i]=kind==="wind"?last*3:white;}
      const src=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),gain=ctx.createGain();
      src.buffer=buffer;filter.type=kind==="paper"?"highpass":"bandpass";filter.Q.value=kind==="wind"?1.4:.65;
      filter.frequency.setValueAtTime(low,start);
      if(kind==="wind"){for(let i=1;i<=8;i++)filter.frequency.linearRampToValueAtTime(i%2?high:low,start+duration*i/8);}
      else filter.frequency.linearRampToValueAtTime(high,start+duration);
      gain.gain.setValueAtTime(.0001,start);
      for(let i=1;i<10;i++)gain.gain.linearRampToValueAtTime(volume*(kind==="paper"?(i%2?.75:.32):(.55+.4*Math.sin(i*1.8)**2)),start+duration*i/10);
      gain.gain.linearRampToValueAtTime(.0001,start+duration);
      src.connect(filter);filter.connect(gain);gain.connect(fxMaster);src.start(start);
      src.onended=()=>{src.disconnect();filter.disconnect();gain.disconnect();};
    }
    if(type==="pop"){for(let i=0;i<3;i++)tone(t+i*.105,.09,420+i*55,760+i*65,.04);}
    if(type==="tab-pop"){tone(t,.13,570,1050,.035);noise(.055,1900,4200,.012,"paper",.025);}
    if(type==="wind")noise(1,330,1500,.12,"wind");
    if(type==="paper")noise(1,1800,3800,.045,"paper");
    if(type==="trash"){for(let i=0;i<4;i++)tone(t+i*.14,.15,430-i*70,350-i*65,.055,"triangle");}
    if(type==="eat"){
      for(let i=0;i<11;i++){
        const at=i*.17;tone(t+at,.11,210-i%3*15,95,.045,"triangle",650);
        noise(.075,450,1100,.04,"mouth",at+.025);
      }
    }
    if(type==="healthy"){
      for(const start of [0,.85,1.75,2.65]){
        tone(t+start,.27,420,1100,.045);
        noise(.23,1800,4200,.06,"paper",start+.25);
        noise(.1,2400,5200,.04,"paper",start+.49);
        noise(.08,2200,4800,.03,"paper",start+.66);
      }
    }
    if(type==="snack"){
      for(let i=0;i<6;i++){
        tone(t+i*.48,.65,150+i%3*24,105+i%2*12,.035,"sawtooth",450+i*70);
        noise(.55,300+i*40,850,.025,"crowd",i*.48);
      }
    }
  }catch{}
}
function tapFood(f,button){
  audioEffect(isFrozen(f.location)?"wind":f.location==="box"?"paper":"pop");
  if(state.animationsEnabled===false)return;
  button.classList.remove("food-tap");void button.offsetWidth;button.classList.add("food-tap");
}
function bindFoodTap(button,f){
  let lastTap=0;
  button.addEventListener("click",e=>{
    const now=Date.now();
    if(e.detail===0||now-lastTap<350){lastTap=0;openFood(f.id);return;}
    lastTap=now;tapFood(f,button);
  });
}
function fireworks(){
  const canvas=$("firework-canvas"),ctx=canvas.getContext("2d");if(!ctx)return;
  if(fireFrame)cancelAnimationFrame(fireFrame);
  const w=window.innerWidth,h=window.innerHeight,dpr=Math.min(window.devicePixelRatio||1,2);
  canvas.width=w*dpr;canvas.height=h*dpr;canvas.style.width=w+"px";canvas.style.height=h+"px";
  ctx.setTransform(dpr,0,0,dpr,0,0);canvas.hidden=false;
  const colors=["#ff587e","#ffb632","#63d6a5","#55baff","#b481ff","#fff178"];
  const bursts=[{at:0,x:.28,y:.32},{at:.65,x:.72,y:.28},{at:1.35,x:.48,y:.42},{at:2.05,x:.78,y:.48}];
  let particles=[],start=null,last=null,index=0;
  function burst(b){
    for(let i=0;i<105;i++){
      const a=Math.random()*Math.PI*2,speed=65+Math.random()*210;
      particles.push({x:w*b.x,y:h*b.y,vx:Math.cos(a)*speed,vy:Math.sin(a)*speed,
        life:1.1+Math.random()*.45,age:0,color:colors[Math.floor(Math.random()*colors.length)],
        ribbon:i%4===0,angle:Math.random()*6,spin:(Math.random()-.5)*12});
    }
  }
  function frame(ms){
    if(start===null)start=last=ms;
    const elapsed=(ms-start)/1000,dt=Math.min(.04,(ms-last)/1000);last=ms;
    if(elapsed>=3.6||state.animationsEnabled===false||state.ratingEffectsEnabled===false){
      ctx.clearRect(0,0,w,h);canvas.hidden=true;fireFrame=0;return;
    }
    while(index<bursts.length&&elapsed>=bursts[index].at)burst(bursts[index++]);
    ctx.clearRect(0,0,w,h);
    particles=particles.filter(p=>p.age<p.life);
    for(const p of particles){
      p.age+=dt;p.vx*=Math.pow(.89,dt*12);p.vy+=105*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.angle+=p.spin*dt;
      ctx.save();ctx.globalAlpha=Math.max(0,1-p.age/p.life);ctx.fillStyle=p.color;
      ctx.translate(p.x,p.y);ctx.rotate(p.angle);
      if(p.ribbon)ctx.fillRect(-2,-7,4,14);
      else{ctx.beginPath();ctx.arc(0,0,2.2,0,Math.PI*2);ctx.fill();}
      ctx.restore();
    }
    fireFrame=requestAnimationFrame(frame);
  }
  fireFrame=requestAnimationFrame(frame);
}
function ratingFeedback(rating){
  if(!["healthy","snack"].includes(rating))return;
  audioEffect(rating);
  if(state.ratingEffectsEnabled===false)return;
  const toast=$("rating-feedback");toast.replaceChildren();
  if(rating==="snack"){const thumb=el("span","big-thumb","👎");thumb.setAttribute("aria-hidden","true");toast.append(thumb,el("span","","偶尔吃也可以啦"));}
  else toast.textContent="✨ 小烟花！";
  toast.className="rating-feedback "+rating;toast.hidden=false;
  if(rating==="healthy"&&state.animationsEnabled!==false&&!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches)fireworks();
  clearTimeout(feedbackTimer);feedbackTimer=setTimeout(()=>{toast.hidden=true;},rating==="snack"?3000:3800);
}
function dropFeedback(kind){
  audioEffect(kind==="吃完了"?"eat":"trash");
  if(kind==="吃完了"&&state.animationsEnabled!==false){
    const girl=$("girl-zone");girl.classList.remove("girl-eating");void girl.offsetWidth;girl.classList.add("girl-eating");
    clearTimeout(girlTimer);girlTimer=setTimeout(()=>girl.classList.remove("girl-eating"),1100);
  }
}
function syncFeedbackSettings(){
  $("sound-enabled").checked=state.soundEnabled!==false;
  if(fxMaster)fxMaster.gain.value=state.soundEnabled===false?0:soundVolume();
  $("sound-volume").value=String(Math.round(soundVolume()*100));$("volume-label").textContent=Math.round(soundVolume()*100)+"%";
  $("animations-enabled").checked=state.animationsEnabled!==false;
  $("rating-effects").checked=state.ratingEffectsEnabled!==false;
  document.documentElement.dataset.animations=state.animationsEnabled===false?"off":"on";
}
function setupFeedback(){
  syncFeedbackSettings();
  setupZoneBubbles();
  $("animations-enabled").onchange=()=>{state.animationsEnabled=$("animations-enabled").checked;syncFeedbackSettings();save();};
  $("rating-effects").onchange=()=>{state.ratingEffectsEnabled=$("rating-effects").checked;save();};
  $("sound-volume").oninput=()=>{const n=Number($("sound-volume").value);state.soundVolume=Math.max(0,Math.min(100,n));$("volume-label").textContent=state.soundVolume+"%";if(fxMaster)fxMaster.gain.value=state.soundEnabled===false?0:soundVolume();};
  $("sound-volume").onchange=()=>save();
  $("food-rating").onchange=()=>{ratingTouched=true;};
  $("name").addEventListener("input",updateRatingGuess);
  $("food-kind").addEventListener("change",updateRatingGuess);
}

// 由用户点击启动的三秒泡泡声，不依赖音频文件。
function playBubbleChimes(){
  if(state.soundEnabled===false)return;
  try{
    const AudioCtx=window.AudioContext||window.webkitAudioContext;if(!AudioCtx)return;
    const ctx=fxContext||(fxContext=new AudioCtx());
    if(ctx.state==="suspended")ctx.resume().catch(()=>{});
    const start=ctx.currentTime+.03;
    for(let i=0;i<20;i++){
      const at=start+i*.145,osc=ctx.createOscillator(),gain=ctx.createGain();
      const pitch=430+(i*137%410);
      osc.type="sine";osc.frequency.setValueAtTime(pitch,at);
      osc.frequency.exponentialRampToValueAtTime(pitch*1.8,at+.09);
      gain.gain.setValueAtTime(.0001,at);
      gain.gain.exponentialRampToValueAtTime(Math.max(.0001,.045*soundVolume()),at+.025);
      gain.gain.exponentialRampToValueAtTime(.0001,at+.12);
      osc.connect(gain);gain.connect(ctx.destination);osc.start(at);osc.stop(at+.13);
      osc.onended=()=>{osc.disconnect();gain.disconnect();};
    }
  }catch{}
}
