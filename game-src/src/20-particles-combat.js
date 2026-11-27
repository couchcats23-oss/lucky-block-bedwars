
/* ===== 4. PARTICLES (instanced pool: no per-particle meshes or materials, so no GC spikes) ===== */
const PG=new T.BoxGeometry(1,1,1);
class Pool{
 constructor(n,add){this.n=n;this.add_=add;const m=new T.MeshBasicMaterial({color:0xffffff});if(add){m.transparent=true;m.blending=T.AdditiveBlending;m.depthWrite=false}
  this.mesh=new T.InstancedMesh(PG,m,n);this.mesh.count=0;this.mesh.frustumCulled=false;this.mesh.setColorAt(0,new T.Color(1,1,1));this.mesh.renderOrder=add?6:0;sc.add(this.mesh);this.a=new Float32Array(n*14);this.c=0}
 cap(){return Math.min(this.n,this.add_?(Q().pt*.7|0):Q().pt)}
 emit(x,y,z,vx,vy,vz,life,size,col,grav,drag){if(this.c>=this.cap())return;const o=this.c++*14,a=this.a;a[o]=x;a[o+1]=y;a[o+2]=z;a[o+3]=vx;a[o+4]=vy;a[o+5]=vz;a[o+6]=life;a[o+7]=life;a[o+8]=size;a[o+9]=grav||0;a[o+10]=drag||0;a[o+11]=(col>>16&255)/255;a[o+12]=(col>>8&255)/255;a[o+13]=(col&255)/255}
 update(dt){const a=this.a,ma=this.mesh.instanceMatrix.array,ca=this.mesh.instanceColor.array,add=this.add_;let n=this.c;
  for(let i=0;i<n;){const o=i*14;a[o+6]-=dt;if(a[o+6]<=0){n--;if(i!==n){const s=n*14;for(let k=0;k<14;k++)a[o+k]=a[s+k]}continue}
   a[o+4]-=a[o+9]*dt;const k=Math.max(0,1-a[o+10]*dt);a[o+3]*=k;a[o+4]*=k;a[o+5]*=k;a[o]+=a[o+3]*dt;a[o+1]+=a[o+4]*dt;a[o+2]+=a[o+5]*dt;
   const f=a[o+6]/a[o+7],s=a[o+8]*(add?.4+.6*f:.15+.85*f),m=i*16;
   ma[m]=s;ma[m+1]=0;ma[m+2]=0;ma[m+3]=0;ma[m+4]=0;ma[m+5]=s;ma[m+6]=0;ma[m+7]=0;ma[m+8]=0;ma[m+9]=0;ma[m+10]=s;ma[m+11]=0;ma[m+12]=a[o];ma[m+13]=a[o+1];ma[m+14]=a[o+2];ma[m+15]=1;
   const q=i*3,ff=add?f:1;ca[q]=a[o+11]*ff;ca[q+1]=a[o+12]*ff;ca[q+2]=a[o+13]*ff;i++}
  this.c=n;this.mesh.count=n;this.mesh.instanceMatrix.needsUpdate=true;this.mesh.instanceColor.needsUpdate=true}}
const PS=new Pool(900,false),PA=new Pool(700,true);
const qf=()=>[.45,.8,1][QL];
function burst(pool,n,x,y,z,sp,up,life,size,cols,grav,drag,spread){n=Math.max(1,Math.round(n*qf()));spread=spread||0;
 for(let i=0;i<n;i++){const a=R()*TAU,e=(R()-.3)*1.2,s=sp*(.4+R()*.8),ce=Math.cos(e);
  pool.emit(x+rnd(-spread,spread),y+rnd(-spread,spread),z+rnd(-spread,spread),Math.cos(a)*s*ce,up+Math.sin(e)*s,Math.sin(a)*s*ce,life*(.7+R()*.6),size*(.7+R()*.6),Array.isArray(cols)?pick(cols):cols,grav,drag)}}
