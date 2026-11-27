// Reproduce the user's phone screenshot: Red team, Archer kit, a teammate standing on the generator, sword in hand.
const { open, shot } = require("./harness");
const HTML = process.argv[2], OUT = process.argv[3] || "repro.png";
(async () => {
  const { browser, page, errors } = await open(HTML, { w: 850, h: 306, touch: true, dsf: 2 });
  await page.evaluate(() => { localStorage.bwKit = "arch"; });
  await page.reload(); await page.waitForTimeout(100);
  await page.click('[data-m="2"]');
  await page.evaluate(() => {
    __frames(40);
    const me = P, mate = E.find(e => e.team === me.team && e !== me);
    const g = gens[me.team * 2]; mate.p.set(g.x, 10, g.z); mate.ai.hold = 999; mate.prot = 0;
    me.p.set(g.x + 3.2, 10, g.z + 3.2); me.yaw = Math.atan2(-(g.x - me.p.x), -(g.z - me.p.z)); me.pitch = -0.28; me.prot = 0;
    for (const e of E) if (e !== me && e !== mate) { e.ai.hold = 999; }
    __frames(6);
  });
  await shot(page, OUT, { q: 1 });
  console.log("errors:", errors.length, errors.slice(0, 2));
  await browser.close();
})();
