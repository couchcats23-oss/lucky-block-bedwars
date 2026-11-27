// Chromebook-path test: CrOS UA, 2 cores, no touch, ~1366x657 viewport, Low graphics default.
const { open, shot } = require("./harness");
const UA = "Mozilla/5.0 (X11; CrOS x86_64 14541.0.0) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36";
(async () => {
  const mode = process.argv[3] || "plain";
  const init = mode === "nostorage"
    ? () => { const t = () => { throw new DOMException("denied", "SecurityError") }; Object.defineProperty(window, "localStorage", { get: t }); Object.defineProperty(window, "sessionStorage", { get: t }); Object.defineProperty(navigator, "hardwareConcurrency", { get: () => 2 }); }
    : () => { Object.defineProperty(navigator, "hardwareConcurrency", { get: () => 2 }); };
  const { browser, page, errors, logs } = await open(process.argv[2], { w: 1366, h: 657, touch: false, dsf: 1, ua: UA, init });
  await page.waitForTimeout(300);
  const st = await page.evaluate(() => ({ QL: V2.QL, TC, go, sel: typeof selKit !== "undefined" ? selKit : null, kits: document.querySelectorAll("[data-k]").length }));
  console.log("mode", mode, JSON.stringify(st));
  await page.click('[data-k="arch"]').catch(e => console.log("click fail", String(e).slice(0, 200)));
  console.log("sel after click", await page.evaluate(() => selKit));
  await page.click('[data-m="2"]');
  const r = await page.evaluate(() => { __frames(300); return { go, t: Math.round(time), alive: E.filter(e => e.alive).length, QL: V2.QL, diag: V2.DIAG.list.map(x => x.tag + ":" + x.msg).slice(0, 5), tris: V2.DIAG.tris, fp: V2.FP.on, step: V2.DIAG.stepErr } });
  console.log("after 300 frames", JSON.stringify(r));
  console.log("errors", errors.slice(0, 3), "logs", logs.slice(0, 5));
  await browser.close();
})();
