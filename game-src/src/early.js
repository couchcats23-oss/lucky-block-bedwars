/* EARLY GUARD: runs before the original game script. Reports why the game can't start (engine blocked, WebGL off) in plain words, and makes WebGL start more forgiving. */
(function(){
var W=window,L=[],el=null,ua=navigator.userAgent||"";
function probe(){var r={ok:0,v:"",r:"",e:""};try{var c=document.createElement("canvas"),g=c.getContext("webgl")||c.getContext("experimental-webgl");if(g){r.ok=1;r.v=String(g.getParameter(g.VERSION));var x=g.getExtension("WEBGL_debug_renderer_info");r.r=String(x?g.getParameter(x.UNMASKED_RENDERER_WEBGL):g.getParameter(g.RENDERER));var l=g.getExtension("WEBGL_lose_context");if(l)l.loseContext()}}catch(e){r.e=String(e)}return r}
W.__gl=probe();
var weak=(navigator.hardwareConcurrency||4)<=2||(navigator.deviceMemory||8)<=2||/CrOS/.test(ua);
/* try several WebGL settings: some weak GPUs refuse antialiasing but run fine without it */
W.__mkRenderer=function(T){var t=weak?[{antialias:false},{antialias:true}]:[{antialias:true},{antialias:false}];t.push({antialias:false,powerPreference:"low-power",stencil:false});var last,i;
 for(i=0;i<t.length;i++){try{var r=new T.WebGLRenderer(t[i]);W.__glOpts=t[i];return r}catch(e){last=e;add("webgl","WebGL start "+(i+1)+"/"+t.length+" failed: "+(e&&e.message||e),"",true)}}
 throw last};
function body(){return document.body||document.documentElement}
function paint(){try{
 var joined=L.map(function(x){return x.m}).join(" "),noT=typeof W.THREE==="undefined",why="";
 if(noT)why="The 3D engine (three.js) did not download. A school or work network filter, an ad blocker, or no internet connection can block cdnjs.cloudflare.com, cdn.jsdelivr.net and unpkg.com. Try another network, or turn the filter or extension off for this page.";
 else if(!W.__gl.ok||/WebGL|context/i.test(joined))why="This browser could not start WebGL (the 3D graphics). On a Chromebook: open chrome://settings/system, turn on \"Use graphics acceleration when available\", restart Chrome, and close other tabs. You can check WebGL at get.webgl.org";
 var t="Lucky Block Bedwars could not start (click to hide).\n"+(why?"\n"+why+"\n":"");
 t+="\nDetails:\n"+L.map(function(x){return"["+x.k+"] "+x.m+(x.w?"\n  at "+x.w:"")}).join("\n");
 t+="\n\nPlease send Claude a screenshot of this box.\n"+(W.THREE?"three r"+W.THREE.REVISION:"three: not loaded")+" | WebGL: "+(W.__gl.ok?"yes ("+W.__gl.r+")":"NO"+(W.__gl.e?" "+W.__gl.e:""))+" | "+innerWidth+"x"+innerHeight+"\n"+ua;
 if(!el){el=document.createElement("div");el.id="early-diag";el.style.cssText="position:fixed;left:8px;top:8px;z-index:2147483000;max-width:min(680px,94vw);max-height:92vh;overflow:auto;background:rgba(110,10,20,.96);color:#fff;font:13px/1.4 system-ui,sans-serif;padding:10px 12px;border-radius:8px;white-space:pre-wrap;word-break:break-word;cursor:pointer";el.onclick=function(){el.style.display="none"};body().appendChild(el)}
 el.style.display="block";el.textContent=t}catch(x){}}
function add(k,m,w,quiet){try{if(L.some(function(x){return x.k===k&&x.m===m}))return;L.push({k:k,m:String(m),w:w||""});if(L.length>8)L.shift();if(quiet)return;if(document.body)paint();else document.addEventListener("DOMContentLoaded",paint)}catch(x){}}
W.__early=add;
W.addEventListener("error",function(e){if(W.__v2up)return;var t=e.target;
 if(t&&t!==W&&t.tagName==="SCRIPT"&&t.src){add("load","could not load "+t.src,"",true);return}
 var m=String(e.message||"");if(/ResizeObserver/.test(m))return;add("error",(e.error&&e.error.message)||m,String(e.filename||"").split("/").pop()+":"+e.lineno+":"+e.colno)},true);
W.addEventListener("unhandledrejection",function(e){if(!W.__v2up)add("promise",e.reason&&e.reason.message||e.reason)});
})();
