// Build: original HTML + early guard + CDN fallbacks + V2 pack appended as a second <script> block.
const fs = require("fs"), path = require("path");
const SRC = __dirname, ORIG = process.env.ORIG || path.join(SRC, "..", "original", "lucky-block-bedwars.html"), OUT = process.argv[2] || path.join(SRC, "..", "lucky-block-bedwars-v3.html");
const MP_URL = process.env.MP_URL || "__MP_URL__";   /* wss://your-server/ws ; left as a placeholder for offline-only builds */
const files = fs.readdirSync(SRC).filter(f => /^\d\d-.*\.js$/.test(f)).sort();
const pack = files.map(f => fs.readFileSync(path.join(SRC, f), "utf8")).join("\n").replace('const MPURL="__MP_URL__";', () => "const MPURL=" + JSON.stringify(MP_URL) + ";");
const early = fs.readFileSync(path.join(SRC, "early.js"), "utf8");
let html = fs.readFileSync(ORIG, "utf8");
const tail = "</script></body></html>";
if (!html.trimEnd().endsWith(tail)) throw new Error("unexpected tail of original html");
const CDN = '<script src="https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js"></script>';
if (html.split(CDN).length !== 2) throw new Error("three.js script tag not found exactly once");
const sw = u => "<script>if(typeof THREE===\"undefined\"){document.write('<scr'+'ipt src=\"" + u + "\"></scr'+'ipt>')}</script>";
html = html.replace(CDN, () => "<script>\n" + early + "</script>\n" + CDN + "\n" +
  sw("https://cdn.jsdelivr.net/npm/three@0.128.0/build/three.min.js") + "\n" +
  sw("https://unpkg.com/three@0.128.0/build/three.min.js") + "\n" +
  "<script>if(typeof THREE===\"undefined\"&&window.__early)window.__early(\"engine\",\"three.js did not load from cdnjs, jsDelivr or unpkg.\")</script>");
const RN = "new T.WebGLRenderer({antialias:true})";
if (html.split(RN).length !== 2) throw new Error("renderer constructor not found exactly once");
html = html.replace(RN, () => "(window.__mkRenderer?window.__mkRenderer(T):new T.WebGLRenderer({antialias:true}))");
/* Original-game bug found on a real Chromebook: a stale/invalid saved kit id (localStorage bwKit) made KITS.find(...) undefined, so kbuild() threw and the rest of the game never ran. */
const KIT = 'let selKit="barb";try{selKit=LS.bwKit||"barb"}catch(x){}';
if (html.split(KIT).length !== 2) throw new Error("selKit init not found exactly once");
html = html.replace(KIT, () => KIT + 'if(!KITS.some(k=>k.id==selKit))selKit="barb";');
/* Melody: the original instant heal becomes the healing circle (pack defines window.healCircle). slots becomes reassignable so the inventory can order the hotbar. */
const MED='else if(id=="medic"){for(const o of E)if(o.alive&&o.team==tm&&dist(e,o)<9){o.hp=Math.min(20,o.hp+8);for(let i=0;i<4;i++)fx(o.p.x,o.p.y+1.5,o.p.z,"w"+tm)}}';
if (html.split(MED).length !== 2) throw new Error("medic ability branch not found exactly once");
html = html.replace(MED, () => 'else if(id=="medic"){if(window.healCircle)window.healCircle(e)}');
const SLT='const slots=e=>{';
if (html.split(SLT).length !== 2) throw new Error("slots definition not found exactly once");
html = html.replace(SLT, () => 'let slots=e=>{');
/* Original bot raid code looked for the bed with a 6-block ray; the player's block ray is 5.6. Same reach for everyone. */
const BR='bz-ey.z).normalize(),6);';
if (html.split(BR).length !== 2) throw new Error("bed ray cap not found exactly once");
html = html.replace(BR, () => 'bz-ey.z).normalize(),5.6);');
/* Multiplayer: the kill feed goes through a hook so the host can broadcast it and clients can mute lines they replay locally. */
const LG='log=h=>{const d=document.createElement("div"),l=$("log");';
if (html.split(LG).length !== 2) throw new Error("log definition not found exactly once");
html = html.replace(LG, () => 'log=h=>{if(window.__logHook&&window.__logHook(h))return;const d=document.createElement("div"),l=$("log");');
/* Sentinel: the pack only installs itself when the original script got all the way through its setup. */
const CK = "const ck=new T.Clock();\n(function loop(){";
if (html.split(CK).length !== 2) throw new Error("clock/loop start not found exactly once");
html = html.replace(CK, () => "const ck=new T.Clock();window.__origOK=1;\n(function loop(){");
html = html.trimEnd().slice(0, -tail.length) + "</script>\n<script id=\"v2-pack\">\n" + pack + "\n</script></body></html>\n";
fs.writeFileSync(OUT, html);
console.log("built", OUT, (html.length / 1024).toFixed(1) + " KB", files.join(","));
