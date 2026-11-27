const { open } = require("./harness");
const ORIG = "/mnt/user-data/uploads/lucky-block-bedwars_3_.html", V2F = "/tmp/claude-0/-home-claude/241e0981-eeb6-5454-82d6-2294ecd12d85/scratchpad/lucky-block-bedwars-v2.html";
(async () => {
  for (const [name, file, q] of [["original", ORIG], ["V2 Low", V2F, 0], ["V2 Medium", V2F, 1], ["V2 High", V2F, 2]]) {
    const { browser, page, errors } = await open(file);
    if (q !== undefined) await page.click(`[data-q="${q}"]`);
    await page.click('[data-m="4"]');
    const r = await page.evaluate(() => { __frames(180); let vis = 0, inst = 0; sc.traverse(o => { let v = true; for (let n = o; n; n = n.parent) if (n.visible === false) { v = false; break } if (v && (o.isMesh || o.isSprite)) { vis++; if (o.isInstancedMesh) inst++ } }); return { visibleMeshes: vis, instanced: inst } });
    console.log(name.padEnd(10), JSON.stringify(r), "errors:", errors.length);
    await browser.close();
  }
})();
