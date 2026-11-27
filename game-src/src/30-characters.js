
/* ===== 6. CHARACTER MODELS + ANIMATION ===== */
const cvs=(w,h)=>{const c=document.createElement("canvas");c.width=w;c.height=h;return{c,g:c.getContext("2d")}};
const mkTx=c=>{const t=new T.CanvasTexture(c);t.magFilter=t.minFilter=T.NearestFilter;return t};
const pxl=(g,col,x,y,w,h)=>{g.fillStyle=col;g.fillRect(x,y,w||1,h||1)};
const hexN=s=>parseInt(String(s).replace("#",""),16);
const fillN=(g,w,h,base,v,x0,y0)=>{for(let y=y0||0;y<h;y++)for(let x=x0||0;x<w;x++)pxl(g,cssC(tint(base,1+(R()-.5)*v)),x,y)};
const SKC={};
function headTx(sk,hr,st,np,eye){const key=[sk,hr,st,np,eye].join("|");if(SKC[key])return SKC[key];const s=hexN(sk),h=hexN(hr),hd=cssC(h),hdd=cssC(tint(h,.72)),sh=cssC(tint(s,.86));
 const mk=f=>{const o=cvs(8,8);fillN(o.g,8,8,s,.1);f(o.g);return mkTx(o.c)};
 const front=mk(g=>{pxl(g,hd,0,0,8,2);if(np){pxl(g,hdd,0,0,8,1)}
  else if(st===0){pxl(g,hd,0,2,1,2);pxl(g,hd,7,2,1,2)}else if(st===1){pxl(g,hd,0,2,1,6);pxl(g,hd,7,2,1,6);pxl(g,hd,1,2,2,1);pxl(g,hd,5,2,2,1)}else{pxl(g,hd,0,2,8,1);pxl(g,hd,2,3,1,1);pxl(g,hd,5,3,1,1)}
  if(np){pxl(g,hdd,1,3,6,1)}else pxl(g,hdd,1,3,2,1),pxl(g,hdd,5,3,2,1);
  pxl(g,"#fff",1,4,2,1);pxl(g,"#fff",5,4,2,1);pxl(g,eye,2,4,1,1);pxl(g,eye,5,4,1,1);
  pxl(g,sh,3,5,2,1);pxl(g,"#8a4a3a",3,6,2,1);pxl(g,cssC(tint(s,.92)),2,6,1,1);pxl(g,cssC(tint(s,.92)),5,6,1,1)});
 const side=mir=>mk(g=>{pxl(g,hd,0,0,8,2);if(st===1)pxl(g,hd,0,2,3,6);else pxl(g,hd,0,2,2,2);pxl(g,sh,3,4,2,2);if(mir){const d=g.getImageData(0,0,8,8),t2=cvs(8,8);t2.g.putImageData(d,0,0);g.clearRect(0,0,8,8);g.save();g.scale(-1,1);g.drawImage(t2.c,-8,0);g.restore()}});
 const top=mk(g=>{fillN(g,8,8,h,.16)}),bot=mk(g=>{fillN(g,8,8,s,.2)}),back=mk(g=>{fillN(g,8,8,h,.16);if(st!==1)pxl(g,sh,0,5,8,3)});
 /* order: +x,-x,+y,-y,+z(back),-z(front). Character faces -z, so +x shows the face on the right of the image. */
 return SKC[key]=[side(0),side(1),top,bot,back,front]}
