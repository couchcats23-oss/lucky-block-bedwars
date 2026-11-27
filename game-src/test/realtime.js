// Real-time audio path (live AudioContext) + JS cost per frame, original vs V2.
const { open } = require("./harness");
const ORIG = "/mnt/user-data/uploads/lucky-block-bedwars_3_.html", V2F = process.argv[2] || "/tmp/claude-0/-home-claude/241e0981-eeb6-5454-82d6-2294ecd12d85/scratchpad/lucky-block-bedwars-v2.html";
(async () => {
  {
    const { browser, page, errors, logs } = await open(V2F);
    await page.click('[data-m="2"]');
    await page.evaluate(() => { __frames(5); V2.play("hit"); V2.play("explode", { x: 3, y: 10, z: 3 }, 1, 2, 1); V2.play("place", null, 1, "wood"); });
    await page.waitForTimeout(1500);
    const a = await page.evaluate(() => { __frames(60); return { state: V2.AU.ctx && V2.AU.ctx.state, t: V2.AU.ctx && +V2.AU.ctx.currentTime.toFixed(2), beats: V2.MUS.beat, dead: V2.AU.dead } });
    console.log("live audio:", JSON.stringify(a), "errors:", errors.length, logs.filter(l => /v2|audio/i.test(l)).slice(0, 3));
    // mute button silences everything
    await page.evaluate(() => document.getElementById("bmu").click()); const m = await page.evaluate(() => { const b = V2.MUS.beat; return { muted, label: document.getElementById("bmu").textContent } });
    console.log("mute toggle:", JSON.stringify(m));
    await browser.close();
  }
  for (const [name, file] of [["original", ORIG], ["V2 Low", V2F], ["V2 High", V2F]]) {
    const { browser, page, errors } = await open(file);
    if (name === "V2 Low") await page.click('[data-q="0"]'); if (name === "V2 High") await page.click('[data-q="2"]');
    await page.click('[data-m="4"]');                       // squads = 16 characters
    const r = await page.evaluate(() => { __frames(120); const t0 = performance.now(); for (let i = 0; i < 6000; i++) __raf(); const ms = (performance.now() - t0) / 6000; return { msPerFrame: +ms.toFixed(3), ents: E.length, meshes: (() => { let n = 0; sc.traverse(o => { if (o.isMesh || o.isSprite) n++ }); return n })() } });
    console.log(name.padEnd(9), JSON.stringify(r), "errors:", errors.length);
    await browser.close();
  }
})();
