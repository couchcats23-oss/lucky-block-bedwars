// Health displays: player hearts (must not depend on emoji colour) and bot/own nametag bars (must follow healing, regen and respawn).
const { open } = require("./harness");
const HTML = require("path").resolve(process.argv[2]);
let fails = 0;
const ok = (name, cond, extra) => { if (!cond) fails++; console.log((cond ? "PASS " : "FAIL ") + name + (extra !== undefined ? "  " + JSON.stringify(extra) : "")); };
(async () => {
  for (const touch of [false, true]) {
    const { browser, page, errors } = await open(HTML, { w: touch ? 850 : 1366, h: touch ? 306 : 657, touch });
    await page.click('[data-m="2"]');
    const T = touch ? "touch " : "desktop ";
    await page.evaluate(() => { __frames(40); for (const e of E) e.prot = 0; });
    // ---------- nametag bars on bots
    const bar = (idx) => page.evaluate(idx => { const b = E.filter(e => e.team !== P.team && !e.isP)[idx]; const g = b.tg_c.getContext("2d"); const px = x => { const d = g.getImageData(x, 48, 1, 1).data; return [d[0], d[1], d[2], d[3]] }; return { hp: +b.hp.toFixed(2), tk: b._tk, full: px(220), mid: px(60), tail: px(30) } }, idx);
    const full0 = await bar(0);
    await page.evaluate(() => { const b = E.filter(e => e.team !== P.team && !e.isP)[0]; for (const o of E) if (o !== b && !o.isP) o.ai.hold = 999; hurt(b, 14, P, 1, 0, 0); b.hit = 0; __frames(4) });
    const low = await bar(0);
    ok(T + "bot bar drops when damaged", low.tk < full0.tk && low.full[3] < 200 || low.full[1] < full0.full[1], { full0, low });
    await page.evaluate(() => { const b = E.filter(e => e.team !== P.team && !e.isP)[0]; b.hp = 20; __frames(4) });
    const healed = await bar(0);
    ok(T + "bot bar refills after a heal (potion / Melody / lucky block)", healed.tk === 40 && healed.full[1] > 150 && healed.full[0] < 120, healed);
    // natural regen: bar follows it too
    await page.evaluate(() => { const b = E.filter(e => e.team !== P.team && !e.isP)[1]; b.hp = 4; __frames(2); b._seen = b._tk; b.hp = 12; __frames(3); });
    const regen = await page.evaluate(() => { const b = E.filter(e => e.team !== P.team && !e.isP)[1]; return { tk: b._tk, want: Math.ceil(b.hp * 2) } });
    ok(T + "bar follows any hp change, not just damage", Math.abs(regen.tk - regen.want) <= 1, regen);
    // respawn: spawn() sets hp 20 without hurt()
    await page.evaluate(() => { const b = E.filter(e => e.team !== P.team && !e.isP)[2]; hurt(b, 30, P, 1, 0, 0); __frames(3); b.rs = .01; for (let i = 0; i < 8; i++) __frames(5); });
    const resp = await page.evaluate(() => { const b = E.filter(e => e.team !== P.team && !e.isP)[2]; return { alive: b.alive, hp: +b.hp.toFixed(1), tk: b._tk } });
    ok(T + "bar is full again after respawn", resp.alive && resp.tk === Math.ceil(resp.hp * 2) && resp.hp > 15, resp);
    // ---------- player hearts
    const hearts = () => page.evaluate(() => { const h = $("hp"), q = c => h.querySelectorAll(c).length; return { full: q(".hh.f"), half: q(".hh.h"), empty: q(".hh.e"), glyph: /❤/.test(h.textContent), bar: !!h.querySelector(".hb"), txt: h.textContent.replace(/\s+/g, " ").trim().slice(0, 30), w: h.getBoundingClientRect().width | 0 } });
    if (!touch) {
      await page.evaluate(() => { P.prot = 0; P.hp = 20; __frames(6) });
      let h = await hearts(); ok(T + "20 hp = 10 full hearts, drawn as shapes (no emoji glyph)", h.full === 10 && h.half === 0 && h.empty === 0 && !h.glyph, h);
      await page.evaluate(() => { P.hp = 13; __frames(2) }); h = await hearts();
      ok(T + "13 hp = 6 full + 1 half + 3 empty", h.full === 6 && h.half === 1 && h.empty === 3, h);
      await page.evaluate(() => { P.hp = 1; __frames(2) }); h = await hearts(); ok(T + "1 hp = one half heart", h.full === 0 && h.half === 1 && h.empty === 9, h);
      await page.evaluate(() => { P.hp = 20; P.hit = 0; P.prot = 0; __frames(2); hurt(P, 8, E.find(e => e.team !== P.team && !e.isP), 1, 0, 0); __frames(1) }); h = await hearts();
      const php = await page.evaluate(() => P.hp), wantFull = Math.floor(php / 2), wantHalf = php % 2 >= 0 && php - wantFull * 2 > 0 ? 1 : 0;
      ok(T + "hearts react on the very next frame after a hit (no waiting for the HUD tick)", php < 19 && h.full === wantFull && h.half === wantHalf && h.empty === 10 - wantFull - wantHalf, { php: +php.toFixed(2), h });
      const shake = await page.evaluate(() => $("hp").classList.contains("hit")); ok(T + "hearts shake when hit", shake);
      const sizes = await page.evaluate(() => { const r = document.querySelector("#hp .hh").getBoundingClientRect(); return [r.width | 0, r.height | 0] }); ok(T + "heart size readable", sizes[0] >= 14 && sizes[1] >= 14, sizes);
      const colors = await page.evaluate(() => { const f = getComputedStyle(document.querySelector("#hp .hh.f")).backgroundImage, e = getComputedStyle(document.querySelector("#hp .hh.e")).backgroundImage; return f !== e && f.includes("svg") && e.includes("svg") });
      ok(T + "full and empty hearts look different", colors);
      await page.evaluate(() => { P.hp = 20; P.ar = 2; __frames(4) }); h = await hearts(); ok(T + "armour still shown", await page.evaluate(() => !!document.querySelector("#hp .ar")), h);
    } else {
      await page.evaluate(() => { P.prot = 0; P.hp = 20; __frames(6); hurt(P, 8, E.find(e => e.team !== P.team && !e.isP), 1, 0, 0); __frames(1) });
      const w = await page.evaluate(() => { const i = document.querySelector("#hp .hb i"); return i ? parseFloat(i.style.width) : -1 });
      ok(T + "bar updates on the next frame after a hit", Math.abs(w - 60) < 4, w);
    }
    ok(T + "no page errors", errors.length === 0, errors.slice(0, 2));
    await browser.close();
  }
  console.log(fails ? "FAILURES: " + fails : "ALL PASS"); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
