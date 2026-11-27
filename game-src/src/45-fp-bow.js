
/* ===== 7b. FIRST-PERSON ARMS + HELD ITEMS, BOW DRAW (player and bots) =====
   The viewmodel lives in its own scene that is drawn after the world with the depth buffer cleared, so the sword and bow never poke
   into walls. Both arms are solved with a two-bone solver: the pose code only says where each fist goes. */
const FP={scene:new T.Scene(),root:new T.Group(),on:true,vis:false,team:-1,R:null,L:null,items:{},zA:0};
FP.scene.add(FP.root);FP.scene.add(new T.HemisphereLight(0xe6f0ff,0x8c929c,.95));{const dl=new T.DirectionalLight(0xfff2dc,.6);dl.position.copy(sun.position);FP.scene.add(dl)}
const FPB={sw:[-.4,-.35,.5],pk:[-.3,-.3,.45],blk:[.3,.7,.1],oth:[.2,.5,.05]},FPS={sw:.95,pk:.95,bow:.92,blk:.3,oth:1};
const FPT={g:[-.10,-.22,-.80],d:[-.5,-.05],pl:.34,roll:.25,rf:.3,sc:.92};
const SHR_=new T.Vector3(.30,-.58,-.10),SHL_=new T.Vector3(-.30,-.58,-.10),PR_=new T.Vector3(.55,-.9,.3),PL_=new T.Vector3(-.55,-.9,.3),_tf=new T.Vector3(),_fo=[0,0,0,0],_n1=new T.Vector3(),_dA=new T.Vector3(),_bgp=new T.Vector3(),_nk=new T.Vector3();
function fpBuild(team){FP.team=team;for(const k of["R","L"])if(FP[k]){FP.root.remove(FP[k].up);FP.root.remove(FP[k].fist)}
 const bt=bodyTx(team,0),mk=()=>{const up=new T.Group(),fo=new T.Group();up.rotation.order=fo.rotation.order="YXZ";
  const um=new T.Mesh(bxg(.15,.5,.15),new T.MeshLambertMaterial({map:bt.sleeve}));um.position.y=-.25;up.add(um);fo.position.y=-.5;up.add(fo);
  const fm=new T.Mesh(bxg(.125,.5,.125),new T.MeshLambertMaterial({map:bt.hand}));fm.position.y=-.25;fo.add(fm);
  const fist=new T.Mesh(bxg(.14,.15,.14),new T.MeshLambertMaterial({map:bt.hand}));fist.rotation.order="YXZ";FP.root.add(up,fist);return{up,fo,fist}};
 FP.R=mk();FP.L=mk();for(const k in FP.items)FP.root.remove(FP.items[k].o);FP.items={}}
function fpItem(e,id){const key=hand.k;let it=FP.items[key];
 if(!it){let o,kind,bow=null;
  if(id==="sw"){o=new T.Mesh(swordGeo(e.sw),gmat);kind="sw"}
  else if(id==="pk"){o=new T.Mesh(pickGeo(e.pk),gmat);kind="pk"}
  else if(id==="bow"){bow=mkBow();o=bow.g;kind="bow"}
  else if(BL.includes(id)||id==="lucky"){o=new T.Mesh(bg,id==="wool"?TX["w"+e.team]:TX[id]);kind="blk"}
  else{o=heldOther(id,e);kind="oth"}
  o.rotation.order="YXZ";o.scale.setScalar(id==="tnt"?.3:FPS[kind]);FP.root.add(o);it=FP.items[key]={o,kind,bow}}
 for(const k in FP.items)FP.items[k].o.visible=k===key;return it}
