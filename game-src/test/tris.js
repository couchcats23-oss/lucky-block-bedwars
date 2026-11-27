// The "3D view drew nothing" check must look at the world pass, not the last pass (the first-person overlay can legitimately be empty).
const { open } = require("./harness");
(async () => {
  const { browser, page, errors } = await open(process.argv[2], { w: 1366, h: 657 });
  await page.click('[data-k="barb"]'); await page.click('[data-m="2"]');
  await page.evaluate(() => __frames(120));
  const base = await page.evaluate(() => ({ tris: V2.DIAG.tris, vis: V2.FP.vis, on: V2.FP.on, msgs: V2.DIAG.list.map(x => JSON.stringify(x)) }));
  // 1. overlay empty for a long time (nothing held / hidden) while the world still draws: must NOT warn
  await page.evaluate(() => { V2.FP.root.visible = false; __frames(300); });
  const a = await page.evaluate(() => ({ tris: V2.DIAG.tris, vis: V2.FP.vis, on: V2.FP.on, msgs: V2.DIAG.list.map(x => JSON.stringify(x)), panel: !!document.getElementById("diag") && document.getElementById("diag").style.display !== "none" }));
  await page.evaluate(() => { V2.FP.root.visible = true; });
  // 2. the world itself drawing nothing for a sustained time: MUST warn
  await page.evaluate(() => { sc.visible = false; __frames(120); });
  const b = await page.evaluate(() => ({ msgs: V2.DIAG.list.map(x => JSON.stringify(x)) }));
  console.log("start:", JSON.stringify(base), "\noverlay empty:", JSON.stringify(a), "\nworld empty:", JSON.stringify(b), "\npage errors:", errors.length);
  const ok = base.tris > 0 && a.tris > 0 && !a.msgs.some(m => /drew nothing/.test(m)) && b.msgs.some(m => /drew nothing/.test(m)) && !errors.length;
  console.log(ok ? "PASS" : "FAIL"); await browser.close(); process.exit(ok ? 0 : 1);
})();
