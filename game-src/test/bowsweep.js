const { open, shot } = require("./harness");
const HTML = process.argv[2], OUT = process.argv[3];
const CFG = JSON.parse(process.argv[4]);
(async () => {
  const { browser, page, errors } = await open(HTML, { w: 850, h: 306, touch: true, dsf: 1 });
  await page.evaluate(() => { localStorage.bwKit = "arch"; });
  await page.reload(); await page.waitForTimeout(100);
  await page.click('[data-m="2"]');
  await page.evaluate(() => {
    __frames(40);
    const me = P, g = gens[me.team * 2];
    for (const e of E) if (e !== me) { e.ai.hold = 999; e.prot = 0; }
    me.p.set(g.x + 3.2, 10, g.z + 3.2); me.yaw = Math.atan2(-(g.x - me.p.x), -(g.z - me.p.z)); me.pitch = -0.1; me.prot = 0;
    me.inv.arrow = 99; me.pk = 2; me.sw = 1; sel = 2; __frames(30);
  });
  for (let i = 0; i < CFG.length; i++) {
    await page.evaluate(c => { Object.assign(V2.FPT, c.t); V2.DRAW.c = 0; inp.use = 1; P.bt = 0; __frames(Math.round(c.f)); P.bt = 0; }, CFG[i]);
    await shot(page, `${OUT}-${i}.png`, { q: 1 });
    await page.evaluate(() => { inp.use = 0; V2.DRAW.c = 0; P.bt = 0; __frames(3); });
  }
  console.log("errors", errors.length, errors.slice(0, 2));
  await browser.close();
})();
