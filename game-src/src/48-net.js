/* ===== 12. MULTIPLAYER: matchmaking queue + host-run matches =====
   One player's browser (the host, picked by the server for best performance) runs the whole match exactly like the offline game.
   Everyone else is a "client": they simulate only their own movement and send actions to the host; the host streams entities,
   block changes, projectiles, drops and events back. A tiny relay server (mp-server/) pairs people into rooms and passes messages. */
{
const MPURL="__MP_URL__";
const NET={role:"off",st:"idle",ws:null,id:0,me:0,hostId:0,mode:0,players:[],live:0,evq:[],bq:[],nid:0,seq:0,
 ghost:0,mute:0,passLog:0,local:0,fa:1/60,online:null,tq:0,pm:new Map(),di:new Map(),cancel:0,conn:null,acc:0,oacc:0,sacc:0,hacc:0,voice:null};
GP.NET=NET;
const r1=v=>Math.round(v*10)/10,r2=v=>Math.round(v*100)/100,r3=v=>Math.round(v*1000)/1000;
const SK=["hit","mine","place","bow"],DK=["iron","gold","dia","em"],PK=Object.keys(PM),TMK=UPG.map(u=>u[0]);
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const idx=e=>e?E.indexOf(e):-1;
const entOf=pid=>E.find(e=>e.pid===pid);
const send=o=>{const w=NET.ws;if(w&&w.readyState===1){try{w.send(JSON.stringify(o))}catch(x){}}};
const to=(who,d)=>send({t:"to",to:who,d});
NET.to=to;NET.entOf=entOf;
const myName=()=>($("nm").value||"").replace(/[^\w .-]/g,"").trim().slice(0,16)||"Player";
const perfScore=()=>Math.round(Math.min(60,1/Math.max(NET.fa,1/60))*(navigator.hardwareConcurrency||2)*(TC?.5:1));
const mpUrl=()=>{let u="";try{u=new URLSearchParams(location.search).get("server")||""}catch(x){}
 if(!u){try{u=localStorage.bwServer||""}catch(x){}}
 if(!u&&MPURL.indexOf("__MP")!==0)u=MPURL;return u};
const httpBase=u=>u.replace(/^ws/,"http").replace(/\/ws\/?$/,"").replace(/\/$/,"");
const MODES=[["Solo",1],["Doubles",2],["Trios",3],["Squads",4]];

/* ---------- log hook: the host broadcasts every line; clients mute lines they replay locally ---------- */
window.__logHook=h=>{
 if(NET.local)return false;
 if(NET.role==="host"){if(NET.live)NET.evq.push({k:"log",h});return false}
 if(NET.role==="client"){if(NET.passLog)return false;return performance.now()<NET.mute}
 return false};
const localLog=h=>{NET.local=1;try{log(h)}finally{NET.local=0}};
NET.localLog=localLog;

/* ---------- menu: Play online ---------- */
const css=document.createElement("style");
css.textContent=`#mp{margin:10px 0 6px;padding:10px;border:1px solid #ffb02055;border-radius:10px;background:#ffb02012}
#mp>b{display:block;font-size:15px}#mp small.d{display:block;opacity:.8;margin:2px 0 4px}
#mp .g button{padding:9px 6px;line-height:1.15}#mp .g button small{display:block;font-size:11px;opacity:.75;margin-top:2px}
#mp #mps{display:block;min-height:15px;opacity:.8}
#mq .pn{text-align:center}#mq h2{margin:0 0 6px;color:var(--ac)}#mq #mqn{font-size:34px;font-weight:700;margin:6px 0}
#mq #mqs{min-height:20px}#mq small{display:block;opacity:.75;margin:6px 0 10px}#mq button{position:static;width:auto;height:auto;border-radius:8px;font-size:15px;opacity:1;padding:9px 18px}
#mq .row{display:flex;gap:8px;justify-content:center;flex-wrap:wrap}
#mq #mqp{font-size:12px;margin:2px 0 8px}#mq #mqv.on{outline:2px solid #6fe38a;background:#6fe38a22}`;
document.head.appendChild(css);
const menuP=$("menu").firstElementChild;
const mp=document.createElement("div");mp.id="mp";
mp.innerHTML=`<b>Play online</b><small class="d">Pick a mode and you'll be matched with whoever else is in that queue. Bots fill any empty spots.</small><div class="g" id="mpg">${MODES.map(([n,m])=>`<button data-mp="${m}">${n}<small data-c="${m}">up to ${4*m} players</small></button>`).join("")}</div><small id="mps"></small>`;
const offG=menuP.querySelector(".g:not(#kits):not(#mpg)"),nameIn=$("nm");
{const lb=document.createElement("b");lb.textContent="Play offline vs bots";lb.style.display="block";lb.style.marginTop="8px";
 if(nameIn)nameIn.after(mp);else menuP.appendChild(mp);
 if(offG)offG.before(lb);
 const tw=document.createTreeWalker(menuP,NodeFilter.SHOW_TEXT);let nd;
 while((nd=tw.nextNode()))if(nd.nodeValue.indexOf("Offline and solo, with smart bots")>=0){nd.nodeValue=nd.nodeValue.replace("Offline and solo, with smart bots as teammates and enemies.","Play online with other players, or offline with smart bots as teammates and enemies.");break}}
const mq=document.createElement("div");mq.id="mq";mq.className="ov";mq.hidden=true;
mq.innerHTML=`<div class="p pn"><h2 id="mqt">Finding players</h2><div id="mqs"></div><div id="mqn"></div><small id="mqh"></small><small id="mqp"></small><div class="row"><button id="mqv" hidden>Vote to start now</button><button id="mqx">Cancel</button><button id="mqr" hidden>Try again</button></div></div>`;
$("menu").after(mq);
const mqt=$("mqt"),mqs=$("mqs"),mqn=$("mqn"),mqh=$("mqh"),mqx=$("mqx"),mqr=$("mqr"),mqv=$("mqv"),mqp=$("mqp");
mqv.onclick=()=>{if(NET.st==="queued")send({t:"vote",on:!NET.voted})};
const mqShow=(t,s,n,h)=>{mq.hidden=false;mqt.textContent=t;mqs.textContent=s||"";mqn.textContent=n==null?"":n;mqh.textContent=h||""};
const setCounts=on=>{NET.online=on;if(!on)return;const q=on.q||{};
 menuP.querySelectorAll("#mpg small[data-c]").forEach(s=>{const m=+s.dataset.c,n=q[m]|0;s.textContent=n?n+" waiting":"up to "+4*m+" players"});
 const st=$("mps");if(st)st.textContent=on.players>1?on.players+" players online":on.players==1?"1 player online":""};

/* ---------- connection ---------- */
async function wake(base){const t0=Date.now();
 for(;;){if(NET.cancel)throw new Error("cancelled");
  try{const c=new AbortController(),tm=setTimeout(()=>c.abort(),7000);const r=await fetch(base+"/health",{signal:c.signal,cache:"no-store"});clearTimeout(tm);if(r.ok)return await r.json()}catch(x){}
  if(Date.now()-t0>110000)throw new Error("The server did not wake up. Try again in a minute.");await sleep(1500)}}
function mpConnect(){
 if(NET.ws&&NET.ws.readyState===1&&NET.id)return Promise.resolve();
 if(NET.conn)return NET.conn;
 NET.conn=(async()=>{const url=mpUrl();if(!url)throw new Error("Online play isn't set up in this build.");
  const slow=setTimeout(()=>{mqh.textContent="Waking the server. The first connection can take up to a minute."},3500);
  try{setCounts((await wake(httpBase(url))))}finally{clearTimeout(slow)}
  await new Promise((res,rej)=>{let done=0;const ws=new WebSocket(url);NET.ws=ws;
   const tm=setTimeout(()=>{if(!done){done=1;try{ws.close()}catch(x){}rej(new Error("The server didn't answer."))}},15000);
   ws.onopen=()=>send({t:"hi",name:myName(),perf:perfScore(),kit:selKit,v:1});
   ws.onmessage=ev=>{let m;try{m=JSON.parse(ev.data)}catch(x){return}if(m.t==="hello"&&!done){done=1;clearTimeout(tm);NET.id=m.id;res()}onMsg(m)};
   ws.onerror=()=>{if(!done){done=1;clearTimeout(tm);rej(new Error("Couldn't reach the server."))}};
   ws.onclose=()=>{clearTimeout(tm);NET.id=0;if(!done){done=1;rej(new Error("The connection closed."))}onClose()}})})().finally(()=>{NET.conn=null});
 return NET.conn}
function onClose(){
 if(NET.st==="playing"&&NET.role!=="off"){banner("DISCONNECTED","#ff5050",30,NET.role==="host"?"Others can't reach you":"Connection to the match was lost");NET.live=NET.role==="host"?NET.live:0;if(NET.role==="client")mqEnd("Connection lost","The connection to the server was lost.")}
 else if(NET.st==="queued"||NET.st==="connecting")mqErr("The connection closed.")}
function mqErr(t){NET.st="idle";mqv.hidden=true;mqp.textContent="";mqShow("Couldn't join",t,"","");mqx.textContent="Close";mqr.hidden=false}
function mqEnd(t,s){NET.live=0;mqShow(t,s,"","");mqx.textContent="Back to menu";mqr.hidden=true;mqx.onclick=()=>location.reload()}

async function startQueue(mode){
 if(NET.st!=="idle")return;NET.cancel=0;NET.mode=mode;NET.st="connecting";mqx.textContent="Cancel";mqx.onclick=cancelQueue;mqr.hidden=true;mqv.hidden=true;mqp.textContent="";NET.voted=0;NET.qplayers=[];
 mqShow("Connecting",MODES[mode-1][0]+" queue","","");
 try{await mpConnect()}catch(e){if(NET.cancel)return;mqErr(e.message||"Connection failed");return}
 if(NET.cancel)return;
 NET.st="queued";mqShow("Finding players",MODES[mode-1][0]+" queue","…","");
 send({t:"q",mode,name:myName(),kit:selKit,perf:perfScore()})}
function cancelQueue(){NET.cancel=1;if(NET.st==="queued")send({t:"uq"});NET.st="idle";mq.hidden=true;mqv.hidden=true;NET.voted=0;NET.qplayers=[]}
mqx.onclick=cancelQueue;
mqr.onclick=()=>{mq.hidden=true;NET.st="idle";startQueue(NET.mode)};
mp.addEventListener("click",e=>{const b=e.target.closest("[data-mp]");if(b)startQueue(+b.dataset.mp)});
addEventListener("keydown",e=>{if(e.code==="Escape"&&!mq.hidden&&mqx.onclick===cancelQueue){if(NET.voice&&NET.voice.isOpen()){NET.voice.close();e.preventDefault();e.stopImmediatePropagation();return}e.preventDefault();e.stopImmediatePropagation();cancelQueue()}},true);

/* keep the menu counts fresh (this also wakes a sleeping server before anyone presses a button) */
{let busy=0;const poll=async()=>{if(busy||go||NET.st==="playing"||document.hidden)return;const u=mpUrl();if(!u)return;busy=1;
  try{const c=new AbortController(),tm=setTimeout(()=>c.abort(),8000);const r=await fetch(httpBase(u)+"/health",{signal:c.signal,cache:"no-store"});clearTimeout(tm);if(r.ok)setCounts(await r.json())}catch(x){}finally{busy=0}};
 if(!mpUrl()){mp.querySelectorAll("button").forEach(b=>b.disabled=true);$("mps").textContent="Online play isn't set up in this build."}
 else{poll();setInterval(poll,12000)}}
VIS.push(dt=>{if(dt>0)NET.fa+=(dt-NET.fa)*.04});

/* ---------- server messages ---------- */
function onMsg(m){
 switch(m.t){
  case "on":setCounts(m.d||m);break;
  case "hello":NET.me=m.id;setCounts(m.online);break;
  case "qs":if(NET.st==="queued"){
    NET.qplayers=Array.isArray(m.players)?m.players:[];NET.voted=m.voted?1:0;
    const names=NET.qplayers.map(p=>p.id===NET.me?"you":p.name);mqp.textContent=names.length>1?"In this queue: "+names.slice(0,8).join(", ")+(names.length>8?" and "+(names.length-8)+" more":""):"";
    if(m.need!=null&&m.n>=m.min){mqv.hidden=false;mqv.classList.toggle("on",!!NET.voted);mqv.textContent=(NET.voted?"Voted to start":"Vote to start now")+" ("+m.votes+"/"+m.need+")";mqv.title="The match starts as soon as more than half of the players in the queue vote"}else mqv.hidden=true
    const w=m.n<m.min?"Waiting for another player":m.startIn==null?"":"Match starts in "+m.startIn+"s (or when full)";
    mqShow("Finding players",MODES[m.mode-1][0]+" queue · "+m.n+" of "+m.cap,m.startIn!=null&&m.n>=m.min?m.startIn:"…",w+(m.n<m.min?". Bots will fill the empty spots.":". Bots will fill the empty spots."))}break;
  case "qx":break;
  case "match":onMatch(m);break;
  case "m":onGame(m.from,m.d);break;
  case "gone":onGone(m.id);break;
  case "end":if(NET.role==="client"&&NET.st==="playing")mqEnd("Match ended","The host left the match.");else if(NET.st==="starting")mqEnd("Match cancelled","The host left before the match began.");break;
 }}
function onMatch(m){
 NET.st="starting";NET.mode=m.mode;NET.me=m.you;NET.hostId=m.host;NET.players=m.players;
 mqShow("Match found","Loading "+MODES[m.mode-1][0]+" match…","","");mqx.hidden=true;mqv.hidden=true;mqp.textContent="";
 if(m.you===m.host){NET.role="host";setTimeout(hostStart,200)}
 else{NET.role="client";NET.startTimer=setTimeout(()=>{if(NET.st==="starting")mqEnd("Couldn't start","The host didn't send the match. Try again.")},25000)}}
function onGone(id){if(NET.voice)NET.voice.gone(id);const e=entOf(id);if(!e)return;
 if(NET.role==="host"&&e.remote){e.remote=0;e.net=null;log(`<b style="color:${TM[e.team].h}">${e.name}</b> left. A bot took over.`)}}

/* ---------- starting a match ---------- */
window.assignKits=function(){for(const e of E){e.kit=e.isP?selKit:(e.remote&&KITS.some(k=>k.id==e.kitSel))?e.kitSel:pick(KITS).id;e.ab=4;if(e.kit=="arch"){e.bow=1;e.inv.arrow+=12}if(e.kit=="build")e.inv.wool+=48}};
function enterMatch(){
 NET.st="playing";mq.hidden=true;$("menu").hidden=1;$("hud").hidden=0;if(TC)$("tc").style.display="block";go=1;NET.live=1;hud();
 localLog("Online match started. Good luck!");msg(`You are team ${TM[P.team].n}. Guard your bed.`)}
const TREE=new Set(["log","leaf","lucky"]);
function worldList(){const a=[];for(const b of W.values())if(b.t&&TREE.has(b.t))a.push(b.x,b.y,b.z,b.t==="log"?0:b.t==="leaf"?1:2);return a}
function applyWorld(a){const T3=["log","leaf","lucky"],want=new Map(),keep=[];
 for(let i=0;i<a.length;i+=4){want.set(K(a[i],a[i+1],a[i+2]),a[i+3])}
 for(const b of W.values())if(b.t&&TREE.has(b.t)){const w=want.get(K(b.x,b.y,b.z));if(w===undefined||T3[w]!==b.t)keep.push(b)}
 for(const b of keep)delB(b.x,b.y,b.z);
 for(let i=0;i<a.length;i+=4){const k=K(a[i],a[i+1],a[i+2]);if(!W.has(k))setB(a[i],a[i+1],a[i+2],T3[a[i+3]],0)}}
function hostStart(){
 if(go)return;const m=NET.mode,pl=NET.players,used={};
 pl.forEach(p=>{let n=p.name,i=2;while(used[n.toLowerCase()])n=p.name.slice(0,14)+i++;used[n.toLowerCase()]=1;p.name=n});
 TM.forEach((t,i)=>{for(let j=0;j<m;j++){const h=pl.find(p=>p.team===i&&p.slot===j);
  if(!h){mkE(nmk(),i,0);continue}
  if(h.id===NET.me){P=mkE(h.name,i,1);P.pid=h.id}else{const e=mkE(h.name,i,0);e.remote=1;e.pid=h.id;e.kitSel=h.kit;e.tq=0}}});
 assignKits();enterMatch();
 to("all",{k:"init",m,roster:E.map(e=>({n:e.name,t:e.team,kit:e.kit,pid:e.pid||0})),w:worldList()})}
function clientStart(d){
 if(go)return;clearTimeout(NET.startTimer);const m=d.m;NET.mode=m;
 TM.forEach((t,i)=>{for(let j=0;j<m;j++){const r=d.roster[i*m+j],me=r.pid===NET.me,e=mkE(r.n,i,me?1:0);e.pid=r.pid;e.kit=r.kit;e.ab=4;if(me)P=e;else e.puppet=1}});
 applyWorld(d.w);NET.tq=0;enterMatch()}

/* ---------- ghost mode: lets original code run for visuals/feedback without touching the shared world ---------- */
const gh=n=>wrap(n,(o,...a)=>NET.ghost?undefined:o(...a));
gh("hurt");gh("kill");gh("killBed");gh("luckyBreak");
wrap("proj",(o,...a)=>{if(!NET.ghost)return o(...a);const n0=PR.length;o(...a);while(PR.length>n0){const q=PR.pop();sc.remove(q.m)}});

/* ---------- host: record world changes and events ---------- */
const ev=o=>{if(NET.role==="host"&&NET.live)NET.evq.push(o)};
wrap("setB",(o,x,y,z,t,pl)=>{if(NET.ghost)return;const r=o(x,y,z,t,pl);if(NET.role==="host"&&NET.live)NET.bq.push([x,y,z,t,pl?1:0]);return r});
wrap("delB",(o,x,y,z)=>{if(NET.ghost)return;const had=W.has(K(x,y,z));const r=o(x,y,z);if(had&&NET.role==="host"&&NET.live)NET.bq.push([x,y,z]);return r});
const remotes=()=>E.filter(e=>e.remote);
const vsig=e=>e.v.x+"|"+e.v.y+"|"+e.v.z;
function kbSend(e){ev({k:"kb",to:e.pid,vx:r2(e.v.x),vy:r2(e.v.y),vz:r2(e.v.z),kb:r2(e.kb||.2)})}
wrap("hurt",(o,t,d,a,kx,kz,ks)=>{
 if(NET.role!=="host"||!NET.live)return o(t,d,a,kx,kz,ks);
 const hp0=t.hp,s0=t.remote?vsig(t):"";const r=o(t,d,a,kx,kz,ks);
 if(hp0-t.hp>.01&&!t.npc)ev({k:"hurt",t:idx(t),d:r2(hp0-t.hp),a:idx(a),x:r2(kx||0),z:r2(kz||0),s:ks||0});
 if(t.remote&&vsig(t)!==s0)kbSend(t);return r});
wrap("boom",(o,x,y,z,r,by)=>{
 if(NET.role!=="host"||!NET.live)return o(x,y,z,r,by);
 const rs=remotes(),s0=rs.map(vsig);o(x,y,z,r,by);ev({k:"boom",x:r2(x),y:r2(y),z:r2(z),r,by:idx(by)});
 rs.forEach((e,i)=>{if(vsig(e)!==s0[i])kbSend(e)})});
wrap("kill",(o,t,a)=>{const was=t.alive;o(t,a);if(NET.role==="host"&&NET.live&&was&&!t.alive&&!t.npc)ev({k:"kill",t:idx(t),a:idx(a)})});
wrap("killBed",(o,i,by)=>{const was=TM[i].ba;o(i,by);if(NET.role==="host"&&NET.live&&was&&!TM[i].ba)ev({k:"bed",i,by:idx(by)})});
wrap("finish",(o,w)=>{const was=over;o(w);if(NET.role==="host"&&NET.live&&!was&&over){ev({k:"end",w:TM.indexOf(w)});flushSnap()}});
wrap("attack",(o,a,t)=>{const ok=a.cd<=0&&t.alive&&!(t.prot>0)&&a.team!==t.team;o(a,t);if(ok&&NET.role==="host"&&NET.live)ev({k:"atk",a:idx(a),t:idx(t)})});
wrap("healCircle",(o,e)=>{const r=o(e);ev({k:"circ",i:idx(e)});return r});

/* ---------- host: remote players are driven by what their own browser reports ---------- */
wrap("think2",(o,e,dt)=>{if(e.remote)return remoteTick(e,dt);return o(e,dt)});
function remoteTick(e,dt){
 const n=e.net;
 if(e._lp&&Math.hypot(e.p.x-e._lp.x,e.p.y-e._lp.y,e.p.z-e._lp.z)>1.2){ /* teleported by spawn, pearl ... : tell the owner and ignore stale reports */
  e.tq=(e.tq|0)+1;e.net=null;ev({k:"tp",to:e.pid,x:r2(e.p.x),y:r2(e.p.y),z:r2(e.p.z),tq:e.tq})}
 else if(n){
  const dx=n.x-e.p.x,dy=n.y-e.p.y,dz=n.z-e.p.z,d=Math.hypot(dx,dy,dz),k=d>6?1:1-Math.exp(-dt*18);
  e.p.x+=dx*k;e.p.y+=dy*k;e.p.z+=dz*k;
  if(!(e.kb>0))e.v.set(n.vx,n.vy,n.vz);
  e.yaw=n.yaw;e.pitch=n.pitch;e.sn=!!(n.f&8);e.run=!!(n.f&16);e.gr=(n.f&4)?1:0;e.bw=n.bw;
  if(n.sa>e.sa+.3){e.sa=n.sa;e.sk=SK[n.sk]||"hit"}}
 if(e.kb>0)e.kb-=dt;
 (e._lp||(e._lp=new T.Vector3())).copy(e.p)}
function onSt(pid,m){const e=entOf(pid);if(!e||!e.remote)return;if((m.tq|0)<(e.tq|0))return;e.net=m}

/* actions from remote players, executed with the real game functions */
function onAct(pid,a){const e=entOf(pid);if(!e||!e.remote||!e.alive)return;const now=performance.now();
 switch(a.a){
  case "atk":{const t=E[a.t];if(!t||!t.alive||t===e)return;if(Math.hypot(t.p.x-e.p.x,t.p.y-e.p.y,t.p.z-e.p.z)>6.2)return;if(now-(e._la||0)<300)return;e._la=now;e.cd=0;attack(e,t);break}
  case "mine":{if(now-(e._lm||0)<60)return;e._lm=now;let b;
   if(a.bed!=null){const c=TM[a.bed]&&TM[a.bed].bed&&TM[a.bed].bed[0];b=c&&W.get(K(c[0],c[1],c[2]))}else b=W.get(K(a.x|0,a.y|0,a.z|0));
   if(!b)return;e.mk=0;e.mp=0;mine(e,b,60);break}
  case "use":{const id=String(a.id);if(!(id==="bow"||id==="sw"||id==="pk"||typeof e.inv[id]==="number"))return;
   const ey=e.p.y+1.62,o=new T.Vector3(+a.o[0],+a.o[1],+a.o[2]),d=new T.Vector3(+a.d[0],+a.d[1],+a.d[2]);
   if(![o.x,o.y,o.z,d.x,d.y,d.z].every(Number.isFinite))return;if(Math.hypot(o.x-e.p.x,o.y-ey,o.z-e.p.z)>4)o.set(e.p.x,ey,e.p.z);
   let hb=null;if(a.hb)hb={b:W.get(K(a.hb.x|0,a.hb.y|0,a.hb.z|0))||null,x:a.hb.x|0,y:a.hb.y|0,z:a.hb.z|0,n:[a.hb.n[0]|0,a.hb.n[1]|0,a.hb.n[2]|0]};
   e.uc=0;use(e,id,o,d,hb);break}
  case "buy":{const s=SH[a.id];if(s)buy(e,s);break}
  case "up":buyUp(e,String(a.u));break;
  case "ab":ability(e);break;
  case "drop":if(a.c==="r")GP.dropRes(e,String(a.id),a.n|0);else GP.dropInv(e,String(a.id),a.n|0);break}
 e._ot=0}

/* what a player is told about themselves (inventory, health, ...) */
function ownOf(e){const inv={};for(const k in e.inv)if(e.inv[k])inv[k]=e.inv[k];
 return {k:"own",hp:r1(e.hp),al:e.alive?1:0,out:e.out?1:0,rs:r1(e.rs||0),ar:e.ar|0,sw:e.sw|0,pk:e.pk|0,bow:e.bow?1:0,kills:e.kills|0,beds:e.beds|0,kit:e.kit,ab:r1(e.ab||0),pr:r1(e.prot||0),sp:r1(e.spd||0),rg:r1(e.rage||0),sl:r1(e.slow||0),inv,r:[e.r.iron|0,e.r.gold|0,e.r.dia|0,e.r.em|0]}}
function snapEnt(e){return [r2(e.p.x),r2(e.p.y),r2(e.p.z),r3(e.yaw),r3(e.pitch),r1(e.hp),(e.alive?1:0)|(e.out?2:0)|(e.gr?4:0)|(e.sn?8:0)|(e.run?16:0),e.ar|0,e.sw|0,e.pk|0,e.bow?1:0,r2(e.sa||0),Math.max(0,SK.indexOf(e.sk||"hit")),r2(e.bw||0),r1(e.v.x),r1(e.v.y),r1(e.v.z)]}
function flushSnap(){
 const pr=[];for(const q of PR){if(!q.nid)q.nid=++NET.nid;pr.push([q.nid,PK.indexOf(q.k),r2(q.p.x),r2(q.p.y),r2(q.p.z),r1(q.v.x),r1(q.v.y),r1(q.v.z),idx(q.o),r1(q.l)])}
 const dr=DR.map(d=>[DK.indexOf(d.k),r2(d.x),r2(d.z)]),di=[];
 for(const d of GP.DI){if(!d.nid)d.nid=++NET.nid;di.push([d.nid,d.kind==="res"?0:1,d.id,d.n|0,d.tm|0,r2(d.x),r2(d.y),r2(d.z),d.rest?1:0])}
 const s={k:"s",n:++NET.seq,t:r1(time),e:E.map(snapEnt),tm:TM.map(t=>[t.ba?1:0,...TMK.map(k=>t[k]|0)]),pr,dr,di};
 if(NET.bq.length)s.b=NET.bq.splice(0);if(NET.evq.length)s.ev=NET.evq.splice(0);
 to("all",s)}
function hostPost(dt){
 NET.hacc+=dt;if(NET.hacc>=1/15){NET.hacc=0;flushSnap()}
 NET.oacc+=dt;if(NET.oacc>=.2){NET.oacc=0;for(const e of E)if(e.remote){const o=ownOf(e),j=JSON.stringify(o);e._ot=(e._ot||0)+.2;if(j!==e._oj||e._ot>1){e._oj=j;e._ot=0;to(e.pid,o)}}}}

/* ---------- messages between players ---------- */
function onGame(from,d){
 if(!d||typeof d!=="object")return;
 if(d.k==="rtc"){if(NET.voice)NET.voice.signal(from,d);return}
 if(NET.role==="host"){
  if(d.k==="st")onSt(from,d);else if(d.k==="act")onAct(from,d);}
 else if(NET.role==="client"&&from===NET.hostId){
  if(d.k==="init")clientStart(d);
  else if(!NET.live)return;
  else if(d.k==="s")applySnap(d);
  else if(d.k==="own")applyOwn(d);}}

/* ---------- client: apply what the host says ---------- */
const DUMMY=i=>({team:i,name:"",kills:0,beds:0,isP:0});
function replayKill(e,a){NET.mute=performance.now()+1300;try{kill(e,a||null)}catch(x){}}
function applyOwn(o){if(!P)return;
 P.hp=o.hp;P.ar=o.ar;P.sw=o.sw;P.pk=o.pk;P.bow=o.bow;P.kills=o.kills;P.beds=o.beds;P.kit=o.kit;P.ab=o.ab;P.prot=o.pr;P.spd=o.sp;P.rage=o.rg;P.slow=o.sl;P.rs=o.rs;P.out=o.out;
 for(const k in P.inv)P.inv[k]=0;for(const k in o.inv)P.inv[k]=o.inv[k];
 P.r.iron=o.r[0];P.r.gold=o.r[1];P.r.dia=o.r[2];P.r.em=o.r[3];
 if(P.alive&&!o.al)replayKill(P,null);
 else if(!P.alive&&o.al){NET.mute=performance.now()+300;spawn(P);NET.tq=NET.tq}}
function applySnap(s){
 if(Math.abs(time-s.t)>1.5)time=s.t;else time+=(s.t-time)*.25;
 const now=performance.now();
 for(let i=0;i<E.length;i++){const a=s.e[i],e=E[i];if(!a||!e||e===P)continue;
  const al=a[6]&1;
  if(e.alive&&!al)replayKill(e,null);else if(!e.alive&&al&&!(a[6]&2)){NET.mute=now+300;spawn(e)}
  e.out=(a[6]>>1)&1;e.hp=a[5];e.ar=a[7];e.sw=a[8];e.pk=a[9];e.bow=a[10];e.gr=(a[6]>>2)&1;e.sn=!!(a[6]&8);e.run=!!(a[6]&16);
  if(a[11]>(e.sa||0)+.3){e.sa=a[11];e.sk=SK[a[12]]||"hit"}
  e.bw=a[13];e.v.set(a[14],a[15],a[16]);
  if(!e.tg||!e.alive||Math.hypot(a[0]-e.p.x,a[1]-e.p.y,a[2]-e.p.z)>9){e.p.set(a[0],a[1],a[2]);e.yaw=a[3];e.pitch=a[4]}
  e.tg=a}
 /* teams: beds + upgrades */
 for(let i=0;i<TM.length;i++){const t=TM[i],a=s.tm[i];if(!a)continue;if(!a[0]&&t.ba){NET.mute=now+1300;try{killBed(i,DUMMY(i))}catch(x){}}
  TMK.forEach((k,j)=>{t[k]=a[j+1]})}
 /* projectiles */
 const seen=new Set();
 for(const a of s.pr){seen.add(a[0]);let q=NET.pm.get(a[0]);const k=PK[a[1]];
  if(!q){const o=E[a[8]]||E[0],n0=PR.length;proj(o,k,new T.Vector3(a[2],a[3],a[4]),new T.Vector3(a[5],a[6],a[7]),1);q=PR.length>n0?PR[PR.length-1]:null;if(!q)continue;q.nid=a[0];NET.pm.set(a[0],q)}
  q.tp=a;q.l=a[9];if(q.k==="tnt")q.v.set(0,0,0);else{q.p.set(a[2],a[3],a[4]);q.v.set(a[5],a[6],a[7])}}
 for(const [id,q] of NET.pm)if(!seen.has(id)){NET.pm.delete(id);const i=PR.indexOf(q);if(i>=0)PR.splice(i,1);sc.remove(q.m)}
 /* generator drops */
 while(DR.length>s.dr.length){const d=DR.pop();sc.remove(d.m)}
 s.dr.forEach((a,i)=>{const k=DK[a[0]];let d=DR[i];
  if(!d||d.k!==k){if(d)sc.remove(d.m);const m=new T.Mesh(dm,dmat[k]);m.castShadow=true;m.position.set(a[1],10.6,a[2]);sc.add(m);d=DR[i]={k,x:a[1],z:a[2],m,o:R()*6}}
  d.x=a[1];d.z=a[2]});
 /* dropped items */
 const ds=new Set();
 for(const a of s.di){ds.add(a[0]);let d=NET.di.get(a[0]);
  if(!d){d=GP.spawnDrop({kind:a[1]?"item":"res",id:a[2],n:a[3],tm:a[4],x:a[5],y:a[6],z:a[7]});d.nid=a[0];NET.di.set(a[0],d)}
  d.x=a[5];d.y=a[6];d.z=a[7];d.rest=a[8]}
 for(const [id,d] of NET.di)if(!ds.has(id)){NET.di.delete(id);const i=GP.DI.indexOf(d);if(i>=0)GP.DI.splice(i,1);sc.remove(d.m)}
 /* world edits */
 if(s.b){let dels=0;for(const b of s.b){const k=K(b[0],b[1],b[2]),o=W.get(k);
   if(b.length===3){if(o){if(!o.bed&&o.t&&dels++<24)fx(b[0]+.5,b[1]+.5,b[2]+.5,o.t);delB(b[0],b[1],b[2])}}
   else{if(o&&o.t===b[3])continue;if(o)delB(b[0],b[1],b[2]);setB(b[0],b[1],b[2],b[3],b[4])}}}
 if(s.ev)for(const e of s.ev)onEvent(e)}
function onEvent(v){
 if(v.to!=null&&v.to!==NET.me)return;
 switch(v.k){
  case "log":NET.passLog=1;try{log(v.h)}finally{NET.passLog=0}break;
  case "tp":if(P){P.p.set(v.x,v.y,v.z);P.v.set(0,0,0);NET.tq=v.tq}break;
  case "kb":if(P&&P.alive){P.v.set(v.vx,v.vy,v.vz);P.kb=v.kb;P.gr=0}break;
  case "hurt":{const t=E[v.t];if(!t)break;t.hit=.45;t.fl=.18;if(t.ms)t.ms.forEach(m=>m.emissive.setHex(0x992222));
   if(t===P){const h=$("hurt");h.style.opacity=.9;setTimeout(()=>h.style.opacity=0,70)}
   try{onDamage(t,v.d,E[v.a]||null,v.x,v.z,v.s)}catch(x){}break}
  case "atk":{const a=E[v.a],t=E[v.t];if(!a||!t||a===P)break;a.sa=1;a.sk="hit";try{slash(a,t,SWC[a.sw|0]);play("swing",a.p,.9)}catch(x){}break}
  case "kill":{const t=E[v.t];if(t&&t.alive)replayKill(t,E[v.a]);break}
  case "bed":{if(TM[v.i].ba){NET.mute=performance.now()+1300;try{killBed(v.i,E[v.by]||DUMMY(v.i))}catch(x){}}break}
  case "boom":{const sv=E.map(e=>[e.v.x,e.v.y,e.v.z,e.kb,e.gr]);NET.ghost=1;try{boom(v.x,v.y,v.z,v.r,E[v.by]||null)}catch(x){}finally{NET.ghost=0}
   E.forEach((e,i)=>{const s=sv[i];e.v.set(s[0],s[1],s[2]);e.kb=s[3];e.gr=s[4]});break}
  case "circ":{const e=E[v.i];if(e&&window.healCircle)NET.circ=window.healCircle(e);break}
  case "end":{const w=TM[v.w];if(w&&!over){NET.mute=performance.now()+800;finish(w)}break}
 }}

/* ---------- client: one frame ---------- */
function clientStep(dt){
 time+=dt;
 if(!NET.live||!P)return;
 const k=1-Math.exp(-dt*14);
 for(const e of E){if(e===P||!e.alive||!e.tg)continue;const a=e.tg;
  e.p.x+=(a[0]-e.p.x)*k;e.p.y+=(a[1]-e.p.y)*k;e.p.z+=(a[2]-e.p.z)*k;e.yaw+=wr(a[3]-e.yaw)*k;e.pitch+=(a[4]-e.pitch)*k;
  e.cd-=dt;e.hit-=dt;e.prot-=dt;e.fl-=dt;anim(e,dt)}
 /* my own body: the real player code, with the original timers */
 P.cd-=dt;P.prot-=dt;P.uc-=dt;P.spd-=dt;P.bt-=dt;P.hit-=dt;P.ab-=dt;P.rage-=dt;P.slow-=dt;
 if(P.alive){stepP(P,dt);anim(P,dt);if(P.p.y<-30)P.p.y=-30}
 else{if(!P.out){P.rs-=dt;$("msg").textContent="Respawning in "+Math.ceil(Math.max(P.rs,0))}}
 /* projectiles, drops */
 for(const q of PR){if(q.tp&&q.k==="tnt"){q.p.x+=(q.tp[2]-q.p.x)*k;q.p.y+=(q.tp[3]-q.p.y)*k;q.p.z+=(q.tp[4]-q.p.z)*k;q.l-=dt;q.m.material.color.setHex(Math.floor(Math.max(0,q.l)*6)%2?0xffffff:0xdd3333)}
  else{q.v.y-=({arrow:14,pearl:24,egg:5})[q.k]*dt||0;q.p.addScaledVector(q.v,dt)}
  q.m.position.copy(q.p);if(q.k==="arrow"||q.k==="fire")q.m.lookAt(q.p.x+q.v.x,q.p.y+q.v.y,q.p.z+q.v.z)}
 for(const d of DR){d.m.rotation.y+=dt*2;d.m.position.y=10.55+Math.sin(time*3+d.o)*.07}
 for(const d of GP.DI){d.age=(d.age||0)+dt;const bob=d.rest?Math.sin(time*2.6+d.o)*.05+.07:0;d.m.position.set(d.x,d.y+bob,d.z);d.m.rotation.y+=dt*1.8}
 if(GP.circleTick)GP.circleTick(dt);
 /* tell the host where I am */
 NET.sacc+=dt;if(NET.sacc>=.05){NET.sacc=0;
  to(NET.hostId,{k:"st",x:r2(P.p.x),y:r2(P.p.y),z:r2(P.p.z),vx:r1(P.v.x),vy:r1(P.v.y),vz:r1(P.v.z),yaw:r3(P.yaw),pitch:r3(P.pitch),f:(P.alive?1:0)|(P.gr?4:0)|(P.sn?8:0)|(P.run?16:0),sa:r2(P.sa||0),sk:Math.max(0,SK.indexOf(P.sk||"hit")),bw:r2(P.bw||0),tq:NET.tq})}
 NET.hacc+=dt;if(NET.hacc>=.25){NET.hacc=0;hud()}}

/* ---------- client: my actions go to the host (original code still runs locally for sound, animation, prediction) ---------- */
const mine_=e=>NET.role==="client"&&NET.live&&e===P;
const act=o=>{o.k="act";to(NET.hostId,o)};
wrap("attack",(o,a,t)=>{if(!mine_(a))return o(a,t);
 if(a.cd>0||!t.alive||a.team===t.team)return;NET.ghost=1;try{o(a,t)}finally{NET.ghost=0}act({a:"atk",t:idx(t)})});
wrap("mine",(o,e,b,dt)=>{if(!mine_(e))return o(e,b,dt);
 NET.ghost=1;let r;try{r=o(e,b,dt)}finally{NET.ghost=0}
 if(r>=1)act(b.bed?{a:"mine",bed:b.team}:{a:"mine",x:b.x,y:b.y,z:b.z});return r});
wrap("use",(o,e,id,pos,d,hb)=>{if(!mine_(e))return o(e,id,pos,d,hb);if(!P.alive)return;
 if(id==="sw"||id==="pk"){e.uc=.1;return}
 const bl=BL.includes(id)||id==="lucky";
 if(id==="tnt"&&!hb&&e.inv.tnt>0){const c=[Math.floor(pos.x+d.x*2.4),Math.floor(pos.y+d.y*2.4),Math.floor(pos.z+d.z*2.4)];if(!W.has(K(c[0],c[1],c[2])))hb={x:c[0],y:c[1],z:c[2],n:[0,0,0]}}
 if(bl){if(!hb||!(e.inv[id]>0)){e.uc=.04;return}}
 else if(id==="bow"){if(!(e.inv.arrow>0&&e.bt<=0))return}
 else if(!(e.inv[id]>0)||(id==="tnt"&&!hb)){e.uc=.5;return}
 NET.ghost=1;try{o(e,id,pos,d,hb)}finally{NET.ghost=0}
 e.uc=bl?.14:.5;
 act({a:"use",id,o:[r2(pos.x),r2(pos.y),r2(pos.z)],d:[r3(d.x),r3(d.y),r3(d.z)],hb:hb?{x:hb.x,y:hb.y,z:hb.z,n:hb.n}:null})});
wrap("buy",(o,e,s)=>{if(!mine_(e))return o(e,s);if(!s||e.r[s.cur]<s.c)return 0;act({a:"buy",id:s.id});return 1});
wrap("buyUp",(o,e,k)=>{if(!mine_(e))return o(e,k);act({a:"up",u:k});return 1});
wrap("ability",(o,e)=>{if(!mine_(e))return o(e);if(e.ab>0||!e.alive)return 0;
 act({a:"ab"});if(e.kit==="ninja"){const f=[-Math.sin(e.yaw),-Math.cos(e.yaw)];e.v.x=f[0]*17;e.v.z=f[1]*17;e.v.y=Math.max(e.v.y,3.2);e.kb=.28;e.gr=0}
 e.ab=(KITS.find(x=>x.id===e.kit)||{cd:10}).cd;return 1});
{const dI=GP.dropInv,dR=GP.dropRes;
 GP.dropInv=function(e,id,n){if(!mine_(e))return dI(e,id,n);n=Math.min(n|0,e.inv[id]|0);if(n<=0||!GP.DROPPABLE(id))return 0;act({a:"drop",c:"i",id,n});e.inv[id]-=n;return n};
 GP.dropRes=function(e,k,n){if(!mine_(e))return dR(e,k,n);n=Math.min(n|0,e.r[k]|0);if(n<=0)return 0;act({a:"drop",c:"r",id:k,n});e.r[k]-=n;return n}}
wrap("order",(o,k,i)=>{if(NET.role==="client"){localLog("<i>Team commands only work for the match host for now.</i>");return}return o(k,i)});

/* ---------- step wiring ---------- */
wrap("step",(o,dt)=>{
 if(NET.role==="client"){clientStep(dt);CF.hs=0;return}
 o(dt);
 if(NET.role==="host"&&NET.live)hostPost(dt);
 if(NET.role!=="off")CF.hs=0});
window.NETDBG={NET,onGame,applySnap,onEvent,flushSnap,ownOf};
}