function fpArm(a,S,Tg,pole){solveArm(S,Tg,.5,.5,pole,_fo);a.up.position.copy(S);a.up.rotation.set(_fo[0],_fo[1],0);a.fo.rotation.set(_fo[2],_fo[3],0)}
const mixv=(a,b,u)=>a+(b-a)*u;
function fpUpdate(e,dt,id,w,run){
 if(FP.team!==e.team||!FP.R)fpBuild(e.team);
 const it=fpItem(e,id),kind=it.kind,s=VM.sp,q=VM.eq*VM.eq,b=FPB[kind==="bow"?"sw":kind];
 FP.vis=true;
 if(kind==="bow"){fpBow(e,dt,it,w,q);return}
 FP.L.up.visible=FP.L.fist.visible=false;
 let tx=.35,ty=-.30,tz=-.66,ix=b[0],iy=b[1],iz=b[2];
 ty+=Math.sin(e.wp*2)*.014*w*(run?1.5:1);tx+=Math.cos(e.wp)*.012*w;tx+=.05*s;ty-=.08*s;tz+=.08*s;ix+=.4*s;if(e.sn)ty-=.05;
 const bx=tx,by=ty,bz=tz,bix=ix,biy=iy,biz=iz;
 if(e.sa>0){const t=1-e.sa,k=e.sk||"hit";
  if(k==="mine"&&kind!=="oth"||k==="hit"&&(kind==="sw"||kind==="pk")){
   const mine=k==="mine",A=mine?[.34,-.12,-.70,.8,-.3,.1]:[.46,.0,-.62,.45,-.2,-.55],B=mine?[.22,-.46,-.80,-1.15,-.2,.15]:[.04,-.44,-.82,-1.05,.1,1.0],t1=mine?.35:.2,t2=mine?.6:.5;
   if(t<t1){const u=eo(t/t1);tx=mixv(bx,A[0],u);ty=mixv(by,A[1],u);tz=mixv(bz,A[2],u);ix=mixv(bix,A[3],u);iy=mixv(biy,A[4],u);iz=mixv(biz,A[5],u)}
   else if(t<t2){const u=ei((t-t1)/(t2-t1));tx=mixv(A[0],B[0],u);ty=mixv(A[1],B[1],u);tz=mixv(A[2],B[2],u);ix=mixv(A[3],B[3],u);iy=mixv(A[4],B[4],u);iz=mixv(A[5],B[5],u)}
   else{const u=eo((t-t2)/(1-t2));tx=mixv(B[0],bx,u);ty=mixv(B[1],by,u);tz=mixv(B[2],bz,u);ix=mixv(B[3],bix,u);iy=mixv(B[4],biy,u);iz=mixv(B[5],biz,u)}}
  else{const p=Math.sin(t*Math.PI);tz-=(k==="place"?.14:.2)*p;ty+=(k==="place"?0:.06)*p;ix-=.25*p}}
 if(e.ea>0){const t=1-e.ea/.7,u=ss(0,.2,t)*(1-ss(.85,1,t));tx=mixv(tx,.10,u);ty=mixv(ty,-.12,u);tz=mixv(tz,-.36,u);ix=mixv(ix,.9+Math.sin(t*38)*.06,u);iy=mixv(iy,.3,u);iz=mixv(iz,0,u)}
 if(e.cs>0){const u=Math.sin(Math.min(1,(.5-e.cs)/.5)*Math.PI);ty+=.2*u;ix+=.5*u}
 ty-=.55*q;ix-=.9*VM.eq;tx-=VM.sx*.35;iy+=VM.sx*1.2;ty-=.1*VM.land;
 _tf.set(tx,ty,tz);fpArm(FP.R,SHR_,_tf,PR_);
 FP.R.fist.visible=FP.R.up.visible=true;FP.R.fist.position.copy(_tf);FP.R.fist.rotation.set(ix,iy,iz);
 it.o.position.copy(_tf);it.o.rotation.set(ix,iy,iz)}
/* bow in first person: left hand holds the grip, right hand pulls the nock back to the cheek */
function fpBow(e,dt,it,w,q){
 const c=cl((e.dr||0),0,1),bk=VM.bk,BS=FPT.sc,dA=_dA.set(FPT.d[0],FPT.d[1],-1).normalize();_bgp.set(FPT.g[0],FPT.g[1],FPT.g[2]);
 const sw=Math.sin(e.wp*2)*.012*w;_bgp.y+=sw-.55*q-.04*(1-c)-.1*VM.land;_bgp.x-=VM.sx*.35;
 const nzv=.088+FPT.pl*c+(c<.02&&bk>0?Math.sin(bk*45)*.045*bk:0);
 _nk.copy(_bgp).addScaledVector(dA,-nzv*BS);if(c>.97){_nk.x+=Math.sin(time*31)*.0016;_nk.y+=Math.cos(time*27)*.0016}
 const al=Math.asin(dA.y)+.2*bk*bk*(c<.02?1:0),be=Math.atan2(-dA.x,-dA.z);
 const o=it.o;o.position.copy(_bgp);o.scale.setScalar(BS);o.rotation.set(al,be,FPT.roll+VM.sx*.8);it.bow.set(nzv,c>.02);
 FP.L.up.visible=FP.L.fist.visible=FP.R.up.visible=FP.R.fist.visible=true;
 _tf.copy(_bgp);fpArm(FP.L,SHL_,_tf,PL_);FP.L.fist.position.copy(_tf);FP.L.fist.rotation.set(al,be,FPT.roll);
 _tf.copy(_nk);fpArm(FP.R,SHR_,_tf,PR_);FP.R.fist.position.copy(_tf);FP.R.fist.rotation.set(al,be,FPT.rf)}
