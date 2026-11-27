// Reproduces the Chromebook failure: a stale/invalid saved kit id in localStorage (bwKit) must not stop the game.
const { open } = require("./harness");
(async () => {
  const bad = process.argv[3] || "knight";
  const { browser, page, errors } = await open(process.argv[2], { w: 1366, h: 657, init: `localStorage.setItem("bwKit", ${JSON.stringify(bad)}); localStorage.setItem("bwQ","abc");` });
  await page.waitForTimeout(300);
  const panel = await page.evaluate(() => { const d = document.getElementById("early-diag"); return d ? d.textContent.split("\n").slice(0, 6).join(" | ").slice(0, 300) : null });
  const kits = await page.evaluate(() => document.querySelectorAll("[data-k]").length);
  console.log("bwKit=" + bad, "| kit buttons:", kits, "| error panel:", panel, "| page errors:", errors.slice(0, 2).map(e => e.split("\n")[0]));
  if (!kits) { await browser.close(); process.exit(1); }
  await page.click('[data-k="ninja"]');
  const sel = await page.evaluate(() => ({ sel: selKit, stored: localStorage.getItem("bwKit"), desc: $("kd").textContent.slice(0, 30) }));
  await page.click('[data-m="2"]');
  const run = await page.evaluate(() => { __frames(300); return { go, t: Math.round(time), kit: P.kit, v2: typeof V2, diag: V2.DIAG.list.length } });
  console.log("after click:", JSON.stringify(sel), "| run:", JSON.stringify(run));
  const ok = sel.sel === "ninja" && run.go === 1 && run.kit === "ninja" && !panel && run.v2 === "object";
  console.log(ok ? "PASS" : "FAIL");
  await browser.close(); process.exit(ok ? 0 : 1);
})();