const TERR={stone:0x78787e,cobble:0x747478,gravel:0x88827e,moss:0x567a44,soil:0x86603e,grass:0x5ca23c,leaf:0x388430,log:0x66482c,ironb:0xdadae0,diab:0x46e2d4,emb:0x28d05c};
const fxCol=t=>t==="boom"?pick([0xff8a1a,0xffd23a,0x555555]):/^w\d$/.test(t)?TM[+t[1]].c:(BH[t]||TERR[t]||0x888888);
/* replaces the original fx(): same call signature, fixes the wood crash */
window.fx=function(x,y,z,t){const c=fxCol(t),n=t==="boom"?1:2;for(let i=0;i<n;i++)PS.emit(x+rnd(-.25,.25),y+rnd(-.25,.25),z+rnd(-.25,.25),(R()-.5)*6,R()*5,(R()-.5)*6,.55+R()*.5,.2+R()*.12,tint(c,.8+R()*.4),18,.3)};
const dust=(e,n)=>{if(!e||!e.p)return;burst(PS,n,e.p.x,e.p.y+.08,e.p.z,1.6,.6,.45,.16,[0xc9c2aa,0xaaa38c,0xdad4c0],2,2.2,.25)};

/* ===== 5. COMBAT FEEL ===== */
const CF={tr:0,hs:0,combo:0,comboT:0,mk:0,mkT:0,kc:null,kroll:0,kpitch:0,crit:0,inAtk:0,inBoom:0,inAb:0,last:null};
const VIS=[];                      /* per-frame visual updaters: fn(dt) */
const fmt=d=>{const v=Math.round(d*2)/2;return String(v)};
/* floating damage numbers */
const DN=[],DNT={};let DNC=0;
function numTex(txt,col){const k=txt+col;if(DNT[k])return DNT[k];if(DNC++>150){for(const q in DNT)delete DNT[q];DNC=0}
 const c=document.createElement("canvas");c.width=128;c.height=48;const g=c.getContext("2d");g.font="bold 34px system-ui,sans-serif";g.textAlign="center";g.textBaseline="middle";g.lineWidth=6;g.strokeStyle="rgba(0,0,0,.65)";g.lineJoin="round";g.strokeText(txt,64,26);g.fillStyle=col;g.fillText(txt,64,26);
 const t=new T.CanvasTexture(c);t.minFilter=T.LinearFilter;return DNT[k]=t}
for(let i=0;i<14;i++){const m=new T.SpriteMaterial({map:numTex("0","#fff"),transparent:true,depthTest:false,depthWrite:false}),s=new T.Sprite(m);s.visible=false;s.renderOrder=9;sc.add(s);DN.push({s,m,t:9,vy:0,sz:1})}
function dmgNum(x,y,z,txt,col,sz){let d=null;for(const q of DN)if(q.t>=1){d=q;break}if(!d){d=DN[0]}d.m.map=numTex(txt,col);d.m.opacity=1;d.s.position.set(x+rnd(-.25,.25),y,z+rnd(-.25,.25));d.t=0;d.vy=2.2;d.sz=sz;d.s.visible=true}
VIS.push(dt=>{for(const d of DN){if(d.t>=1)continue;d.t+=dt;if(d.t>=1){d.s.visible=false;continue}d.vy*=Math.max(0,1-3*dt);d.s.position.y+=d.vy*dt;const pop=1+.5*Math.max(0,1-d.t/.14),k=d.sz*pop;d.s.scale.set(1.05*k,.39*k,1);d.m.opacity=d.t>.6?1-(d.t-.6)/.4:1}});
/* sword slash arcs */
const SLASH=[];let SI=0,SF=1;
for(let i=0;i<6;i++){const m=new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:0,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending}),me=new T.Mesh(new T.RingGeometry(.5,1,16,1,0,2.3),m);me.visible=false;me.renderOrder=7;sc.add(me);SLASH.push({me,m,t:9,dur:.2})}
const SWC=[0xd8b27a,0xd0d4da,0xffffff,0x7ffcff];
function slash(a,t,col){const s=SLASH[SI++%SLASH.length],ex=a.p.x,ey=a.p.y+1.4,ez=a.p.z,tx=t?t.p.x:ex-Math.sin(a.yaw)*3,ty=t?t.p.y+1.1:ey,tz=t?t.p.z:ez-Math.cos(a.yaw)*3,dx=tx-ex,dy=ty-ey,dz=tz-ez,l=Math.hypot(dx,dy,dz)||1;
 s.me.position.set(ex+dx/l*1.15,ey+dy/l*1.15,ez+dz/l*1.15);s.me.lookAt(ex+dx/l*4,ey+dy/l*4,ez+dz/l*4);SF=-SF;s.me.rotateZ(-1.15+SF*.85+rnd(-.2,.2));
 s.m.color.setHex(col);s.t=0;s.dur=.2;s.me.visible=true;s.me.scale.setScalar(.8)}
