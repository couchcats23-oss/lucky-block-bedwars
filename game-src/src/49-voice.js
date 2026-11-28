/* ===== 13. PROXIMITY VOICE CHAT =====
   Opt-in, peer to peer (WebRTC audio). The match relay server only carries the tiny "hello / offer / answer / candidate" messages.
   Nobody connects to anybody until BOTH people have turned voice on, so a player who never touches it exchanges nothing.
   Every voice is routed through Web Audio: quieter with distance, shifts left/right with direction, muffled when far away.
   Modes: Off, Listen only, Push to talk (hold X, or the on-screen button on touch), Open mic. */
{
const NET=GP.NET,$v=id=>document.getElementById(id);
const ICE=[{urls:"stun:stun.l.google.com:19302"},{urls:"stun:stun1.l.google.com:19302"}];
const RANGE={near:5,far:40,team:64},PTT="KeyX",SPEAK=.018;
const lsGet=(k,d)=>{try{const v=localStorage.getItem(k);return v==null?d:v}catch(x){return d}};
const lsSet=(k,v)=>{try{localStorage.setItem(k,v)}catch(x){}};
const sv=parseFloat(lsGet("bwVoiceVol","1")),V={on:0,mode:"off",ac:null,master:null,peers:new Map(),theirs:new Set(),stream:null,track:null,selfSrc:null,selfAn:null,selfBuf:null,
 ptt:0,tx:0,lvl:0,sp:0,spT:0,err:"",req:0,hinted:0,sent:new Set(),nf:lsGet("bwVoiceNF","1")!=="0",gateReady:null,micSrc:null,hp:null,gate:null,dest:null,vol:isFinite(sv)?Math.min(1.5,Math.max(0,sv)):1,muted:new Set(),acc:0,acc2:0};
try{const m=JSON.parse(lsGet("bwVoiceMuted","[]"));if(Array.isArray(m))for(const n of m)V.muted.add(String(n))}catch(x){}
NET.voiceState=V;
const AC_=window.AudioContext||window.webkitAudioContext;
const supported=()=>typeof RTCPeerConnection==="function"&&!!AC_;
const queued=()=>NET.st==="queued";
const roster=()=>(queued()?(NET.qplayers||[]):(NET.players||[])).filter(p=>p.id!==NET.me);   /* the other people in my queue, or in my match */
const humans=roster;
const inMatch=()=>NET.role!=="off"&&!!NET.live&&NET.st==="playing";
const group=()=>queued()||NET.st==="starting"||inMatch();
const send=(id,o)=>NET.to(id,Object.assign({k:"rtc"},o));
const isTouch=()=>typeof TC!=="undefined"&&!!TC;

/* ---------- noise filter ----------
   A high-pass filter (rumble) and a noise gate that runs on the audio thread. The gate learns how loud the room is while you are quiet
   and only opens for something clearly louder, with a 5 ms look-ahead so the first syllable isn't clipped. The browser's own noise
   suppression and echo cancellation stay on as well. Steady noise is removed when you aren't talking; noise under your voice is not. */
const GATE_SRC=`class G extends AudioWorkletProcessor{
constructor(){super();this.on=true;this.floor=.004;this.warm=400;this.hold=0;this.g=0;this.buf=new Float32Array(1024);this.w=0;
this.port.onmessage=e=>{if(e.data&&typeof e.data.on==="boolean")this.on=e.data.on}}
process(inp,out){const i=inp[0],o=out[0];if(!o||!o.length)return true;const n=o[0].length;
if(!i||!i.length){for(let c=0;c<o.length;c++)o[c].fill(0);return true}
let s=0;const m=new Float32Array(n);
for(let k=0;k<n;k++){let v=0;for(let c=0;c<i.length;c++)v+=i[c][k];v/=i.length;m[k]=v;s+=v*v}
const rms=Math.sqrt(s/n);if(this.warm>0){this.warm--;this.floor+=(Math.min(rms,.05)-this.floor)*.02}
const thr=Math.min(.06,Math.max(.012,this.floor*3));
if(rms>thr)this.hold=Math.ceil(.2*sampleRate/n);
else{if(this.hold>0)this.hold--;this.floor+=(rms-this.floor)*(rms<this.floor?.2:.003)}
if(rms>=thr&&rms<.03)this.floor+=(rms-this.floor)*.0004;
const t=(!this.on||this.hold>0)?1:0,g0=this.g,g1=g0+(t-g0)*(t>g0?.6:.06);this.g=g1;
const D=256,B=this.buf,L=B.length-1;
for(let k=0;k<n;k++){B[this.w&L]=m[k];this.w++;const v=B[(this.w-D)&L]*(g0+(g1-g0)*(k+1)/n);for(let c=0;c<o.length;c++)o[c][k]=v}
return true}}
registerProcessor("bw-gate",G);`;

/* ---------- interface ---------- */
const css=document.createElement("style");
css.textContent=`#bmic.on{border-color:#6fe38a!important;box-shadow:0 0 0 2px #6fe38a55}
#bmic.tx{background:#1f7a3a!important;animation:vpp 1s infinite}@keyframes vpp{50%{box-shadow:0 0 0 7px #6fe38a22}}
#bmic[hidden]{display:none!important}
#vp .pn{width:460px}#vp .vh{display:flex;justify-content:space-between;align-items:center;margin-bottom:8px}#vp .vh b{font-size:17px}
#vp button{position:static;width:auto;height:auto;border-radius:8px;font-size:14px;opacity:1;padding:8px 10px;line-height:1.15}
#vp .vm{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin:8px 0}
#vp .vm button small{display:block;font-size:11px;opacity:.7;margin-top:2px}
#vp .vm button.on{outline:2px solid #6fe38a;background:#6fe38a22}
#vp #vps{min-height:19px;font-size:13px;opacity:.9}#vp #vps.er{color:#ff8a8a;opacity:1}
#vp .vv{display:flex;align-items:center;gap:10px;margin:6px 0 10px;font-size:13px}#vp .vv input{flex:1}
#vp{background:rgba(5,8,18,.94)}
#vp label.vf{display:flex;gap:8px;align-items:flex-start;font-size:13px;margin:0 0 8px}#vp label.vf input{width:auto;flex:none;margin:1px 0 0;padding:0}#vp label.vf small{display:block;opacity:.65;font-size:11.5px;margin-top:1px}
#vp .vl{max-height:170px;overflow:auto;margin:4px 0}
#vp .vr{display:flex;align-items:center;gap:8px;padding:5px 2px;border-top:1px solid #ffffff14;font-size:14px}
#vp .vr .vn{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#vp .vr em{font-style:normal;font-size:12px;opacity:.7}
#vp .vr .vd{width:10px;height:10px;border-radius:50%;background:#ffffff33;flex:none}#vp .vr .vd.sp{background:#6fe38a;box-shadow:0 0 8px #6fe38a}
#vp .vr button{padding:4px 9px;font-size:12px}
#vp .vr.mu .vn{text-decoration:line-through;opacity:.6}
#vp small.vt{display:block;opacity:.65;font-size:11.5px;line-height:1.35;margin-top:8px}
#mq #mqm.on{outline:2px solid #6fe38a;background:#6fe38a22}#mq #mqptt{touch-action:none;-webkit-user-select:none;user-select:none}#mq #mqptt.dn{background:#1f7a3a}
#vptt{display:none;position:absolute;touch-action:none;-webkit-user-select:none;user-select:none}
.tcm #vptt.show{display:block}
.tcm #tc #vptt{width:calc(58px*var(--u));height:calc(58px*var(--u));right:calc(200px*var(--u))!important;bottom:calc(128px*var(--u))!important;--bc:#6fe38a;font-size:calc(24px*var(--u))!important;border-radius:50%}
.tcm #tc #vptt.dn{background:#1f7a3a}`;
document.head.appendChild(css);
$v("top").insertAdjacentHTML("beforeend",'<button id="bmic" aria-label="Voice chat" title="Voice chat" hidden>🎙<span class="lb"> Voice</span></button>');
const vp=document.createElement("div");vp.id="vp";vp.className="ov";vp.hidden=true;
vp.innerHTML=`<div class="p pn" id="vpp"><div class="vh"><b>Voice chat</b><button id="vpx" aria-label="Close">✕</button></div>
<div id="vps"></div>
<div class="vm" id="vpm"><button data-vm="off">Off</button><button data-vm="listen">Listen<small>no mic</small></button><button data-vm="ptt">Push to talk<small id="vpk"></small></button><button data-vm="open">Open mic<small>always on</small></button></div>
<label class="vv">Voice volume <input type="range" id="vpv" min="0" max="150" step="5"><span id="vpn"></span></label>
<label class="vf"><input type="checkbox" id="vpf"><span>Noise filter<small id="vpfs">Cuts steady background noise like fans when you aren't talking.</small></span></label>
<div class="vl" id="vpl"></div>
<small class="vt">You hear players within about ${RANGE.far} blocks (teammates about ${RANGE.team}). Voices get quieter with distance and move left or right with direction. Voice connects you directly to the other players, so someone with browser developer tools could find your IP address. The game itself never shows it. Mute a player to silence them for good.</small></div>`;
(document.getElementById("mq")||$v("shop")).parentNode.appendChild(vp);   /* same level as the menu and the queue screen, so it opens on top of both */
const btn=$v("bmic"),vps=$v("vps"),vpl=$v("vpl"),vpv=$v("vpv"),vpn=$v("vpn");
const mqRow=document.querySelector("#mq .row"),btnQ=document.createElement("button"),pq=document.createElement("button");
btnQ.id="mqm";btnQ.hidden=true;btnQ.textContent="🎙 Voice chat";pq.id="mqptt";pq.hidden=true;pq.textContent="🎙 Hold to talk";
if(mqRow){mqRow.insertBefore(btnQ,$v("mqx"));mqRow.insertBefore(pq,$v("mqx"))}
btnQ.onclick=()=>{if(vp.hidden)open();else close()};
$v("vpk").textContent=isTouch()?"hold the button":"hold X";
vpv.value=Math.round(V.vol*100);vpn.textContent=Math.round(V.vol*100)+"%";
const open=()=>{if(!(go&&P)&&!queued())return;GP.closeMenus();try{document.exitPointerLock()}catch(x){}GP.clearInput();vp.hidden=false;paint(1)};
const close=()=>{vp.hidden=true;GP.clearInput()};
btn.onclick=()=>{if(vp.hidden)open();else close()};
$v("vpx").onclick=close;vp.addEventListener("pointerdown",e=>{if(e.target===vp)close()});
const vpf=$v("vpf");vpf.checked=V.nf;
vpf.onchange=()=>{V.nf=vpf.checked;lsSet("bwVoiceNF",V.nf?"1":"0");if(V.gate)V.gate.port.postMessage({on:V.nf});if(V.hp)V.hp.frequency.value=V.nf?90:5};
vpv.oninput=()=>{V.vol=vpv.value/100;vpn.textContent=vpv.value+"%";lsSet("bwVoiceVol",String(V.vol));if(V.master)V.master.gain.value=V.vol};
for(const b of document.querySelectorAll("#vpm [data-vm]"))b.onclick=()=>setMode(b.dataset.vm);
const ptt=document.createElement("button");ptt.id="vptt";ptt.setAttribute("aria-label","Hold to talk");ptt.textContent="🎙";
($v("tc")||$v("hud")).appendChild(ptt);
const pttSet=v=>{if(v===V.ptt)return;V.ptt=v;ptt.classList.toggle("dn",!!v);applyTx()};
ptt.addEventListener("pointerdown",e=>{e.preventDefault();try{ptt.setPointerCapture(e.pointerId)}catch(x){}pttSet(1)});
for(const ev of["pointerup","pointercancel","lostpointercapture"])ptt.addEventListener(ev,()=>pttSet(0));
ptt.addEventListener("contextmenu",e=>e.preventDefault());
pq.addEventListener("pointerdown",e=>{e.preventDefault();try{pq.setPointerCapture(e.pointerId)}catch(x){}pq.classList.add("dn");pttSet(1)});
for(const ev of["pointerup","pointercancel","lostpointercapture"])pq.addEventListener(ev,()=>{pq.classList.remove("dn");pttSet(0)});
pq.addEventListener("contextmenu",e=>e.preventDefault());
addEventListener("keydown",e=>{if(e.code!==PTT||e.repeat||e.ctrlKey||e.metaKey||e.altKey)return;if(e.target&&/^(INPUT|TEXTAREA)$/.test(e.target.tagName))return;if(V.mode==="ptt")pttSet(1)},true);
addEventListener("keyup",e=>{if(e.code===PTT)pttSet(0)},true);
for(const ev of["blur","pagehide"])addEventListener(ev,()=>pttSet(0));
document.addEventListener("visibilitychange",()=>{if(document.hidden)pttSet(0)});

/* ---------- joining and leaving voice ---------- */
function join(){
 if(V.on)return true;
 if(!supported()){V.err="Voice chat isn't supported in this browser.";return false}
 try{V.ac=new AC_();V.master=V.ac.createGain();V.master.gain.value=V.vol;V.master.connect(V.ac.destination)}catch(x){V.err="Couldn't start audio.";V.ac=null;return false}
 try{V.ac.resume()}catch(x){}
 V.gateReady=null;
 /* a data: address works everywhere, including when the game is opened as a plain file (blob: addresses are refused there) */
 try{if(V.ac.audioWorklet)V.gateReady=V.ac.audioWorklet.addModule("data:application/javascript;base64,"+btoa(GATE_SRC)).then(()=>1,()=>0)}catch(x){V.gateReady=null}
 try{const dst=V.ac.createMediaStreamDestination();V.silentStream=dst.stream;V.silent=dst.stream.getAudioTracks()[0]}catch(x){}
 V.on=1;V.err="";
 for(const p of humans()){send(p.id,{t:"v",on:1});V.sent.add(p.id)}
 for(const id of V.theirs)link(id);
 return true}
function leave(){
 if(V.on)for(const p of humans())send(p.id,{t:"v",on:0});
 for(const id of Array.from(V.peers.keys()))drop(id);
 V.sent.clear();stopMic();V.on=0;V.mode="off";V.ptt=0;V.tx=0;V.err="";V.silent=V.silentStream=null;
 if(V.ac){try{V.ac.close()}catch(x){}}V.ac=null;V.master=null;
 for(const e of E)icon(e,0);
 paint(1);sync()}
function link(id){
 if(!V.on||!V.theirs.has(id)||id===NET.me||!roster().some(p=>p.id===id))return null;
 const p=mkPeer(id);if(p&&p.init&&!p.offered){p.offered=1;offer(p,false)}return p}
function drop(id){
 const p=V.peers.get(id);if(!p)return;V.peers.delete(id);
 try{p.pc.onconnectionstatechange=null;p.pc.ontrack=null;p.pc.onicecandidate=null;p.pc.close()}catch(x){}
 try{if(p.aud){p.aud.pause();p.aud.srcObject=null}}catch(x){}
 for(const n of[p.src,p.an,p.lp,p.gain,p.pan]){try{n&&n.disconnect()}catch(x){}}
 const e=NET.entOf(id);if(e)icon(e,0)}

/* ---------- microphone ---------- */
async function startMic(){
 if(V.track)return true;
 const md=navigator.mediaDevices;
 if(!md||!md.getUserMedia){V.err=window.isSecureContext===false?"The microphone needs a secure (https) page.":"This browser can't use a microphone.";return false}
 const my=++V.req;
 try{
  const st=await md.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true,channelCount:1},video:false});
  const ready=V.gateReady?await V.gateReady:0;
  if(my!==V.req||!V.on||V.mode==="off"||V.mode==="listen"||!V.ac){for(const t of st.getTracks())t.stop();return false}
  const ac=V.ac,src=ac.createMediaStreamSource(st),hp=ac.createBiquadFilter();hp.type="highpass";hp.frequency.value=V.nf?90:5;hp.Q.value=.7;
  let gate=null;
  if(ready){try{gate=new AudioWorkletNode(ac,"bw-gate",{numberOfInputs:1,numberOfOutputs:1,outputChannelCount:[1]});gate.port.postMessage({on:V.nf})}catch(x){gate=null}}
  const dest=ac.createMediaStreamDestination(),last=gate||hp;
  src.connect(hp);if(gate)hp.connect(gate);last.connect(dest);
  V.selfAn=ac.createAnalyser();V.selfAn.fftSize=256;V.selfBuf=new Uint8Array(V.selfAn.fftSize);last.connect(V.selfAn);   /* "am I speaking" is measured after the filter */
  V.stream=st;V.micSrc=src;V.hp=hp;V.gate=gate;V.dest=dest;V.track=dest.stream.getAudioTracks()[0];V.track.enabled=false;
  st.getAudioTracks()[0].onended=()=>{if(V.track){stopMic();if(V.mode==="ptt"||V.mode==="open"){V.mode="listen";V.err="The microphone was disconnected."}paint(1)}};
  for(const p of V.peers.values())p.sender.replaceTrack(V.track).catch(()=>{});
  return true}
 catch(x){V.err=x&&(x.name==="NotAllowedError"||x.name==="SecurityError")?"The microphone is blocked. Allow it in the browser's site settings, then try again.":x&&x.name==="NotFoundError"?"No microphone found.":"Couldn't open the microphone.";return false}}
