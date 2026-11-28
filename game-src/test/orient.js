// Phone landscape: fullscreen + orientation lock on a play tap, and the turn-sideways cover in portrait.
const { open } = require("./harness");
const path = require("path");
let fails = 0;
const ok = (n, c, x) => { if (!c) fails++; console.log((c ? "PASS " : "FAIL ") + n + (x !== undefined ? "  " + JSON.stringify(x) : "")); };
const init = `window.__calls=[];Element.prototype.requestFullscreen=function(){window.__calls.push("fullscreen");return Promise.resolve()};
try{Object.defineProperty(screen.orientation,"lock",{value:o=>{window.__calls.push("lock:"+o);return Promise.resolve()},configurable:true})}catch(e){screen.orientation.lock=o=>{window.__calls.push("lock:"+o);return Promise.resolve()}}`;
(async () => {
  const html = path.resolve(process.argv[2]);
  /* phone held upright */
  let { browser, page, errors } = await open(html, { w: 390, h: 780, touch: true, init });
  const vis = () => page.evaluate(() => { const r = document.getElementById("orient"); return !!r && getComputedStyle(r).display !== "none" });
  ok("portrait phone: turn-sideways cover is shown", await vis());
  ok("portrait cover is on top of everything", await page.evaluate(() => { const r = document.getElementById("orient").getBoundingClientRect(); const e = document.elementFromPoint(r.width / 2, r.height / 2); return !!e.closest("#orient") }));
  await page.click("#orientb");
  let calls = await page.evaluate(() => window.__calls);
  ok("'Rotate for me' goes fullscreen then locks landscape", calls.join() === "fullscreen,lock:landscape", calls);
  await page.setViewportSize({ width: 780, height: 390 });
  ok("rotated to landscape: cover disappears", !(await vis()));
  await page.evaluate(() => { window.__calls.length = 0 });
  await page.click('[data-m="2"]');
  calls = await page.evaluate(() => window.__calls);
  ok("tapping an offline mode requests fullscreen + landscape lock", calls.join() === "fullscreen,lock:landscape", calls);
  ok("game starts normally", await page.evaluate(() => { __frames(20); return typeof go !== "undefined" ? !!go : !document.getElementById("menu").offsetParent }));
  ok("no page errors (phone)", errors.length === 0, errors.slice(0, 2));
  await browser.close();
  /* desktop: nothing happens */
  ({ browser, page, errors } = await open(html, { w: 1366, h: 657, init }));
  ok("desktop: no cover element", await page.evaluate(() => !document.getElementById("orient")));
  await page.click('[data-m="2"]');
  ok("desktop: no fullscreen / lock calls", (await page.evaluate(() => window.__calls)).length === 0);
  ok("no page errors (desktop)", errors.length === 0, errors.slice(0, 2));
  await browser.close();
  console.log(fails ? "FAILED " + fails : "ALL PASSED"); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2) });
