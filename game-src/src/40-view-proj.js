
/* ===== 7. FIRST-PERSON VIEW: weapon swing, bob, sway, camera feel, kill cam ===== */
const VM={bk:0,land:0,eq:0,key:"",sp:0,sx:0,ly:0,lp:0,air:0,hot:0};
const _d=new T.Vector3();
/* kill cam: orbit the corpse, then ease back to the original spectator orbit */
function killCam(dt){const k=CF.kc;if(!k||P.alive)return;k.t+=dt;const dur=2.6,ease=ss(dur,dur+.9,k.t);if(ease>=1){CF.kc=null;kcE.className="";return}
 const a=k.ang+k.t*.45,tx=k.x,ty=k.y+.3,tz=k.z,px=tx+Math.sin(a)*5.2,py=ty+2.4+Math.min(1,k.t)*.8,pz=tz+Math.cos(a)*5.2;
 const ox=cam.position.x,oy=cam.position.y,oz=cam.position.z;cam.position.set(lerp(px,ox,ease),lerp(py,oy,ease),lerp(pz,oz,ease));cam.lookAt(lerp(tx,0,ease),lerp(ty,8,ease),lerp(tz,0,ease))}

/* ===== 8. PROJECTILES: real models, trails, impacts ===== */
const PMT={arrow:new T.MeshLambertMaterial({color:0x8a6a3c}),head:new T.MeshLambertMaterial({color:0xaab0b8}),fth:new T.MeshLambertMaterial({color:0xf2f2f2}),
 fire:new T.MeshBasicMaterial({color:0xff7a1a}),fireIn:new T.MeshBasicMaterial({color:0xfff2a0}),pearl:new T.MeshBasicMaterial({color:0x7a2fd0}),egg:new T.MeshLambertMaterial({color:0xf4f4e6})};
const mkAdd=c=>new T.MeshBasicMaterial({color:c,transparent:true,opacity:.35,depthWrite:false,blending:T.AdditiveBlending});
PMT.fireG=mkAdd(0xff8a1a);PMT.pearlG=mkAdd(0xb46bff);PMT.eggG=mkAdd(0xffffff);
const SPG=new T.SphereGeometry(1,10,8);let TNTM=null;
function mkProj(k){let m;
 if(k==="arrow"){m=new T.Mesh(bxg(.035,.035,.55),PMT.arrow);const h=new T.Mesh(bxg(.09,.09,.12),PMT.head);h.position.z=.32;const f1=new T.Mesh(bxg(.13,.012,.12),PMT.fth),f2=new T.Mesh(bxg(.012,.13,.12),PMT.fth);f1.position.z=f2.position.z=-.24;m.add(h,f1,f2)}
 else if(k==="fire"){m=new T.Mesh(bxg(.34,.34,.34),PMT.fire);const i=new T.Mesh(bxg(.2,.2,.2),PMT.fireIn),g=new T.Mesh(bxg(.62,.62,.62),PMT.fireG);g.userData.spin=1;m.add(i,g)}
 else if(k==="pearl"){m=new T.Mesh(SPG,PMT.pearl);m.scale.setScalar(.17);const g=new T.Mesh(SPG,PMT.pearlG);g.scale.setScalar(1.8);m.add(g)}
 else if(k==="egg"){m=new T.Mesh(SPG,PMT.egg);m.scale.set(.14,.18,.14);const g=new T.Mesh(SPG,PMT.eggG);g.scale.setScalar(1.7);m.add(g)}
 else{if(!TNTM){TNTM=mkTx(spr("tnt",0))}m=new T.Mesh(bxg(1,1,1),new T.MeshLambertMaterial({map:TNTM}))}
 return m}
