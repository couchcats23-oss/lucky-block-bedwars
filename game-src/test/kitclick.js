const { open } = require("./harness");
(async () => {
  const { browser, page, errors } = await open(process.argv[2], { w: 1365, h: 656, touch: false, dsf: 1 });
  await page.waitForTimeout(200);
  const before = await page.evaluate(() => ({ sel: selKit, hit: (() => { const b = document.querySelector('[data-k="arch"]'); const r = b.getBoundingClientRect(); const e = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return { rect: [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)], top: e && (e.tagName + "#" + e.id + "." + e.className), menuRect: (r2 => [Math.round(r2.top), Math.round(r2.bottom)])($("menu").firstChild.getBoundingClientRect()) }; })() }));
  console.log(JSON.stringify(before));
  await page.click('[data-k="arch"]');
  console.log(JSON.stringify(await page.evaluate(() => ({ sel: selKit, desc: $("kd").textContent.slice(0, 40), styled: document.querySelector('[data-k="arch"]').getAttribute("style") }))));
  await page.screenshot({ path: process.argv[3] });
  console.log(errors.slice(0, 2));
  await browser.close();
})();
