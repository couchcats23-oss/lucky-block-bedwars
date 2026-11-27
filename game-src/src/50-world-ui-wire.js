
/* ===== 9. WORLD VISUALS ===== */
const elapsed=()=>ck.elapsedTime;
/* stars, sun glow */
let STARS=null;
{const n=360,a=new Float32Array(n*3);for(let i=0;i<n;i++){const u=R()*TAU,v=.12+R()*.85,r=Math.sqrt(1-v*v)*570;a[i*3]=Math.cos(u)*r;a[i*3+1]=v*570;a[i*3+2]=Math.sin(u)*r}
 const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(a,3));STARS=new T.Points(g,new T.PointsMaterial({size:2.2,color:0xffffff,sizeAttenuation:false,transparent:true,opacity:.75,fog:false,depthWrite:false}));sc.add(STARS)}
{const o=cvs(128,128),g=o.g.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,"rgba(255,244,200,1)");g.addColorStop(.25,"rgba(255,220,150,.45)");g.addColorStop(1,"rgba(255,200,120,0)");o.g.fillStyle=g;o.g.fillRect(0,0,128,128);
 const s=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(o.c),transparent:true,depthWrite:false,fog:false,blending:T.AdditiveBlending}));s.scale.set(220,220,1);s.position.set(300,358,188);sc.add(s)}
/* drifting clouds (the originals were frozen) */
const CLD=sc.children.filter(o=>o.isMesh&&o.material&&o.material.opacity===.55&&o.geometry&&o.geometry.type==="BoxGeometry");
CLD.forEach((c,i)=>{c.userData.sp=1.2+(i%4)*.7;c.material.color.setHex(0xc4d3e6)});
/* sea of clouds under the islands so the void looks like a drop, not a black hole */
let SEA=null;
{const o=cvs(128,128);o.g.fillStyle="#9db9d8";o.g.fillRect(0,0,128,128);for(let i=0;i<46;i++){const x=R()*128,y=R()*128,r=10+R()*22,g=o.g.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,"rgba(255,255,255,.55)");g.addColorStop(1,"rgba(255,255,255,0)");o.g.fillStyle=g;for(const dx of[-128,0,128])for(const dy of[-128,0,128]){o.g.save();o.g.translate(dx,dy);o.g.beginPath();o.g.arc(x,y,r,0,TAU);o.g.fill();o.g.restore()}}
 const t=new T.CanvasTexture(o.c);t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(9,9);const m=new T.Mesh(new T.PlaneGeometry(1500,1500),new T.MeshBasicMaterial({map:t,transparent:true,opacity:.96,depthWrite:false}));m.rotation.x=-Math.PI/2;m.position.y=-26;m.renderOrder=-1;sc.add(m);SEA=m}
/* light beams over beds + resource islands, spinning rings on generators */
const BEAM=[];
{const bm=(x,z,c,y0,h)=>{const m=new T.Mesh(new T.CylinderGeometry(.13,.13,h,8,1,true),new T.MeshBasicMaterial({color:c,transparent:true,opacity:.16,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending}));m.position.set(x,y0+h/2,z);m.renderOrder=4;sc.add(m);BEAM.push({m,t:TM.findIndex(q=>q.bm&&q.bm.position.x===x&&q.bm.position.z===z)})};
 TM.forEach(t=>bm(t.bm.position.x,t.bm.position.z,t.c,11,55));for(const sx of[-22,22])for(const sz of[-22,22])bm(sx+.5,sz+.5,0x4de8ff,11,40);bm(.5,.5,0x2eea6e,11,60)}
