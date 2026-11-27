/* ============================================================================
   LUCKY BLOCK BEDWARS - V2 UPGRADE PACK
   Layered on top of the original game script. Every section can be removed on its own.
     1 Core helpers        2 Graphics quality presets     3 Audio engine (rebuilt)
     4 Particles           5 Combat feel (PvP FX)         6 Character models + animation
     7 First-person view   8 Projectiles + explosions     9 World visuals     10 HUD / UI    11 Wiring
   Fixes included: sound was silent (armor array `AC` shadowed the AudioContext) and
   breaking a placed wood block threw inside fx() (t[0]=="w" matched "wood").
   ----------------------------------------------------------------------------
   HOW TO EXTEND THIS PACK (for Kimi AI or any other tool)
   * Everything lives in one IIFE and hooks the original game by wrapping its global functions:
       wrap("hurt",(orig,t,d,a,kx,kz,ks)=>{ ...before...; const r=orig(t,d,a,kx,kz,ks); ...after...; return r })
     Wrappable originals: attack hurt kill spawn put mine boom killBed luckyBreak buy buyUp ability finish step stepP hud
   * New sound:      add an entry to SND = (ctx,dest,time,volume,arg)=>{...} then call play("name", position|null, volume, arg)
   * New particles:  burst(PS|PA, count, x,y,z, speed, up, life, size, colors, gravity, drag, spread)   PS = solid cubes, PA = glowing
   * Per-frame visuals: VIS.push(dt=>{...})            Quality presets: QP[] (Low / Medium / High)
   * Debug handle:   window.V2 (play, burst, banner, CF, AU, applyQ ...) e.g. V2.play("explode") in the browser console
   ========================================================================== */