function bodyTx(team,np){const key="b"+team+np;if(SKC[key])return SKC[key];const tm=TM[team],c0=np?0x7a5230:(tm.rgb[0]<<16|tm.rgb[1]<<8|tm.rgb[2]),pants=np?0x4a3220:0x3a3f8f,sk=np?0xc58c62:0xe0ac69;
 const f=cvs(8,12),b=cvs(8,12),sd=cvs(4,12),tb=cvs(8,4),sl=cvs(4,7),hn=cvs(4,5),lg=cvs(4,12),bt=cvs(4,3),cp=cvs(8,12);
 fillN(f.g,8,12,c0,.14);pxl(f.g,cssC(tint(c0,.86)),0,0,1,10);pxl(f.g,cssC(tint(c0,.86)),7,0,1,10);pxl(f.g,cssC(sk),2,0,4,1);pxl(f.g,cssC(sk),3,1,2,1);
 if(!np){pxl(f.g,cssC(tint(c0,1.25)),0,5,8,1);pxl(f.g,"rgba(255,255,255,.75)",3,3,2,2)}else{pxl(f.g,"#3d2a14",0,6,8,1);pxl(f.g,"#e6c35c",3,6,2,1)}
 pxl(f.g,"#3a2a1a",0,10,8,1);if(!np)pxl(f.g,"#e6c35c",3,10,2,1);fillN(f.g,8,12,pants,.14,0,11);
 fillN(b.g,8,12,c0,.14);pxl(b.g,cssC(tint(c0,.82)),0,0,1,10);pxl(b.g,cssC(tint(c0,.82)),7,0,1,10);pxl(b.g,cssC(tint(c0,.9)),3,1,2,5);pxl(b.g,"#3a2a1a",0,10,8,1);fillN(b.g,8,12,pants,.14,0,11);
 fillN(sd.g,4,12,c0,.12);pxl(sd.g,"#3a2a1a",0,10,4,1);fillN(sd.g,4,12,pants,.12,0,11);
 fillN(tb.g,8,4,tint(c0,.8),.1);
 fillN(sl.g,4,7,c0,.14);pxl(sl.g,cssC(tint(c0,.84)),0,0,1,6);pxl(sl.g,np?"#3d2a14":"#e8e8ee",0,6,4,1);
 fillN(hn.g,4,5,sk,.1);pxl(hn.g,cssC(tint(sk,.84)),0,0,1,5);pxl(hn.g,cssC(tint(sk,.8)),0,4,4,1);
 fillN(lg.g,4,12,pants,.14);pxl(lg.g,cssC(tint(pants,.82)),0,0,1,12);pxl(lg.g,cssC(tint(pants,1.15)),1,5,2,2);pxl(lg.g,cssC(tint(pants,.8)),0,11,4,1);
 fillN(bt.g,4,3,0x2e241a,.2);pxl(bt.g,"#17110c",0,2,4,1);pxl(bt.g,"#4a3a28",0,0,4,1);
 const cc=tm.rgb[0]<<16|tm.rgb[1]<<8|tm.rgb[2];fillN(cp.g,8,12,tint(cc,.9),.14);pxl(cp.g,cssC(tint(cc,.7)),0,0,8,1);pxl(cp.g,cssC(tint(cc,.7)),0,0,1,12);pxl(cp.g,cssC(tint(cc,.7)),7,0,1,12);pxl(cp.g,cssC(tint(cc,.7)),0,11,8,1);pxl(cp.g,"rgba(255,255,255,.7)",3,4,2,2);pxl(cp.g,cssC(tint(cc,1.2)),2,2,4,1);
 const o={front:mkTx(f.c),back:mkTx(b.c),side:mkTx(sd.c),tb:mkTx(tb.c),sleeve:mkTx(sl.c),hand:mkTx(hn.c),leg:mkTx(lg.c),boot:mkTx(bt.c),cape:mkTx(cp.c)};return SKC[key]=o}
const ARP=[0,{b:0x7b7f86,l:0xb0b4bb,d:0x474a50,r:0xd0d4da},{b:0xcdd0d6,l:0xffffff,d:0x868a93,r:0xffffff},{b:0x2fcfd0,l:0x9afff6,d:0x118486,r:0xffffff}];
function armTx(tier){const key="a"+tier;if(SKC[key])return SKC[key];const p=ARP[tier],{c,g}=cvs(16,16);fillN(g,16,16,p.b,.08);
 if(tier===1){for(let y=0;y<16;y++)for(let x=0;x<16;x++)pxl(g,(x+y)%2?cssC(p.d):cssC(p.l),x,y)}
 else if(tier===2){for(let y=3;y<16;y+=5)pxl(g,cssC(p.d),0,y,16,1);for(const[x,y]of[[2,2],[13,2],[2,13],[13,13]])pxl(g,cssC(p.r),x,y)}
 else{for(let i=-16;i<16;i+=5)for(let k=0;k<16;k++)pxl(g,cssC(p.l),(i+k)&15,k);pxl(g,"#fff",4,3);pxl(g,"#fff",11,9);pxl(g,"#fff",7,13)}
 pxl(g,cssC(p.l),0,0,16,1);pxl(g,cssC(p.l),0,0,1,16);pxl(g,cssC(p.d),0,15,16,1);pxl(g,cssC(p.d),15,0,1,16);return SKC[key]=mkTx(c)}