FP.sync=function(c){const r=FP.root;r.position.copy(c.position);r.rotation.order=c.rotation.order;r.rotation.x=c.rotation.x;r.rotation.y=c.rotation.y;r.rotation.z=c.rotation.z};
hand.visible=false;

/* ---- the player's bow: hold use to draw, release to loose. Quick taps still fire a weak shot; a full draw flies fastest. ---- */
const DRAW={c:0,max:.85,min:.2,held:false,dry:-9};
wrap("use",(o,e,id,pos,dir,hb)=>{
 if(id==="bow"&&e.isP){if(e.inv.arrow>0){if(e.bt<=0){DRAW.held=true;e.uc=0}}else if(time-DRAW.dry>1.2){DRAW.dry=time;msg("Out of arrows - buy more at the shop");play("ui",null,.6)}return}
 return o(e,id,pos,dir,hb)});
function fireBow(e,c){const p=Math.min(1,c/DRAW.max),sp=12+18*p*(2-p),cp=Math.cos(e.pitch),d=new T.Vector3(-Math.sin(e.yaw)*cp,Math.sin(e.pitch),-Math.cos(e.yaw)*cp),o=cam.position.clone(),dd=TC?assist(o,d):d;
 e.inv.arrow--;e.bt=.4;e._rel=1;proj(e,"arrow",o,dd,sp);e._rel=0;VM.bk=1;CF.kpitch+=.012+.03*p;
 if(p>.95){burst(PA,6,o.x+dd.x,o.y+dd.y,o.z+dd.z,1.2,.2,.3,.08,[0xffffff,0xffe9a0],0,1.4,.2);play("shock",null,.4)}}
function drawUpdate(e,dt){const sl=slots(e),id=sl[Math.min(sel,sl.length-1)].id,isBow=id==="bow";
 if(DRAW.held&&isBow&&e.inv.arrow>0&&e.bt<=0){const c0=DRAW.c;if(c0===0)play("bowDraw",null,.9);DRAW.c=Math.min(DRAW.max,c0+dt);if(DRAW.c>=DRAW.max&&c0<DRAW.max)play("bowFull",null,.7)}
 else if(DRAW.c>0){const c=DRAW.c;DRAW.c=0;if(isBow&&c>=DRAW.min&&e.inv.arrow>0&&e.bt<=0&&e.alive)fireBow(e,c)}
 DRAW.held=false;e.dr=DRAW.c/DRAW.max}

/* ---- bots (and anyone else): the original fires instantly. Intercept the arrow, play a visible draw, then loose it aimed at the target's position now ---- */
const _bw=new T.Vector3();
function bowWorld(e,dir){const g=e.isP?(FP.items[hand.k]&&FP.items[hand.k].o):(e.itW&&e.itW.g);if(!g||!g.visible)return null;g.getWorldPosition(_bw);return _bw.clone().addScaledVector(dir,.4)}
wrap("proj",(o,e,k,pos,dir,sp)=>{
 if(k==="arrow"&&!e.isP&&!e._rel&&sp===26&&e.alive&&!e.dq){
  let tg=null,bs=.96;for(const t of E){if(!t.alive||t.team===e.team)continue;const vx=t.p.x-pos.x,vy=t.p.y+1.2-pos.y,vz=t.p.z-pos.z,l=Math.hypot(vx,vy,vz)||1,dp=(vx*dir.x+vy*dir.y+vz*dir.z)/l;if(dp>bs){bs=dp;tg=t}}
  e.dq={t:0,dur:.5+R()*.2,tg,d:dir.clone(),first:1};return}
 const n0=PR.length;o(e,k,pos,dir,sp);
 if(k==="arrow"){e.sa=0;e.rc=.3;const q=PR[PR.length-1];if(q&&PR.length>n0){const b=bowWorld(e,dir);if(b){q.off=b.sub(q.p);q.age=0}}}});
