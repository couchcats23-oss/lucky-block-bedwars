
/* ===== 12. GAMEPLAY FIXES: bot AI, menu keys, TNT, loot drops, Melody circle ===== */
const GP={circles:[],DI:[],LK:{t:-9,l:[]},views:0};
{
const nbl=e=>e.inv.wool+e.inv.clay+e.inv.glass+e.inv.end+e.inv.wood+e.inv.obs;
const ign=(a,en)=>!!a.ig&&(a.ig.get(en)||0)>time;
const mineable=(e,b)=>!!b&&(!!b.pl||b.t==="lucky"||(!!b.bed&&b.team!==e.team));
const eyeOf=e=>new T.Vector3(e.p.x,e.p.y+1.62,e.p.z);
GP.nbl=nbl;

/* ---------- 0. one reach for everybody ----------
   The player breaks/places what its crosshair ray hits within 5.6 blocks of the eye. mine() and put() never checked distance for
   anyone else, so bots could chip blocks from further away than a player could. Now every entity gets the same limit, measured
   from the eye to the nearest point of the block (a ray can't enter a block from further than that). */
const REACH=5.6;GP.REACH=REACH;
const reachTo=(e,x,y,z)=>{const ex=e.p.x,ey=e.p.y+1.62,ez=e.p.z;return Math.hypot(Math.max(x-ex,0,ex-x-1),Math.max(y-ey,0,ey-y-1),Math.max(z-ez,0,ez-z-1))};
GP.reach=(e,x,y,z)=>reachTo(e,x,y,z)<=REACH+(e.remote?2:0)+1e-6;
GP.reachBlock=(e,b)=>b.bed?TM[b.team].bed.some(c=>GP.reach(e,c[0],c[1],c[2])):GP.reach(e,b.x,b.y,b.z);
wrap("mine",(o,e,b,dt)=>{if(!e.isP&&b&&!GP.reachBlock(e,b)){e.mk=0;e.mp=0;return 0}return o(e,b,dt)});
wrap("put",(o,e,x,y,z,id)=>(!e.isP&&!GP.reach(e,x,y,z))?0:o(e,x,y,z,id));

/* ---------- 1. a bot never protects a bed that no longer exists ---------- */
wrap("guard",(o,e,dt)=>TM[e.team].ba?o(e,dt):0);

/* ---------- 2. bots: skip enemies they gave up on ---------- */
window.foe=function(e,rng){const a=e.ai,o_=a.ord,pf=!e.isP&&P&&e.team==P.team&&o_&&o_.k=="follow";let b=null,bs=1e9;
 for(const o of E){if(!o.alive||o.team==e.team||o.prot>0||ign(a,o))continue;const d=dist(e,o);if(d>rng)continue;
  const s=d+o.hp*.2-(o_&&o_.hunt&&o.team==o_.t?8:0)-(pf&&dist(o,P)<10?6:0);if(s<bs){bs=s;b=o}}return b};

/* ---------- 3. navigation: mine whatever player-placed block is in the way (not just the first one it finds) and walk round solid terrain ---------- */
window.nav=function(e,x,z,near,dt){const a=e.ai,dx=x-e.p.x,dz=z-e.p.z,d=Math.hypot(dx,dz);if(d<near)return 1;
 let ux=dx/d,uz=dz/d,fx_=Math.floor(e.p.x+ux*.8),fz_=Math.floor(e.p.z+uz*.8);const y=Math.floor(e.p.y+.02),gap=()=>!sol(fx_,y-1,fz_)&&!sol(fx_,y-2,fz_);
 if(gap()){if(Math.abs(ux)>Math.abs(uz)){ux=Math.sign(ux);uz=0}else{uz=Math.sign(uz);ux=0}fx_=Math.floor(e.p.x+ux*.8);fz_=Math.floor(e.p.z+uz*.8)}
 if(sol(fx_,y,fz_)){
  if(sol(fx_,y+1,fz_)||sol(fx_,y+2,fz_)){
   let b=null;for(const yy of[y+1,y,y+2]){const c=W.get(K(fx_,yy,fz_));if(mineable(e,c)){b=c;break}}
   if(b){aim(e,fx_+.5,b.y+.5,fz_+.5,dt,20);mine(e,b,dt);ux=uz=0;a.nm=time}
   else if(bb(e))tower(e,a);
   else{ /* solid ground it cannot dig and nothing to build with: walk round it */
    if(!(a.sdt>time)){a.sdt=time+1.6+R()*1.2;a.sd=R()<.5?-1:1}
    let sx_=-uz*a.sd,sz_=ux*a.sd;if(!safe(e,sx_,sz_)){sx_=-sx_;sz_=-sz_}
    if(safe(e,sx_,sz_)){ux=sx_;uz=sz_}else ux=uz=0}}
  else a.jmp=1}
 else if(gap()){const t=bb(e);if(t&&a.pc<=0&&put(e,fx_,y-1,fz_,t))a.pc=.11;if(!sol(fx_,y-1,fz_))ux=uz=0}
 a.mx=ux;a.mz=uz;return 0};

/* ---------- 4. lucky blocks: bots go and break them ---------- */
function luckyList(){if(time-GP.LK.t>1.5||time<GP.LK.t){GP.LK.t=time;const l=[];for(const b of W.values())if(b.t==="lucky")l.push(b);GP.LK.l=l}return GP.LK.l}
function findLucky(e){const a=e.ai,L=luckyList(),fy=Math.floor(e.p.y),have=nbl(e);let best=null,bs=1e9;
 for(const b of L){const k=K(b.x,b.y,b.z);if(W.get(k)!==b)continue;if(a.lb&&(a.lb.get(k)||0)>time)continue;
  const dx=b.x+.5-e.p.x,dz=b.z+.5-e.p.z,dy=b.y-e.p.y,hd=Math.hypot(dx,dz);if(hd>42||Math.abs(dy)>7)continue;
  let gaps=0;const n=Math.ceil(hd/1.5);for(let i=1;i<n;i++){const x=Math.floor(e.p.x+dx*i/n),z=Math.floor(e.p.z+dz*i/n);if(!sol(x,fy-1,z)&&!sol(x,fy-2,z))gaps++}
  if(gaps&&gaps*1.5>have-2)continue;
  let s=hd+Math.abs(dy)*1.5+gaps*2;for(let i=0;i<4;i++)if(i!==e.team&&TM[i].ba&&Math.hypot(b.x-TM[i].sp.x,b.z-TM[i].sp.z)<20)s+=25;
  if(s<bs){bs=s;best=b}}
 return best?{x:best.x,y:best.y,z:best.z}:null}
GP.findLucky=findLucky;
function luckyRun(e,dt){const a=e.ai,L=a.lk,b=L&&W.get(K(L.x,L.y,L.z));
 const stop=bl=>{if(bl&&L)(a.lb||(a.lb=new Map())).set(K(L.x,L.y,L.z),time+40);a.mode="farm";a.hold=0;a.pl=0;a.lk=null;a.lt0=0};
 if(!b||b.t!=="lucky"){stop(0);return}
 if(!a.lt0)a.lt0=time;if(time-a.lt0>25){stop(1);return}
 const cx=L.x+.5,cz=L.z+.5,eye=eyeOf(e),dx=cx-eye.x,dy=L.y+.5-eye.y,dz=cz-eye.z,d3=Math.hypot(dx,dy,dz);
 if(d3<4.2){const h=ray(eye,new T.Vector3(dx,dy,dz).normalize(),5.2);aim(e,cx,L.y+.5,cz,dt,22);if(h&&mineable(e,h.b)){mine(e,h.b,dt);a.nm=time;return}}
 nav(e,cx,cz,d3<4.2?1.2:2.4,dt)}
wrap("runMode",(o,e,dt,nb)=>{if(e.ai.mode==="lucky")return luckyRun(e,dt);return o(e,dt,nb)});

/* ---------- 5. planning: restock blocks, break lucky blocks, don't "defend" a dead bed, hunt harder without one ---------- */
wrap("plan",(o,e,nb)=>{const a=e.ai,tm=TM[e.team],h0=a.hold,ord=!!a.ord;
 if(!ord&&!(h0>0)&&time>25&&nb<6&&e.r.iron>=8&&Math.hypot(e.p.x-tm.sp.x,e.p.z-tm.sp.z)>=9){a.mode="home";a.hold=5+R()*4;return}
 o(e,nb);if(ord||h0>0)return;
 if(!tm.ba&&a.mode==="defend")a.mode="farm";
 if(a.mode==="farm"&&R()<.55){const L=findLucky(e);if(L){a.lk=L;a.lt0=0;a.mode="lucky";a.hold=16;return}}
 if(!tm.ba&&(a.mode==="farm"||a.mode==="dia"||a.mode==="em")&&nb>=8&&(e.sw>0||e.ar>0)&&R()<.35){
  const al=[0,1,2,3].filter(i=>i!==e.team&&E.some(x=>x.team==i&&!x.out));if(al.length){const c=al.filter(i=>TM[i].ba);a.mode="raid";a.rt=pick(c.length?c:al);a.hold=10+R()*10}}});

/* ---------- 6. the combat brain: dig through blockers, never stand and stare ---------- */
window.think=function(e,dt){const a=e.ai,nb=nbl(e);
 a.pc-=dt;a.gt-=dt;a.pl-=dt;a.tt-=dt;a.hold-=dt;a.fc-=dt;a.eat-=dt;e.bt-=dt;a.mx=a.mz=0;a.jmp=0;let run=0,mining=0;
 const eye=eyeOf(e),px=Math.floor(e.p.x),pz=Math.floor(e.p.z),py=Math.floor(e.p.y);
 if(a.pl<=0){a.pl=3+R()*3;plan(e,nb)}
 if(a.tt<=0){a.tt=.25;a.en=foe(e,a.mode=="raid"?20:15)}
 let en=a.en&&a.en.alive&&a.en.prot<=0&&!ign(a,a.en)?a.en:null;
 if(!e.gr&&e.v.y<-3&&a.pc<=0){let g=0;for(let i=1;i<=4;i++)if(sol(px,py-i,pz)){g=1;break}if(!g){const t=bb(e);if(t&&put(e,px,py-1,pz,t))a.pc=.1}}
 if(e.hp<8&&e.inv.apple>0&&a.eat<=0){e.inv.apple--;e.hp=Math.min(20,e.hp+8);a.eat=5}
 /* stuck check: chasing an enemy for ~3 s without getting anywhere (no blocks to bridge, nothing to dig) -> give up on that enemy for a while */
 if(en){const d0=dist(e,en);
  if(d0>3.6&&!(a.nm>time-.6)&&!(a.rg>time)){const s=a.sp;
   if(!s||Math.hypot(e.p.x-s.x,e.p.z-s.z)>.7||Math.abs(e.p.y-s.y)>1)a.sp={x:e.p.x,y:e.p.y,z:e.p.z,t:time};
   else if(time-s.t>3.2){(a.ig||(a.ig=new Map())).set(en,time+9);a.en=null;a.tt=.5;a.sp=null;a.mode=nb<6&&e.r.iron>=4?"home":"farm";a.hold=4+R()*3;en=null;GP.gaveUp=(GP.gaveUp|0)+1}}
  else a.sp=null}
 else a.sp=null;
 if(en){const dx=en.p.x-e.p.x,dz=en.p.z-e.p.z,hd=Math.hypot(dx,dz)||.01,d=Math.hypot(hd,en.p.y-e.p.y),er=aim(e,en.p.x,en.p.y+1.2,en.p.z,dt,8+a.sk*14),los=see(eye,en);
  if(los&&d<3.2&&er<.5&&e.cd<=0&&R()<.4+a.sk*.5)attack(e,en);
  else if(los&&e.bow&&e.inv.arrow>0&&d>5&&d<32&&e.bt<=0&&er<.3){const t=d/26;e.inv.arrow--;e.bt=1.3+R();a.rg=time+2.5;proj(e,"arrow",eye,new T.Vector3(en.p.x+en.v.x*t-eye.x,en.p.y+1.2+7*t*t-eye.y,en.p.z+en.v.z*t-eye.z).normalize(),26)}
  else if(los&&e.inv.fire>0&&d>5&&d<20&&a.fc<=0&&R()<.03){e.inv.fire--;a.fc=7;a.rg=time+2.5;proj(e,"fire",eye,new T.Vector3(en.p.x-eye.x,en.p.y+.3-eye.y,en.p.z-eye.z).normalize(),14)}
  if(!los&&d<18){ /* a wall between us: dig the first player-placed block on the line */
   const dir=new T.Vector3(en.p.x-eye.x,en.p.y+1.1-eye.y,en.p.z-eye.z),L=dir.length();dir.divideScalar(L||1);const h=ray(eye,dir,Math.min(L,REACH));
   if(h&&mineable(e,h.b)){aim(e,h.x+.5,h.y+.5,h.z+.5,dt,22);mine(e,h.b,dt);mining=1;a.nm=time}}
  if(mining){}
  else if(hd>7||!los)nav(e,en.p.x,en.p.z,2,dt);
  else{if((a.st-=dt)<=0){a.st=.4+R()*.9;a.ss=R()<.5?-1:1}const f=hd>2.3?1:hd<1.4?-.6:.15,sg=a.ss;a.mx=dx/hd*f-dz/hd*sg*.85;a.mz=dz/hd*f+dx/hd*sg*.85;
   if(!safe(e,a.mx,a.mz)){a.mx=a.mz=0;nav(e,en.p.x,en.p.z,1.6,dt)}}
  run=hd>3?1:0;if(e.gr&&hd<4.5&&R()<.01)a.jmp=1}
 else runMode(e,dt,nb);
 if(e.p.y<SY-.6&&e.gr&&nb>0)tower(e,a);
 if(!en&&(a.mx||a.mz)){aim(e,e.p.x+a.mx,e.p.y+1.62,e.p.z+a.mz,dt,10);run=1}
 e.run=run;move(e,a.mx,a.mz,run,a.jmp,dt)};

/* Melody bots: use the circle when someone nearby is hurt */
wrap("botAb",(o,e)=>{if(e.kit!=="medic")return o(e);if(e.ab>0||!e.alive)return;
 if(e.hp<13||E.some(q=>q.alive&&q.team===e.team&&q!==e&&q.hp<12&&dist(e,q)<5.5))ability(e)});

/* ---------- 7. keys: Esc closes any menu; movement keys can no longer latch while a menu is open ---------- */
const MOVEK=new Set(["KeyW","KeyA","KeyS","KeyD","ArrowUp","ArrowDown","ArrowLeft","ArrowRight","Space","ShiftLeft","ShiftRight","KeyQ","KeyF","KeyG","KeyV"]);
const menuEls=()=>["shop","cmd","inv","vp"].map(i=>document.getElementById(i)).filter(Boolean);
const menuOpen=()=>menuEls().some(m=>!m.hidden);
function clearInput(){for(const k in ks)ks[k]=0;inp.atk=0;inp.use=0;joy.x=joy.y=joy.m=0;tj=0}
GP.menuOpen=menuOpen;GP.clearInput=clearInput;
GP.closeMenus=function(){let n=0;for(const m of menuEls())if(!m.hidden){if(m.id==="inv"&&GP.invClose)GP.invClose();else m.hidden=true;n++}if(n)clearInput();return n};
addEventListener("keydown",e=>{if(e.target&&e.target.tagName==="INPUT")return;
 if(e.code==="Escape"){if(menuOpen()){e.preventDefault();e.stopImmediatePropagation();GP.closeMenus()}return}
 if(!go||!P||e.ctrlKey&&e.code!=="KeyG"||e.metaKey||e.altKey)return;
 const open=menuOpen();
 if(e.code==="KeyE"||e.code==="KeyI"){if(GP.toggleInv&&(!open||!document.getElementById("inv").hidden)){e.preventDefault();e.stopImmediatePropagation();GP.toggleInv()}return}
 if(open){if(MOVEK.has(e.code)){e.stopImmediatePropagation();if(e.code==="Space")e.preventDefault()}return}
 if(e.code==="KeyG"){e.preventDefault();e.stopImmediatePropagation();if(!e.repeat)GP.dropSel(e.ctrlKey);return}
 if((e.code==="KeyV"||e.code==="F5")&&GP.cycleView){e.preventDefault();e.stopImmediatePropagation();if(!e.repeat)GP.cycleView();return}
},true);
for(const ev of["blur","pagehide"])addEventListener(ev,clearInput);
document.addEventListener("visibilitychange",()=>{if(document.hidden)clearInput()});
document.addEventListener("pointerlockchange",()=>{if(!document.pointerLockElement)clearInput()});
{let was=false;VIS.push(()=>{const m=menuOpen();if(m!==was){was=m;clearInput()}})}

/* ---------- 8. TNT: smaller in hand (see 45-fp-bow.js), falls under gravity, lands, and blasts beds ---------- */
wrap("use",(o,e,id,pos,dir,hb)=>{
 if(id==="tnt"&&e.isP&&!hb&&e.inv.tnt>0){const c=[Math.floor(pos.x+dir.x*2.4),Math.floor(pos.y+dir.y*2.4),Math.floor(pos.z+dir.z*2.4)];if(!W.has(K(c[0],c[1],c[2])))hb={x:c[0],y:c[1],z:c[2],n:[0,0,0]}}
 return o(e,id,pos,dir,hb)});
const tntPhysics=guard("tnt",function(dt){let drop=null;
 for(const q of PR){if(q.k!=="tnt")continue;
  const vy=Math.max((q.v.y||0)-28*dt,-40);let ny=q.p.y+vy*dt;q.v.y=vy;
  const cx=Math.floor(q.p.x),cz=Math.floor(q.p.z),cy=Math.floor(ny-.5);
  if(vy<=0&&W.has(K(cx,cy,cz))){ny=cy+1.5;q.v.y=0;q.gr=1}else q.gr=0;
  q.p.y=ny;q.m.position.copy(q.p);
  if(ny<-14)(drop||(drop=[])).push(q)}
 if(drop)for(const q of drop){const i=PR.indexOf(q);if(i>=0)PR.splice(i,1);sc.remove(q.m)}});
GP.tntPhysics=tntPhysics;
/* a blast that reaches a bed (and isn't stopped by blast-proof blocks in between) destroys it */
wrap("boom",(o,x,y,z,r,by)=>{o(x,y,z,r,by);if(!by||!(r>=3.5))return;
 for(let i=0;i<4;i++){const t=TM[i];if(!t.ba||by.team===i)continue;let hit=0;
  for(const c of t.bed){const dx=c[0]+.5-x,dy=c[1]+.5-y,dz=c[2]+.5-z,l=Math.hypot(dx,dy,dz);if(l>r+.4)continue;
   let ok=1;const n=Math.ceil(l/.35);for(let s=1;s<n;s++){const f=s/n,b=W.get(K(Math.floor(x+dx*f),Math.floor(y+dy*f),Math.floor(z+dz*f)));if(b&&!b.bed){ok=0;break}}
   if(ok){hit=1;break}}
  if(hit)killBed(i,by)}});

/* ---------- 9. loot drops on the ground + sharing loot by walking up and dropping it ---------- */
const RN={iron:"iron",gold:"gold",dia:"diamonds",em:"emeralds"};
const IN={wool:"Wool",clay:"Hardened clay",glass:"Glass",end:"End stone",wood:"Planks",obs:"Obsidian",apple:"Apples",fire:"Fireballs",tnt:"TNT",pearl:"Ender pearls",egg:"Bridge eggs",speed:"Speed potions",lucky:"Lucky blocks"};
GP.RN=RN;GP.IN=IN;
GP.DROPPABLE=id=>BL.includes(id)||id==="lucky"||["apple","fire","tnt","pearl","egg","speed"].includes(id);
const sprM={};
function dropMesh(kind,id,tm){
 if(kind==="res"){const m=new T.Mesh(DGEO[id]||dm,dmat[id]||new T.MeshBasicMaterial({color:GCOL[id]||0xffffff}));m.scale.setScalar(1.3);return m}
 if(BL.includes(id)||id==="lucky"){const m=new T.Mesh(bg,id==="wool"?TX["w"+tm]:TX[id]);m.scale.setScalar(.36);return m}
 let mt=sprM[id];if(!mt)mt=sprM[id]=new T.SpriteMaterial({map:mkTx(spr(id,0)),transparent:true});
 const s=new T.Sprite(mt);s.scale.set(.55,.55,.55);return s}
function spawnDrop(o){const m=dropMesh(o.kind,o.id,o.tm|0);m.position.set(o.x,o.y,o.z);sc.add(m);
 const d=Object.assign({age:0,o:R()*6,rest:0,rs:null,rt:0,dl:0,vx:0,vy:0,vz:0},o,{m});GP.DI.push(d);
 while(GP.DI.length>70){const q=GP.DI.shift();sc.remove(q.m)}return d}
GP.spawnDrop=spawnDrop;
function throwFrom(e,kind,id,n){const y=e.yaw,p=e.pitch,cp=Math.cos(p),dx=-Math.sin(y)*cp,dy=Math.sin(p),dz=-Math.cos(y)*cp;
 e.sa=1;e.sk="place";
 return spawnDrop({kind,id,n,x:e.p.x+dx*.55,y:e.p.y+1.35+dy*.4,z:e.p.z+dz*.55,vx:dx*5.4+e.v.x*.35,vy:dy*5.4+2.6,vz:dz*5.4+e.v.z*.35,by:e,dl:1.6,tm:e.team})}
GP.dropInv=function(e,id,n){n=Math.min(n|0,e.inv[id]|0);if(n<=0||!GP.DROPPABLE(id))return 0;e.inv[id]-=n;throwFrom(e,"item",id,n);if(e.isP)play("ui",null,.5);return n};
GP.dropRes=function(e,k,n){n=Math.min(n|0,e.r[k]|0);if(n<=0)return 0;e.r[k]-=n;throwFrom(e,"res",k,n);if(e.isP)play("ui",null,.5);return n};
GP.dropSel=function(all){if(!go||over||!P||!P.alive)return 0;const sl=slots(P),cur=sl[Math.min(sel,sl.length-1)];if(!cur)return 0;
 if(!GP.DROPPABLE(cur.id)){msg("You can't drop that");return 0}
 const n=GP.dropInv(P,cur.id,all?P.inv[cur.id]:1);if(n){msg("Dropped "+n+" "+(IN[cur.id]||cur.id).toLowerCase());hud()}return n};
const giveTo=(e,d)=>{if(d.kind==="res")e.r[d.id]=(e.r[d.id]|0)+d.n;else e.inv[d.id]=(e.inv[d.id]|0)+d.n;
 if(e.isP){msg("+"+d.n+" "+(d.kind==="res"?RN[d.id]:(IN[d.id]||d.id).toLowerCase()));play("pickup",null,.9)}else play("pickup",e.p,.35)};
const dropTick=guard("drops",function(dt){const L=GP.DI;
 for(let i=L.length-1;i>=0;i--){const d=L[i];d.age+=dt;let gone=d.y<-14||d.age>240;
  if(!d.rest){d.vy=Math.max(d.vy-24*dt,-30);let nx=d.x+d.vx*dt,nz=d.z+d.vz*dt,ny=d.y+d.vy*dt;
   if(sol(Math.floor(nx),Math.floor(d.y),Math.floor(nz))){nx=d.x;nz=d.z;d.vx*=-.2;d.vz*=-.2}
   const fy=Math.floor(ny-.17);
   if(d.vy<=0&&W.has(K(Math.floor(nx),fy,Math.floor(nz)))){ny=fy+1.17;d.vy=0;const f=Math.max(0,1-9*dt);d.vx*=f;d.vz*=f;if(Math.hypot(d.vx,d.vz)<.06){d.vx=d.vz=0;d.rest=1}}
   d.x=nx;d.y=ny;d.z=nz}
  else if(!W.has(K(Math.floor(d.x),Math.floor(d.y-.18),Math.floor(d.z))))d.rest=0;
  const bob=d.rest?Math.sin(time*2.6+d.o)*.05+.07:0;d.m.position.set(d.x,d.y+bob,d.z);d.m.rotation.y+=dt*1.8;
  if(!gone&&d.age>.2)for(const e of E){if(!e.alive||e.out)continue;if(d.by===e&&d.age<d.dl)continue;if(d.rs&&d.rs!==e&&d.age<d.rt)continue;
   const dx=e.p.x-d.x,dz=e.p.z-d.z;if(dx*dx+dz*dz<2.1&&d.y>e.p.y-.5&&d.y<e.p.y+2.3){giveTo(e,d);gone=1;break}}
  if(gone){sc.remove(d.m);L.splice(i,1)}}});
GP.dropTick=dropTick;

/* share loot: bots run to the player and drop part of their loot at their feet. Only while the player is alive. */
const botTag=b=>`<b style="color:${TM[b.team].h}">${b.name}</b>`;
window.giveAll=function(b,q){const tot=b.r.iron+b.r.gold+b.r.dia+b.r.em;
 if(!P||!P.alive){if(!q)log("<i>Loot can only be shared while you are alive.</i>");return}
 if(b.ai.sj)return;
 if(!tot){if(!q)log(`${botTag(b)}: I have nothing yet`);return}
 if(q&&tot<8)return;
 b.ai.sj={exp:time+45,t:0};if(!q)log(`${botTag(b)}: ${pick(["On my way","Coming to you","Hold on, coming!"])}`)};
function shareDeliver(e){const gv=[];for(const k of["iron","gold","dia","em"]){const n=Math.ceil((e.r[k]|0)/2);if(n>0){e.r[k]-=n;gv.push([k,n])}}
 if(!gv.length)return;
 const dx=P.p.x-e.p.x,dz=P.p.z-e.p.z,l=Math.hypot(dx,dz)||1,ux=dx/l,uz=dz/l;e.sa=1;e.sk="place";
 gv.forEach(([k,n],i)=>{const s=(i-(gv.length-1)/2)*.9;spawnDrop({kind:"res",id:k,n,x:e.p.x+ux*.5-uz*s*.15,y:e.p.y+1.3,z:e.p.z+uz*.5+ux*s*.15,vx:ux*Math.min(3.2,l*1.3)-uz*s,vy:3.4,vz:uz*Math.min(3.2,l*1.3)+ux*s,by:e,dl:4,rs:P,rt:20,tm:e.team})});
 log(`${botTag(e)}: Here you go, ${gv.map(([k,n])=>n+" "+RN[k]).join(", ")}`)}
function shareStep(e,dt){const a=e.ai,j=a.sj;
 if(!P.alive||time>j.exp||e.out||!(e.r.iron+e.r.gold+e.r.dia+e.r.em)){a.sj=null;return false}
 if((j.t-=dt)<=0){j.t=.4;j.en=foe(e,6)}if(j.en&&j.en.alive&&j.en.prot<=0)return false;
 const dx=P.p.x-e.p.x,dz=P.p.z-e.p.z,d=Math.hypot(dx,dz);
 if(d<2.8&&Math.abs(P.p.y-e.p.y)<3){shareDeliver(e);a.sj=null;return true}
 a.pc-=dt;a.mx=a.mz=0;a.jmp=0;nav(e,P.p.x,P.p.z,2.2,dt);
 if(a.mx||a.mz)aim(e,e.p.x+a.mx,e.p.y+1.62,e.p.z+a.mz,dt,12);else aim(e,P.p.x,P.p.y+1.4,P.p.z,dt,12);
 e.run=1;move(e,a.mx,a.mz,1,a.jmp,dt);return true}
GP.shareStep=shareStep;
wrap("think2",(o,e,dt)=>{if(e.ai.sj&&shareStep(e,dt))return;o(e,dt)});

/* ---------- 10. Melody: a healing magic circle ---------- */
const MEL={r:6.5,life:5,cd:11};GP.MEL=MEL;
{const k=KITS.find(x=>x.id==="medic");if(k){k.cd=MEL.cd;k.d="Healing circle: draws a magic circle (medium radius) that lasts 5 seconds. Every ally standing in it, you included, heals 15-50% of their health each second. 11 second cooldown. Passive: regenerates faster.";try{kbuild()}catch(x){}}}
let circTx=null;
function circTex(){if(circTx)return circTx;const o=cvs(256,256),g=o.g;g.translate(128,128);
 const rg=g.createRadialGradient(0,0,0,0,0,124);rg.addColorStop(0,"rgba(120,255,190,.0)");rg.addColorStop(.62,"rgba(120,255,190,.10)");rg.addColorStop(.9,"rgba(120,255,190,.34)");rg.addColorStop(1,"rgba(120,255,190,0)");g.fillStyle=rg;g.beginPath();g.arc(0,0,124,0,TAU);g.fill();
 g.strokeStyle="rgba(190,255,225,1)";g.lineWidth=5;g.beginPath();g.arc(0,0,118,0,TAU);g.stroke();
 g.lineWidth=2;g.beginPath();g.arc(0,0,100,0,TAU);g.stroke();g.beginPath();g.arc(0,0,60,0,TAU);g.stroke();
 g.lineWidth=3;for(let i=0;i<24;i++){const a=i/24*TAU;g.beginPath();g.moveTo(Math.cos(a)*104,Math.sin(a)*104);g.lineTo(Math.cos(a)*114,Math.sin(a)*114);g.stroke()}
 g.lineWidth=3;for(let t=0;t<2;t++){g.beginPath();for(let i=0;i<=3;i++){const a=(i/3+t/6)*TAU-Math.PI/2;const x=Math.cos(a)*96,y=Math.sin(a)*96;i?g.lineTo(x,y):g.moveTo(x,y)}g.stroke()}
 g.fillStyle="rgba(255,170,205,1)";for(let i=0;i<6;i++){const a=i/6*TAU-Math.PI/2;g.beginPath();g.arc(Math.cos(a)*96,Math.sin(a)*96,7,0,TAU);g.fill()}
 g.strokeStyle="rgba(255,170,205,1)";g.lineWidth=6;g.beginPath();g.moveTo(-22,0);g.lineTo(22,0);g.moveTo(0,-22);g.lineTo(0,22);g.stroke();
 circTx=new T.CanvasTexture(o.c);return circTx}
window.healCircle=function(e){let gy=e.p.y;const cx=Math.floor(e.p.x),cz=Math.floor(e.p.z);for(let y=Math.floor(e.p.y+.3);y>e.p.y-8;y--)if(W.has(K(cx,y-1,cz))){gy=y;break}
 const m=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:circTex(),transparent:true,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,opacity:0}));
 m.scale.set(MEL.r*2,MEL.r*2,1);m.rotation.x=-Math.PI/2;m.position.set(e.p.x,gy+.06,e.p.z);sc.add(m);
 const c={m,x:e.p.x,y:gy+.06,z:e.p.z,team:e.team,by:e,t:0,tick:0,sp:0};GP.circles.push(c);return c};