VIS.push(dt=>{for(const s of SLASH){if(s.t>=s.dur)continue;s.t+=dt;const f=s.t/s.dur;if(f>=1){s.me.visible=false;s.m.opacity=0;continue}s.m.opacity=.85*Math.pow(1-f,1.6);s.me.scale.setScalar(.8+.55*eo(f))}});
/* hit sparks + blood-less red damage chips */
function hitSparks(x,y,z,kx,kz,kind,dmg){const n=4+Math.min(10,dmg|0);
 for(let i=0,m=Math.max(2,Math.round(n*qf()));i<m;i++)PS.emit(x,y,z,kx*3.2+(R()-.5)*3.4,1.5+R()*3.2,kz*3.2+(R()-.5)*3.4,.45+R()*.3,.14+R()*.08,pick([0xd63a3a,0xff6a5a,0x9a1f1f]),15,.6);
 const sp=kind==="crit"?16:5;for(let i=0,m=Math.max(2,Math.round(sp*qf()));i<m;i++){const a=R()*TAU,s=3+R()*5;PA.emit(x,y,z,Math.cos(a)*s,R()*4,Math.sin(a)*s,.28+R()*.2,kind==="crit"?.2:.12,kind==="crit"?pick([0xffd23a,0xfff2a0,0xff9a2a]):pick([0xffffff,0xfff0c0]),6,2.4)}}
/* screen-space cues */
const hm=mkEl("div","hm","","<i></i><i></i><i></i><i></i>"),di=mkEl("div","di","","<b></b>"),lh=mkEl("div","lh"),fl=mkEl("div","fl"),bn2=mkEl("div","bn2"),cbE=mkEl("div","cb"),kcE=mkEl("div","kc");
const retrig=(el,cls)=>{el.classList.remove(cls);void el.offsetWidth;el.classList.add(cls)};
const hitMark=k=>{hm.className=k?"k":"";retrig(hm,"on")};
function banner(txt,col,sz,sub){bn2.innerHTML=`<span style="color:${col||"#fff"};font-size:${sz||34}px">${txt}</span>${sub?`<small>${sub}</small>`:""}`;retrig(bn2,"on")}
function showCombo(){if(CF.combo>=2){cbE.textContent="COMBO x"+CF.combo;retrig(cbE,"on")}}
function hitDir(a,t){if(!a||a===t||!a.p)return;const ang=wr(Math.atan2(-(a.p.x-t.p.x),-(a.p.z-t.p.z))-t.yaw);di.style.transform="rotate("+(-ang*180/Math.PI)+"deg)";retrig(di,"on")}
/* ---- damage pipeline: wraps hurt() so arrows, explosions, abilities all get the same feedback ---- */
const onDamage=guard("dmg",function(t,dmg,a,kx,kz,ks_){
 const kind=CF.crit&&CF.inAtk?"crit":CF.inAtk?"melee":CF.inBoom?"boom":CF.inAb?"ab":(a&&ks_===2.5)?"arrow":"other",px=t.p.x,py=t.p.y+1.1,pz=t.p.z,vp=t.isP?null:t.p;
 t.hf=.3;t.hx=kx||0;t.hz=kz||0;if(a&&a.p&&a!==t){t.lhx=a.p.x;t.lhz=a.p.z}
 if(a&&a.isP)a.dd=(a.dd||0)+dmg;
 play("oof",vp,t.isP?1:.8,1+(R()-.5)*.3,1);
 if(kind==="crit")play("crit",vp,1,null,1);else if(kind==="arrow")play("arrowHit",vp,1);else if(kind==="melee")play(t.ar>0?"hitArmor":"hit",vp,1);
 hitSparks(px,py,pz,kx||0,kz||0,kind,dmg);
 if(t.isP||(a&&a.isP))dmgNum(px,py+.9,pz,(kind==="crit"?"★ ":"")+fmt(dmg),kind==="crit"?"#ffd23a":kind==="boom"?"#ff9a3a":t.isP?"#ff6060":"#ffffff",kind==="crit"?1.5:dmg>=6?1.2:.95);
 tagUpd(t);
 if(t.isP){CF.tr=Math.min(1,CF.tr+.22+dmg*.04);hitDir(a,t);CF.kroll=(R()<.5?-1:1)*(.04+dmg*.006);CF.kpitch=.05+dmg*.008;if(dmg>=5)CF.hs=Math.max(CF.hs,.05)}
 else if(a&&a.isP){hitMark(!t.alive);play("hitmark",null,.9);CF.combo=(CF.comboT>0?CF.combo:0)+1;CF.comboT=2.2;showCombo();CF.hs=Math.max(CF.hs,kind==="crit"?.07:.04);CF.tr=Math.min(1,CF.tr+.09)}});