const RINGS=[];
gens.forEach(g=>{const rg=g.k==="gold"?[1.05,1.25]:[.75,.95];const m=new T.Mesh(new T.RingGeometry(rg[0],rg[1],24),new T.MeshBasicMaterial({color:GCOL[g.k],transparent:true,opacity:.5,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending}));m.rotation.x=-Math.PI/2;m.position.set(g.x,SY+.04,g.z);m.renderOrder=3;sc.add(m);RINGS.push(m)});
/* mining crack overlay */
const CRK=[];
for(let i=0;i<10;i++){const o=cvs(16,16),n=(i+1)*9;let sd=7;const rr=()=>(sd=(sd*9301+49297)%233280)/233280;o.g.fillStyle="rgba(20,16,12,.8)";let x=8,y=8;for(let k=0;k<n;k++){o.g.fillRect(x|0,y|0,1,1);x+=Math.round(rr()*2-1+(k%5?0:rr()*2-1));y+=Math.round(rr()*2-1);x=cl(x,0,15);y=cl(y,0,15);if(k%11===10){x=rr()*16;y=rr()*16}}CRK.push(mkTx(o.c))}
const crackM=new T.Mesh(bxg(1.012,1.012,1.012),new T.MeshBasicMaterial({map:CRK[0],transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1}));crackM.visible=false;crackM.renderOrder=2;sc.add(crackM);
let LKT=0,MT=0;
G.onQ=()=>{CLD.forEach((c,i)=>c.visible=i<Q().cl);if(STARS)STARS.visible=Q().fx>=1;BEAM.forEach(b=>b.m.visible=Q().fx>=1);RINGS.forEach(r=>r.visible=Q().fx>=1)};
VIS.push(dt=>{const t=elapsed();
 for(const c of CLD){if(!c.visible)continue;c.position.x+=dt*c.userData.sp;if(c.position.x>330)c.position.x=-330}
 if(SEA){SEA.material.map.offset.x+=dt*.0015;SEA.material.map.offset.y+=dt*.0008}
 if(STARS&&STARS.visible)STARS.material.opacity=.62+.18*Math.sin(t*1.7);
 if(Q().fx>=1){BEAM.forEach((b,i)=>{b.m.material.opacity=.12+.06*Math.sin(t*1.6+i);if(b.t>=0)b.m.visible=!!TM[b.t].ba});RINGS.forEach((r,i)=>{r.rotation.z+=dt*(.6+i%3*.2);r.material.opacity=.38+.16*Math.sin(t*2+i)})}
 /* lucky blocks pulse and shed sparkles */
 TX.lucky.emissive.setHex(0x6a4a00);TX.lucky.emissiveIntensity=.7+.45*Math.sin(t*2.4);
 if((LKT-=dt)<=0&&Q().fx>=1){LKT=.16;const m=M.lucky;if(m&&m.count>0){const k=m.ids[R()*m.count|0],x=(k%256)-128,y=(Math.floor(k/256)%256)-64,z=Math.floor(k/65536)-128,cp=cam.position;if(Math.hypot(x-cp.x,z-cp.z)<48)PA.emit(x+R(),y+1.02,z+R(),rnd(-.15,.15),rnd(.5,1.1),rnd(-.15,.15),.9,.09,pick([0xffd23a,0xfff2a0,0xffffff]),0,.5)}}
 /* floating motes near the player on High */
 if(QL===2&&go&&(MT-=dt)<=0){MT=.14;const cp=cam.position;PA.emit(cp.x+rnd(-14,14),cp.y+rnd(-4,8),cp.z+rnd(-14,14),rnd(-.3,.3),rnd(.1,.4),rnd(-.3,.3),4,.06,0xfff0a0,0,.2)}
 /* crack overlay follows the block the player is breaking */
 const c=CF.crack;if(c&&performance.now()-c.t<250&&W.get(K(c.b.x,c.b.y,c.b.z))){crackM.visible=true;crackM.position.set(c.b.x+.5,c.b.y+.5,c.b.z+.5);crackM.material.map=CRK[cl(Math.floor(c.p*10),0,9)]}else crackM.visible=false;
 if(CF.comboT>0&&(CF.comboT-=dt)<=0)CF.combo=0;if(CF.mkT>0&&(CF.mkT-=dt)<=0)CF.mk=0;
 PS.update(dt);PA.update(dt)});