const bowTick=guard("bowt",function(dt){
 if(hasP()&&!P.alive){if(FP.zA){cam.fov+=FP.zA;FP.zA=0;cam.updateProjectionMatrix()}DRAW.c=0;FP.vis=false}
 for(const e of E){const q=e.dq;if(!q)continue;
  if(!e.alive||e.out){e.dq=null;e.dr=0;continue}
  if(q.first){q.first=0;play("bowDraw",e.p,.8)}
  q.t+=dt;e.dr=Math.min(1,q.t/q.dur);
  if(q.t>=q.dur){const eye=new T.Vector3(e.p.x,e.p.y+1.62,e.p.z),en=q.tg;let d=q.d;
   if(en&&en.alive){const hd=Math.hypot(en.p.x-e.p.x,en.p.z-e.p.z),dd=Math.hypot(hd,en.p.y-e.p.y),t=dd/26;d=new T.Vector3(en.p.x+en.v.x*t-eye.x,en.p.y+1.2+7*t*t-eye.y,en.p.z+en.v.z*t-eye.z).normalize()}
   e.dq=null;e.dr=0;e._rel=1;proj(e,"arrow",eye,d,26);e._rel=0}}
 /* arrows leave the bow, then ease onto the real flight path */
 for(const q of PR)if(q.off){q.age+=dt;const k=1-q.age/.22;if(k<=0)q.off=null;else q.m.position.addScaledVector(q.off,k*k)}});

/* ---- per-frame first-person update (runs after the original player step) ---- */
const vmUpdate=guard("vm",function(e,dt){
 const sp=Math.hypot(e.v.x,e.v.z),w=e.gr?Math.min(sp/4.6,1.3):0,run=!!e.run&&w>.3,sl=slots(e),id=sl[Math.min(sel,sl.length-1)].id;
 if(VM.key!==hand.k){VM.key=hand.k;VM.eq=1}VM.eq=Math.max(0,VM.eq-dt*4.5);VM.air-=dt;VM.sp+=((run?1:0)-VM.sp)*Math.min(1,dt*8);VM.bk=Math.max(0,(VM.bk||0)-dt*3.2);
 /* swing at thin air so every click gives feedback (the original only swung when something was hit) */
 if(inp.atk&&e.sa<=0&&e.cd<=0&&VM.air<=0&&(id==="sw"||id==="pk")){e.sa=1;e.sk=id==="pk"?"mine":"hit";VM.air=.38;play("whiff",null,.8)}
 const dy=wr(e.yaw-VM.ly),tg=cl(dy/Math.max(dt,.001)*.02,-.18,.18);VM.ly=e.yaw;VM.lp=e.pitch;VM.sx+=(tg-VM.sx)*Math.min(1,dt*10);
 fpUpdate(e,dt,id,w,run);
 /* camera: bob, strafe roll, landing dip, hit kick, trauma shake */
 const bob=Math.sin(e.wp*2)*.035*w*(run?1.4:1)*(e.sn?.5:1),st=(ks.KeyD?1:0)-(ks.KeyA?1:0)+joy.x;
 VM.land*=Math.max(0,1-6*dt);CF.tr=Math.max(0,CF.tr-dt*1.6);const sh=CF.tr*CF.tr;
 cam.position.y+=bob-VM.land*.2;cam.position.x+=(R()-.5)*.07*sh;cam.position.y+=(R()-.5)*.07*sh;
 cam.rotation.z=-st*.012*Math.min(1,w)+CF.kroll+(R()-.5)*.05*sh;cam.rotation.x=e.pitch-CF.kpitch;
 CF.kroll*=Math.max(0,1-9*dt);CF.kpitch*=Math.max(0,1-9*dt);
 /* crosshair turns red when an enemy is in reach */
 const cp=Math.cos(e.pitch);_d.set(-Math.sin(e.yaw)*cp,Math.sin(e.pitch),-Math.cos(e.yaw)*cp);const he=rayE(cam.position,_d,3.6,e),xe=$("x");
 const hot=he?1:0;if(hot!==VM.hot){VM.hot=hot;xe.style.color=hot?"#ff4d5e":"";xe.style.fontSize=hot?"26px":""}});
wrap("stepP",(o,e,dt)=>{cam.fov+=FP.zA;FP.zA=0;DRAW.held=false;o(e,dt);hand.visible=false;drawUpdate(e,dt);vmUpdate(e,dt);const z=9*Math.pow(DRAW.c/DRAW.max,1.5);cam.fov-=z;FP.zA=z;cam.updateProjectionMatrix()});