function stopMic(){
 V.req++;
 for(const p of V.peers.values())try{p.sender.replaceTrack(V.silent||null).catch(()=>{})}catch(x){}
 for(const n of[V.micSrc,V.hp,V.gate,V.selfAn]){try{n&&n.disconnect()}catch(x){}}
 V.micSrc=V.hp=V.gate=V.dest=V.selfAn=V.selfBuf=null;
 if(V.stream)for(const t of V.stream.getTracks()){t.onended=null;t.stop()}
 V.stream=V.track=null;V.tx=0;V.lvl=0}
function applyTx(){
 V.tx=V.track&&(V.mode==="open"||V.mode==="ptt"&&V.ptt)?1:0;
 if(V.track)V.track.enabled=!!V.tx;
 btn.classList.toggle("tx",!!V.tx&&V.sp>0)}
async function setMode(m){
 if(m===V.mode&&!V.err)return;
 V.err="";
 if(m==="off"){leave();return}
 if(!V.on&&!join()){paint(1);return}
 V.mode=m;
 if(m==="listen"){stopMic();V.ptt=0}
 else if(!(await startMic())){if(V.mode===m)V.mode="listen"}
 if(V.ac&&V.ac.state==="suspended")try{V.ac.resume()}catch(x){}
 applyTx();paint(1);sync()}

