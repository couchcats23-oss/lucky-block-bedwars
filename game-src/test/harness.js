// Shared Playwright harness: loads a game HTML in Chromium with the mock THREE, a manual rAF pump and error capture.
const fs = require("fs"), path = require("path");
const { chromium } = require("/opt/npm-tools/node_modules/playwright");
const MOCK = fs.readFileSync(path.join(__dirname, "mock-three.js"), "utf8");

async function open(htmlPath, opts = {}) {
  const browser = await chromium.launch({ args: ["--autoplay-policy=no-user-gesture-required", "--use-fake-ui-for-media-stream"].concat(opts.args || []) });
  const ctx = await browser.newContext({ viewport: { width: opts.w || 1280, height: opts.h || 720 }, hasTouch: !!opts.touch, isMobile: !!opts.touch, deviceScaleFactor: opts.dsf || 1, userAgent: opts.ua || undefined });
  const page = await ctx.newPage();
  const errors = [], logs = [];
  page.on("pageerror", e => errors.push(String(e.stack || e)));
  page.on("console", m => { if (m.type() === "error" || m.type() === "warning") logs.push(m.type() + ": " + m.text()); else if (opts.verbose) logs.push(m.text()); });
  await page.route("**/three.min.js", r => r.fulfill({ body: MOCK, contentType: "application/javascript" }));
  await page.addInitScript(() => {
    window.__rafs = [];
    window.requestAnimationFrame = cb => { window.__raf = cb; return 1; };
    window.__frames = (n, dt) => { if (dt) window.__dt = dt; for (let i = 0; i < n; i++) window.__raf && window.__raf(); };
  });
  if (opts.init) await page.addInitScript(opts.init);
  await page.goto("file://" + htmlPath + (opts.query || ""));
  return { browser, page, errors, logs };
}
/* composite screenshot: software-render the 3D scene into the game's own canvas, then screenshot page (HUD on top) */
async function shot(page, file, o = {}) {
  await page.evaluate(({ q, ss, cull }) => { __soft.present(sc, cam, rn.domElement, { q, ss, cull, overlay: (window.V2 && V2.FP && V2.FP.on) ? [V2.FP.scene] : null }); }, { q: o.q || 1, ss: o.ss || 1, cull: o.cull || 120 });
  await page.screenshot({ path: file });
}
module.exports = { open, shot };
