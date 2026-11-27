const { open, shot } = require("./harness");
(async () => {
  const { browser, page, errors, logs } = await open(process.argv[2], { w: 1365, h: 656, touch: false, dsf: 1, verbose: false });
  await page.waitForTimeout(200);
  const m = await page.evaluate(() => ({ kits: $("kits").children.length, kd: $("kd").innerHTML.slice(0, 80), menuShown: getComputedStyle($("menu")).display, TC, qBtns: [...document.querySelectorAll("[data-q]")].length, title: document.title }));
  console.log("menu", JSON.stringify(m)); console.log("errors", errors.length, errors.slice(0, 3).map(e => e.slice(0, 300)), "logs", logs.slice(0, 5));
  await page.screenshot({ path: process.argv[3] + "-menu.png" });
  await browser.close();
})();