wrap("hurt",(o,t,d,a,kx,kz,ks_)=>{const hp0=t.hp,r=o(t,d,a,kx,kz,ks_),dm=Math.min(hp0,hp0-t.hp);if(dm>.01&&!t.npc)onDamage(t,dm,a,kx,kz,ks_);return r});
wrap("attack",(o,a,t)=>{const ok=a.cd<=0&&t.alive&&!(t.prot>0)&&a.team!==t.team;if(!ok)return o(a,t);
 CF.crit=!a.gr&&a.v.y<-.5?1:0;CF.inAtk=1;a.sk="hit";a.air=0;try{o(a,t)}finally{CF.inAtk=0;CF.crit=0}
 slash(a,t,SWC[a.sw|0]);play("swing",a.isP?null:a.p,a.isP?.8:.9)});
/* ---- death: tip-over corpse + poof, kill cam, streak banners ---- */
const CORP=[];
function groundBelow(x,y,z){const bx=Math.floor(x),bz=Math.floor(z);for(let j=Math.floor(y+.5);j>-2;j--)if(sol(bx,j,bz))return j+1;return null}
function mkCorpse(t){const src=t.mesh;if(!src)return;const cp=src.clone(true),mats=[];cp.visible=true;cp.position.set(0,0,0);
 cp.traverse(o=>{if(o.isSprite||(o.userData&&o.userData.nc)){o.visible=false;return}if(o.material){const ms=Array.isArray(o.material)?o.material.map(m=>m.clone()):o.material.clone();o.material=ms;(Array.isArray(ms)?ms:[ms]).forEach(m=>{if(m.emissive){m.emissive.setHex(0x8a1111);mats.push(m)}})}});
 let dx=t.hx||0,dz=t.hz||0;const l=Math.hypot(dx,dz);if(l<.01){dx=Math.sin(src.rotation.y);dz=Math.cos(src.rotation.y)}else{dx/=l;dz/=l}
 const psi=Math.atan2(-dx,-dz),og=new T.Group(),cg=new T.Group();og.position.set(t.p.x,t.p.y,t.p.z);og.rotation.y=psi;cp.rotation.y=src.rotation.y-psi;cg.add(cp);og.add(cg);sc.add(og);
 CORP.push({og,cg,mats,t:0,vx:dx*2.4,vz:dz*2.4,vy:4.2,gy:groundBelow(t.p.x,t.p.y,t.p.z),done:0,col:TM[t.team].c});
 while(CORP.length>8){const c=CORP.shift();sc.remove(c.og)}}
VIS.push(dt=>{for(let i=CORP.length-1;i>=0;i--){const c=CORP[i];c.t+=dt;const p=c.og.position;
 c.cg.rotation.x=-ss(0,.42,c.t)*1.5;const dr=Math.max(0,1-3*dt);c.vx*=dr;c.vz*=dr;p.x+=c.vx*dt;p.z+=c.vz*dt;c.vy-=28*dt;p.y+=c.vy*dt;if(c.gy!==null&&p.y<c.gy){p.y=c.gy;c.vy=0}
 const f=Math.max(0,1-(c.t-.1)/.5);for(const m of c.mats)m.emissive.setHex(tint(0x8a1111,f));
 if(c.t>1.15)c.og.scale.setScalar(Math.max(.01,1-ss(1.15,1.55,c.t)));
 if(c.t>=1.55){burst(PS,10,p.x,p.y+.5,p.z,2.4,1.5,.7,.22,[c.col,0xffffff,0x999999],8,1.2,.3);burst(PA,6,p.x,p.y+.6,p.z,1.2,2.5,1,.14,[0xbfefff,0xffffff],-1,.8,.3);sc.remove(c.og);CORP.splice(i,1)}}});
