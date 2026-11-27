const { open, shot } = require("./harness");
(async () => {
  const { browser, page, errors } = await open(process.argv[2], { w: 1365, h: 656, touch: false, dsf: 1 });
  await page.click('[data-m="2"]'); await page.evaluate(() => __frames(30));
  console.log("panel before:", await page.evaluate(() => !!document.getElementById("diag")));
  await page.evaluate(() => { const o = window.hud; window.__ho = o; window.hud = () => { throw new Error("test: hud exploded"); }; __frames(5); });
  const r = await page.evaluate(() => ({ panel: document.getElementById("diag") && document.getElementById("diag").textContent.slice(0, 260), time: time, stepErr: V2.DIAG.stepErr }));
  console.log(JSON.stringify(r));
  await page.evaluate(() => { window.hud = window.__ho; __frames(5); });
  await shot(page, process.argv[3], { q: 1 });
  console.log("page errors:", errors.length);
  await browser.close();
})();