/* ===== 10. HUD / UI ===== */
{const css=document.createElement("style");css.textContent=`
#hm{left:50%;top:50%;width:0;height:0}#hm i{position:absolute;width:3px;height:10px;background:#fff;opacity:0;box-shadow:0 0 3px #000}
#hm i:nth-child(1){transform:translate(-14px,-14px) rotate(45deg)}#hm i:nth-child(2){transform:translate(11px,-14px) rotate(-45deg)}#hm i:nth-child(3){transform:translate(-14px,5px) rotate(-45deg)}#hm i:nth-child(4){transform:translate(11px,5px) rotate(45deg)}
#hm.k i{background:#ff3b3b;height:14px;width:4px}#hm.on{animation:hmk .24s ease-out}@keyframes hmk{0%{opacity:1;transform:scale(1.7)}100%{opacity:0;transform:scale(.9)}}#hm.on i{opacity:1}
#di{left:50%;top:50%;width:0;height:0;opacity:0}#di b{position:absolute;left:-48px;top:-190px;width:96px;height:64px;background:radial-gradient(ellipse at 50% 100%,rgba(255,40,40,.9),rgba(255,40,40,0) 70%)}#di.on{animation:dik .9s ease-out forwards}@keyframes dik{0%{opacity:1}100%{opacity:0}}
#lh{inset:0;background:radial-gradient(transparent 52%,rgba(190,0,20,.6));opacity:0;transition:opacity .25s}
#fl{inset:0;opacity:0;transition:opacity .35s;background:#fff}
#bn2{left:50%;top:17%;transform:translateX(-50%);text-align:center;font-weight:800;letter-spacing:2px;text-shadow:0 3px 8px #000,0 0 18px #0008;opacity:0;white-space:nowrap}#bn2 small{display:block;font-size:16px;font-weight:600;letter-spacing:1px;color:#fff}#bn2.on{animation:bnk 2.2s ease-out forwards}
@keyframes bnk{0%{opacity:0;transform:translateX(-50%) scale(1.6)}10%{opacity:1;transform:translateX(-50%) scale(1)}75%{opacity:1}100%{opacity:0;transform:translateX(-50%) translateY(-14px) scale(.96)}}
#cb{left:50%;top:63%;transform:translateX(-50%);font-weight:800;font-size:18px;color:#ffd23a;text-shadow:0 2px 4px #000;opacity:0}#cb.on{animation:cbk 1.6s ease-out forwards}@keyframes cbk{0%{opacity:1;transform:translateX(-50%) scale(1.4)}15%{transform:translateX(-50%) scale(1)}80%{opacity:1}100%{opacity:0}}
#kc{left:50%;bottom:22%;transform:translateX(-50%);padding:8px 16px;border-radius:8px;background:rgba(10,12,24,.78);font-size:20px;opacity:0;transition:opacity .3s;white-space:nowrap}#kc.on{opacity:1}#kc small{opacity:.8;margin-left:8px}
#x{transition:color .08s,font-size .08s}
@media(max-height:480px){#top{top:140px;gap:3px}#top button{padding:4px 8px;font-size:12px}}
.g3{display:grid;grid-template-columns:1fr 1fr 1fr;gap:6px;margin:8px 0}
#end .st{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin:10px 0}#end .st span{background:rgba(255,255,255,.08);border-radius:8px;padding:8px}#end .st b{color:var(--ac)}
.sl .ic{display:block;width:100%;height:100%;background:var(--ic) center/72% no-repeat;pointer-events:none}
#pw{left:50%;top:50%;width:54px;height:54px;margin:-27px 0 0 -27px;border-radius:50%;opacity:0;transition:opacity .12s;pointer-events:none;background:conic-gradient(var(--pc,#fff) calc(var(--p,0)*1%),rgba(255,255,255,.18) 0);-webkit-mask:radial-gradient(circle,transparent 21px,#000 22px);mask:radial-gradient(circle,transparent 21px,#000 22px)}
#hp .hh{display:inline-block;width:20px;height:19px;margin-right:1px;vertical-align:-4px;background:var(--hf) center/contain no-repeat}#hp .hh.h{background-image:var(--hh)}#hp .hh.e{background-image:var(--he)}
#hp .hn{margin-left:6px;font-size:15px;color:#fff;text-shadow:0 1px 2px #000}#hp.low .hh.f,#hp.low .hh.h{animation:hlow .7s ease-in-out infinite alternate}@keyframes hlow{to{transform:scale(1.18)}}
#hp.hit{animation:hshake .32s}@keyframes hshake{0%,100%{transform:none}20%{transform:translate(-4px,2px) scale(1.12)}45%{transform:translate(4px,-2px)}70%{transform:translate(-2px,1px)}}
.tcm #hp .hh,.tcm #hp .hn{display:none}
@media(prefers-reduced-motion:reduce){#hp.hit,#hp.low .hh{animation:none}}
#gear,#jb,#rot{display:none}
.tcm{--u:1;--j:1}
.tcm #ui{left:env(safe-area-inset-left,0px);right:env(safe-area-inset-right,0px)}
.tcm button{-webkit-touch-callout:none}
.tcm .ib::before{content:"";position:absolute;inset:15%;background:var(--ic) center/contain no-repeat;pointer-events:none}
.tcm #hp{left:calc(10px*var(--u));top:calc(8px*var(--u));bottom:auto;display:flex;align-items:center;gap:calc(6px*var(--u));height:calc(30px*var(--u));padding:0 calc(11px*var(--u)) 0 calc(6px*var(--u));background:rgba(15,19,32,.62);border:calc(2px*var(--u)) solid rgba(255,255,255,.16);border-radius:calc(16px*var(--u));font-size:calc(15px*var(--u));font-weight:800;color:#fff;box-sizing:border-box}
.tcm #hp .hi{width:calc(22px*var(--u));height:calc(22px*var(--u));background:var(--ic) center/contain no-repeat}
.tcm #hp .hb{width:calc(92px*var(--u));height:calc(12px*var(--u));border-radius:calc(6px*var(--u));background:rgba(255,255,255,.16);overflow:hidden}
.tcm #hp .hb i{display:block;height:100%;background:linear-gradient(#ff8a94,#ff4d5e);border-radius:inherit;transition:width .2s}
.tcm #res{left:calc(10px*var(--u));top:calc(44px*var(--u));bottom:auto}
.tcm #res .p{display:inline-block;padding:calc(4px*var(--u)) calc(10px*var(--u));font-size:calc(14px*var(--u));font-weight:700;border-radius:calc(15px*var(--u));background:rgba(15,19,32,.62);border-width:calc(2px*var(--u))}
.tcm #kit{left:calc(10px*var(--u))!important;top:calc(80px*var(--u))!important;bottom:auto!important;font-size:calc(12px*var(--u));padding:calc(3px*var(--u)) calc(10px*var(--u));border-radius:calc(13px*var(--u));background:rgba(15,19,32,.62)}
.tcm #log{left:50%;transform:translateX(-50%);top:calc(8px*var(--u));max-width:36%;text-align:center;font-size:calc(12px*var(--u))}
.tcm #log div:nth-last-child(n+3){display:none}
.tcm #msg{font-size:calc(20px*var(--u));top:30%}
.tcm #sb{right:calc(60px*var(--u));top:calc(8px*var(--u));min-width:0;height:calc(30px*var(--u));display:flex;align-items:center;gap:calc(6px*var(--u));padding:0 calc(10px*var(--u));border-radius:calc(16px*var(--u));background:rgba(15,19,32,.62);border-width:calc(2px*var(--u));font-size:calc(13px*var(--u));font-weight:800;line-height:1;white-space:nowrap;box-sizing:border-box}
.tcm #sb .tt{display:inline-flex;align-items:center;justify-content:center;min-width:calc(21px*var(--u));height:calc(21px*var(--u));padding:0 calc(3px*var(--u));border-radius:calc(6px*var(--u));color:#0f1320;font-size:calc(12px*var(--u));font-weight:900}
.tcm #sb .tt.me{outline:calc(2px*var(--u)) solid #fff}.tcm #sb .tt.x{opacity:.4}
.tcm #gear{display:block;position:absolute;right:calc(10px*var(--u));top:calc(6px*var(--u));width:calc(40px*var(--u));height:calc(40px*var(--u));padding:0;border-radius:50%;border:calc(2px*var(--u)) solid rgba(255,255,255,.3);background:rgba(15,19,32,.62)}
.tcm #gear.on{border-color:#ffb02e}
.tcm #top{right:calc(10px*var(--u));top:calc(52px*var(--u));flex-direction:row;gap:calc(5px*var(--u));display:none;padding:calc(5px*var(--u));border-radius:calc(16px*var(--u));background:rgba(15,19,32,.7)}
.tcm #top.open{display:flex}
.tcm #top button{position:relative;width:calc(40px*var(--u));height:calc(40px*var(--u));padding:0;font-size:calc(18px*var(--u));line-height:1;border-radius:calc(12px*var(--u));border-width:calc(2px*var(--u))}
.tcm #top button.ib{font-size:0}
.tcm #bs{position:absolute;right:calc(380px*var(--u));top:calc(52px*var(--u));height:calc(38px*var(--u));padding:0 calc(14px*var(--u));font-size:calc(15px*var(--u));font-weight:800;border-radius:calc(19px*var(--u));border:calc(2px*var(--u)) solid #ffb02e}
.tcm #bar{left:calc(142px*var(--j));right:calc(262px*var(--u));transform:none;max-width:none;bottom:calc(14px*var(--u));gap:calc(4px*var(--u))}
.tcm .sl{width:calc(40px*var(--u));height:calc(40px*var(--u));font-size:calc(20px*var(--u));line-height:calc(36px*var(--u));border-radius:calc(9px*var(--u));border-width:calc(2px*var(--u));background:rgba(15,19,32,.62)}
.tcm .sl.on{border-color:#ffb02e;box-shadow:0 0 0 calc(2px*var(--u)) rgba(255,176,46,.35)}
.tcm .sl b{font-size:calc(12px*var(--u));right:calc(3px*var(--u));bottom:calc(1px*var(--u));text-shadow:0 1px 2px #000}
.tcm .sl i{width:calc(20px*var(--u));height:calc(20px*var(--u));margin:calc(8px*var(--u)) auto}
.tcm .sl img{width:calc(30px*var(--u));height:calc(30px*var(--u));margin:calc(3px*var(--u))}
.tcm #tc button{position:absolute;font-size:0!important;opacity:1;padding:0;background:rgba(15,19,32,.58);border:calc(3px*var(--u)) solid var(--bc,#fff);box-shadow:0 calc(2px*var(--u)) 0 rgba(0,0,0,.35);transition:transform .06s,background .1s}
.tcm #tc button::after{content:"";position:absolute;inset:-8px;border-radius:50%}
.tcm #tc button.dn{transform:scale(.9);background:rgba(255,255,255,.26)}
.tcm #ba{width:calc(84px*var(--u));height:calc(84px*var(--u));right:calc(24px*var(--u))!important;bottom:calc(30px*var(--u))!important;--bc:#ffb02e}
.tcm #bu{width:calc(64px*var(--u));height:calc(64px*var(--u));right:calc(126px*var(--u))!important;bottom:calc(28px*var(--u))!important;--bc:#3dd6c6}
.tcm #bj{width:calc(64px*var(--u));height:calc(64px*var(--u));right:calc(34px*var(--u))!important;bottom:calc(126px*var(--u))!important;--bc:#6fe38a}
.tcm #bk{width:calc(56px*var(--u));height:calc(56px*var(--u));right:calc(118px*var(--u))!important;bottom:calc(108px*var(--u))!important;--bc:#62c7ff}
.tcm #bq{width:calc(52px*var(--u));height:calc(52px*var(--u));right:calc(206px*var(--u))!important;bottom:calc(64px*var(--u))!important;--bc:#b58cff}
.tcm #jb{display:block;position:absolute;left:calc(24px*var(--u));bottom:calc(24px*var(--u));width:calc(110px*var(--j));height:calc(110px*var(--j));border-radius:50%;border:calc(3px*var(--j)) solid rgba(255,255,255,.3);background:rgba(15,19,32,.28);opacity:.5;pointer-events:none;transition:opacity .15s}
.tcm #jb.on{opacity:.95}
.tcm #jb i{position:absolute;left:50%;top:50%;width:calc(52px*var(--j));height:calc(52px*var(--j));margin:calc(-26px*var(--j)) 0 0 calc(-26px*var(--j));border-radius:50%;background:rgba(255,255,255,.5);border:calc(3px*var(--j)) solid rgba(255,255,255,.75)}
.tcm .pn{font-size:calc(14px*var(--u))}.tcm .pn button{padding:calc(9px*var(--u)) calc(10px*var(--u));font-size:calc(14px*var(--u));border-radius:calc(10px*var(--u))}
@media(orientation:portrait){.tcm #rot{display:flex;position:fixed;inset:0;z-index:9;align-items:center;justify-content:center;text-align:center;background:rgba(5,8,18,.82);font-size:20px;font-weight:800;pointer-events:none;padding:30px}}
`;document.head.appendChild(css)}
{const h=`<b>Graphics</b><div class="g3"><button data-q="0">Low</button><button data-q="1">Medium</button><button data-q="2">High</button></div><div class="g"><button id="mSnd"></button><button id="mMus"></button></div><small id="qh" style="display:block;margin-bottom:8px;opacity:.75">Low is best for Chromebooks and older laptops. You can change it in-game with the 🎨 button.</small>`;
 $("nm").insertAdjacentHTML("afterend",h);
 $("top").insertAdjacentHTML("beforeend",`<button id="bmus">🎵</button><button id="bg">🎨</button>`)}
