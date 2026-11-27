// Gameplay fixes: bot AI (dead-bed guard, stuck, mining blockers, lucky blocks), menu keys, TNT, drops, share loot, Melody.
const { open } = require("./harness");
const HTML = process.argv[2];
let fails = 0;
const ok = (name, cond, extra) => { if (!cond) fails++; console.log((cond ? "PASS " : "FAIL ") + name + (extra !== undefined ? "  " + JSON.stringify(extra) : "")); };
async function fresh(opts = {}) {
  const t = await open(HTML, { w: 1000, h: 600, ...opts });
  await t.page.click('[data-m="2"]');
  await t.page.evaluate(() => {
    __frames(30);
    window.plat = (x0, z0, w, d, y) => { for (let x = x0; x < x0 + w; x++) for (let z = z0; z < z0 + d; z++) if (!W.has(K(x, y - 1, z))) setB(x, y - 1, z, "w3", 0); };
    /* keep only the listed entities (and one far-away enemy so the match does not end) */
    window.iso = keep => { let far = null; for (const e of E) { if (keep.includes(e)) continue; if (!far && !keep.some(k => k.team === e.team)) { far = e; continue } e.alive = 0; e.out = 1; e.mesh.visible = false }
      if (far) { plat(300, 300, 6, 6, 80); far.p.set(302.5, 80, 302.5); far.v.set(0, 0, 0); far.ai.ord = { k: "defend" }; far.ai.hold = 9999; far.prot = 99 } };
    window.put_ = (e, x, y, z) => { e.p.set(x, y, z); e.v.set(0, 0, 0); };
  });
  return t;
}
(async () => {
  // ---------- 1. bots stop protecting a destroyed bed
  const guardRun = async dead => {
    const { browser, page } = await fresh();
    const r = await page.evaluate(dead => {
      const bot = E.find(e => e.team !== P.team && !e.isP), tm = TM[bot.team];
      iso([P, bot]); P.p.set(0, 60, 0); plat(-6, -6, 12, 12, 60);
      if (dead) killBed(bot.team, P);
      bot.inv.wool = 64; bot.inv.clay = 20; bot.ai.ord = { k: "defend" }; bot.ai.mode = "defend"; bot.ai.pl = 0; put_(bot, tm.sp.x, 10, tm.sp.z);
      const filled = () => tm.dc.filter(c => W.has(K(...c))).length;
      for (const c of tm.dc) if (W.has(K(...c))) delB(...c);
      const f0 = filled(); __frames(420);
      return { f0, f1: filled(), dc: tm.dc.length, bedAlive: tm.ba, wool: bot.inv.wool };
    }, dead);
    await browser.close(); return r;
  };
  const g1 = await guardRun(false), g2 = await guardRun(true);
  ok("control: with the bed alive a bot places defence blocks", g1.f1 > 0, g1);
  ok("after the bed is destroyed a bot places no defence blocks", g2.f1 === 0 && g2.bedAlive === 0 && g2.wool === 64, g2);

  // ---------- 2. stuck bots give up instead of staring across a gap
  {
    const { browser, page, errors } = await fresh();
    const r = await page.evaluate(() => {
      const bot = E.find(e => e.team !== P.team && !e.isP);
      iso([P, bot]); plat(0, 0, 5, 5, 60); plat(11, 0, 5, 5, 60);
      for (const k in bot.inv) bot.inv[k] = 0; bot.bow = 0; for (const k in bot.r) bot.r[k] = 0;
      put_(bot, 2.5, 60, 2.5); put_(P, 13.5, 60, 2.5); P.prot = 0; bot.prot = 0; bot.ai.ord = null; bot.ai.mode = "farm"; bot.ai.hold = 99;
      __frames(60); const early = { en: !!bot.ai.en, gave: V2.GP.gaveUp | 0 };
      __frames(420);
      return { early, gave: V2.GP.gaveUp | 0, ignP: !!(bot.ai.ig && bot.ai.ig.get(P) > time), y: bot.p.y, x: bot.p.x, en: !!bot.ai.en, mode: bot.ai.mode };
    });
    ok("a bot with nothing to cross a gap with gives up on that enemy (not frozen forever)", r.early.en && r.early.gave === 0 && r.gave >= 1 && r.ignP, r);
    ok("...and does not walk off the edge", r.y > 58, r);
    ok("no page errors (stuck test)", errors.length === 0, errors.slice(0, 2));
    await browser.close();
  }

  // ---------- 3. bots dig through walls: a boxed-in player is no longer safe
  {
    const { browser, page, errors } = await fresh();
    const r = await page.evaluate(() => {
      const bot = E.find(e => e.team !== P.team && !e.isP);
      iso([P, bot]); plat(-12, -6, 28, 13, 60);
      put_(P, 5.5, 60, 0.5); put_(bot, -2, 60, 0.5); P.prot = 0; bot.prot = 0; bot.ai.ord = null; bot.ai.hold = 99; bot.sw = 1;
      const box = []; for (let x = 4; x <= 6; x++) for (let z = -1; z <= 1; z++) for (let y = 60; y <= 62; y++) { if (x === 5 && z === 0 && y < 62) continue; setB(x, y, z, "w0", 1); box.push([x, y, z]) }
      const left = () => box.filter(c => W.has(K(...c))).length, n0 = left();
      let seen = 0; for (let i = 0; i < 900; i++) { __frames(1); if (P.hp < 20) { seen = 1; break } }
      return { n0, n1: left(), hp: P.hp, dist: Math.hypot(bot.p.x - P.p.x, bot.p.z - P.p.z), seen, frames: 0 };
    });
    ok("bot mines through the box walls", r.n1 < r.n0, r);
    ok("...and reaches / hurts the boxed-in player", r.seen === 1 || r.dist < 3.6, r);
    ok("no page errors (box test)", errors.length === 0, errors.slice(0, 2));
    await browser.close();
  }

  // ---------- 4. bots break lucky blocks
  {
    const { browser, page, errors } = await fresh();
    const r = await page.evaluate(() => {
      const bot = E.find(e => e.team !== P.team && !e.isP);
      iso([P, bot]); plat(-10, -6, 24, 12, 60); put_(P, 40, 60, 40); put_(bot, -6, 60, 0.5); P.prot = 0; bot.prot = 0;
      setB(3, 60, 0, "lucky", 0);
      V2.GP.LK.t = -9; const L = V2.GP.findLucky(bot);
      let picks = 0; for (let i = 0; i < 80; i++) { bot.ai.hold = 0; bot.ai.ord = null; bot.ai.mode = "farm"; bot.ai.lk = null; plan(bot, 0); if (bot.ai.mode === "lucky") picks++ }
      bot.ai.mode = "lucky"; bot.ai.lk = L; bot.ai.lt0 = 0; bot.ai.hold = 20; bot.ai.pl = 99; bot.ai.en = null;
      const res0 = bot.r.iron + bot.r.gold + bot.r.dia + bot.r.em;
      __frames(420);
      return { L, picks, gone: !W.has(K(3, 60, 0)), log: document.getElementById("log").textContent, mode: bot.ai.mode, near: Math.hypot(bot.p.x - 3, bot.p.z) };
    });
    ok("findLucky sees the block", r.L && r.L.x === 3 && r.L.y === 60, r.L);
    ok("plan sometimes sends bots after lucky blocks", r.picks > 5, r.picks);
    ok("the bot walks up and breaks it", r.gone && /lucky/i.test(r.log), { gone: r.gone, log: r.log.slice(0, 80) });
    ok("...then goes back to normal tasks", r.mode !== "lucky", r.mode);
    ok("no page errors (lucky test)", errors.length === 0, errors.slice(0, 2));
    await browser.close();
  }

  // ---------- 5. keys: Esc closes any menu, movement can't latch
  {
    const { browser, page, errors } = await fresh();
    const kp = page.keyboard;
    await page.evaluate(() => { P.prot = 99; put_(P, 0, 10, 0) });
    await kp.down("w"); let ks1 = await page.evaluate(() => ks.KeyW | 0); await kp.up("w"); let ks2 = await page.evaluate(() => ks.KeyW | 0);
    ok("control: W sets/clears the key state", ks1 === 1 && ks2 === 0, [ks1, ks2]);
    // menu open, key pressed inside the menu, menu closed with Esc, key still physically down
    await page.evaluate(() => { tg("cmd"); __frames(3) });
    await kp.down("w"); const kIn = await page.evaluate(() => ({ ks: ks.KeyW | 0, open: !document.getElementById("cmd").hidden }));
    await kp.press("Escape");
    const after = await page.evaluate(() => { const p0 = { x: P.p.x, z: P.p.z }; __frames(40); return { hidden: document.getElementById("cmd").hidden, ks: ks.KeyW | 0, moved: Math.hypot(P.p.x - p0.x, P.p.z - p0.z) } });
    await kp.up("w");
    ok("a key pressed while a menu is open is ignored", kIn.open && kIn.ks === 0, kIn);
    ok("Esc closes the team menu", after.hidden === true);
    ok("after closing, the player does not walk by itself", after.moved < .05 && after.ks === 0, after);
    // key held, then menu opened: no latch either
    await kp.down("w"); await page.evaluate(() => { __frames(5); tg("cmd"); __frames(5) });
    const held = await page.evaluate(() => ks.KeyW | 0); await kp.up("w");
    await page.evaluate(() => { document.getElementById("cmd").hidden = true; __frames(5) });
    const held2 = await page.evaluate(() => { const p0 = { x: P.p.x, z: P.p.z }; __frames(40); return Math.hypot(P.p.x - p0.x, P.p.z - p0.z) });
    ok("holding a key while opening a menu clears it", held === 0, held);
    ok("...and nothing drifts afterwards", held2 < .05, held2);
    // shop menu too (opened directly: needs a shopkeeper nearby in real play)
    await page.evaluate(() => { document.getElementById("shop").hidden = false; });
    await kp.press("Escape");
    ok("Esc closes the shop", await page.evaluate(() => document.getElementById("shop").hidden));
    await kp.press("Escape"); // nothing open: must not throw
    ok("no page errors (key test)", errors.length === 0, errors.slice(0, 2));
    await browser.close();
  }

  // ---------- 6. TNT
  {
    const { browser, page, errors } = await fresh();
    const r = await page.evaluate(() => {
      const out = {}; P.prot = 99; put_(P, 0, 60, 0); plat(-8, -8, 16, 16, 60);
      for (const e of E) if (e !== P) e.ai.hold = 999;
      P.inv.tnt = 5; P.yaw = 0; P.pitch = 0;
      const eye = new T.Vector3(0, 61.62, 0), dir = new T.Vector3(0, 0, -1);
      use(P, "tnt", eye, dir, null);                              // thin air
      let q = PR.find(x => x.k === "tnt"); out.placed = !!q; out.y0 = q && q.p.y; out.left = P.inv.tnt;
      __frames(10); out.y10 = q.p.y; out.meshY10 = q.m.position.y;
      __frames(60); out.yRest = q.p.y; out.meshRest = q.m.position.y;
      // placed against a wall in the air also falls
      sel = 0; return out;
    });
    ok("TNT can be placed in thin air in front of you", r.placed && r.left === 4, r);
    ok("TNT falls (mesh follows the physics body)", r.y10 < r.y0 - .3 && Math.abs(r.meshY10 - r.y10) < 1e-6, r);
    ok("TNT lands on the platform (centre half a block above it)", Math.abs(r.yRest - 60.5) < .02 && Math.abs(r.meshRest - 60.5) < .02, r.yRest);
    // blast removes the TNT and breaks an exposed enemy bed; obsidian cover protects it
    const rb = await page.evaluate(() => {
      const out = {}; const t = TM.findIndex((t, i) => i !== P.team && t.ba), tm = TM[t], c = tm.bed[0];
      for (const e of E) if (e !== P) { e.prot = 99 }
      proj(P, "tnt", new T.Vector3(c[0] + .5, c[1] + 2.5, c[2] + .5), new T.Vector3(), 0);
      const q = PR[PR.length - 1]; __frames(25); out.fallY = q.p.y;
      __frames(230); out.bedAlive = tm.ba; out.tnts = PR.filter(x => x.k === "tnt").length;
      const t2 = TM.findIndex((tt, i) => i !== P.team && i !== t && tt.ba), tm2 = TM[t2];
      if (t2 >= 0) { for (const b of tm2.bed) { for (let dy = 1; dy <= 3; dy++) if (W.has(K(b[0], b[1] + dy, b[2]))) delB(b[0], b[1] + dy, b[2]); setB(b[0], b[1] + 1, b[2], "obs", 1) } const d = tm2.bed[0]; proj(P, "tnt", new T.Vector3(d[0] + .5, d[1] + 2.9, d[2] + .5), new T.Vector3(), 0); __frames(260); out.coveredAlive = tm2.ba }
      return out;
    });
    ok("TNT dropped from above lands on / blows up an exposed enemy bed", rb.fallY < 1e3 && rb.bedAlive === 0 && rb.tnts === 0, rb);
    ok("a bed covered by obsidian survives the same blast", rb.coveredAlive === 1, rb.coveredAlive);
    // held model size
    const hs = await page.evaluate(() => { P.inv.tnt = 2; sel = slots(P).findIndex(s => s.id === "tnt"); __frames(20); const it = V2.FP.items[hand.k]; return { found: sel >= 0, s: it && it.o.scale.x, vis: it && it.o.visible } });
    ok("held TNT is small enough not to block the view", hs.found && hs.s > 0 && hs.s <= .35, hs);
    ok("no page errors (TNT test)", errors.length === 0, errors.slice(0, 2));
    await browser.close();
  }

  // ---------- 7. drops
  {
    const { browser, page, errors } = await fresh();
    const r = await page.evaluate(() => {
      const out = {}; P.prot = 99; put_(P, 0, 60, 0); plat(-10, -10, 20, 20, 60); for (const e of E) if (e !== P) { e.ai.hold = 999 }
      P.inv.wool = 10; sel = slots(P).findIndex(s => s.id === "wool"); __frames(5);
      out.n = V2.GP.dropSel(false); out.wool = P.inv.wool; out.di = V2.GP.DI.length;
      __frames(40); out.stillOnGround = V2.GP.DI.length === 1 && P.inv.wool === 9; out.y = V2.GP.DI[0] && V2.GP.DI[0].y;
      __frames(160); const dd = V2.GP.DI[0]; out.farFromMe = Math.hypot(dd.x - P.p.x, dd.z - P.p.z) > 1.6; out.stays = P.inv.wool === 9; put_(P, dd.x, 60, dd.z); __frames(10); out.back = P.inv.wool; out.di2 = V2.GP.DI.length;
      P.inv.tnt = 6; sel = slots(P).findIndex(s => s.id === "tnt"); __frames(2); V2.GP.dropSel(true); out.tntAll = P.inv.tnt;
      sel = 0; out.tool = V2.GP.dropSel(false); out.swKept = P.sw >= 0;
      P.r.iron = 25; out.res = V2.GP.dropRes(P, "iron", 10); out.ironLeft = P.r.iron; __frames(120); const rd = V2.GP.DI.find(x => x.kind === "res"); put_(P, rd.x, 60, rd.z); __frames(10); out.ironBack = P.r.iron;
      return out;
    });
    ok("G drops one item and it lands on the ground", r.n === 1 && r.wool === 9 && r.di === 1 && r.stillOnGround && r.y < 61, r);
    ok("a drop stays on the ground until you walk over it, then you pick it up", r.farFromMe && r.stays && r.back === 10 && r.di2 === 0, r);
    ok("Ctrl+G style whole-stack drop", r.tntAll === 0, r.tntAll);
    ok("tools can't be dropped", r.tool === 0 && r.swKept);
    ok("resources can be dropped and picked up again", r.res === 10 && r.ironLeft === 15 && r.ironBack === 25, r);
    ok("no page errors (drop test)", errors.length === 0, errors.slice(0, 2));
    await browser.close();
  }

  // ---------- 8. share loot
  {
    const { browser, page, errors } = await fresh();
    const r = await page.evaluate(() => {
      const out = {}, b = E.find(e => e.team === P.team && e !== P);
      iso([P, b]); plat(-14, -6, 30, 12, 60); put_(P, 0.5, 60, 0.5); put_(b, 11.5, 60, 0.5); P.prot = 0; b.prot = 0; b.ai.ord = null; b.ai.hold = 99;
      P.r.iron = 0; P.r.gold = 0; b.r.iron = 20; b.r.gold = 6; b.r.dia = 0; b.r.em = 0;
      giveAll(b); out.job = !!b.ai.sj; __frames(2); out.instant = P.r.iron + P.r.gold;
      let t = 0; while (b.ai.sj && t++ < 900) __frames(1); out.frames = t;
      out.dropped = V2.GP.DI.length; out.bLeft = [b.r.iron, b.r.gold];
      __frames(90); out.got = [P.r.iron, P.r.gold]; out.log = document.getElementById("log").textContent;
      out.dist = Math.hypot(b.p.x - P.p.x, b.p.z - P.p.z);
      return out;
    });
    ok("share loot starts a trip instead of teleporting resources", r.job && r.instant === 0, r);
    ok("the bot runs up and drops half of each resource", r.bLeft[0] === 10 && r.bLeft[1] === 3 && r.frames < 800, r);
    ok("the player picks the drop up", r.got[0] === 10 && r.got[1] === 3, r.got);
    ok("the bot says what it gave", /Here you go/.test(r.log), r.log.slice(0, 80));
    // while the player is dead: nothing moves, nothing is queued
    const d = await page.evaluate(() => {
      const out = {}, b = E.find(e => e.team === P.team && e !== P); b.r.iron = 30; b.r.gold = 5; const p0 = [P.r.iron, P.r.gold];
      P.alive = 0; P.rs = 100; out.msg0 = (giveAll(b), b.ai.sj); b.ai.share = 1; b.ai.ls = 0; __frames(600);
      out.sj = !!b.ai.sj; out.same = P.r.iron === p0[0] && P.r.gold === p0[1]; out.drops = V2.GP.DI.filter(x => x.rs === P).length; out.botKeeps = b.r.iron === 30;
      P.alive = 1; P.rs = 0; b.ai.ls = 0; __frames(5); out.alive2 = true;
      return out;
    });
    ok("a dead player gets no loot, and no trip is queued", !d.msg0 && !d.sj && d.same && d.drops === 0 && d.botKeeps, d);
    const e2 = await page.evaluate(() => {
      const out = {}, b = E.find(e => e.team === P.team && e !== P); b.ai.share = 0; b.r.iron = 12; b.r.gold = 0; b.ai.sj = null;
      put_(b, 11.5, 60, 0.5); giveAll(b); __frames(30); out.running = !!b.ai.sj; P.alive = 0; P.rs = 100; __frames(10); out.cleared = !b.ai.sj; P.alive = 1; P.rs = 0; return out;
    });
    ok("if the player dies mid-trip the bot stops", e2.running && e2.cleared, e2);
    ok("no page errors (share test)", errors.length === 0, errors.slice(0, 2));
    await browser.close();
  }

  // ---------- 9. Melody circle
  {
    const { browser, page, errors } = await fresh();
    const r = await page.evaluate(() => {
      const out = {}, k = KITS.find(x => x.id === "medic"); out.cd = k.cd; out.desc = k.d;
      const mate = E.find(e => e.team === P.team && e !== P), foe_ = E.find(e => e.team !== P.team);
      iso([P, mate, foe_]); plat(-20, -10, 40, 20, 60);
      P.kit = "medic"; mate.kit = "barb"; foe_.kit = "barb"; P.ab = 0; P.prot = 99; mate.prot = 99; foe_.prot = 99; put_(P, 0, 60, 0); put_(mate, 4, 60, 0); put_(foe_, 3, 60, 3);
      const far = E.find(e => e.team === P.team && e !== P && e !== mate);
      for (const e of [mate, foe_, P]) { e.ai.hold = 999; e.ai.ord = { k: "defend" }; }
      mate.hp = 3; foe_.hp = 3; P.hp = 3;
      const g0 = { m: mate.hp, f: foe_.hp, p: P.hp };
      ability(P); out.circle = V2.GP.circles.length; out.cdSet = P.ab;
      __frames(6); out.t0 = { m: mate.hp, p: P.hp, f: foe_.hp };
      __frames(75); out.t1 = { m: mate.hp, p: P.hp, f: foe_.hp };
      out.mesh = V2.GP.circles[0] && V2.GP.circles[0].m.material.opacity;
      __frames(400); out.gone = V2.GP.circles.length === 0;
      // a far ally is not healed
      mate.hp = 3; put_(mate, 14, 60, 0); P.ab = 0; ability(P); __frames(25); out.farHp = mate.hp;
      // percentage check: drain, then measure one tick on several runs
      const deltas = []; for (let i = 0; i < 12; i++) { P.hp = 1; P.ab = 0; mate.hp = 1; put_(mate, 2, 60, 0); P.p.set(0, 60, 0); const c0 = V2.GP.circles.length; ability(P); __frames(2); deltas.push(+(P.hp - 1).toFixed(2)); V2.GP.circles.forEach(c => c.t = 99); __frames(3); }
      out.deltas = deltas; return out;
    });
    ok("Melody: 11 second cooldown + new description", r.cd === 11 && /magic circle/i.test(r.desc) && r.cdSet >= 10.9, [r.cd, r.cdSet]);
    ok("Melody: ability creates a circle that heals allies in it, you included, and not enemies", r.circle === 1 && r.t0.m > 3.5 && r.t0.p > 3.5 && r.t1.m > r.t0.m && r.t1.f < 3.6, r.t0);
    ok("Melody: circle fades out after about 5 seconds", r.gone === true);
    ok("Melody: allies outside the radius are not healed", r.farHp < 3.6, r.farHp);
    const lo = Math.min(...r.deltas), hi = Math.max(...r.deltas);
    ok("Melody: each tick heals 15-50% of 20 HP (3-10 HP)", lo >= 2.99 && hi <= 10.01 && hi - lo > 1, { lo, hi });
    ok("no page errors (Melody test)", errors.length === 0, errors.slice(0, 2));
    await browser.close();
  }
  console.log(fails ? "\nFAILED: " + fails : "\nALL PASSED");
  process.exit(fails ? 1 : 0);
})();