const MKT=["","","DOUBLE KILL","TRIPLE KILL","QUAD KILL","RAMPAGE"];
const onDeath=guard("death",function(t,a){
 const vp=t.isP?null:t.p,tc=TM[t.team].c;if(t.blob)t.blob.visible=false;mkCorpse(t);play("die",vp,1,null,1);
 burst(PS,14,t.p.x,t.p.y+1,t.p.z,3.2,2,.8,.2,[tc,tc,0xffffff,0xd63a3a],14,.8,.3);burst(PA,8,t.p.x,t.p.y+1.1,t.p.z,1.6,3,1.1,.16,[0xbfefff,0xffffff,tc],-.8,.6,.35);
 if(t.isP){CF.kc={t:0,x:t.p.x,y:t.p.y+1,z:t.p.z,a:a&&a!==t?a:null,ang:Math.atan2(t.p.x,t.p.z)+rnd(-.5,.5)};CF.tr=1;CF.combo=0;CF.hs=Math.max(CF.hs,.09);
  kcE.innerHTML=a&&a!==t?`☠ Eliminated by <b style="color:${TM[a.team].h}">${a.name}</b> <small>❤ ${Math.max(0,Math.ceil(a.hp/2))} left</small>`:"☠ You fell into the void";kcE.className="on"}
 if(a&&a.isP&&a!==t){CF.mk=CF.mkT>0?CF.mk+1:1;CF.mkT=4.5;const fin=t.out;hitMark(true);play("killmark",null,1,null,1);
  if(fin){banner("FINAL KILL",TM[t.team].h,44,t.name);play("final",null,1,null,1)}
  else if(CF.mk>=2){banner(MKT[Math.min(5,CF.mk)],"#ffd23a",40,t.name);play("streak",null,1,CF.mk,1)}
  else banner("ELIMINATED",TM[t.team].h,30,t.name)}});
wrap("kill",(o,t,a)=>{const was=t.alive;o(t,a);if(was&&!t.alive&&!t.npc)onDeath(t,a)});
/* respawn */
wrap("spawn",(o,e)=>{o(e);if(e.npc||time<.5)return;e.pop=.4;e.hf=0;e.ea=0;e.cs=0;const tc=TM[e.team].c;guard("spawn",()=>{burst(PA,12,e.p.x,e.p.y+.2,e.p.z,2.4,1,.7,.16,[tc,0xffffff],-.5,1.5,.5);play("spawn",e.isP?null:e.p,.8)})();if(e.isP){CF.kc=null;kcE.className=""}});
/* ---- bed destroyed ---- */
wrap("killBed",(o,i,by)=>{const was=TM[i].ba;o(i,by);if(!was||TM[i].ba)return;guard("bed",()=>{const t=TM[i],bp=t.bm.position;if(by)by.beds=(by.beds||0)+1;
 play("bed",bp,1.2,null,1);CF.tr=Math.max(CF.tr,cl(1.1-Math.hypot(bp.x-cam.position.x,bp.z-cam.position.z)/60,0,1));
 burst(PS,24,bp.x,bp.y+.6,bp.z,5,4,1,.26,[t.c,0xffffff,0xf6f1e4],14,.6,.5);burst(PA,24,bp.x,bp.y+.8,bp.z,6,3,.8,.2,[0xffd23a,0xff8a1a],6,1.5,.5);shock(bp.x,bp.y+.2,bp.z,9,t.c);flash(.6,"#fff");
 if(hasP()&&i===P.team){banner("YOUR BED WAS DESTROYED",TM[i].h,30,by?"by "+by.name:"");play("lose",null,.5)}else if(by&&by.isP){banner("BED DESTROYED",TM[i].h,40,t.n+" team");play("streak",null,1,3,1)}})()});
