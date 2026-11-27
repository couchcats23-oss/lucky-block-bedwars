// First-person + third-person weapon renders. usage: node fp.js html outPrefix
const { open, shot } = require("./harness");
const HTML = process.argv[2], OUT = process.argv[3] || "fp";
(async () => {
  const { browser, page, errors, logs } = await open(HTML, { w: 850, h: 306, touch: true, dsf: 1 });
  await page.evaluate(() => { localStorage.bwKit = "arch"; });
  await page.reload(); await page.waitForTimeout(100);
  await page.click('[data-m="2"]');
  const info = await page.evaluate(() => {
    __frames(40);
    const me = P, g = gens[me.team * 2];
    for (const e of E) if (e !== me) { e.ai.hold = 999; e.prot = 0; }
    me.p.set(g.x + 3.2, 10, g.z + 3.2); me.yaw = Math.atan2(-(g.x - me.p.x), -(g.z - me.p.z)); me.pitch = -0.1; me.prot = 0;
    me.inv.arrow = 20; me.pk = 2; me.sw = 1; __frames(6);
    return { slots: slots(me).map(s => s.id), sel, fp: typeof V2.FP, vis: V2.FP.vis };
  });
  console.log(JSON.stringify(info));
  const pose = async (name, js) => { await page.evaluate(js); await shot(page, `${OUT}-${name}.png`, { q: 1 }); };
  const ids = info.slots;
  const idx = k => ids.indexOf(k);
  await pose("sword", `sel=${idx("sw")};__frames(40)`);
  await pose("sword-swing", `P.sa=1;P.sk="hit";__frames(7)`);
  await pose("pick", `sel=${idx("pk")};__frames(40)`);
  await pose("bow-idle", `sel=${idx("bow")};__frames(40)`);
  await pose("bow-half", `V2.DRAW.held=true;V2.DRAW.c=.43;P.dr=.5;P.bt=0;__frames(1);P.dr=.5`);
  console.log(JSON.stringify(await page.evaluate(() => ({ drawC: V2.DRAW.c, vis: V2.FP.vis, dr: P.dr }))));
  console.log("errors:", errors.length, errors.slice(0, 3), "logs:", logs.slice(0, 5));
  await browser.close();
})();