(function(){
"use strict";
/* If the original script died before finishing (engine blocked, WebGL off), do nothing: the early guard already shows why. */
if(!window.__origOK)return;
window.__v2up=1;

/* ===== 1. CORE ===== */
const G={err:{},ver:"2.0"};
const rnd=(a,b)=>b===undefined?R()*a:a+R()*(b-a),lerp=(a,b,t)=>a+(b-a)*t,ss=(a,b,x)=>{x=cl((x-a)/(b-a),0,1);return x*x*(3-2*x)},eo=x=>1-(1-x)*(1-x),ei=x=>x*x,TAU=Math.PI*2;
/* On-screen diagnostics: a red panel appears if anything throws, the GPU context is lost, or the 3D view draws nothing,
   so a black screen on a device I cannot test on still tells us why. Click the panel to hide it. */
const DIAG={list:[],frames:0,ms:16,tris:-1,rs:1,stepErr:0,drop:0,el:null,last:0,blk:0};
DIAG.gpu=()=>{try{const g=rn.getContext(),x=g.getExtension("WEBGL_debug_renderer_info");return(x?g.getParameter(x.UNMASKED_RENDERER_WEBGL):g.getParameter(g.RENDERER))+" / "+g.getParameter(g.VERSION)}catch(e){return"unknown"}};
DIAG.add=(tag,err,where)=>{try{const m=String(err&&err.message||err),st=err&&err.stack?String(err.stack).split("\n").slice(0,5).join("\n"):"",key=tag+m;let it=DIAG.list.find(x=>x.k===key);
  if(it)it.n++;else{DIAG.list.push({k:key,tag,m,st,where:where||"",n:1});if(DIAG.list.length>5)DIAG.list.shift()}DIAG.paint()}catch(x){}};
DIAG.paint=()=>{try{if(!document.body)return;let e=DIAG.el;if(!e){e=DIAG.el=document.createElement("div");e.id="diag";e.style.cssText="position:fixed;left:8px;top:8px;z-index:99;max-width:min(640px,94vw);max-height:80vh;overflow:auto;background:rgba(110,10,20,.94);color:#fff;font:12px/1.35 ui-monospace,Consolas,monospace;padding:8px 10px;border-radius:8px;white-space:pre-wrap;word-break:break-word;cursor:pointer";e.onclick=()=>{e.style.display="none"};document.body.appendChild(e)}
  e.style.display="block";let t="Something went wrong (click to hide). Please send Claude a screenshot of this box.\n";
  for(const it of DIAG.list)t+="\n["+it.tag+"]"+(it.n>1?" x"+it.n:"")+" "+it.m+(it.where?"\n  at "+it.where:"")+(it.st?"\n"+it.st:"")+"\n";
  t+="\nthree r"+(T.REVISION||"?")+" | "+innerWidth+"x"+innerHeight+" @"+(devicePixelRatio||1)+" | quality "+QN[QL]+" | frames "+DIAG.frames+" | "+DIAG.ms.toFixed(0)+" ms/frame | drawn triangles "+DIAG.tris+"\nGPU: "+DIAG.gpu();
  e.textContent=t}catch(x){}};
addEventListener("error",e=>{const m=String(e.message||"");if(/ResizeObserver/.test(m))return;DIAG.add("error",e.error||m,(e.filename||"").split("/").pop()+":"+e.lineno+":"+e.colno)});
addEventListener("unhandledrejection",e=>{DIAG.add("promise",e.reason)});
try{cv.addEventListener("webglcontextlost",e=>{e.preventDefault();DIAG.add("webgl","The GPU context was lost (out of memory or a GPU crash). Try Graphics: Low.")},false)}catch(x){}
const guard=(n,f)=>function(){if((G.err[n]|0)>5)return;try{return f.apply(this,arguments)}catch(e){G.err[n]=(G.err[n]|0)+1;if(G.err[n]<=2){console.warn("[v2:"+n+"]",e);DIAG.add("v2:"+n,e)}}};
const wrap=(n,f)=>{const o=window[n];if(typeof o!=="function"){console.warn("[v2] cannot wrap "+n);return}window[n]=function(){return f.call(this,o,...arguments)}};
const tint=(h,f)=>(cl((h>>16&255)*f,0,255)|0)<<16|(cl((h>>8&255)*f,0,255)|0)<<8|(cl((h&255)*f,0,255)|0);
const cssC=h=>"#"+(h>>>0).toString(16).padStart(6,"0");
const mat4=new T.Matrix4();
const hasP=()=>typeof P!=="undefined"&&P;
const mkEl=(tag,id,cls,html,par)=>{const e=document.createElement(tag);if(id)e.id=id;if(cls)e.className=cls;if(html)e.innerHTML=html;(par||$("hud")).appendChild(e);return e};

/* ===== 2. GRAPHICS QUALITY ===== */
const QN=["Low","Medium","High"],
QP=[{pr:1,sh:0,sm:512,pt:150,cl:5,fx:0},{pr:1.25,sh:1,sm:1024,pt:360,cl:11,fx:1},{pr:1.75,sh:1,sm:2048,pt:800,cl:18,fx:2}];
let QL=1;
{const weak=(navigator.hardwareConcurrency||4)<=2||(navigator.deviceMemory||8)<=2||/CrOS/.test(navigator.userAgent);QL=weak?0:TC?1:2;const s=parseInt(LS.bwQ);if(s>=0&&s<=2)QL=s}
/* software rendering (no real GPU, e.g. SwiftShader/llvmpipe): start on Low at reduced sharpness */
try{if(!navigator.webdriver&&/swiftshader|llvmpipe|software|basic render/i.test(String(window.__gl&&window.__gl.r||""))){QL=0;DIAG.rs=.65;DIAG.soft=1}}catch(e){}
const Q=()=>QP[QL];
function applyQ(){const q=Q();
 try{rn.setPixelRatio((TC?Math.min(q.pr,1.25):Math.min(window.devicePixelRatio||1,q.pr))*DIAG.rs);rs()}catch(e){}
 const s=TC?Math.min(q.sm,1024):q.sm;
 if(sun.shadow.mapSize.x!==s){if(sun.shadow.map){sun.shadow.map.dispose();sun.shadow.map=null}sun.shadow.mapSize.set(s,s)}
 rn.shadowMap.type=QL>=2?T.PCFSoftShadowMap:T.PCFShadowMap;sun.castShadow=!!q.sh;
 sc.traverse(o=>{const m=o.material;if(m)(Array.isArray(m)?m:[m]).forEach(x=>x.needsUpdate=true)});
 try{LS.bwQ=QL}catch(e){}
 const b=$("bg");if(b)b.textContent="🎨 "+QN[QL];document.querySelectorAll("[data-q]").forEach(x=>x.style.borderColor=+x.dataset.q===QL?"#ffb020":"");
 if(G.onQ)G.onQ()}

/* ===== 3. AUDIO ENGINE ===== */
const AU={ctx:null,dead:0,last:{},musicOn:LS.bwMusic!=="0",test:0,recent:[]};
const impulse=(c,sec,dec)=>{const n=c.sampleRate*sec|0,b=c.createBuffer(2,n,c.sampleRate);for(let h=0;h<2;h++){const d=b.getChannelData(h);for(let i=0;i<n;i++)d[i]=(R()*2-1)*Math.pow(1-i/n,dec)}return b};
function aInit(c){
 const m=c.createGain();m.gain.value=.9;const cp=c.createDynamicsCompressor();cp.threshold.value=-18;cp.knee.value=16;cp.ratio.value=5;cp.attack.value=.003;cp.release.value=.2;m.connect(cp);cp.connect(c.destination);
 const sfx=c.createGain(),mus=c.createGain();mus.gain.value=AU.musicOn?.55:0;sfx.connect(m);mus.connect(m);
 const wet=c.createGain(),cv_=c.createConvolver();cv_.buffer=impulse(c,1.5,2.6);const wo=c.createGain();wo.gain.value=.5;wet.connect(cv_);cv_.connect(wo);wo.connect(m);
 const nl=c.sampleRate*2|0,w=c.createBuffer(1,nl,c.sampleRate),wd=w.getChannelData(0),br=c.createBuffer(1,nl,c.sampleRate),bd=br.getChannelData(0);let l=0;
 for(let i=0;i<nl;i++){const x=R()*2-1;wd[i]=x;l=(l+.02*x)/1.02;bd[i]=l*3.5}
 Object.assign(AU,{ctx:c,m,sfx,mus,wet,white:w,brown:br});
 const ws=c.createBufferSource();ws.buffer=br;ws.loop=true;const wf=c.createBiquadFilter();wf.type="bandpass";wf.frequency.value=420;wf.Q.value=.5;const wg=c.createGain(),wm=c.createGain();wg.gain.value=0;wm.gain.value=1;ws.connect(wf);wf.connect(wg);wg.connect(wm);wm.connect(sfx);ws.start();
 const lf=c.createOscillator(),lg=c.createGain();lf.frequency.value=.09;lg.gain.value=.3;lf.connect(lg);lg.connect(wm.gain);lf.start();AU.windF=wf;AU.windG=wg}
function aCtx(){if(typeof muted!=="undefined"&&muted)return null;if(AU.dead)return null;
 if(!AU.ctx){try{const C=window.AudioContext||window.webkitAudioContext;if(!C){AU.dead=1;return null}aInit(new C({latencyHint:"interactive"}))}catch(e){AU.dead=1;AU.ctx=null;return null}}
 const c=AU.ctx;if(c.state==="suspended"&&c.resume)try{c.resume()}catch(e){}return c}
const env=(g,t,a,pk,d)=>{g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(pk,t+a);g.gain.exponentialRampToValueAtTime(.0001,t+a+d)};
function O(c,d,type,f0,f1,t,dur,vol,att,det){att=att||.004;const o=c.createOscillator(),g=c.createGain();o.type=type;o.frequency.setValueAtTime(f0,t);if(f1!==f0&&f1)o.frequency.exponentialRampToValueAtTime(Math.max(f1,20),t+dur);if(det)o.detune.value=det;env(g,t,att,vol,dur);o.connect(g);g.connect(d);o.start(t);o.stop(t+dur+att+.06);return g}
function N(c,d,t,dur,vol,ft,f0,f1,q,att,br){att=att||.003;const s=c.createBufferSource();s.buffer=br?AU.brown:AU.white;s.loop=true;const f=c.createBiquadFilter();f.type=ft;f.frequency.setValueAtTime(f0,t);if(f1!==f0&&f1)f.frequency.exponentialRampToValueAtTime(Math.max(f1,20),t+dur);f.Q.value=q||1;const g=c.createGain();env(g,t,att,vol,dur);s.connect(f);f.connect(g);g.connect(d);s.start(t,R()*1.4);s.stop(t+dur+att+.06)}
const pv=(b,s)=>b*(1+(R()-.5)*2*(s||.08)),
matKind=t=>{t=String(t||"");if(/^w\d$/.test(t)||t==="wool")return"wool";if(t==="wood"||t==="log")return"wood";if(t==="glass")return"glass";if(t==="obs")return"obs";if(t==="grass"||t==="soil"||t==="leaf"||t==="moss")return"soft";if(t==="lucky")return"lucky";return"stone"};
const chime=(c,d,t,v,base,n,step,gap,type)=>{for(let i=0;i<n;i++)O(c,d,type||"sine",base*Math.pow(2,i*step/12),0,t+i*gap,.35,.22*v)};
/* every sound is a function(ctx,dest,time,volume,arg) */
const SND={
 swing:(c,d,t,v)=>{const f=pv(1000,.2);N(c,d,t,.17,.3*v,"bandpass",f*.5,f*1.9,1.1,.03);N(c,d,t+.03,.09,.09*v,"highpass",3000,5000,.6,.01)},
 whiff:(c,d,t,v)=>{N(c,d,t,.2,.2*v,"bandpass",500,1400,1,.04)},
 hit:(c,d,t,v)=>{O(c,d,"sine",pv(170),55,t,.15,.6*v);N(c,d,t,.09,.4*v,"lowpass",2400,500,.8);O(c,d,"square",pv(430),180,t,.05,.1*v)},
 hitArmor:(c,d,t,v)=>{SND.hit(c,d,t,v*.8);O(c,d,"triangle",pv(1900),1500,t,.2,.14*v);O(c,d,"triangle",pv(2750),2200,t+.005,.14,.09*v)},
 crit:(c,d,t,v)=>{SND.hit(c,d,t,v);O(c,d,"sine",1320,1320,t+.02,.32,.2*v);O(c,d,"sine",1980,1980,t+.07,.36,.15*v);N(c,d,t,.25,.1*v,"highpass",6000,9000,.5)},
 oof:(c,d,t,v,p)=>{p=p||1;const o=c.createOscillator(),g=c.createGain(),a=c.createBiquadFilter(),b=c.createBiquadFilter();o.type="sawtooth";o.frequency.setValueAtTime(pv(235,.06)*p,t);o.frequency.exponentialRampToValueAtTime(130*p,t+.17);a.type="bandpass";a.frequency.value=720;a.Q.value=4;b.type="bandpass";b.frequency.value=1250;b.Q.value=6;env(g,t,.012,.45*v,.18);o.connect(a);o.connect(b);a.connect(g);b.connect(g);g.connect(d);o.start(t);o.stop(t+.3)},
 die:(c,d,t,v)=>{SND.oof(c,d,t,v*.9,.8);O(c,d,"sine",150,40,t+.05,.5,.5*v);N(c,d,t+.2,.25,.25*v,"lowpass",900,200,.7);O(c,d,"sawtooth",300,60,t,.45,.1*v)},
 hitmark:(c,d,t,v)=>{O(c,d,"square",1500,1100,t,.045,.1*v);O(c,d,"sine",2200,1800,t,.05,.08*v)},
 killmark:(c,d,t,v)=>{O(c,d,"sine",1320,1320,t,.25,.22*v);O(c,d,"sine",1760,1760,t+.09,.3,.2*v);O(c,d,"sine",2349,2349,t+.18,.4,.18*v);O(c,d,"sine",90,45,t,.25,.35*v)},
 streak:(c,d,t,v,n)=>{n=n||2;for(let i=0;i<n+1;i++){O(c,d,"triangle",440*Math.pow(2,[0,4,7,12,16][i%5]/12),0,t+i*.07,.25,.15*v)}O(c,d,"sawtooth",110,55,t,.5,.1*v)},
 final:(c,d,t,v)=>{O(c,d,"sawtooth",110,110,t,.9,.14*v,.02);O(c,d,"sawtooth",116.5,116.5,t,.9,.12*v,.02);O(c,d,"sine",55,40,t,1,.5*v);N(c,d,t,.6,.2*v,"lowpass",1200,200,.7)},
 bow:(c,d,t,v)=>{O(c,d,"triangle",pv(240),120,t,.14,.3*v);N(c,d,t,.04,.25*v,"bandpass",2000,3000,2);N(c,d,t+.02,.18,.12*v,"bandpass",800,2500,1.2,.03)},
 bowDraw:(c,d,t,v)=>{O(c,d,"sawtooth",pv(80),pv(150),t,.6,.045*v);N(c,d,t,.6,.09*v,"bandpass",400,1100,3,.2)},
 bowFull:(c,d,t,v)=>{O(c,d,"square",pv(900),600,t,.04,.05*v)},
 arrowHit:(c,d,t,v)=>{O(c,d,"square",pv(300),110,t,.06,.2*v);N(c,d,t,.06,.3*v,"lowpass",2200,600,.9);O(c,d,"sine",120,60,t,.1,.3*v)},
 arrowStick:(c,d,t,v)=>{N(c,d,t,.05,.22*v,"bandpass",1500,900,3);O(c,d,"triangle",pv(700),500,t,.05,.1*v)},
 whoosh:(c,d,t,v)=>{N(c,d,t,.45,.3*v,"bandpass",250,900,.9,.12,true);N(c,d,t,.3,.1*v,"highpass",2000,3500,.7,.08)},
 explode:(c,d,t,v,sz)=>{sz=sz||1;const s=Math.min(1.6,.7+sz*.3);O(c,d,"sine",pv(95),28,t,.7*s,.9*v);N(c,d,t,.9*s,.7*v,"lowpass",900,90,.7,.004,true);N(c,d,t,.35,.35*v,"bandpass",1800,300,.8);for(let i=0;i<5;i++)N(c,d,t+.08+i*.07+R()*.05,.08,.12*v,"bandpass",pv(2000,.5),600,1.5);O(c,d,"sawtooth",160,35,t,.5,.18*v);if(AU.wet)O(c,AU.wet,"sine",70,30,t,.8,.18*v)},
 bed:(c,d,t,v)=>{SND.explode(c,d,t,v,2);O(c,d,"sawtooth",110,95,t+.05,1,.16*v,.03);O(c,d,"sawtooth",116.5,100,t+.05,1,.14*v,.03);O(c,d,"sine",55,40,t+.05,1.2,.5*v)},
 fire:(c,d,t,v)=>{SND.whoosh(c,d,t,v);N(c,d,t,.25,.2*v,"lowpass",1500,500,.8)},
 pearl:(c,d,t,v)=>{for(let i=0;i<6;i++)O(c,d,"sine",300*Math.pow(1.35,i),300*Math.pow(1.35,i)*1.5,t+i*.035,.2,.12*v);N(c,d,t,.3,.12*v,"highpass",3000,7000,.7,.05)},
 egg:(c,d,t,v)=>{O(c,d,"sine",500,900,t,.08,.25*v);N(c,d,t,.05,.15*v,"highpass",3000,3000,.7)},
 place:(c,d,t,v,m)=>{const k=matKind(m);
  if(k==="wool"){N(c,d,t,.09,.45*v,"lowpass",500,250,.7);O(c,d,"sine",170,100,t,.09,.35*v)}
  else if(k==="wood"){O(c,d,"sine",pv(300),180,t,.1,.5*v);N(c,d,t,.05,.3*v,"bandpass",900,700,2.5);O(c,d,"triangle",620,400,t,.05,.12*v)}
  else if(k==="glass"){O(c,d,"triangle",pv(2400),2300,t,.16,.2*v);O(c,d,"sine",pv(3300),3200,t+.01,.12,.13*v);N(c,d,t,.04,.2*v,"highpass",5000,6000,.7)}
  else if(k==="obs"){O(c,d,"sine",90,50,t,.2,.6*v);N(c,d,t,.1,.35*v,"lowpass",800,200,.8);O(c,d,"triangle",pv(1500),1200,t+.01,.09,.07*v)}
  else{N(c,d,t,.08,.5*v,"lowpass",1400,500,.8);O(c,d,"sine",pv(150),90,t,.1,.4*v);O(c,d,"square",pv(320),200,t,.03,.07*v)}},
 dig:(c,d,t,v,m)=>{const k=matKind(m);
  if(k==="wool")N(c,d,t,.05,.2*v,"lowpass",600,400,.7);else if(k==="wood"){N(c,d,t,.05,.3*v,"bandpass",1100,800,2.5);O(c,d,"sine",pv(260),180,t,.05,.2*v)}
  else if(k==="glass")O(c,d,"triangle",pv(2600),2400,t,.07,.12*v);else{N(c,d,t,.05,.28*v,"bandpass",pv(1500),900,1.4);O(c,d,"sine",pv(140),90,t,.05,.2*v)}},
 brk:(c,d,t,v,m)=>{const k=matKind(m);
  if(k==="wool"){N(c,d,t,.16,.5*v,"lowpass",700,250,.7);O(c,d,"sine",140,70,t,.15,.3*v)}
  else if(k==="wood"){N(c,d,t,.07,.5*v,"bandpass",1500,900,2.2);N(c,d,t+.06,.09,.4*v,"bandpass",1100,700,2.2);O(c,d,"sine",200,80,t,.14,.4*v)}
  else if(k==="glass"){for(let i=0;i<7;i++)O(c,d,"triangle",pv(3200,.35),pv(2000,.3),t+i*.018+R()*.01,.14,.1*v);N(c,d,t,.14,.28*v,"highpass",4000,7000,.7)}
  else if(k==="obs"){O(c,d,"sine",80,35,t,.3,.7*v);N(c,d,t,.22,.5*v,"lowpass",900,150,.8)}
  else{N(c,d,t,.16,.6*v,"bandpass",1400,500,.9);N(c,d,t+.03,.1,.35*v,"lowpass",900,300,.8);O(c,d,"sine",pv(110),55,t,.16,.45*v)}},
 stepS:(c,d,t,v,m)=>{const k=matKind(m);
  if(k==="stone")N(c,d,t,.06,.3*v,"bandpass",pv(1700),900,1.4);else if(k==="wood"){O(c,d,"sine",pv(230),170,t,.06,.3*v);N(c,d,t,.04,.18*v,"bandpass",900,700,2)}
  else if(k==="glass")O(c,d,"triangle",pv(2800),2500,t,.06,.1*v);else if(k==="wool")N(c,d,t,.07,.18*v,"lowpass",420,300,.6);else N(c,d,t,.07,.24*v,"lowpass",pv(900),500,.7)},
 jump:(c,d,t,v)=>{N(c,d,t,.1,.28*v,"lowpass",800,400,.7)},
 land:(c,d,t,v,p)=>{p=p||.5;O(c,d,"sine",pv(120),45,t,.16,.6*p*v);N(c,d,t,.12,.4*p*v,"lowpass",1000,250,.8)},
 pickup:(c,d,t,v,k)=>{const b={iron:720,gold:880,dia:1175,em:1000}[k]||800;O(c,d,"sine",b,b*1.6,t,.09,.18*v);O(c,d,"triangle",b*2,b*2.4,t+.04,.08,.07*v);if(k==="dia"||k==="em")O(c,d,"sine",b*3,b*3,t+.07,.16,.05*v)},
 buy:(c,d,t,v)=>{O(c,d,"triangle",1318,1318,t,.12,.2*v);O(c,d,"triangle",1760,1760,t+.08,.22,.2*v);N(c,d,t+.06,.1,.08*v,"highpass",6000,8000,.6)},
 deny:(c,d,t,v)=>{O(c,d,"square",170,120,t,.14,.15*v);O(c,d,"square",140,100,t+.1,.16,.13*v)},
 eat:(c,d,t,v)=>{for(let i=0;i<3;i++){N(c,d,t+i*.16,.07,.4*v,"bandpass",pv(1400),800,1.6);O(c,d,"sine",pv(160),100,t+i*.16,.05,.2*v)}},
 drink:(c,d,t,v)=>{for(let i=0;i<4;i++)O(c,d,"sine",pv(380),pv(620),t+i*.09,.08,.18*v)},
 heal:(c,d,t,v)=>{chime(c,d,t,v,523,4,4,.07)},
 lucky:(c,d,t,v,k)=>{if(k==="trap"){O(c,d,"sawtooth",220,110,t,.4,.18*v);O(c,d,"square",196,98,t+.08,.4,.12*v);N(c,d,t,.5,.12*v,"bandpass",3000,1000,1.5)}
  else if(k==="empty"){O(c,d,"triangle",392,262,t,.35,.18*v)}
  else if(k==="res"){for(let i=0;i<8;i++)O(c,d,"triangle",pv(1500,.3),pv(1900,.3),t+i*.04,.1,.1*v)}
  else chime(c,d,t,v,523,5,k==="buff"?4:3,.075,"triangle")},
 ability:(c,d,t,v,k)=>{
  if(k==="barb"){O(c,d,"sawtooth",95,55,t,.55,.3*v);N(c,d,t,.5,.3*v,"lowpass",900,200,.8)}
  else if(k==="arch"){for(let i=0;i<3;i++)SND.bow(c,d,t+i*.035,v*.7)}
  else if(k==="ninja"){SND.whoosh(c,d,t,v*1.1);O(c,d,"triangle",1900,2600,t+.05,.15,.1*v)}
  else if(k==="medic"){chime(c,d,t,v,440,4,4,.09)}
  else if(k==="build"){for(let i=0;i<4;i++)SND.place(c,d,t+i*.05,v*.7,"wool")}
  else if(k==="frost"){for(let i=0;i<6;i++)O(c,d,"sine",pv(3000,.4),pv(2200,.3),t+i*.03,.25,.1*v);N(c,d,t,.5,.2*v,"highpass",5000,9000,.6)}
  else O(c,d,"sine",500,940,t,.16,.12*v)},
 ui:(c,d,t,v)=>{O(c,d,"triangle",900,1200,t,.05,.1*v)},
 lub:(c,d,t,v)=>{O(c,d,"sine",70,40,t,.14,.8*v);O(c,d,"sine",58,38,t+.17,.16,.6*v)},
 win:(c,d,t,v)=>{[[523,659,784],[587,740,880],[659,830,988],[784,988,1175,1568]].forEach((ch,i)=>ch.forEach(f=>{O(c,d,"triangle",f,f,t+i*.18,.7,.1*v,.01);if(AU.wet)O(c,AU.wet,"triangle",f,f,t+i*.18,.7,.05*v,.01)}))},
 lose:(c,d,t,v)=>{[[392,311],[349,277],[311,247],[262,196]].forEach((ch,i)=>ch.forEach(f=>{O(c,d,"sawtooth",f,f*.97,t+i*.28,.7,.07*v,.02)}))},
 spawn:(c,d,t,v)=>{for(let i=0;i<4;i++)O(c,d,"sine",440*Math.pow(1.26,i),440*Math.pow(1.26,i)*1.02,t+i*.05,.3,.1*v)}
};
const GAP={swing:80,whiff:120,stepS:70,buy:90,dig:80,pickup:40,hit:30,arrowHit:30,jump:90,land:90,bow:70,bowDraw:250,bowFull:150,ui:40,lub:0};
function sRoute(c,pos,vol){
 if(!pos)return{d:AU.sfx,v:vol};
 const cp=cam.position,dx=pos.x-cp.x,dy=pos.y-cp.y,dz=pos.z-cp.z,dd=Math.hypot(dx,dy,dz);if(dd>72)return null;
 const at=1/(1+Math.max(0,dd-2.5)*.17);if(vol*at<.015)return null;
 const yaw=cam.rotation.y,l=Math.hypot(dx,dz)||1,pan=cl((dx*Math.cos(yaw)-dz*Math.sin(yaw))/l,-1,1)*Math.min(1,l/3)*.85;
 const g=c.createGain();g.gain.value=at;let n=g;
 if(c.createStereoPanner){const p=c.createStereoPanner();p.pan.value=pan;g.connect(p);n=p}
 const f=c.createBiquadFilter();f.type="lowpass";f.frequency.value=cl(19000/(1+dd*.12),1400,19000);n.connect(f);f.connect(AU.sfx);return{d:g,v:vol}}
function play(name,pos,vol,arg,pri){
 try{const c=aCtx();if(!c||!AU.sfx||c.state==="closed")return;const f=SND[name];if(!f)return;
  if(!AU.test){const n=performance.now(),gk=name+(pos?"@":"");if(n-(AU.last[gk]||0)<(GAP[name]===undefined?25:GAP[name]))return;AU.last[gk]=n;
   const r=AU.recent;while(r.length&&n-r[0]>300)r.shift();if(r.length>30&&!pri)return;r.push(n)}
  const r=sRoute(c,pos,vol===undefined?1:vol);if(!r)return;f(c,r.d,c.currentTime+.004,r.v,arg)}catch(e){if((G.err.audio=(G.err.audio|0)+1)<3)console.warn("[v2:audio]",name,e)}}
/* generative music: ambient pad + pentatonic plucks, with a driving layer when enemies are near */
const MUS={next:0,beat:0,int:0,tgt:0},BEAT=.357,CH=[[110,"A"],[87.31,"F"],[130.81,"C"],[98,"G"]],PENT=[0,3,5,7,10,12,15,17];
function musStep(c,t,b){const r=CH[(b>>4)&3][0],dst=AU.mus;
 if(b%16===0){for(const iv of[0,7,12,15]){const o=c.createOscillator(),g=c.createGain(),f=c.createBiquadFilter();o.type="sawtooth";o.frequency.value=r*Math.pow(2,iv/12);o.detune.value=(R()-.5)*14;f.type="lowpass";f.frequency.value=650;g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(.05,t+1.6);g.gain.linearRampToValueAtTime(.0001,t+5.6);o.connect(f);f.connect(g);g.connect(dst);if(AU.wet)g.connect(AU.wet);o.start(t);o.stop(t+5.8)}
  O(c,dst,"sine",r/2,r/2,t,3.4,.2,.05)}
 if(R()<.4){const n=r*4*Math.pow(2,pick(PENT)/12);const g=O(c,dst,"triangle",n,n,t,1.1,.07,.006);if(AU.wet)g.connect(AU.wet)}
 if(MUS.int>.12){if(b%4===0)O(c,dst,"sine",r,r*.75,t,.22,.5*MUS.int,.004);if(b%2===1)N(c,dst,t,.04,.05*MUS.int,"highpass",7000,7000,.6);if(b%8===4)O(c,dst,"triangle",r*2,r*2,t,.18,.12*MUS.int)}}
function musTick(){const c=AU.ctx;if(!c||!AU.musicOn||(typeof muted!=="undefined"&&muted)||!go||over||c.state!=="running")return;const now=c.currentTime;if(MUS.next<now-.2)MUS.next=now+.05;while(MUS.next<now+.4){musStep(c,MUS.next,MUS.beat++);MUS.next+=BEAT}MUS.int+=(MUS.tgt-MUS.int)*.15;AU.mus.gain.setTargetAtTime(AU.musicOn?.55:0,now,.2)}
setInterval(guard("music",musTick),120);
/* per-frame audio state: wind, free-fall whoosh, heartbeat */
function audTick(dt){const c=AU.ctx;if(!c||!AU.windG)return;const now=c.currentTime,p=hasP()&&P.alive?P:null,fall=p?cl(-p.v.y-8,0,30)/30:0;
 const mu=typeof muted!=="undefined"&&muted;AU.windG.gain.setTargetAtTime(mu||!go?0:.05+fall*.45,now,.25);AU.windF.frequency.setTargetAtTime(380+fall*1700,now,.25);
 if(p&&p.hp<=7&&!over){AU.hb=(AU.hb||0)-dt;if(AU.hb<=0){AU.hb=lerp(1.05,.55,1-p.hp/7);play("lub",null,cl(.7+(7-p.hp)/14,0,1.1),null,1)}}else AU.hb=0;
 let near=0;if(p)for(const e of E)if(e.alive&&e.team!==p.team&&dist(e,p)<14){near=1;break}MUS.tgt=near||(p&&p.hp<8)?1:0}
const unlock=()=>{aCtx()};["pointerdown","keydown","click","touchstart"].forEach(ev=>addEventListener(ev,unlock,{capture:true,passive:true}));