/* ---- explosions ---- */
const EXS=[],EXR=[];
for(let i=0;i<4;i++){const m=new T.MeshBasicMaterial({color:0xff9a2a,transparent:true,opacity:0,depthWrite:false,blending:T.AdditiveBlending}),me=new T.Mesh(new T.SphereGeometry(1,10,8),m);me.visible=false;me.renderOrder=7;sc.add(me);EXS.push({me,m,t:9,r:1,dur:.4})}
for(let i=0;i<4;i++){const m=new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:0,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending}),me=new T.Mesh(new T.RingGeometry(.82,1,28),m);me.rotation.x=-Math.PI/2;me.visible=false;me.renderOrder=7;sc.add(me);EXR.push({me,m,t:9,r:1,dur:.5})}
let EI=0,RI=0;
function shock(x,y,z,r,col){const s=EXR[RI++%EXR.length];s.me.position.set(x,y,z);s.m.color.setHex(col||0xffe0a0);s.r=r;s.t=0;s.dur=.5;s.me.visible=true}
function fireball(x,y,z,r){const s=EXS[EI++%EXS.length];s.me.position.set(x,y,z);s.r=r;s.t=0;s.dur=.4;s.me.visible=true}
VIS.push(dt=>{for(const s of EXS){if(s.t>=s.dur)continue;s.t+=dt;const f=s.t/s.dur;if(f>=1){s.me.visible=false;continue}s.me.scale.setScalar(s.r*(.35+.95*eo(f)));s.m.opacity=.8*(1-f)*(1-f);s.m.color.setHex(f<.3?0xffe9a0:0xff7a1a)}
 for(const s of EXR){if(s.t>=s.dur)continue;s.t+=dt;const f=s.t/s.dur;if(f>=1){s.me.visible=false;continue}s.me.scale.setScalar(Math.max(.1,s.r*eo(f)));s.m.opacity=.75*(1-f)}});
function flash(a,col){fl.style.background=col||"#fff";fl.style.opacity=a;setTimeout(()=>{fl.style.opacity=0},60)}
const boomFX=guard("boom",(x,y,z,r)=>{const cp=cam.position,d=Math.hypot(x-cp.x,y-cp.y,z-cp.z);play("explode",{x,y,z},1.15,r/3,1);
 fireball(x,y,z,r*1.15);shock(x,y+.1,z,r*2.4,0xffe0a0);
 burst(PS,Math.round(10+r*4),x,y,z,r*1.4,2,1.3,.38,[0x3a3a3a,0x555555,0x2a2a2a],-.4,1.6,r*.4);burst(PA,Math.round(10+r*3),x,y,z,r*3,2,.7,.2,[0xffd23a,0xff8a1a,0xffffff],10,1.4,.3);
 CF.tr=Math.max(CF.tr,cl(1.15-d/(r*5.5),0,1));if(d<r*3.2)CF.hs=Math.max(CF.hs,.06);if(d<r*1.5)flash(.55,"#ffe9b0")});
wrap("boom",(o,x,y,z,r,by)=>{CF.inBoom++;try{o(x,y,z,r,by)}finally{CF.inBoom--}boomFX(x,y,z,r)});
/* ---- loot / shop / abilities ---- */
wrap("luckyBreak",(o,e,x,y,z)=>{if(!e)return o(e,x,y,z);const rs=k=>k.r.iron+k.r.gold+k.r.dia+k.r.em,iv=k=>{let n=0;for(const q in k.inv)if(q!=="arrow")n+=k.inv[q];return n},r0=rs(e),i0=iv(e),s0=e.spd;
 let trap=0;const bm=window.boom;window.boom=function(){trap=1;return bm.apply(this,arguments)};try{o(e,x,y,z)}finally{window.boom=bm}
 const pos={x:x+.5,y:y+.5,z:z+.5},vp=e.isP?null:pos;
 if(trap)play("lucky",vp,1,"trap");else if(rs(e)>r0)play("lucky",vp,1,"res");else if(iv(e)>i0)play("lucky",vp,1,"item");else if(e.spd>0&&e.spd!==s0)play("lucky",vp,1,"buff");else play("lucky",vp,.8,"empty");
 guard("lucky",()=>{burst(PA,trap?6:16,pos.x,pos.y,pos.z,3,3,.9,.16,trap?[0xff4422,0x883322]:[0xffd23a,0xfff2a0,0xffffff],trap?4:-.5,1.1,.3);if(!trap)burst(PS,6,pos.x,pos.y,pos.z,2.5,3,.7,.14,[0xf5c518,0xffe98a],10,.8,.3)})()});
