const { open, shot } = require("./harness");
(async () => {
  const { browser, page } = await open(require("path").resolve(process.argv[2]), { w: 1366, h: 657 });
  await page.click('[data-m="2"]'); await page.evaluate(() => __frames(30));
  await shot(page, require("path").resolve(__dirname, "../shots/hud-desk.png"));
  await browser.close();
})();
