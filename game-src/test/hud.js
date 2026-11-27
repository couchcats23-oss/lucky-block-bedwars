// phone HUD render + overlap audit. usage: node hud.js html outprefix [w h]
const { open, shot } = require("./harness");
const HTML = process.argv[2], OUT = process.argv[3], W = +(process.argv[4] || 850), H = +(process.argv[5] || 306);
(async () => {
  const { browser, page, errors } = await open(HTML, { w: W, h: H, touch: true, dsf: 1 });
  await page.evaluate(() => { localStorage.bwKit = "arch"; });
  await page.reload(); await page.waitForTimeout(100);
  await page.click('[data-m="2"]');
  await page.evaluate(() => {
    __frames(40);
    const me = P, g = gens[me.team * 2];
    for (const e of E) if (e !== me) { e.ai.hold = 999; e.prot = 0; }
    me.p.set(g.x + 3.2, 10, g.z + 3.2); me.yaw = Math.atan2(-(g.x - me.p.x), -(g.z - me.p.z)); me.pitch = -0.1; me.prot = 0;
    me.inv.arrow = 20; me.pk = 2; me.sw = 1; me.hp = 14; me.r.iron = 12; me.r.gold = 3; me.r.dia = 1; sel = 0; __frames(40);
    log("<b style='color:#6fe38a'>Kira</b> was shot by Rex"); log("Red bed destroyed!");
  });
  await shot(page, `${OUT}-a.png`, { q: 1 });
  // joystick + flyout open + shop visible + nine+ slots
  await page.evaluate(() => { $("bs").hidden = false; $("gear").click(); jt = 1; jx = 140; jy = 200; joy.x = .6; joy.y = -.5; for (const k of ["apple", "fire", "tnt", "pearl", "egg", "speed"]) P.inv[k] = 2; __frames(30); });
  await shot(page, `${OUT}-b.png`, { q: 1 });
  const rep = await page.evaluate(() => {
    const ids = ["hp", "res", "kit", "log", "sb", "gear", "top", "bs", "bar", "ba", "bu", "bj", "bk", "bq", "jb", "x", "msg"];
    const R = {};
    for (const id of ids) { const e = $(id); if (!e) continue; const cs = getComputedStyle(e); if (cs.display === "none" || e.hidden) continue; const r = e.getBoundingClientRect(); if (r.width * r.height === 0) continue; R[id] = [Math.round(r.left), Math.round(r.top), Math.round(r.right), Math.round(r.bottom)]; }
    const bad = [], k = Object.keys(R);
    for (let i = 0; i < k.length; i++) for (let j = i + 1; j < k.length; j++) { const a = R[k[i]], b = R[k[j]]; if (a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3]) bad.push(k[i] + "x" + k[j]); }
    return { R, bad, vw: innerWidth, vh: innerHeight, u: getComputedStyle(document.documentElement).getPropertyValue("--u") };
  });
  console.log(JSON.stringify(rep));
  console.log("errors", errors.length, errors.slice(0, 3));
  await browser.close();
})();