const lblAud=()=>{const m=typeof muted!=="undefined"&&muted;$("mSnd").textContent=m?"🔇 Sound: Off":"🔊 Sound: On";$("mMus").textContent=AU.musicOn?"🎵 Music: On":"🎵 Music: Off";$("bmus").style.opacity=AU.musicOn?1:.5;$("bmu").style.opacity=m?.5:1};
addEventListener("click",ev=>{const t=ev.target.closest&&ev.target.closest("[data-q],#bg,#mSnd,#mMus,#bmus,#bmu");if(!t)return;
 if(t.dataset&&t.dataset.q!==undefined){QL=+t.dataset.q;applyQ();play("ui")}
 else if(t.id==="bg"){QL=(QL+1)%3;applyQ();msg("Graphics: "+QN[QL]);play("ui")}
 else if(t.id==="mSnd"){$("bmu").click()}
 else if(t.id==="mMus"||t.id==="bmus"){AU.musicOn=!AU.musicOn;try{LS.bwMusic=AU.musicOn?"1":"0"}catch(e){}if(AU.mus)AU.mus.gain.value=AU.musicOn?.55:0;play("ui")}
 setTimeout(lblAud,0)},true);
const uiTick=guard("ui",function(dt){const p=P;
 lh.style.opacity=p.alive&&p.hp<7?(.35+.35*Math.sin(time*(5+(7-p.hp)))*(p.hp<4?1:.6)).toFixed(2):0});
