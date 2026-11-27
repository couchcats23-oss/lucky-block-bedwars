const { open } = require("./harness");
(async () => {
  const { browser, page, errors, logs } = await open("/mnt/user-data/uploads/lucky-block-bedwars_3_.html");
  // start a solo match
  await page.click('[data-m="1"]');
  await page.evaluate(() => __frames(120));
  const r = await page.evaluate(() => {
    const out = {};
    out.auReturnsArray = Array.isArray(au());                 // AC collision: au() hands back the armor-colour array
    out.audioCtxCreated = typeof AC === "object" && !!AC.state;
    // wood bug: break a placed wood block
    P.inv.wood = 4; P.pk = 0;
    const x = Math.floor(P.p.x) + 3, y = 10, z = Math.floor(P.p.z);
    setB(x, y, z, "wood", 1);
    let threw = null;
    try { mine(P, W.get(K(x, y, z)), 99); } catch (e) { threw = String(e); }
    out.woodMineThrows = threw;
    out.woodStillThere = !!W.get(K(x, y, z));
    return out;
  });
  console.log(JSON.stringify(r, null, 1));
  console.log("pageerrors:", errors.length, errors.slice(0, 2));
  console.log("logs:", logs.slice(0, 5));
  await browser.close();
})();