/* ---------- peer connections (the lower id always makes the offer) ---------- */
function mkPeer(id){
 let p=V.peers.get(id);if(p)return p;
 const pl=roster().find(q=>q.id===id);if(!pl||!V.on)return null;
 const pc=new RTCPeerConnection({iceServers:ICE});
 p={id,name:pl.name,pc,init:NET.me<id,state:"connecting",t0:performance.now(),tries:0,cand:[],remote:0,busy:0,offered:0,lvl:0,sp:0,spT:0};
 /* addTrack (not addTransceiver) so the other side's offer reuses this transceiver; a silent track keeps the line sendrecv even with no microphone */
 p.sender=pc.addTrack(V.track||V.silent,V.stream||V.silentStream);
 pc.onicecandidate=e=>{if(e.candidate)send(id,{t:"c",c:e.candidate.toJSON?e.candidate.toJSON():e.candidate})};
 pc.ontrack=e=>{if(e.track&&e.track.kind==="audio")attach(p,(e.streams&&e.streams[0])||new MediaStream([e.track]))};
 pc.onconnectionstatechange=()=>{const s=pc.connectionState;
  p.state=s==="connected"?"ok":s==="failed"?"failed":s==="disconnected"?"lost":"connecting";
  if(s==="failed")retry(p);paint()};
 V.peers.set(id,p);return p}