/* ---- HUD: phone layout (icons + layout designed in Figma, see the "Phone HUD" page), hotbar icons, bow power ring ---- */
const FIGK={};const setIc=(id,k)=>{const b=$(id);if(b&&FIGK[id]!==k){FIGK[id]=k;b.style.setProperty("--ic",figUrl(k))}};
let JH=55;
if(TC){const R_=document.documentElement;R_.classList.add("tcm");
 const setU=()=>{const u=cl(Math.min(innerHeight/306,innerWidth/640),.85,1.7),j=Math.min(u,1.25);R_.style.setProperty("--u",u.toFixed(3));R_.style.setProperty("--j",j.toFixed(3));JH=55*j};setU();addEventListener("resize",setU);addEventListener("orientationchange",()=>setTimeout(setU,250));
 const tc=$("tc");for(const[id,k,l]of[["ba","sword","Attack"],["bu","block","Use"],["bj","jump","Jump"],["bk","sneak","Sneak"],["bq","ability","Ability"]]){const b=$(id);b.textContent="";b.setAttribute("aria-label",l);setIc(id,k);b.classList.add("ib");
  b.addEventListener("touchstart",()=>b.classList.add("dn"),{passive:true});for(const t of["touchend","touchcancel"])b.addEventListener(t,()=>b.classList.remove("dn"),{passive:true})}
 const top=$("top"),hud_=$("hud");
 for(const[id,k,l]of[["bmu","sound","Sound"],["bmus","music","Music"],["bg","graphics","Graphics"]]){const b=$(id);b.setAttribute("aria-label",l);setIc(id,k);b.classList.add("ib")}
 $("bc").setAttribute("aria-label","Team commands");$("bn").textContent="↻";$("bn").setAttribute("aria-label","New game");
 top.insertAdjacentHTML("beforeend",`<button id="bfs" class="ib" aria-label="Fullscreen"></button>`);setIc("bfs","fullscreen");
 const bc=$("bc");bc.textContent="💬";
 const gear=document.createElement("button");gear.id="gear";gear.className="ib";gear.setAttribute("aria-label","Menu");hud_.appendChild(gear);setIc("gear","menu");
 gear.addEventListener("click",()=>{const o=top.classList.toggle("open");gear.classList.toggle("on",o);play("ui",null,.5)});
cv.addEventListener("touchstart",()=>{top.classList.remove("open");gear.classList.remove("on")},{passive:true});
 hud_.appendChild($("bs"));
 const jb=document.createElement("div");jb.id="jb";jb.innerHTML="<i></i>";hud_.insertBefore(jb,hud_.firstChild);const jk=jb.firstChild;let jOn=0;
 VIS.push(()=>{const on=jt!==null;if(on){const r=hud_.getBoundingClientRect();jb.style.left=(jx-r.left-JH)+"px";jb.style.top=(jy-r.top-JH)+"px";jb.style.bottom="auto";jb.classList.add("on");jk.style.transform=`translate(${(joy.x*46).toFixed(1)}px,${(joy.y*46).toFixed(1)}px)`}else if(jOn){jb.style.left=jb.style.top=jb.style.bottom="";jb.classList.remove("on");jk.style.transform=""}jOn=on});
 const rot=document.createElement("div");rot.id="rot";rot.innerHTML="Turn your phone sideways<br>to play";$("ui").appendChild(rot);
 /* fullscreen: first tap in a match, or the button in the menu */
 const fsOn=()=>document.fullscreenElement||document.webkitFullscreenElement,fsGo=()=>{const d=document,e=d.documentElement;try{if(fsOn()){(d.exitFullscreen||d.webkitExitFullscreen).call(d)}else{const r=e.requestFullscreen||e.webkitRequestFullscreen;if(r){const p=r.call(e);if(p&&p.catch)p.catch(()=>{});if(screen.orientation&&screen.orientation.lock){const q=screen.orientation.lock("landscape");if(q&&q.catch)q.catch(()=>{})}}}}catch(x){}};
 $("bfs").addEventListener("click",()=>{fsGo()});let fsT=0;addEventListener("touchend",()=>{if(fsT||!go||fsOn())return;fsT=1;fsGo()},{passive:true})}
{const pw=document.createElement("div");pw.id="pw";$("hud").appendChild(pw);let pl=-1;
 VIS.push(()=>{const p=cl(DRAW.c/DRAW.max,0,1),q=Math.round(p*100);if(q===pl)return;pl=q;pw.style.opacity=q>0?.95:0;pw.style.setProperty("--p",q);pw.style.setProperty("--pc",q>=98?"#ffb02e":"#ffffff")})}
{const HP="M24 43L5.49998 24.5C0.499984 18.5 3.49998 6 14 6C19 6 22.5 9 24 12C25.5 9 29 6 34 6C44.5 6 47.5 18.5 42.5 24.5L24 43Z",
  sv=b=>'url("data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 48 48">'+b+'</svg>')+'")',
  red=`<path d="${HP}" fill="#FF4D5E" stroke="#0F1320" stroke-width="3" stroke-linejoin="round"/><path d="M10 14C11 11 14 10 16 11" stroke="#FFD0D6" stroke-width="3" stroke-linecap="round" fill="none"/>`,
  emp=`<path d="${HP}" fill="#2a2f42" fill-opacity=".85" stroke="#0F1320" stroke-width="3" stroke-linejoin="round"/>`,
  hf=`<defs><clipPath id="c"><rect x="0" y="0" width="24" height="48"/></clipPath></defs>`+emp+`<g clip-path="url(#c)">${red}</g>`;
 const hpEl=$("hp");hpEl.style.setProperty("--hf",sv(red));hpEl.style.setProperty("--he",sv(emp));hpEl.style.setProperty("--hh",sv(hf));
 /* hearts follow hp on the very next frame (the 4 Hz HUD tick felt like they never moved), shake when hit, pulse when low */
 let hk="",hl=20;VIS.push(()=>{if(!hasP()||!go)return;const k=Math.ceil(P.hp*2)+"|"+P.ar;if(k!==hk){hk=k;hud()}
  if(P.hp<hl-.4){hpEl.classList.remove("hit");void hpEl.offsetWidth;hpEl.classList.add("hit")}hl=P.hp;hpEl.classList.toggle("low",P.alive&&P.hp<=6)});
 hpEl.addEventListener("animationend",ev=>{if(ev.animationName==="hshake")hpEl.classList.remove("hit")})}
