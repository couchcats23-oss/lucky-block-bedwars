// Bots and the player must share one block reach (5.6 from the eye, like the player's own ray).
const { open } = require("./harness");
const HTML = require("path").resolve(process.argv[2]);
let fails = 0;
const ok = (name, cond, extra) => { if (!cond) fails++; console.log((cond ? "PASS " : "FAIL ") + name + (extra !== undefined ? "  " + JSON.stringify(extra) : "")); };
(async () => {
  let { browser, page, errors } = await open(HTML, { w: 1000, h: 600 });
  await page.click('[data-m="2"]');
  const setup = () => page.evaluate(() => {
    __frames(30);
    window.plat = (x0, z0, w, d, y) => { for (let x = x0; x < x0 + w; x++) for (let z = z0; z < z0 + d; z++) if (!W.has(K(x, y - 1, z))) setB(x, y - 1, z, "w3", 0) };
    window.rdist = (e, b) => { const ex = e.p.x, ey = e.p.y + 1.62, ez = e.p.z; return Math.hypot(Math.max(b.x - ex, 0, ex - (b.x + 1)), Math.max(b.y - ey, 0, ey - (b.y + 1)), Math.max(b.z - ez, 0, ez - (b.z + 1))) };
    for (const e of E) { e.prot = 99; if (!e.isP) e.ai.hold = 999 }
  });
  await setup();
  // ---- 1. direct mine()/put() calls on a bot
  const r1 = await page.evaluate(() => {
    const bot = E.find(e => e.team !== P.team && !e.isP);
    bot.p.set(0, 30, 0); bot.v.set(0, 0, 0); bot.pk = 3; plat(-12, -12, 24, 24, 30); bot.inv.wool = 99; __frames(2);
    const res = [];
    for (const d of [2, 4, 5.2, 5.5, 5.8, 6.2, 8, 12]) {
      const x = Math.round(d), y = 31; // block d away along x at foot height-ish
      const key = K(x, y + 1, 3); delB(x, y + 1, 3); setB(x, y + 1, 3, "w1", 1);
      const b = W.get(key); if (!b) { res.push([d, -1, false]); continue } const dd = +rdist(bot, b).toFixed(2);
      let pr = 0; for (let i = 0; i < 40; i++) pr = mine(bot, b, .5);
      const gone = !W.has(key); res.push([d, dd, gone]); if (!gone) delB(x, y + 1, 3);
    }
    const puts = [];
    for (const d of [3, 5, 7, 10]) { const x = d, y = 30, z = -4; const before = W.has(K(x, y, z)); const okp = put(bot, x, y, z, "wool"); const fake = { x, y, z }; puts.push([d, +rdist(bot, fake).toFixed(2), !!okp]); if (okp) delB(x, y, z) }
    return { res, puts };
  });
  for (const [d, dd, gone] of r1.res) ok(`bot mine() at ${dd} blocks: ${dd <= 5.6 ? "reaches it" : "can't reach it"}`, dd <= 5.6 ? gone : !gone, { d, dd, gone });
  for (const [d, dd, okp] of r1.puts) ok(`bot put() at ${dd} blocks: ${dd <= 5.6 ? "allowed" : "refused"}`, dd <= 5.6 ? okp : !okp, { d, dd, okp });
  // ---- 2. the player's own reach is the same number
  const pr = await page.evaluate(() => { const o = new THREE.Vector3(0, 31.62, 0), d = new THREE.Vector3(1, 0, 0); setB(5, 31, 0, "w1", 1); setB(6, 31, 0, "w1", 1); const h = ray(o, d, 5.6); delB(5, 31, 0); delB(6, 31, 0); return h && h.x });
  ok("player ray reaches the block 5 away (reference)", pr === 5, pr);
  await browser.close();

  // ---- 3. tower scenario: player builds up, bot at the base. Nothing may be mined from out of reach.
  ({ browser, page, errors } = await open(HTML, { w: 1000, h: 600 }));
  await page.click('[data-m="2"]');
  await setup();
  const r3 = await page.evaluate(() => {
    const bot = E.find(e => e.team !== P.team && !e.isP); const log = [];
    bot.ai.hold = 0; bot.p.set(0, 30, 0); bot.v.set(0, 0, 0); bot.pk = 3; bot.sw = 1; plat(-14, -14, 28, 28, 30); bot.inv.wool = 0;
    for (const o of E) if (o !== bot && !o.isP && o !== bot) { o.p.set(60, 30, 60); o.ai.hold = 999 }
    // tower of wool 14 high, 3 blocks from the bot; player on top
    for (let y = 30; y < 40; y++) setB(3, y, 0, "w" + P.team, 1);
    P.p.set(3.5, 40, 0.5); P.v.set(0, 0, 0); P.hp = 20; P.prot = 0;
    const om = mine; const wm = function (e, b, dt) { const r = om.apply(this, arguments); if (e === bot && r > 0) log.push(+rdist(e, b).toFixed(2)); return r }; window.mine = wm;
    let done = 0; for (let i = 0; i < 700; i++) { __frames(1); P.p.set(3.5, 40.1, .5); P.v.set(0, 0, 0); done++ }
    window.mine = om;
    return { n: log.length, max: log.length ? Math.max(...log) : 0, intact: [...Array(10)].filter((_, i) => W.has(K(3, 30 + i, 0))).length };
  });
  ok("bot never mines the tower from beyond reach", r3.max <= 5.6 + 1e-6, r3);
  ok("tower above the bot's reach is untouched", r3.intact >= 5, r3);
  await browser.close();

  // ---- 4. whole-game soak: every block action by any bot is within reach
  ({ browser, page, errors } = await open(HTML, { w: 1000, h: 600 }));
  await page.click('[data-m="2"]');
  const r4 = await page.evaluate(() => {
    __frames(20);
    window.rdist = (e, b) => { const ex = e.p.x, ey = e.p.y + 1.62, ez = e.p.z; return Math.hypot(Math.max(b.x - ex, 0, ex - (b.x + 1)), Math.max(b.y - ey, 0, ey - (b.y + 1)), Math.max(b.z - ez, 0, ez - (b.z + 1))) };
    let max = 0, n = 0, np = 0, maxp = 0; const om = mine, op = put;
    window.mine = function (e, b, dt) { const r = om.apply(this, arguments); if (!e.isP && r > 0) { n++; let d; if (b.bed) { d = Math.min(...TM[b.team].bed.map(c => rdist(e, { x: c[0], y: c[1], z: c[2] }))) } else d = rdist(e, b); if (d > max) max = d } return r };
    window.put = function (e, x, y, z, id) { const r = op.apply(this, arguments); if (!e.isP && r) { np++; const d = rdist(e, { x, y, z }); if (d > maxp) maxp = d } return r };
    for (let i = 0; i < 40; i++) __frames(30);   // ~20 s of game time
    return { mines: n, maxMine: +max.toFixed(2), puts: np, maxPut: +maxp.toFixed(2) };
  });
  ok("soak: bot mining always within reach", r4.maxMine <= 5.6 + 1e-6, r4);
  ok("soak: bot placing always within reach", r4.maxPut <= 5.6 + 1e-6, r4);
  ok("no page errors", errors.length === 0, errors.slice(0, 2));
  await browser.close();
  console.log(fails ? "FAILURES: " + fails : "ALL PASS"); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
