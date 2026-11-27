const { open } = require("./harness");
(async()=>{
 const {browser,page,errors}=await open(require("path").resolve(process.argv[2]),{});
 await page.click('[data-m="4"]');
 const r=await page.evaluate(()=>{__frames(5);const c={};let n=0;for(const b of W.values()){c[b.t||"bed"]=(c[b.t||"bed"]||0)+1;n++}return {n,c,DR:DR.length,E:E.length,gens:gens.length,NPC:NPC.length,tmKeys:Object.keys(TM[0]),pl:[...W.values()].filter(b=>b.pl).length,over:typeof over}});
 console.log(JSON.stringify(r));console.log(errors.join("\n"));await browser.close();
})();
