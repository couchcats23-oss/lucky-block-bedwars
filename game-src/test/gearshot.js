const { open, shot } = require("./harness");
(async () => {
  const [w, h] = (process.argv[3] || "850x306").split("x").map(Number);
  const { browser, page, errors } = await open(require("path").resolve(process.argv[2]), { w, h, touch: true, dsf: 1 });
  await page.click('[data-m="2"]');
  await page.evaluate(() => { __frames(40); $("bs").hidden = false; $("gear").click(); __frames(20); });
  const info = await page.evaluate(() => { const R = {}; for (const id of ["top", "bs", "gear", "binv", "bview", "sb"]) { const e = $(id); if (!e) continue; const r = e.getBoundingClientRect(); R[id] = [r.left | 0, r.top | 0, r.right | 0, r.bottom | 0, getComputedStyle(e).display]; } return R; });
  console.log(JSON.stringify(info));
  await shot(page, `/tmp/gear-${w}x${h}.png`);
  await browser.close();
})();
