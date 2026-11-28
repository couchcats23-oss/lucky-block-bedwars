/* ===== PHONE LANDSCAPE =====
   On touch devices the game wants landscape. When the player taps a play button we go fullscreen and lock the screen to landscape
   (Android Chrome allows the lock only in fullscreen, and only from a tap). Where that isn't possible (iPhone, or the player left
   fullscreen) a "turn your phone sideways" screen covers the game while it is held upright, and goes away by itself when rotated. */
{
const coarse=!!(window.matchMedia&&matchMedia("(pointer:coarse)").matches);
if(coarse){
 const css=document.createElement("style");
 css.textContent=`#orient{display:none;position:fixed;inset:0;z-index:2147483000;background:#0a1020;color:#eaf0ff;font-family:system-ui,sans-serif;align-items:center;justify-content:center;flex-direction:column;text-align:center;padding:24px;gap:14px}
#orient svg{width:96px;height:96px;animation:orp 2.6s ease-in-out infinite}
@keyframes orp{0%,25%{transform:rotate(0)}55%,100%{transform:rotate(-90deg)}}
#orient b{font-size:21px}#orient span{opacity:.75;font-size:14px;max-width:290px;line-height:1.4}
#orient button{background:#ffb020;color:#201400;border:0;border-radius:10px;padding:11px 20px;font-size:15px;font-weight:700}
@media (orientation:portrait) and (max-width:900px){#orient{display:flex}}
@media (prefers-reduced-motion:reduce){#orient svg{animation:none}}`;
 /* this screen replaces the plainer one made later by the touch controls */
 css.textContent+="#rot{display:none!important}";
 document.head.appendChild(css);
 const rot=document.createElement("div");rot.id="orient";
 rot.innerHTML=`<svg viewBox="0 0 96 96" aria-hidden="true"><rect x="28" y="8" width="40" height="80" rx="8" fill="none" stroke="#ffb020" stroke-width="5"/><circle cx="48" cy="77" r="3.5" fill="#ffb020"/></svg><b>Turn your phone sideways</b><span>Lucky Block Bedwars is played in landscape. It will switch back to the game as soon as you rotate.</span><button id="orientb">Rotate for me</button>`;
 document.body.appendChild(rot);
 let busy=0;
 const lock=async()=>{
  if(busy)return;busy=1;
  try{const el=document.documentElement,f=el.requestFullscreen||el.webkitRequestFullscreen;
   if(f&&!document.fullscreenElement&&!document.webkitFullscreenElement)await f.call(el)}catch(x){}
  try{if(screen.orientation&&screen.orientation.lock)await screen.orientation.lock("landscape")}catch(x){}
  busy=0};
 window.__orient={lock};
 /* any tap that starts a game (offline mode, online queue) or the button on the cover screen */
 document.addEventListener("click",e=>{const t=e.target&&e.target.closest&&e.target.closest("[data-m],[data-mp],#orientb");if(t)lock()},true);
}
}