wrap("buy",(o,e,s)=>{const r=o(e,s);if(r)play("buy",e.isP?null:e.p,e.isP?1:.45);else if(e&&e.isP)play("deny",null,1);return r});
wrap("buyUp",(o,e,k)=>{const r=o(e,k);if(r)play("buy",e.isP?null:e.p,e.isP?1:.45);else if(e&&e.isP)play("deny",null,1);return r});
const KC_COL={barb:0xff4422,arch:0xffffff,ninja:0x9b6bff,medic:0x66ffaa,build:0xffffff,frost:0x88ddff};
wrap("ability",(o,e)=>{const k=KITS.find(x=>x.id==e.kit),ready=k&&!(e.ab>0)&&e.alive;CF.inAb++;let r;try{r=o(e)}finally{CF.inAb--}
 if(r&&ready)guard("ab",()=>{const c=k.id==="build"?TM[e.team].c:KC_COL[k.id];play("ability",e.isP?null:e.p,1,k.id,1);e.cs=.5;shock(e.p.x,e.p.y+.15,e.p.z,k.id==="frost"?6:3.2,c);burst(PA,12,e.p.x,e.p.y+1,e.p.z,3,1.5,.7,.16,[c,0xffffff],-.3,1.4,.3);if(k.id==="ninja")burst(PA,10,e.p.x,e.p.y+1,e.p.z,1,0,.5,.2,[0x9b6bff,0x5a3fc0],0,3,.3);if(k.id==="medic")for(const q of E)if(q.alive&&q.team===e.team&&dist(e,q)<6.5)burst(PA,6,q.p.x,q.p.y+1.4,q.p.z,.8,2.2,.9,.16,[0x66ffaa,0xff8fb0],-.6,.8,.3)})();return r});
wrap("put",(o,e,x,y,z,id)=>{const r=o(e,x,y,z,id);if(r){e.sk="place";play("place",e.isP?null:{x:x+.5,y:y+.5,z:z+.5},e.isP?1:.8,id==="wool"?"w"+e.team:id)}return r});
wrap("mine",(o,e,b,dt)=>{const r=o(e,b,dt);if(b&&!b.bed&&r){if(r<1){e.sk="mine";e._dg=(e._dg||0)-dt;if(e._dg<=0){e._dg=.23;play("dig",e.isP?null:{x:b.x+.5,y:b.y+.5,z:b.z+.5},e.isP?.8:.7,b.t);if(e.isP)burst(PS,2,b.x+.5,b.y+.5,b.z+.5,1.4,1,.4,.12,fxCol(b.t),12,.3,.4)}if(e.isP)CF.crack={b,p:r,t:performance.now()}}
  else{play("brk",e.isP?null:{x:b.x+.5,y:b.y+.5,z:b.z+.5},e.isP?1:.8,b.t,0);CF.crack=null}}return r});
wrap("finish",(o,w)=>{const was=over;o(w);if(was)return;guard("finish",()=>{const win=w===TM[P.team];play(win?"win":"lose",null,1,null,1);
 const mm=time/60|0,ss_=time%60|0,h=`<div class="st"><span>⚔ Kills <b>${P.kills||0}</b></span><span>🛏 Beds <b>${P.beds||0}</b></span><span>💥 Damage <b>${Math.round(P.dd||0)}</b></span><span>⏱ Time <b>${mm}:${ss_<10?"0":""}${ss_}</b></span></div>`;
 const old=document.querySelector("#end .st");if(old)old.remove();$("et").insertAdjacentHTML("afterend",h);kcE.className="";if(win)banner("VICTORY",TM[P.team].h,56)})()});