/* original proj(): same queue entry, but with real models. It also fixes TNT, whose mesh was never positioned (it sat at world 0,0,0). */
window.proj=function(e,k,o,d,sp){const m=mkProj(k);m.position.copy(o);sc.add(m);PR.push({k,p:o.clone(),v:d.clone().multiplyScalar(sp),o:e,l:k=="egg"?2.2:k=="tnt"?3:9,m});e.sa=1;e.sk=k==="arrow"?"bow":k==="tnt"?"place":"hit";
 guard("proj",()=>{const vp=e.isP?null:e.p;if(k==="arrow")play("bow",vp,e.isP?1:.8);else if(k==="fire")play("fire",vp,1);else if(k==="pearl"){play("pearl",vp,1);burst(PA,8,e.p.x,e.p.y+1,e.p.z,2,1,.6,.14,[0xb46bff,0xffffff],-.5,1.4,.3)}else if(k==="egg")play("egg",vp,.8)})()};
const TNTC=[0xffd23a,0xff8a1a];
const projTick=guard("projt",function(dt){
 for(const q of PRs)if(!PR.includes(q)){const p=q.p,vp=(hasP()&&q.o===P)?null:p;
  if(q.k==="arrow"&&!q.he){play("arrowStick",vp,.9);burst(PS,4,p.x,p.y,p.z,1.6,1,.4,.1,[0xd9cdb0,0x9a8a68],10,.6,.2)}
  else if(q.k==="pearl"){const o=q.o.p;play("pearl",q.o.isP?null:o,1);burst(PA,14,o.x,o.y+1,o.z,2.4,1.6,.7,.15,[0xb46bff,0xffffff,0x7a2fd0],-.5,1.2,.4);shock(o.x,o.y+.15,o.z,2.6,0xb46bff)}
  else if(q.k==="egg")burst(PS,5,p.x,p.y,p.z,2,1.6,.5,.1,[0xf4f4e6,0xffffff],12,.5,.2)}
 for(const q of PR){q._tr=(q._tr||0)-dt;const p=q.p;
  if(q.k==="tnt"){const f=1-q.l/3,fl=Math.floor(q.l*6)%2;q.m.material.emissive.setHex(fl?0x888888:0);const s=1+Math.max(0,f-.7)*.9*Math.abs(Math.sin(q.l*14));q.m.scale.setScalar(s);if(q._tr<=0){q._tr=.07;PA.emit(p.x+rnd(-.15,.15),p.y+.62,p.z+rnd(-.15,.15),rnd(-.6,.6),rnd(1.4,3),rnd(-.6,.6),.35,.09,pick(TNTC),0,1)}}
  else if(q._tr<=0){q._tr=QL?.03:.06;
   if(q.k==="arrow")PA.emit(p.x,p.y,p.z,0,0,0,.22,.045,0xffffff,0,0);
   else if(q.k==="fire"){PA.emit(p.x+rnd(-.1,.1),p.y+rnd(-.1,.1),p.z+rnd(-.1,.1),rnd(-.5,.5),rnd(0,1),rnd(-.5,.5),.35,.16,pick([0xff8a1a,0xffd23a]),0,1.5);PS.emit(p.x,p.y,p.z,rnd(-.3,.3),rnd(.2,.8),rnd(-.3,.3),.6,.2,pick([0x444444,0x666666]),-.5,1.2);for(const c of q.m.children)if(c.userData.spin){c.rotation.x+=dt*4;c.rotation.y+=dt*5}}
   else if(q.k==="pearl")PA.emit(p.x+rnd(-.12,.12),p.y+rnd(-.12,.12),p.z+rnd(-.12,.12),rnd(-.4,.4),rnd(-.4,.4),rnd(-.4,.4),.45,.1,pick([0xb46bff,0xffffff]),0,1);
   else if(q.k==="egg")PA.emit(p.x,p.y,p.z,rnd(-.3,.3),rnd(0,.5),rnd(-.3,.3),.4,.08,pick([0xffffff,TM[q.o.team].c]),0,1)}}});

