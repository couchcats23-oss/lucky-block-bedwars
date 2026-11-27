const { open } = require("./harness");
const HTML = process.argv[2];
(async () => {
  for (const [name, w, h, touch] of [["desk", 1280, 720, false], ["phone", 850, 306, true]]) {
    const { browser, page, errors, logs } = await open(HTML, { w, h, touch });
    await page.click('[data-m="2"]');
    await page.evaluate(() => { __frames(40); P.inv.wool = 64; P.inv.clay = 20; P.inv.tnt = 3; P.inv.pearl = 2; P.inv.egg = 1; P.inv.apple = 4; P.inv.fire = 2; P.inv.speed = 1; P.inv.glass = 8; P.inv.end = 10; P.inv.wood = 5; P.inv.obs = 2; P.inv.arrow = 18; P.bow = 1; P.pk = 2; P.sw = 1; P.ar = 2; P.r.iron = 37; P.r.gold = 9; P.r.dia = 2; P.r.em = 1; __frames(10); });
    await page.evaluate(() => V2.GP.invOpen());
    await page.mouse.move(w * 0.78, h * 0.3);
    await page.evaluate(() => __frames(40));
    await page.screenshot({ path: `/tmp/inv-${name}-a.png` });
    await page.mouse.move(w * 0.12, h * 0.85);
    await page.evaluate(() => __frames(40));
    await page.screenshot({ path: `/tmp/inv-${name}-b.png` });
    console.log(name, "errors:", errors.slice(0, 3), "logs:", logs.slice(0, 3));
    console.log(await page.evaluate(() => JSON.stringify({ hot: V2.GP.INV.hot, bag: V2.GP.INV.bag.filter(Boolean) })));
    await browser.close();
  }
})();