/* shared geometries */
const BG={};const bxg=(w,h,d)=>{const k=w+"|"+h+"|"+d;return BG[k]||(BG[k]=new T.BoxGeometry(w,h,d))};
const AR_PIECES=[ /* [name,min tier,w,h,d,x,y,z,parent] */
 ["hc",1,.58,.14,.58,0,.46,0,"hd"],["hb",1,.58,.34,.1,0,.27,.25,"hd"],["hl",1,.1,.34,.46,-.26,.27,-.02,"hd"],["hr",1,.1,.34,.46,.26,.27,-.02,"hd"],["hw",1,.58,.07,.07,0,.38,-.27,"hd"],["hn",1,.07,.2,.06,0,.25,-.27,"hd"],
 ["ch",1,.58,.5,.31,0,.5,0,"body"],["bl",1,.32,.2,.36,0,-.66,-.02,"ll"],["br",1,.32,.2,.36,0,-.66,-.02,"rl"],
 ["gl",2,.3,.55,.3,0,-.3,0,"ll"],["gr",2,.3,.55,.3,0,-.3,0,"rl"],["sl",2,.32,.2,.32,0,-.1,0,"la"],["sr",2,.32,.2,.32,0,-.1,0,"ra"],
 ["cl",3,.3,.2,.3,0,-.2,0,"lae"],["cr",3,.3,.2,.3,0,-.2,0,"rae"]];
function mkChar(e){const tm=TM[e.team],np=e.npc,sk=np?"#c58c62":pick(SK),hr=np?"#4a3220":pick(HR),st=np?0:R()*3|0,eye=np?"#2a7a3a":pick(["#3a2c9a","#2a7a3a","#5a3a1c","#2a6a9a"]),g=new T.Group(),ms=[],L=m=>{ms.push(m);return m},
 LM=(map)=>L(new T.MeshLambertMaterial({map})),bt=bodyTx(e.team,np?1:0);
 const bx=(w,h,d,m,x,y,z,p,sh)=>{const o=new T.Mesh(bxg(w,h,d),m);o.position.set(x,y,z);o.castShadow=sh!==false;p.add(o);return o};
 const body=new T.Group();body.position.set(0,.75,0);g.add(body);
 const pv=(x,y,par)=>{const o=new T.Group();o.position.set(x,y,0);(par||g).add(o);return o};
 const hd=pv(0,.75,body),ht=headTx(sk,hr,st,np?1:0,eye);e.look={sk,hr,st,eye};
 bx(.5,.5,.5,ht.map(t=>LM(t)),0,.25,0,hd);if(np)bx(.12,.2,.12,LM(ht[0]),0,.2,-.31,hd);
 const tmat=[LM(bt.side),LM(bt.side),LM(bt.tb),LM(bt.tb),LM(bt.back),LM(bt.front)];bx(.5,.75,.25,tmat,0,.375,0,body);if(np)bx(.58,.78,.36,LM(bt.cape),0,.3,0,body);
 const la=pv(-.375,.75,body),ra=pv(.375,.75,body),UA=.4,FA=.35,elb=a=>{a.rotation.order="YXZ";bx(.25,UA,.25,LM(bt.sleeve),0,-UA/2,0,a);const f=new T.Group();f.position.set(0,-UA,0);f.rotation.order="YXZ";a.add(f);bx(.25,FA,.25,LM(bt.hand),0,-FA/2,0,f);return f},lae=elb(la),rae=elb(ra);
 const ll=pv(-.125,.75),rl=pv(.125,.75);for(const l of[ll,rl]){bx(.25,.75,.25,LM(bt.leg),0,-.375,0,l);bx(.27,.14,.29,LM(bt.boot),0,-.68,0,l)}
 const ih=new T.Group();ih.position.set(0,-.32,-.02);rae.add(ih);
 /* cape: two hinged segments that stream behind while running */
 let capeU=null,capeL=null,capeG=new T.Group();
 if(!np){capeG.position.set(0,.72,.15);body.add(capeG);const cm=LM(bt.cape);capeU=new T.Group();capeG.add(capeU);bx(.46,.44,.03,cm,0,-.22,0,capeU,false);capeL=new T.Group();capeL.position.set(0,-.44,0);capeU.add(capeL);bx(.46,.4,.03,cm,0,-.2,0,capeL,false)}
 /* armor: one material per entity so a hit flash tints it too; pieces appear by tier */
 const am=L(new T.MeshLambertMaterial({map:armTx(1)})),parts={hd,body,ll,rl,la,ra,lae,rae},ar=[],armG=new T.Group();
 if(!np)for(const p of AR_PIECES){const o=new T.Mesh(bxg(p[2],p[3],p[4]),am);o.position.set(p[5],p[6],p[7]);o.visible=false;parts[p[8]].add(o);o.userData.tier=p[1];ar.push(o)}
 g.scale.setScalar(.9);
 const bub=new T.Mesh(new T.SphereGeometry(1,10,8),new T.MeshBasicMaterial({color:tm.c,transparent:true,opacity:.16,depthWrite:false,blending:T.AdditiveBlending}));bub.position.y=.95;bub.scale.set(.95,1.3,.95);bub.visible=false;bub.userData.nc=1;if(!np)g.add(bub);
 const nc=document.createElement("canvas");nc.width=256;nc.height=np?72:56;const tg_=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(nc),transparent:true}));tg_.scale.set(2.1,np?.59:.46,1);tg_.position.y=np?2.55:2.5;g.add(tg_);
 sc.add(g);e.mesh=g;e.pt={hd,la,ra,laE:lae,raE:rae,ll,rl,ih,pm:am};e.ms=ms;e.rig={body,capeU,capeL,capeG,ar,am,bub,ih};e.tg_c=nc;e.tg_t=tg_;e.ak=0;e.ph0=R()*6;e._at=-1;e.hk2="";
 if(!np){const bl=new T.Mesh(new T.CircleGeometry(.55,14),new T.MeshBasicMaterial({color:0,transparent:true,opacity:.3,depthWrite:false}));bl.rotation.x=-Math.PI/2;bl.visible=false;sc.add(bl);e.blob=bl}
 tagDraw(e)}