function retry(p){
 if(!V.on||p.tries>=3||V.peers.get(p.id)!==p)return;p.tries++;p.t0=performance.now();
 setTimeout(()=>{if(V.peers.get(p.id)!==p)return;if(p.init)offer(p,true);else send(p.id,{t:"r"})},1500)}
/* ask the other side to use Opus DTX, so a silent microphone costs almost no bandwidth */
const dtx=s=>{const m=/a=rtpmap:(\d+) opus\/48000/.exec(s);if(!m)return s;return s.replace(new RegExp("a=fmtp:"+m[1]+" ([^\\r\\n]*)"),(a,b)=>/usedtx/.test(b)?a:a+";usedtx=1")};
async function offer(p,restart){
 if(p.busy||!V.on)return;p.busy=1;
 try{const o=await p.pc.createOffer(restart?{iceRestart:true}:undefined);await p.pc.setLocalDescription(o);send(p.id,{t:"o",sdp:dtx(p.pc.localDescription.sdp)})}
 catch(x){p.state="failed"}
 finally{p.busy=0}}
async function flush(p){const c=p.cand.splice(0);for(const x of c){try{await p.pc.addIceCandidate(x)}catch(e){}}}
function attach(p,stream){
 if(p.stream===stream||!V.ac)return;p.stream=stream;const ac=V.ac;
 /* Chrome only feeds a remote stream into Web Audio when it is also attached to a (muted) media element */
 try{p.aud=new Audio();p.aud.srcObject=stream;p.aud.muted=true;const r=p.aud.play();if(r&&r.catch)r.catch(()=>{})}catch(x){}
 p.src=ac.createMediaStreamSource(stream);
 p.an=ac.createAnalyser();p.an.fftSize=256;p.buf=new Uint8Array(p.an.fftSize);
 p.lp=ac.createBiquadFilter();p.lp.type="lowpass";p.lp.frequency.value=9000;
 p.gain=ac.createGain();p.gain.gain.value=0;
 p.pan=ac.createStereoPanner?ac.createStereoPanner():null;
 p.src.connect(p.an);p.src.connect(p.lp);p.lp.connect(p.gain);
 if(p.pan){p.gain.connect(p.pan);p.pan.connect(V.master)}else p.gain.connect(V.master)}