function circleTick(dt){const L=GP.circles;
 for(let i=L.length-1;i>=0;i--){const c=L[i];c.t+=dt;
  const fi_=Math.min(1,c.t/.35),fo=Math.min(1,Math.max(0,(MEL.life-c.t)/.6));c.m.material.opacity=fi_*fo*(.8+.15*Math.sin(c.t*7));c.m.rotation.z+=dt*.7;
  while(c.tick<MEL.life&&c.t>=c.tick){c.tick++;
   for(const o of E){if(!o.alive||o.team!==c.team)continue;if(Math.hypot(o.p.x-c.x,o.p.z-c.z)>MEL.r||Math.abs(o.p.y-c.y)>3.5)continue;
    const amt=20*(.15+R()*.35);if(o.hp<20)o.hp=Math.min(20,o.hp+amt);
    burst(PA,6,o.p.x,o.p.y+1.4,o.p.z,.8,2.2,.9,.16,[0x66ffaa,0xff8fb0],-.6,.8,.3)}
   shock(c.x,c.y+.05,c.z,MEL.r*.95,0x66ffaa)}
  c.sp+=dt*(QL?26:10);while(c.sp>=1){c.sp--;const a=R()*TAU,r=Math.sqrt(R())*MEL.r*.95;PA.emit(c.x+Math.cos(a)*r,c.y+.1,c.z+Math.sin(a)*r,rnd(-.1,.1),rnd(1,2.2),rnd(-.1,.1),rnd(.7,1.2),.12,pick([0x66ffaa,0xffffff,0xff8fb0]),-.2,.6)}
  if(c.t>=MEL.life+.05){sc.remove(c.m);c.m.material.dispose();c.m.geometry.dispose();L.splice(i,1)}}}
GP.circleTick=guard("circle",circleTick);

/* one inner step wrapper runs the new systems around the original step */
wrap("step",(o,dt)=>{tntPhysics(dt);o(dt);dropTick(dt);GP.circleTick(dt)});
}