wrap("hud",o=>{o();const e=P;if(!e)return;
 const arm=e.ar>0?`<span class="ar" style="font-size:.8em">${"🛡".repeat(e.ar)}</span>`:"",sl=slots(e),cur=sl[Math.min(sel,sl.length-1)];
 if(TC){const hp=Math.max(0,Math.ceil(e.hp)),pc=cl(e.hp/20,0,1)*100,mm=time/60|0,ss=time%60|0;
  $("hp").innerHTML=`<span class="hi" style="--ic:${figUrl("heart")}"></span><span class="hb"><i style="width:${pc}%${pc<30?";background:#ff2d44":""}"></i></span><b>${hp}</b>${arm}`;
  $("sb").innerHTML=`<span>${mm}:${ss<10?"0":""}${ss}</span>`+TM.map((t,i)=>{const c=E.filter(q=>q.team==i&&!q.out).length;return`<span class="tt${i==e.team?" me":""}${!t.ba&&!c?" x":""}" style="background:${t.h}">${t.ba?"✔":c?"✖"+c:"✖"}</span>`}).join("")+`<span>⚔ ${e.kills}</span>`;
  setIc("bu",cur&&cur.id==="bow"?"bow":"block")}
 else{ /* desktop: hearts are drawn as shapes. The old text hearts turn into colour emoji on ChromeOS/Android, so "empty" hearts stayed red and the row never changed */
  const hp=Math.max(0,e.hp);let h="";for(let i=0;i<10;i++)h+=`<i class="hh ${hp>=i*2+2?"f":hp>i*2?"h":"e"}"></i>`;
  $("hp").innerHTML=h+`<b class="hn">${Math.ceil(hp)}</b>`+arm}
 $("bar").querySelectorAll(".sl").forEach((d,i)=>{const s=sl[i];if(!s||d.querySelector(".ic"))return;const k=s.id==="sw"?"sword":s.id==="bow"?"bow":null;if(!k)return;const b=d.querySelector("b");d.textContent="";const ic=document.createElement("span");ic.className="ic";ic.style.setProperty("--ic",figUrl(k));d.appendChild(ic);if(b)d.appendChild(b)})});