async function signal(from,d){
 if(!d||typeof d!=="object"||!group()||!roster().some(q=>q.id===from)||from===NET.me)return;
 if(d.t==="v"){
  if(d.on){V.theirs.add(from);if(V.on){if(!d.re)send(from,{t:"v",on:1,re:1});link(from)}}
  else{V.theirs.delete(from);drop(from)}
  paint();return}
 if(!V.on)return;
 V.theirs.add(from);
 const p=mkPeer(from);if(!p)return;const pc=p.pc;
 try{
  if(d.t==="o"&&typeof d.sdp==="string"&&d.sdp.length<30000){
   if(p.init&&pc.signalingState==="have-local-offer")return;
   await pc.setRemoteDescription({type:"offer",sdp:d.sdp});p.remote=1;await flush(p);
   const a=await pc.createAnswer();await pc.setLocalDescription(a);send(from,{t:"a",sdp:dtx(pc.localDescription.sdp)})}
  else if(d.t==="a"&&typeof d.sdp==="string"&&d.sdp.length<30000){
   if(pc.signalingState==="have-local-offer"){await pc.setRemoteDescription({type:"answer",sdp:d.sdp});p.remote=1;await flush(p)}}
  else if(d.t==="c"&&d.c&&typeof d.c==="object"){if(p.remote){try{await pc.addIceCandidate(d.c)}catch(x){}}else if(p.cand.length<60)p.cand.push(d.c)}
  else if(d.t==="r"){if(p.init)offer(p,true)}
 }catch(x){p.state="failed";paint()}}
