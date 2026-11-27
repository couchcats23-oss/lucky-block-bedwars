const { open } = require("./harness");
const HTML = process.argv[2] || "/tmp/claude-0/-home-claude/241e0981-eeb6-5454-82d6-2294ecd12d85/scratchpad/lucky-block-bedwars-v2.html";
(async () => {
  const { browser, page, errors, logs } = await open(HTML);
  const out = (t, v) => console.log(t.padEnd(34), typeof v === "string" ? v : JSON.stringify(v));
  out("menu loaded; pack:", await page.evaluate(() => typeof V2 + " QL=" + V2.QL));
  for (const q of [0, 1, 2]) { await page.click(`[data-q="${q}"]`); }
  out("quality after clicks:", await page.evaluate(() => V2.QL));
  await page.click('[data-m="2"]');
  out("frames 600:", await page.evaluate(() => { __frames(600); return { t: Math.round(time), alive: E.filter(e => e.alive).length, ents: E.length, ps: V2.PS.c, pa: V2.PA.c }; }));
  out("errors so far:", errors.length ? errors.slice(0, 3) : "none");
  out("warn logs:", logs.slice(0, 8));
  await browser.close();
})();
