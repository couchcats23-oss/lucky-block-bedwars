// Early-guard scenarios: CDN blocked / fallback / WebGL missing / antialias refused.
const fs = require("fs"), path = require("path");
const { chromium } = require("/opt/npm-tools/node_modules/playwright");
const MOCK = fs.readFileSync(path.join(__dirname, "mock-three.js"), "utf8");
const HTML = process.argv[2];
const CROS = "Mozilla/5.0 (X11; CrOS x86_64 14541.0.0) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36";
async function run(name, { serve = ["cdnjs", "jsdelivr", "unpkg"], init, ua }) {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 657 }, userAgent: ua });
  const page = await ctx.newPage(); const errors = [];
  page.on("pageerror", e => errors.push(String(e.message || e).slice(0, 120)));
  await page.route(/three\.min\.js/, r => { const u = r.request().url(); const host = /cdnjs/.test(u) ? "cdnjs" : /jsdelivr/.test(u) ? "jsdelivr" : "unpkg"; serve.includes(host) ? r.fulfill({ body: MOCK, contentType: "application/javascript" }) : r.abort(); });
  await page.addInitScript(() => { window.requestAnimationFrame = cb => { window.__raf = cb; return 1; }; window.__frames = n => { for (let i = 0; i < n; i++) window.__raf && window.__raf(); }; });
  if (init) await page.addInitScript(init);
  await page.goto("file://" + HTML); await page.waitForTimeout(300);
  const r = await page.evaluate(() => {
    const d = document.getElementById("early-diag"), out = { panel: d ? d.textContent.split("\n").slice(0, 14).join(" | ").slice(0, 900) : null, three: typeof THREE !== "undefined", kits: document.querySelectorAll("[data-k]").length, opts: JSON.stringify(window.__rOpts || window.__glOpts || null) };
    return out;
  });
  if (r.kits) { await page.click('[data-k="arch"]'); await page.click('[data-m="2"]'); r.run = await page.evaluate(() => { __frames(200); return { go, t: Math.round(time), sel: selKit, v2diag: V2.DIAG.list.length } }); }
  console.log(name.padEnd(18), JSON.stringify(r), errors.length ? "pageerrors:" + JSON.stringify(errors) : "");
  await page.screenshot({ path: path.join(__dirname, "..", "shots", "cdn_" + name + ".png") });
  await browser.close();
}
(async () => {
  const strong = () => { Object.defineProperty(navigator, "hardwareConcurrency", { get: () => 8 }); Object.defineProperty(navigator, "deviceMemory", { get: () => 8 }); };
  await run("strong-normal", { init: strong });
  await run("strong-aa-refused", { init: () => { Object.defineProperty(navigator, "hardwareConcurrency", { get: () => 8 }); Object.defineProperty(navigator, "deviceMemory", { get: () => 8 }); window.__noaa = 1; } });
  await run("normal-cros", { ua: CROS, init: () => Object.defineProperty(navigator, "hardwareConcurrency", { get: () => 2 }) });
  await run("normal-desktop", {});
  await run("cdnjs-blocked", { serve: ["jsdelivr"] });
  await run("only-unpkg", { serve: ["unpkg"] });
  await run("all-blocked", { serve: [] });
  await run("no-webgl", { init: () => { window.__nogl = 1; } });
  await run("antialias-refused", { init: () => { window.__noaa = 1; } });
})();