NET.voice={signal,gone(id){V.theirs.delete(id);drop(id);paint()},setMode,open,close,isOpen:()=>!vp.hidden};

/* ---------- speaking icon over heads ---------- */
let ICON=null;
function iconTex(){if(ICON)return ICON;const c=document.createElement("canvas");c.width=c.height=64;const g=c.getContext("2d");
 g.fillStyle="rgba(10,16,28,.82)";g.beginPath();g.arc(32,32,29,0,7);g.fill();g.lineWidth=4;g.strokeStyle="#6fe38a";g.stroke();
 g.fillStyle="#fff";g.beginPath();const r=7;g.moveTo(25,22);g.arc(32,22,r,Math.PI,0);g.lineTo(39,32);g.arc(32,32,r,0,Math.PI);g.closePath();g.fill();
 g.lineWidth=3;g.strokeStyle="#fff";g.lineCap="round";g.beginPath();g.arc(32,32,12,.15*Math.PI,.85*Math.PI);g.stroke();
 g.beginPath();g.moveTo(32,44);g.lineTo(32,49);g.moveTo(26,49);g.lineTo(38,49);g.stroke();
 return ICON=new T.CanvasTexture(c)}
function icon(e,on){
 if(!e||!e.mesh)return;let s=e._vs;
 if(!s){if(!on)return;s=new T.Sprite(new T.SpriteMaterial({map:iconTex(),transparent:true}));s.scale.set(.55,.55,1);s.position.y=3.15;s.renderOrder=5;e.mesh.add(s);e._vs=s}
 if(s.visible!==!!on)s.visible=!!on}