/* nametag with health bar (redrawn only when HP or armor changes) */
function tagDraw(e){const c=e.tg_c;if(!c)return;const g=c.getContext("2d"),tm=TM[e.team],w=256,h=c.height;g.clearRect(0,0,w,h);g.fillStyle="rgba(0,0,0,.5)";g.fillRect(0,0,w,e.npc?h:38);
 g.textAlign="center";g.font="bold 26px system-ui,sans-serif";g.fillStyle=e.npc?"#ffd54a":tm.h;g.fillText(e.name,128,28);
 if(e.npc){g.font="20px system-ui,sans-serif";g.fillStyle="#fff";g.fillText("RIGHT CLICK",128,58)}
 else{const r=cl(e.hp/20,0,1);g.fillStyle="rgba(0,0,0,.55)";g.fillRect(24,42,208,12);g.fillStyle=r>.6?"#4cd45a":r>.3?"#f0c93a":"#e5393f";g.fillRect(26,44,204*r,8);if(e.ar>0){g.fillStyle="#cfd3da";for(let i=0;i<e.ar;i++)g.fillRect(26+i*14,36,10,3)}}
 e.tg_t.material.map.needsUpdate=true}
function tagUpd(e){if(!e||!e.tg_t||e.npc)return;const k=Math.ceil(Math.max(e.hp,0)*2);if(e._tk===k&&e._ta===e.ar)return;e._tk=k;e._ta=e.ar;tagDraw(e)}
function setArmor(e){const tier=e.ar|0;e._at=e.ar;const r=e.rig;if(!r)return;r.am.map=armTx(Math.max(1,tier));r.ar.forEach(o=>o.visible=tier>=o.userData.tier)}
/* swing poses per action kind: t runs 0..1 over the swing */
function swingPose(k,t){
 if(k==="mine"){if(t<.35)return[lerp(.25,-2.3,eo(t/.35)),0,-.12,-.1];if(t<.6){const u=ei((t-.35)/.25);return[lerp(-2.3,1.2,u),0,lerp(-.12,.1,u),lerp(-.1,.3,u)]}const u=(t-.6)/.4;return[lerp(1.2,.25,eo(u)),0,0,lerp(.3,0,u)]}
 if(k==="place"){const s=Math.sin(t*Math.PI);return[.25+s*1.1,0,0,s*.1]}
 if(k==="bow"){return[.25,0,0,0]}
 if(t<.22){const u=eo(t/.22);return[lerp(.25,-.9,u),lerp(0,.6,u),lerp(0,-.35,u),-.05*u]}
 if(t<.5){const u=ei((t-.22)/.28);return[lerp(-.9,2.0,u),lerp(.6,-.5,u),lerp(-.35,.4,u),lerp(-.05,.28,u)]}
 const u=eo((t-.5)/.5);return[lerp(2.0,.25,u),lerp(-.5,0,u),lerp(.4,0,u),lerp(.28,0,u)]}
