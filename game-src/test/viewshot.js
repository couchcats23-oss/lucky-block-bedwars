const { open, shot } = require("./harness");
(async () => {
  const { browser, page, errors } = await open(require("path").resolve(process.argv[2]), { w: 960, h: 540, dsf: 1 });
  await page.click('[data-m="2"]');
  await page.evaluate(() => { __frames(40); const g = gens[P.team * 2]; for (const e of E) if (!e.isP) e.ai.hold = 999; P.p.set(g.x + 3.2, 10, g.z + 3.2); P.v.set(0, 0, 0); P.yaw = 0.5; P.pitch = -.1; P.prot = 99; __frames(20); });
  for (let m = 0; m < 3; m++) {
    await page.evaluate(() => __frames(40));
    await shot(page, `/tmp/view-${m}.png`);
    await page.keyboard.press("KeyV");
  }
  console.log(errors);
  await browser.close();
})();