/* ---------- per frame: loudness, distance, direction ---------- */
const level=(an,buf)=>{an.getByteTimeDomainData(buf);let s=0;for(let i=0;i<buf.length;i++){const v=(buf[i]-128)/128;s+=v*v}return Math.sqrt(s/buf.length)};
function spatial(){
 if(!V.ac)return;const now=V.ac.currentTime,me=NET.live?P:null;
 if(!me||!me.p){   /* waiting in a queue, or the match is still loading: everyone is heard clearly */
  for(const p of V.peers.values()){if(!p.gain)continue;const g=V.muted.has(p.name)?0:1;p.aud_g=g;p.gain.gain.setTargetAtTime(g,now,.06);if(p.pan)p.pan.pan.setTargetAtTime(0,now,.06);p.lp.frequency.setTargetAtTime(9000,now,.1)}
  return}
 const L=me.out?cam.position:me.p,yaw=me.yaw||0,fx=-Math.sin(yaw),fz=-Math.cos(yaw),rx=Math.cos(yaw),rz=-Math.sin(yaw);
 for(const p of V.peers.values()){
  if(!p.gain)continue;
  const e=NET.entOf(p.id);let g=0,pan=0,fc=9000;
  if(e){const mate=e.team===me.team;
   if(e.out||me.out&&mate){g=mate?1:0}
   else{const dx=e.p.x-L.x,dy=e.p.y-L.y,dz=e.p.z-L.z,d=Math.hypot(dx,dy,dz),far=mate?RANGE.team:RANGE.far;
    if(d<=RANGE.near)g=1;else if(d<far){const t=(d-RANGE.near)/(far-RANGE.near);g=(1-t)*(1-t);fc=9000-7200*t}
    const h=Math.hypot(dx,dz);if(h>.001)pan=Math.max(-1,Math.min(1,(dx*rx+dz*rz)/h*Math.min(1,h/4)))*.85}}
  if(V.muted.has(p.name||(e&&e.name)||""))g=0;
  p.aud_g=g;
  p.gain.gain.setTargetAtTime(g,now,.06);if(p.pan)p.pan.pan.setTargetAtTime(pan,now,.06);p.lp.frequency.setTargetAtTime(fc,now,.1)}}
function meters(t){
 for(const p of V.peers.values()){
  if(!p.an)continue;const l=level(p.an,p.buf);p.lvl=l;
  if(l>SPEAK)p.spT=t+280;p.sp=t<p.spT?1:0;
  const e=NET.entOf(p.id);if(e)icon(e,p.sp&&(p.aud_g||0)>.03)}
 if(V.selfAn){V.lvl=level(V.selfAn,V.selfBuf);if(V.tx&&V.lvl>SPEAK)V.spT=t+280}
 V.sp=V.tx&&t<V.spT?1:0;btn.classList.toggle("tx",!!V.sp);
 if(NET.live)icon(P,V.sp)}
VIS.push(dt=>{
 if(!V.on)return;V.acc+=dt;
 if(V.acc>=.05){V.acc=0;spatial()}
 const t=performance.now();if(t-V.acc2>=100){V.acc2=t;meters(t)}});