function anim(e,dt){const m=e.mesh,pt=e.pt,rg=e.rig,sp=Math.hypot(e.v.x,e.v.z),w=e.gr?Math.min(sp/4.6,1.3):0,er=wr(e.yaw-e.byaw);
 e.wp+=sp*dt*2.2;m.position.copy(e.p);e.byaw+=er*Math.min(1,dt*7);m.rotation.y=e.byaw;e.ak+=((e.gr?0:1)-e.ak)*Math.min(1,dt*9);
 const ak=e.ak,run=e.run&&w>.3,s=Math.sin(e.wp)*(run?1.05:.85)*w,br=Math.sin(time*1.7+e.ph0)*.03*(1-w);
 let rx=s+.25+br,rz=0,lx=-s-br,lz=0,tw=0,ln=0,lean=run?.2:0,exR=.14+Math.max(0,s)*.4,exL=.14+Math.max(0,-s)*.4;
 if(e.sa>0){const t=1-e.sa,p=swingPose(e.sk||"hit",t);rx=p[0];rz=p[1];tw=p[2];ln=p[3];lx=e.sk==="bow"?1.5:lerp(lx,-p[0]*.3,.85);if(e.sk==="mine")lean+=.25*Math.sin(t*Math.PI);
  const kd=e.sk||"hit";if(kd==="hit")exR=t<.22?lerp(.14,1.05,eo(t/.22)):t<.5?lerp(1.05,.12,ei((t-.22)/.28)):lerp(.12,.14,eo((t-.5)/.5));else if(kd==="mine")exR=t<.35?lerp(.14,1.25,eo(t/.35)):t<.6?lerp(1.25,.1,ei((t-.35)/.25)):lerp(.1,.14,(t-.6)/.4);else if(kd==="place")exR=.14+.6*Math.sin(t*Math.PI);
  e.sa=Math.max(0,e.sa-dt*(e.sk==="mine"?3.4:e.sk==="place"?5.5:4.2))}
 if(e.cs>0){e.cs-=dt;const u=Math.sin(Math.min(1,(.5-e.cs)/.5)*Math.PI);rx=lerp(rx,-2.7,u);lx=lerp(lx,-2.7,u);rz=lerp(rz,.35,u);lz=lerp(lz,-.35,u);lean-=.12*u;exR=lerp(exR,.3,u);exL=lerp(exL,.3,u)}
 if(e.ea>0){e.ea-=dt;const t=1-e.ea/.7,u=ss(0,.18,t)*(1-ss(.88,1,t));rx=lerp(rx,2.4+Math.sin(t*38)*.1,u);exR=lerp(exR,1.9,u)}
 if(ak>.02){const k=ak;lx=lerp(lx,-.45,k*.5);rx=e.sa>0?rx:lerp(rx,.9,k*.6);lz=lerp(lz,-.3,k);rz=lerp(rz,.3,k)}
 const lg=ak>.02?.55*ak:0;pt.ll.rotation.x=s*(1-ak)+lg;pt.rl.rotation.x=-s*(1-ak)-lg*.6;
 let fl=0;if(e.hf>0){e.hf-=dt;fl=Math.max(0,e.hf/.3)}
 rx-=fl*.7;lx-=fl*.7;
 pt.ra.rotation.set(rx,0,rz);pt.la.rotation.set(lx,0,lz);pt.raE.rotation.set(exR,0,0);pt.laE.rotation.set(exL,0,0);
 /* bow stance (draw / release): blends the arms into a solved pose, turns the chest, shows the bow */
 {const want=(e.dr>0||e.rc>0)?1:0;e.bw=(e.bw||0)+(want-(e.bw||0))*Math.min(1,dt*(want?13:8));if(e.rc>0)e.rc=Math.max(0,e.rc-dt);if(e.bw<.01&&!want)e.bw=0}
 const twB=e.bw>0?bowPose(e,dt,rg,pt):0;if(!e.bw&&e.itW)e.itW.g.visible=false;
 rg.body.rotation.x=-lean+fl*.6;rg.body.rotation.y=tw+twB;rg.body.position.y=.75+Math.abs(Math.sin(e.wp))*.045*w;rg.body.position.z=-ln*.18;
 pt.hd.rotation.y=cl(er,-1.1,1.1)-twB;pt.hd.rotation.x=e.pitch+lean*.8-fl*.4;
 if(rg.capeU){const spd=Math.min(1,sp/6.2),fall=ak*cl(-e.v.y/20,0,1);rg.capeU.rotation.x=-(.07+spd*.55+fall*.9+Math.sin(time*7+e.ph0)*.04*spd)+Math.sin(time*1.3+e.ph0)*.03;rg.capeL.rotation.x=-(.05+spd*.3+fall*.3+Math.sin(time*9+1+e.ph0)*.13*spd)}
 if(e.pop>0){e.pop-=dt;const u=1-e.pop/.4;m.scale.setScalar(.9*Math.max(.1,lerp(.5,1,eo(u))+Math.sin(u*Math.PI)*.12))}else if(m.scale.x!==.9)m.scale.setScalar(.9);
 if(e.fl>0&&(e.fl-=dt)<=0)e.ms.forEach(x=>x.emissive.setHex(0));
 if(e._at!==e.ar)setArmor(e);tagUpd(e);   /* hp can change without hurt(): regen, apples, Melody, lucky blocks, respawn - tagUpd only redraws when the value changed */
 if(e.hk2!==e.sw+"|"+e.pk+"|"+e.team)setHeld(e);
 const mining=e.sk==="mine"&&e.sa>0,placing=e.sk==="place"&&e.sa>0;const bwa=e.bw>.3;e.itS.visible=!mining&&!placing&&!bwa;e.itP.visible=mining&&e.pk>0&&!bwa;e.itB.visible=placing&&!bwa;
 const pr=e.prot>0;rg.bub.visible=pr;if(pr){const k=1+Math.sin(time*8)*.04;rg.bub.scale.set(.95*k,1.3*k,.95*k);rg.bub.material.opacity=.1+.08*Math.sin(time*6)+Math.min(.1,e.prot*.05)}
 /* distance LOD: far characters drop cape + armor pieces and fade their nametag */
 if(((e.lodT=(e.lodT||0)-dt)<=0)){e.lodT=.25+R()*.15;const d=Math.hypot(e.p.x-cam.position.x,e.p.z-cam.position.z),far=d>46;rg.ar.forEach(o=>o.visible=o.userData.tier<=e.ar&&!far);if(rg.capeG)rg.capeG.visible=!far&&QL>=1;e.tg_t.material.opacity=cl((42-d)/12,0,1);e.tg_t.visible=e.tg_t.material.opacity>.02}
 if(e.blob){const sh=!Q().sh&&!e.isP;e.blob.visible=sh;if(sh){const gy=groundBelow(e.p.x,e.p.y+.3,e.p.z);if(gy===null)e.blob.visible=false;else{e.blob.position.set(e.p.x,gy+.03,e.p.z);e.blob.scale.setScalar(Math.max(.3,1-(e.p.y-gy)/7))}}}
 m.visible=!e.isP}
/* shopkeepers: rebuild with the new model, arms crossed, bobbing icon so they are easy to spot */
const NPCI=[];
for(const n of NPC){sc.remove(n.mesh);mkChar(n);n.mesh.position.copy(n.p);n.mesh.rotation.y=n.yaw;n.pt.la.rotation.set(-.85,0,.3);n.pt.ra.rotation.set(-.85,0,-.3);n.pt.laE.rotation.set(1.9,-.7,0);n.pt.raE.rotation.set(1.9,.7,0);
 const c=cvs(64,64),k=n.kind==="shop"?"🛒":"💎";c.g.font="44px serif";c.g.textAlign="center";c.g.textBaseline="middle";c.g.fillText(k,32,36);const sp_=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(c.c),transparent:true,depthTest:false}));sp_.scale.set(.7,.7,1);sp_.renderOrder=3;sp_.position.set(n.p.x,SY+3.5,n.p.z);sc.add(sp_);NPCI.push({s:sp_,y:SY+3.5,o:R()*6})}
VIS.push(()=>{for(const q of NPCI){q.s.position.y=q.y+Math.sin(time*2+q.o)*.12}});