/* ===== 8b. per-entity events: footsteps, jump/landing, eating/drinking, loot drops ===== */
const GCOL={iron:0xdddddd,gold:0xffcf33,dia:0x4de8ff,em:0x2eea6e};
const DGEO={iron:bxg(.34,.14,.22),gold:bxg(.34,.14,.22),dia:new T.OctahedronGeometry(.22),em:new T.OctahedronGeometry(.2)};
const glowTex=(()=>{const o=cvs(64,64),g=o.g.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,"rgba(255,255,255,1)");g.addColorStop(.35,"rgba(255,255,255,.35)");g.addColorStop(1,"rgba(255,255,255,0)");o.g.fillStyle=g;o.g.fillRect(0,0,64,64);return new T.CanvasTexture(o.c)})();
const preSnap=guard("pre",function(){for(const e of E){e._g0=e.gr;e._vy0=e.v.y;e._ap0=e.inv.apple;e._sp0=e.inv.speed}PRs.length=0;for(const q of PR)PRs.push(q);DRs.length=0;for(const q of DR)DRs.push(q)});
const PRs=[],DRs=[];
const entTick=guard("ent",function(dt){
 for(const e of E){if(!e.alive){e._hp0=undefined;continue}const sp=Math.hypot(e.v.x,e.v.z),vp=e.isP?null:e.p;
  if(e.gr&&sp>1.4){const ph=Math.floor(e.wp/Math.PI);if(e._ph===undefined)e._ph=ph;if(ph!==e._ph){e._ph=ph;const b=W.get(K(Math.floor(e.p.x),Math.floor(e.p.y-.05),Math.floor(e.p.z)));play("stepS",vp,(e.sn?.35:1)*(e.isP?.7:.9)*(sp>5?1.2:1),b?b.t:"stone")}}
  if(e._g0&&!e.gr&&e.v.y>5){play("jump",vp,.8);dust(e,3)}
  if(!e._g0&&e.gr&&e._vy0<-8){const pw=cl((-e._vy0-8)/22,.15,1);play("land",vp,1,pw);dust(e,Math.round(4+pw*8));if(e.isP)VM.land=Math.max(VM.land,pw);e.lnd=.2}
  if(e.inv.apple<e._ap0){play("eat",vp,e.isP?1:.8);e.ea=.7;burst(PA,6,e.p.x,e.p.y+1.7,e.p.z,.9,1.6,.8,.14,[0xff8fb0,0xffd23a],-.4,.8,.3)}
  if(e.inv.speed<e._sp0){play("drink",vp,e.isP?1:.8);e.ea=.7;burst(PA,10,e.p.x,e.p.y+1,e.p.z,1.4,1.5,.9,.14,[0x55ccff,0xffffff],-.3,1,.3)}
  if(e.hp>e._hp0+3){play("heal",vp,.8);burst(PA,8,e.p.x,e.p.y+1.2,e.p.z,.8,2,1,.14,[0x66ffaa,0xff8fb0],-.5,.8,.4)}
  e._hp0=e.hp}
 /* drops: nicer shapes + glow, pickup chimes */
 for(const d of DR)if(!DRs.includes(d)){d.m.geometry=DGEO[d.k]||d.m.geometry;if(Q().fx>=1&&d.k!=="iron"){const s=new T.Sprite(new T.SpriteMaterial({map:glowTex,color:GCOL[d.k],transparent:true,opacity:.8,depthWrite:false,blending:T.AdditiveBlending}));s.scale.set(1.1,1.1,1);d.m.add(s)}}
 for(const d of DRs)if(!DR.includes(d)){const near=hasP()&&P.alive&&Math.hypot(P.p.x-d.x,P.p.z-d.z)<1.6,pos={x:d.x,y:10.6,z:d.z};play("pickup",near?null:pos,near?.9:.5,d.k);burst(PA,near?5:2,d.x,10.6,d.z,1.2,1.4,.5,.1,[GCOL[d.k],0xffffff],-.3,1.2,.2)}});