/* ---------- panel + button state ---------- */
let sig="";
const TXT={off:"Voice is off. Nobody can hear you and you can't hear anyone.",listen:"Listening. Your microphone is off.",ptt:isTouch()?"Hold the round mic button to talk.":"Hold X to talk.",open:"Your microphone is on."};
function paint(force){
 const on=V.mode!=="off";btn.classList.toggle("on",on);
 btn.title="Voice chat"+(on?" ("+V.mode+")":"");
 for(const b of document.querySelectorAll("#vpm [data-vm]"))b.classList.toggle("on",b.dataset.vm===V.mode);
 ptt.classList.toggle("show",isTouch()&&V.mode==="ptt"&&inMatch());
 btnQ.classList.toggle("on",on);pq.hidden=!(isTouch()&&V.mode==="ptt"&&queued());
 if(vp.hidden&&!force)return;
 vps.className=V.err?"er":"";vps.textContent=V.err||TXT[V.mode];
 $v("vpfs").textContent=V.track&&V.nf&&!V.gate?"The extra filter isn't available in this browser. Its built-in noise reduction is still on.":"Cuts steady background noise like fans when you aren't talking.";
 const rows=humans().map(p=>{const q=V.peers.get(p.id),joined=V.theirs.has(p.id);
  const st=!V.on?(joined?"in voice":""):!joined?"not in voice":!q?"…":q.state==="ok"?"connected":q.state==="failed"?"can't connect":q.state==="lost"?"reconnecting…":"connecting…";
  return {id:p.id,name:p.name,team:p.team,st,sp:q&&q.sp&&(q.aud_g||0)>.03?1:0,mu:V.muted.has(p.name)?1:0}});
 const s2=JSON.stringify(rows);if(s2===sig&&!force)return;sig=s2;
 vpl.textContent="";
 if(!rows.length){const d=document.createElement("div");d.className="vr";d.textContent="No other players in this match.";vpl.appendChild(d)}
 for(const r of rows){
  const d=document.createElement("div");d.className="vr"+(r.mu?" mu":"");
  const dot=document.createElement("i");dot.className="vd"+(r.sp?" sp":"");
  const nm=document.createElement("span");nm.className="vn";nm.textContent=r.name;nm.style.color=(TM[r.team]||{}).h||"#fff";
  const em=document.createElement("em");em.textContent=r.st;
  const b=document.createElement("button");b.textContent=r.mu?"Unmute":"Mute";
  b.onclick=()=>{if(V.muted.has(r.name))V.muted.delete(r.name);else V.muted.add(r.name);lsSet("bwVoiceMuted",JSON.stringify(Array.from(V.muted)));paint(1)};
  d.append(dot,nm,em,b);vpl.appendChild(d)}}

/* ---------- housekeeping: show the button only in online matches, stop everything when the match ends ---------- */
function sync(){
 const sup=supported(),inM=inMatch()&&humans().length>0&&sup,inQ=queued()&&sup,grp=group()&&sup;
 btn.hidden=!inM;btnQ.hidden=!inQ;
 if(!grp){if(V.on||V.theirs.size){leave();V.theirs.clear()}if(!vp.hidden)close();ptt.classList.remove("show");pq.hidden=true;return}
 /* the group can change (people join the queue, the queue becomes a match): forget people who left, say hello to new ones */
 const ids=new Set(roster().map(p=>p.id));
 for(const id of Array.from(V.peers.keys()))if(!ids.has(id))drop(id);
 for(const id of Array.from(V.theirs))if(!ids.has(id))V.theirs.delete(id);
 for(const id of Array.from(V.sent))if(!ids.has(id))V.sent.delete(id);
 if(V.on)for(const id of ids)if(!V.sent.has(id)){V.sent.add(id);send(id,{t:"v",on:1})}
 if(inM&&!V.hinted){V.hinted=1;if(!V.on)NET.localLog("<i>Voice chat is available. "+(isTouch()?"Open the ⚙ menu and tap Voice.":"Click 🎙 Voice to turn it on (hold X to talk).")+"</i>")}
 /* connections that never came up: the initiator tries again, up to three times */
 const t=performance.now();
 for(const p of V.peers.values())if(p.state==="connecting"&&t-p.t0>14000&&p.tries<3){p.tries++;p.t0=t;if(p.init)offer(p,true);else send(p.id,{t:"r"})}
 paint()}
setInterval(sync,500);
}
