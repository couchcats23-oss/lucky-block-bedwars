const h=require('./harness');
(async()=>{
 const html=require('path').resolve(process.argv[2]);let bad=0;
 const sizes=[[1366,768,0],[1280,720,0],[1024,600,0],[850,306,1],[740,360,1],[667,375,1],[568,320,1],[932,430,1],[360,640,1],[412,915,1],[800,360,1],[960,540,0],[1920,1080,0]];
 for(const [w,hh,touch] of sizes){
  const {browser,page,errors}=await h.open(html,{w,h:hh,touch:!!touch});
  await page.evaluate(()=>{const o=document.getElementById('orient');if(o)o.remove()}); /* portrait phones normally get the turn-sideways cover; the layout is still checked */
  await page.click('[data-m="2"]');await page.evaluate(()=>__frames(30));
  await page.evaluate(()=>{P.ar=2;P.pk=2;P.sw=1;P.bow=1;P.inv.wool=64;P.inv.clay=20;P.inv.glass=8;P.inv.end=10;P.inv.wood=5;P.inv.obs=2;P.inv.arrow=18;P.r.dia=2;P.r.em=1;P.r.iron=40;P.r.gold=9;P.inv.apple=4;P.inv.fire=2;P.inv.tnt=3;P.inv.pearl=2;P.inv.egg=1;P.inv.speed=1;});
  await page.evaluate(()=>V2.GP.invOpen());
  await page.evaluate(()=>__frames(4));
  const r=await page.evaluate(()=>{const ip=document.getElementById('ip'),b=ip.getBoundingClientRect(),W=innerWidth,H=innerHeight;
   const els=[...ip.querySelectorAll('.iv-s,#ivc,#isort,#ireset,#ix,.iv-hint,.iv-ar')].map(e=>e.getBoundingClientRect()).filter(q=>q.width);
   const minL=Math.min(...els.map(q=>q.left)),maxR=Math.max(...els.map(q=>q.right)),minT=Math.min(...els.map(q=>q.top)),maxB=Math.max(...els.map(q=>q.bottom));
   const s=document.querySelector('.iv-s').getBoundingClientRect(),cv=document.getElementById('ivc').getBoundingClientRect();
   return{W,H,panel:[b.left|0,b.top|0,b.right|0,b.bottom|0],scrolls:ip.scrollHeight>ip.clientHeight+1||ip.scrollWidth>ip.clientWidth+1,content:[minL|0,minT|0,maxR|0,maxB|0],slot:s.width|0,cv:[cv.width|0,cv.height|0]}});
  const fits=r.panel[0]>=0&&r.panel[1]>=0&&r.panel[2]<=r.W&&r.panel[3]<=r.H&&!r.scrolls&&r.content[3]<=r.panel[3]&&r.content[2]<=r.panel[2];
  console.log(w+'x'+hh,fits?'FITS':'**OVERFLOW**',JSON.stringify(r),errors.length?errors:'');
  if(!fits)bad++;
  await page.screenshot({path:`/tmp/invl-${w}x${hh}.png`});
  await browser.close();
 }
 console.log(bad?'LAYOUT FAIL '+bad:'LAYOUT OK');process.exit(bad?1:0);
})().catch(e=>{console.error(e);process.exit(1)});