/* ===== 11. WIRING ===== */
window.tone=function(){};window.noiz=function(){};          /* legacy beeps replaced by the new engine */
window.au=function(){return aCtx()};
window.mkChar=mkChar;window.anim=anim;
const postStep=guard("post",function(dt){entTick(dt);projTick(dt);bowTick(dt);killCam(dt);audTick(dt);uiTick(dt);if(P.alive&&G.hpSeen!==undefined&&false){}});
wrap("step",(o,dt)=>{if(CF.hs>0){CF.hs-=dt;dt*=.12}preSnap();o(dt);postStep(dt)});
{const r0=rn.render.bind(rn);let last=ck.elapsedTime;rn.render=function(s,c){const el=ck.elapsedTime,dt=Math.min(.05,Math.max(0,el-last))*(CF.hs>0?.12:1);last=el;for(let i=0;i<VIS.length;i++){const f=VIS[i];if(f.bad>2)continue;try{f(dt)}catch(e){f.bad=(f.bad|0)+1;if(f.bad<3)console.warn("[v2:vis]",e)}}
 hand.visible=false;
 const now=performance.now(),fr=now-DIAG.last;DIAG.last=now;
 if(go&&!over&&fr>0&&fr<1500){DIAG.frames++;DIAG.ms+=(fr-DIAG.ms)*.08;
  /* slow device? step the quality down instead of crawling */
  if(DIAG.frames>150&&DIAG.ms>48&&now-DIAG.drop>4000){DIAG.drop=now;DIAG.frames=60;DIAG.ms=30;
   if(QL>0){QL--;applyQ();msg("Slow device: graphics lowered to "+QN[QL])}else if(DIAG.rs>.55){DIAG.rs=Math.max(.55,DIAG.rs*.8);applyQ();msg("Slow device: sharpness reduced")}}}
 let drew=0,wt=-1;const tri=()=>rn.info&&rn.info.render?rn.info.render.triangles:-1;
 try{
  if(FP.on&&FP.vis&&s===sc&&hasP()&&P.alive){FP.sync(c);r0(s,c);drew=1;wt=tri();const ac=rn.autoClear;rn.autoClear=false;try{rn.clearDepth();r0(FP.scene,c)}catch(x){FP.on=false;DIAG.add("viewmodel pass",x)}finally{rn.autoClear=ac}}
  else{r0(s,c);drew=1;wt=tri()}}
 catch(x){DIAG.add("render",x);if(!drew&&FP.on){FP.on=false;try{r0(s,c)}catch(y){}}}
 /* triangles of the WORLD pass only: the first-person overlay is drawn last and may legitimately be empty. Warn only after the world stays empty for a while. */
 if(go&&wt>=0){DIAG.tris=wt;DIAG.z=wt===0?(DIAG.z|0)+1:0;if(DIAG.z>90&&!DIAG.blk){DIAG.blk=1;DIAG.add("render","The 3D view drew nothing (0 triangles).")}}}}
document.title="Lucky Block Bedwars V3";
applyQ();lblAud();
wrap("step",(o,dt)=>{try{o(dt)}catch(e){DIAG.stepErr++;DIAG.add("step",e)}});
window.V2={GP,DIAG,FP,FPT,DRAW,G,AU,SND,aInit,musStep,MUS,play,PS,PA,CF,VM,Q,applyQ,burst,banner,shock,slash,dmgNum,mkCorpse,CORP,get QL(){return QL},set QL(v){QL=v;applyQ()}};
console.log("%cLucky Block Bedwars V3 pack loaded","color:#ffb020;font-weight:bold","quality:",QN[QL]);
})();
