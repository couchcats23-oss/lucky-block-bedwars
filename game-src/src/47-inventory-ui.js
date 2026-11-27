
/* ===== 13. INVENTORY (Minecraft-style, with a cursor-following avatar) + THIRD-PERSON VIEWS ===== */
{
const ORD=["sw","pk","bow","wool","clay","wood","end","glass","obs","lucky","apple","fire","tnt","pearl","egg","speed"];
const NM=Object.assign({sw:"Sword",pk:"Pickaxe",bow:"Bow & arrows",wool:"Wool",clay:"Hardened clay",glass:"Blast-proof glass",end:"End stone",wood:"Planks",obs:"Obsidian",lucky:"Lucky block",apple:"Golden apple",fire:"Fireball",tnt:"TNT",pearl:"Ender pearl",egg:"Bridge egg",speed:"Speed potion"});
const rank=id=>{const i=ORD.indexOf(id);return i<0?99:i};
const INV=GP.INV={hot:[],bag:new Array(27).fill(null),sig:"",hinted:0};
const slots0=slots;

/* hotbar order comes from INV.hot (max 9, no gaps); everything else waits in the backpack */
INV.sync=function(all){const ids=all.map(s=>s.id),sig=ids.join();if(sig===INV.sig)return;INV.sig=sig;
 const has=new Set(ids);INV.hot=INV.hot.filter(id=>has.has(id));for(let i=0;i<27;i++)if(INV.bag[i]&&!has.has(INV.bag[i]))INV.bag[i]=null;
 const known=new Set([...INV.hot,...INV.bag.filter(Boolean)]);
 for(const id of ids.filter(i=>!known.has(i)).sort((a,b)=>rank(a)-rank(b))){
  if(INV.hot.length<9)INV.hot.push(id);
  else{const f=INV.bag.indexOf(null);if(f>=0)INV.bag[f]=id;if(!INV.hinted&&go){INV.hinted=1;msg("Hotbar full - press E to organise your backpack")}}}
 if(!INV.hot.length){const f=INV.bag.findIndex(Boolean);if(f>=0){INV.hot.push(INV.bag[f]);INV.bag[f]=null}}};
slots=function(e){const all=slots0(e);if(!e||e!==P)return all;INV.sync(all);
 const m=new Map(all.map(s=>[s.id,s])),out=INV.hot.map(id=>m.get(id)).filter(Boolean);return out.length?out:all.slice(0,1)};
const keepSel=fn=>{const id=INV.hot[sel];fn();const k=INV.hot.indexOf(id);sel=k>=0?k:Math.max(0,Math.min(sel,INV.hot.length-1))};
INV.move=function(f,t){if(f.a===t.a&&f.i===t.i)return false;let did=false;
 keepSel(()=>{
  if(f.a==="h"&&t.a==="h"){const n=INV.hot.length;if(f.i>=n)return;if(t.i>=n){INV.hot.push(INV.hot.splice(f.i,1)[0]);did=true}else{[INV.hot[f.i],INV.hot[t.i]]=[INV.hot[t.i],INV.hot[f.i]];did=true}}
  else if(f.a==="b"&&t.a==="b"){if(!INV.bag[f.i])return;[INV.bag[f.i],INV.bag[t.i]]=[INV.bag[t.i],INV.bag[f.i]];did=true}
  else if(f.a==="h"){ /* hotbar -> backpack */
   const it=INV.hot[f.i];if(!it)return;const other=INV.bag[t.i];
   if(other){INV.hot[f.i]=other;INV.bag[t.i]=it;did=true}
   else if(INV.hot.length>1){INV.hot.splice(f.i,1);INV.bag[t.i]=it;did=true}}
  else { /* backpack -> hotbar */
   const it=INV.bag[f.i];if(!it)return;
   if(t.i<INV.hot.length){const other=INV.hot[t.i];INV.hot[t.i]=it;INV.bag[f.i]=other;did=true}
   else if(INV.hot.length<9){INV.hot.push(it);INV.bag[f.i]=null;did=true}}});
 return did};
INV.sort=function(){const it=INV.bag.filter(Boolean).sort((a,b)=>rank(a)-rank(b));INV.bag=it.concat(new Array(27-it.length).fill(null))};
INV.reset=function(){const all=slots0(P).map(s=>s.id).sort((a,b)=>rank(a)-rank(b));keepSel(()=>{INV.hot=all.slice(0,9);INV.bag=all.slice(9).concat(new Array(27).fill(null)).slice(0,27)})};

/* ---------- styles + markup ---------- */
const st=document.createElement("style");st.textContent=`
#inv{--sz:min(46px,calc((96vw - 70px)/13),calc((88vh - 225px)/4))}
#inv .pn{width:min(780px,96vw);max-width:96vw;padding:10px 12px}
.iv-h{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px}.iv-h b{font-size:16px}.iv-bt{display:flex;gap:6px}
.iv-main{display:flex;gap:12px;align-items:flex-start}
.iv-av{flex:none;width:calc(var(--sz)*3.9);text-align:center;font-size:12px}
.iv-av canvas{position:static;top:auto;left:auto;right:auto;bottom:auto;width:100%;height:auto;aspect-ratio:2/3;display:block;border-radius:8px;border:2px solid #fff3;background:radial-gradient(ellipse at 50% 35%,#2b3b5c,#0b101c);touch-action:none}
.iv-nm{margin-top:4px;line-height:1.3}.iv-ar{display:flex;gap:3px;justify-content:center;margin-top:4px}.iv-ar i{width:calc(var(--sz)*.5);height:calc(var(--sz)*.5);border:2px solid #fff4;border-radius:4px;display:block}
.iv-gr{flex:1;min-width:0}.iv-lb{font-size:12px;opacity:.7;margin:6px 0 3px}
.iv-res{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:2px}.iv-res button{padding:3px 8px}
.iv-row{display:grid;grid-template-columns:repeat(9,var(--sz));gap:3px}
.iv-s{width:var(--sz);height:var(--sz);box-sizing:border-box;border:2px solid #fff4;background:#0008;border-radius:6px;position:relative;touch-action:none;-webkit-user-select:none;user-select:none}
.iv-s.on{border-color:var(--ac)}.iv-s.hv{outline:2px dashed var(--ac)}.iv-s.gh img{opacity:.3}
.iv-s img{display:block;width:76%;height:76%;margin:12%;image-rendering:pixelated;pointer-events:none}
.iv-s b{position:absolute;right:3px;bottom:0;font-size:11px;text-shadow:0 1px 2px #000;pointer-events:none}
.iv-s u{position:absolute;left:3px;top:0;font-size:9px;opacity:.6;text-decoration:none;pointer-events:none}
.iv-hint{font-size:11px;opacity:.6;margin-top:6px;line-height:1.35}
#iv-g{position:fixed;left:0;top:0;width:var(--sz);height:var(--sz);pointer-events:none;z-index:99;opacity:.92;display:none}#iv-g img{width:100%;height:100%;image-rendering:pixelated}
.tcm #top .lb{display:none}
@media(max-height:520px){#inv{--sz:min(46px,calc((96vw - 70px)/13),calc((98vh - 150px)/4))}.iv-hint{display:none}.iv-lb{margin:2px 0 1px;font-size:11px}#inv .pn{padding:5px 8px;max-height:98%}.iv-h{margin-bottom:3px}.iv-h b{font-size:14px}
#inv .pn button{padding:3px 10px;font-size:13px;border-radius:7px}.iv-res{margin-bottom:0;gap:4px}#inv .iv-res button{padding:1px 7px;font-size:12px}.iv-av{width:calc(var(--sz)*3.3)}.iv-nm{margin-top:2px;font-size:11px;line-height:1.2}.iv-ar{margin-top:2px}.iv-main{gap:8px}}
@media(max-width:620px) and (orientation:portrait){.iv-av{display:none}#inv{--sz:min(46px,calc((96vw - 46px)/9.6),calc((88vh - 225px)/4))}#inv .pn{padding:8px}}`;
document.head.appendChild(st);
const inv=document.createElement("div");inv.id="inv";inv.className="ov";inv.hidden=true;inv.innerHTML='<div class="p pn" id="ip"></div>';
$("shop").parentNode.appendChild(inv);const ip=$("ip");
const gh=document.createElement("div");gh.id="iv-g";inv.appendChild(gh);
$("top").insertAdjacentHTML("beforeend",'<button id="binv" aria-label="Inventory" title="Inventory (E)">🎒<span class="lb"> Inventory</span></button><button id="bview" aria-label="Camera view" title="Camera view (V)">👁<span class="lb"> View</span></button>');

/* ---------- drawing the panel ---------- */
const ARN=["Leather","Chain","Iron","Diamond"],ARC=["#a06a3c","#9aa3ad","#e6e6e6","#37d9d0"];
const H={on:0,from:null,id:null,x0:0,y0:0,moved:0,click:0,hv:null};GP.H=H;
const tierOf=id=>id==="sw"?P.sw:id==="pk"?P.pk:0;
const imgOf=id=>`<img draggable="false" alt="" src="${ico(id,tierOf(id),P.team)}">`;
function render(){if(!P||inv.hidden)return;
 const all=slots0(P),m=new Map(all.map(s=>[s.id,s]));INV.sync(all);
 const lab=s=>!s?"":s.id==="sw"?"WSID"[s.n]:s.id==="pk"?".WID"[s.n]:s.id==="bow"?s.n:s.n;
 const cell=(a,i,id)=>{const s=id&&m.get(id),g=H.on&&H.from.a===a&&H.from.i===i;
  return `<div class="iv-s${a==="h"&&i===sel?" on":""}${g?" gh":""}" data-a="${a}" data-i="${i}"${id?` title="${NM[id]||id}"`:""}>${a==="h"?`<u>${i+1}</u>`:""}${id?imgOf(id)+`<b>${lab(s)}</b>`:""}</div>`};
 const kit=KITS.find(k=>k.id===P.kit)||KITS.find(k=>k.id===selKit);
 ip.innerHTML=`<div class="iv-h"><b>Inventory</b><span class="iv-bt"><button id="isort" title="Tidy the backpack">Sort</button><button id="ireset" title="Put everything back in the default order">Reset</button><button id="ix" aria-label="Close">✕</button></span></div>
<div class="iv-main"><div class="iv-av"><canvas id="ivc" width="240" height="360"></canvas><div class="iv-nm"><b style="color:${TM[P.team].h}">${P.name||"You"}</b><br>${kit?kit.n||kit.id:""}</div><div class="iv-ar" title="Armor: ${ARN[P.ar]||"none"}">${[0,1,2,3].map(()=>`<i style="background:${P.ar>=0?ARC[Math.min(3,P.ar)]:"transparent"}"></i>`).join("")}</div></div>
<div class="iv-gr"><div class="iv-res">${Object.keys(CI).map(k=>`<button data-r="${k}" title="Click: drop 1 &middot; Shift: drop 10 &middot; Ctrl: drop all">${CI[k]} ${P.r[k]|0}</button>`).join("")}</div>
<div class="iv-lb">Backpack</div><div class="iv-row">${INV.bag.map((id,i)=>cell("b",i,id)).join("")}</div>
<div class="iv-lb">Hotbar</div><div class="iv-row">${Array.from({length:9},(_,i)=>cell("h",i,INV.hot[i])).join("")}</div>
<div class="iv-hint">Drag items between slots, or click one then click where it goes. Drag an item outside this panel to drop it; right-click drops one. Hover a backpack slot and press 1-9 to swap it into the hotbar. E or Esc closes.</div></div></div>`;
 AV.c=$("ivc");AV.g=AV.c.getContext("2d")}
GP.invRender=render;

/* ---------- drag, drop, click ---------- */
const slotEl=ev=>{const t=ev.target;return t&&t.closest?t.closest(".iv-s"):null};
const under=(x,y)=>{const e=document.elementFromPoint(x,y);return e&&e.closest?e.closest(".iv-s"):null};
const idAt=el=>el?(el.dataset.a==="h"?INV.hot[+el.dataset.i]:INV.bag[+el.dataset.i]):null;
function endHold(){H.on=0;H.from=null;gh.style.display="none";if(H.hv){H.hv.classList.remove("hv");H.hv=null}render()}
function dropToWorld(){const id=H.id;if(!id)return;
 if(!GP.DROPPABLE(id)){msg("You can't drop that");return}
 const n=GP.dropInv(P,id,P.inv[id]);if(n){msg("Dropped "+n+" "+(NM[id]||id).toLowerCase());hud()}}
function startHold(el,ev){const a=el.dataset.a,i=+el.dataset.i,id=idAt(el);if(!id)return;
 H.on=1;H.from={a,i};H.id=id;H.x0=ev.clientX;H.y0=ev.clientY;H.moved=0;H.click=0;gh.innerHTML=imgOf(id);gh.style.display="block";ghMove(ev);render()}
function ghMove(ev){gh.style.transform=`translate(${ev.clientX-gh.offsetWidth/2}px,${ev.clientY-gh.offsetHeight/2}px)`}
function place(el){const t={a:el.dataset.a,i:+el.dataset.i};if(INV.move(H.from,t)){play("ui",null,.45);hud()}endHold()}
ip.addEventListener("pointerdown",ev=>{if(ev.button!==0||ev.target.closest("button"))return;const el=slotEl(ev);
 if(H.on){ev.preventDefault();ev.stopPropagation();if(el)place(el);else endHold();return}
 if(el&&idAt(el)){ev.preventDefault();ev.stopPropagation();startHold(el,ev)}});
inv.addEventListener("pointerdown",ev=>{if(H.on&&!ev.target.closest("#ip")){ev.preventDefault();dropToWorld();endHold()}});
addEventListener("pointermove",ev=>{AV.mx=ev.clientX;AV.my=ev.clientY;AV.has=1;if(!H.on)return;ghMove(ev);
 if(!H.moved&&Math.hypot(ev.clientX-H.x0,ev.clientY-H.y0)>6)H.moved=1;
 const el=under(ev.clientX,ev.clientY);if(el!==H.hv){if(H.hv)H.hv.classList.remove("hv");H.hv=el;if(el)el.classList.add("hv")}},true);
addEventListener("pointerup",ev=>{if(!H.on)return;
 if(H.moved){const el=under(ev.clientX,ev.clientY),hit=document.elementFromPoint(ev.clientX,ev.clientY);
  if(el)place(el);
  else if(!(hit&&hit.closest&&hit.closest("#ip"))){dropToWorld();endHold()}
  else endHold()}
 else H.click=1},true);
ip.addEventListener("contextmenu",ev=>{ev.preventDefault();const el=slotEl(ev);if(!el||H.on)return;const id=idAt(el);if(id&&GP.DROPPABLE(id)){GP.dropInv(P,id,1);hud();render()}});
ip.addEventListener("click",ev=>{const b=ev.target.closest("button");if(!b)return;
 if(b.id==="isort"){INV.sort();render();play("ui",null,.45)}
 else if(b.id==="ireset"){INV.reset();render();hud();play("ui",null,.45)}
 else if(b.id==="ix")GP.invClose();
 else if(b.dataset.r){const n=ev.ctrlKey||ev.altKey?9999:ev.shiftKey?10:1;GP.dropRes(P,b.dataset.r,n);render()}});
addEventListener("keydown",ev=>{if(inv.hidden||ev.target.tagName==="INPUT")return;
 const d=/^Digit([1-9])$/.exec(ev.code);if(!d)return;const el=document.querySelector("#ip .iv-s:hover");
 if(el&&el.dataset.a==="b"&&INV.bag[+el.dataset.i]){if(INV.move({a:"b",i:+el.dataset.i},{a:"h",i:+d[1]-1})){hud();render();play("ui",null,.45)}}});

GP.invOpen=function(){if(!go||over||!P)return;$("shop").hidden=true;$("cmd").hidden=true;inv.hidden=false;try{document.exitPointerLock()}catch(x){}GP.clearInput();H.on=0;render();play("ui",null,.5)};
GP.invClose=function(){H.on=0;gh.style.display="none";inv.hidden=true;GP.clearInput()};
GP.toggleInv=function(){if(inv.hidden)GP.invOpen();else GP.invClose()};
wrap("tg",(o,id)=>{if(!inv.hidden)GP.invClose();return o(id)});
$("binv").onclick=()=>GP.toggleInv();$("bview").onclick=()=>GP.cycleView();
VIS.push(()=>{if(inv.hidden)return;const sig=INV.hot.join()+"|"+INV.bag.join()+"|"+sel+"|"+Object.values(P.r).join()+"|"+Object.values(P.inv).join();if(sig!==INV.rs&&!H.on){INV.rs=sig;render()}});

/* ---------- the avatar: a tiny 3D model drawn with 2D canvas, turning to follow the cursor ---------- */
const AV={c:null,g:null,mx:0,my:0,has:0,f:0,p:0,t:0};
GP.AV=AV;
const rotY=(v,a)=>{const c=Math.cos(a),s=Math.sin(a);return[v[0]*c+v[2]*s,v[1],-v[0]*s+v[2]*c]};
const rotX=(v,a)=>{const c=Math.cos(a),s=Math.sin(a);return[v[0],v[1]*c-v[2]*s,v[1]*s+v[2]*c]};
const tr=(v,o)=>[v[0]+o[0],v[1]+o[1],v[2]+o[2]],sb=(v,o)=>[v[0]-o[0],v[1]-o[1],v[2]-o[2]];
/* faces seen from outside (image up = +y); top/bottom follow three's BoxGeometry layout, mirrored because the model faces the viewer */
const FACES={"+x":{n:[1,0,0],c:(x,y,z)=>[[x,y,z],[x,y,-z],[x,-y,z]]},"-x":{n:[-1,0,0],c:(x,y,z)=>[[-x,y,-z],[-x,y,z],[-x,-y,-z]]},
 "+z":{n:[0,0,1],c:(x,y,z)=>[[-x,y,z],[x,y,z],[-x,-y,z]]},"-z":{n:[0,0,-1],c:(x,y,z)=>[[x,y,-z],[-x,y,-z],[x,-y,-z]]},
 "+y":{n:[0,1,0],c:(x,y,z)=>[[x,y,z],[-x,y,z],[x,y,-z]]},"-y":{n:[0,-1,0],c:(x,y,z)=>[[x,-y,-z],[-x,-y,-z],[x,-y,z]]}};
function parts(){const L=P.look||{sk:0xe0ac69,hr:0x3b2a1a,st:0,eye:0x2a60d0},bt=bodyTx(P.team,0),ht=headTx(L.sk,L.hr,L.st,0,L.eye),im=t=>t.image;
 const one=t=>({"+x":im(t),"-x":im(t),"+y":im(t),"-y":im(t),"+z":im(t),"-z":im(t)});
 /* the model faces the viewer (+z): rotate the character's own face mapping by 180 degrees */
 const head={"-x":im(ht[0]),"+x":im(ht[1]),"+y":im(ht[2]),"-y":im(ht[3]),"-z":im(ht[4]),"+z":im(ht[5])};
 const torso={"+x":im(bt.side),"-x":im(bt.side),"+y":im(bt.tb),"-y":im(bt.tb),"-z":im(bt.back),"+z":im(bt.front)};
 return{head,torso,sleeve:one(bt.sleeve),hand:one(bt.hand),leg:one(bt.leg),boot:one(bt.boot)}}
function drawAvatar(dt){const c=AV.c,g=AV.g;if(!c||!g||!P)return;AV.t+=dt;
 const r=c.getBoundingClientRect(),W_=c.width,H_=c.height;g.clearRect(0,0,W_,H_);if(!r.width)return;
 let tf=Math.sin(AV.t*.8)*.25,tp=0;
 if(AV.has){const k=r.height/5.5,cx=r.left+r.width/2,cy=r.top+r.height*.27;tf=Math.atan((AV.mx-cx)/k);tp=Math.atan((AV.my-cy)/k)}
 AV.f+=(tf-AV.f)*Math.min(1,dt*10);AV.p+=(tp-AV.p)*Math.min(1,dt*10);
 const by=AV.f*.35,hy=AV.f*.35,hp=AV.p*.4,tilt=.16,S=H_*.4,ox=W_/2,oy=H_*.93,sw=Math.sin(AV.t*1.6)*.05;
 const T_=parts(),faces=[];
 const box=(cx,cy,cz,hx,hy_,hz,tex,fn)=>{for(const k in FACES){const F=FACES[k],img=tex[k];if(!img)continue;faces.push({F,img,cx,cy,cz,hx,hy:hy_,hz,fn})}};
 /* part transforms: local -> world (y up) */
 const rootT=v=>rotY(v,by),head=v=>{const p=sb(v,[0,1.5,0]);return tr(rotY(rotX(p,hp),hy),[0,1.5,0])},
  arm=(sx)=>v=>{const p=sb(v,[sx,1.5,0]);return tr(rotX(p,sx<0?sw:-sw),[sx,1.5,0])},leg=(sx)=>v=>{const p=sb(v,[sx,.75,0]);return tr(rotX(p,sx<0?-sw:sw),[sx,.75,0])},id=v=>v;
 box(0,1.125,0,.25,.375,.125,T_.torso,id);
 box(0,1.75,0,.25,.25,.25,T_.head,head);
 for(const sx of[-.375,.375]){box(sx,1.3,0,.125,.2,.125,T_.sleeve,arm(sx));box(sx,.925,0,.125,.175,.125,T_.hand,arm(sx))}
 for(const sx of[-.125,.125]){box(sx,.375,0,.125,.375,.125,T_.leg,leg(sx));box(sx,.07,0,.135,.07,.145,T_.boot,leg(sx))}
 const out=[];
 for(const f of faces){const F=f.F,cs=F.c(f.hx,f.hy,f.hz).map(p=>{let w=f.fn([p[0]+f.cx,p[1]+f.cy,p[2]+f.cz]);w=rootT(w);w=rotX(w,tilt);return w});
  let n=f.fn([F.n[0]+f.cx,F.n[1]+f.cy,F.n[2]+f.cz]);n=sb(n,f.fn([f.cx,f.cy,f.cz]));n=rotX(rotY(n,by),tilt);
  if(n[2]<=0)continue;const m=(cs[0][2]+cs[1][2]+cs[2][2])/3;out.push({f,cs,n,z:m})}
 out.sort((a,b)=>a.z-b.z);g.imageSmoothingEnabled=false;
 const P2=p=>[ox+p[0]*S,oy-p[1]*S];
 for(const q of out){const a=P2(q.cs[0]),b=P2(q.cs[1]),c2=P2(q.cs[2]),im=q.f.img,w=im.width||8,h=im.height||8,fourth=[b[0]+c2[0]-a[0],b[1]+c2[1]-a[1]];
  g.save();g.beginPath();g.moveTo(a[0],a[1]);g.lineTo(b[0],b[1]);g.lineTo(fourth[0],fourth[1]);g.lineTo(c2[0],c2[1]);g.closePath();g.clip();
  g.setTransform((b[0]-a[0])/w,(b[1]-a[1])/w,(c2[0]-a[0])/h,(c2[1]-a[1])/h,a[0],a[1]);g.drawImage(im,0,0);g.setTransform(1,0,0,1,0,0);
  const sh=.58+.42*Math.max(0,q.n[1]*.55+q.n[2]*.65+q.n[0]*.2);g.fillStyle=`rgba(0,0,0,${(1-Math.min(1,sh)).toFixed(3)})`;g.fill();g.restore()}
 g.fillStyle="rgba(0,0,0,.28)";g.beginPath();g.ellipse(ox,oy+S*.03,S*.34,S*.07,0,0,TAU);g.fill()}
VIS.push(dt=>{if(!inv.hidden)drawAvatar(dt)});

/* ---------- third-person views ---------- */
const VW=GP.VW={m:0,k:0,D:3.7,F:3.3,names:["First person","Behind you","In front of you"]};
GP.cycleView=function(){if(!go||!P||!P.alive)return;VW.m=(VW.m+1)%3;msg("View: "+VW.names[VW.m]);play("ui",null,.5)};
const _vd=new T.Vector3(),_vo=new T.Vector3();
wrap("stepP",(o,e,dt)=>{o(e,dt);
 const want=VW.m>0&&e.alive?1:0;VW.k+=(want-VW.k)*Math.min(1,dt*9);if(Math.abs(want-VW.k)<.01)VW.k=want;
 if(VW.k>0){const cp=Math.cos(e.pitch);_vd.set(-Math.sin(e.yaw)*cp,Math.sin(e.pitch),-Math.cos(e.yaw)*cp);_vo.copy(cam.position);
  const front=VW.m===2,want_=(front?VW.F:VW.D)*VW.k;let dist=want_;
  const dir=front?_vd:_vd.clone().multiplyScalar(-1),h=ray(_vo,dir,want_+.35);if(h&&h.t!==undefined)dist=Math.max(.3,Math.min(want_,h.t-.35));
  cam.position.addScaledVector(dir,dist);
  if(front)cam.rotation.set(-e.pitch,e.yaw+Math.PI,cam.rotation.z)}
 FP.vis=FP.vis&&VW.k<.02;
 const x=$("x");if(x)x.style.visibility=VW.m===2&&VW.k>.4?"hidden":""});
VIS.push(()=>{if(P&&P.mesh){P.mesh.visible=VW.k>.12&&P.alive}});
$("bview").onclick=()=>GP.cycleView();
}
