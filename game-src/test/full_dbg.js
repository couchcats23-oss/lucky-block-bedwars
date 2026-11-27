const { open } = require("./harness");
const HTML = process.argv[2] || "/tmp/claude-0/-home-claude/241e0981-eeb6-5454-82d6-2294ecd12d85/scratchpad/lucky-block-bedwars-v2.html";
let fails = 0;
const ok = (name, cond, extra) => { if (!cond) fails++; console.log((cond ? "PASS " : "FAIL ") + name + (extra !== undefined ? "  " + JSON.stringify(extra) : "")); };
(async () => {
  const { browser, page, errors, logs } = await open(HTML);
  await page.click('[data-q="1"]'); await page.click('[data-m="2"]');
  await page.evaluate(() => __frames(60));
  // helper: run named steps in the page, collect thrown errors
  const run = async (name, fn, ...args) => {
    const r = await page.evaluate(([src, args]) => { try { const f = eval("(" + src + ")"); return { v: f(...args) }; } catch (e) { return { err: String(e && e.stack || e).split("\n").slice(0, 3).join(" | ") }; } }, [fn.toString(), args]);
    if (r.err) { fails++; console.log("FAIL " + name + "  THROW " + r.err); } return r.v;
  };

  // ---- original bugs are fixed
  ok("sound: au() now returns an AudioContext", await run("au", () => { const c = au(); return !!c && typeof c.createGain === "function" && !Array.isArray(c) }));
  ok("wood block can be broken", await run("wood", () => { P.inv.wood = 4; const x = Math.floor(P.p.x) + 3, y = 10, z = Math.floor(P.p.z); setB(x, y, z, "wood", 1); mine(P, W.get(K(x, y, z)), 99); return !W.get(K(x, y, z)) }));

  // ---- combat pipeline
  const r1 = await run("melee hit", () => {
    const en = E.find(e => e.team !== P.team); en.p.set(P.p.x, P.p.y, P.p.z - 1.8); en.hp = 20; en.prot = 0; en.hit = 0; P.cd = 0; P.prot = 0; P.sw = 2; P.gr = 1;
    attack(P, en); __frames(3);
    return { hp: en.hp, hf: en.hf, combo: V2.CF.combo, hm: document.getElementById("hm").className, dd: P.dd, sa: P.sa, sk: P.sk, ps: V2.PS.c, pa: V2.PA.c };
  });
  ok("melee: damage dealt + flinch + hitmarker + combo", r1 && r1.hp < 20 && r1.hf > 0 && r1.combo >= 1 && /on/.test(r1.hm) && r1.dd > 0, r1);
  const r2 = await run("crit hit", () => {
    const en = E.find(e => e.team !== P.team); en.p.set(P.p.x, P.p.y, P.p.z - 1.8); en.hp = 20; en.hit = 0; en.prot = 0; P.cd = 0; P.gr = 0; P.v.y = -4;
    const hp0 = en.hp; attack(P, en); return { dmg: hp0 - en.hp };
  });
  ok("crit applies falling bonus", r2 && r2.dmg > 6, r2);
  const r3 = await run("kill + corpse + killcam", () => {
    const en = E.find(e => e.team !== P.team && e.alive); en.p.set(P.p.x, P.p.y, P.p.z - 1.8); en.hp = 2; en.hit = 0; en.prot = 0; P.cd = 0; P.gr = 1; P.v.y = 0;
    attack(P, en); __frames(30);
    return { alive: en.alive, corpses: V2.CORP.length, banner: document.getElementById("bn2").className };
  });
  ok("kill spawns a corpse and banner", r3 && !r3.alive && r3.corpses >= 1 && /on/.test(r3.banner), r3);
  await page.evaluate(() => __frames(120));
  ok("corpses clean up", await run("corpse", () => V2.CORP.length === 0));
  const r4 = await run("player dies -> kill cam -> respawn", () => {
    const en = E.find(e => e.team !== P.team && e.alive); P.hp = 1; P.prot = 0; P.hit = 0; hurt(P, 5, en, 1, 0, 3); const a = { alive: P.alive, kc: !!V2.CF.kc, card: document.getElementById("kc").className };
    __frames(120); const b = { camY: cam.position.y }; __frames(400);
    return { a, b, alive: P.alive };
  });
  ok("player kill cam", r4 && !r4.a.alive && r4.a.kc && /on/.test(r4.a.card), r4);
  await page.evaluate(() => { __frames(600) });
  ok("player respawned", await run("resp", () => P.alive || P.out));

  // ---- projectiles + explosions
  const r5 = await run("projectiles", () => {
    P.alive = 1; P.hp = 20; const en = E.find(e => e.team !== P.team && e.alive); const o = new THREE.Vector3(P.p.x, P.p.y + 1.6, P.p.z), d = new THREE.Vector3(0, 0, -1);
    for (const k of ["arrow", "fire", "pearl", "egg"]) proj(P, k, o, d, 14);
    proj(P, "tnt", new THREE.Vector3(P.p.x + 3, 10.5, P.p.z), new THREE.Vector3(), 0);
    const tntMesh = PR.find(q => q.k === "tnt").m; const pos = tntMesh.position.x !== 0 || tntMesh.position.z !== 0;
    const n0 = PR.length; __frames(400); return { n0, left: PR.length, tntPositioned: pos, kinds: PR.map(q => q.k + "@" + q.m.position.x.toFixed(1) + "," + q.m.position.y.toFixed(1) + "," + q.m.position.z.toFixed(1) + (q.off ? "off" : "")), P: [P.p.x.toFixed(1), P.p.y.toFixed(1), P.p.z.toFixed(1)] };
  });
  ok("projectiles fly, land and clean up; TNT mesh is positioned", r5 && r5.n0 === 5 && r5.left === 0 && r5.tntPositioned, r5);
  const r6 = await run("boom", () => { const before = V2.CF.tr; boom(P.p.x, 10, P.p.z, 3.6, E[3]); return { tr: V2.CF.tr, flash: document.getElementById("fl").style.opacity } });
  ok("explosion shakes camera", r6 && r6.tr > 0, r6);
  ok("200 lucky blocks resolve", await run("lucky", () => { for (let i = 0; i < 200; i++) luckyBreak(i % 3 ? P : E[2], 5, 10, 5); __frames(10); return true }));
  ok("bed destruction", await run("bed", () => { const t = E.find(e => e.team !== P.team).team; killBed(t, P); __frames(5); return !TM[t].ba && P.beds === 1 }));
  ok("all 6 kit abilities", await run("abilities", () => { P.alive = 1; for (const k of KITS) { P.kit = k.id; P.ab = 0; ability(P); } __frames(10); return true }));
  ok("shop buy + deny + upgrade", await run("shop", () => { P.r.iron = 100; P.r.gold = 100; P.r.dia = 100; P.r.em = 100; const a = buy(P, SH.sw2), b = buy(P, SH.sw2), c = buyUp(P, "sharp"); return a && !b && c }));
  ok("armor tiers render", await run("armor", () => { for (let t = 0; t <= 3; t++) { P.ar = t; E[1].ar = t; __frames(2); } const rg = E[1].rig; return rg.ar.filter(o => o.visible).length }));
  ok("shopkeeper rebuilt", await run("npc", () => NPC.length === 8 && NPC.every(n => n.mesh.parent)));
  ok("finish() shows stats", await run("finish", () => { finish(TM[P.team]); return /Kills/.test(document.getElementById("end").innerHTML) && !document.getElementById("end").hidden }));

  // ---- long soak: bots only fight for 10 simulated minutes
  const soak = await page.evaluate(() => {
    const t0 = performance.now(); let bad = 0; over = 0; document.getElementById("end").hidden = 1;
    for (let i = 0; i < 36000; i++) { __raf(); if (i % 600 === 0) for (const e of E) if (!isFinite(e.p.x + e.p.y + e.p.z)) bad++ }
    return { ms: Math.round(performance.now() - t0), perFrame: ((performance.now() - t0) / 36000).toFixed(3), bad, time: Math.round(time), over, alive: E.filter(e => e.alive).length, ps: V2.PS.c, pa: V2.PA.c, corpses: V2.CORP.length };
  });
  ok("10-minute soak: no NaN, no leaks", soak.bad === 0 && soak.corpses < 9, soak);

  ok("no page errors", errors.length === 0, errors.slice(0, 3));
  const v2warn = logs.filter(l => /\[v2/.test(l)); ok("no [v2:*] warnings", v2warn.length === 0, v2warn.slice(0, 5));
  console.log(fails ? "\n" + fails + " FAILURES" : "\nALL PASS");
  await browser.close(); process.exit(fails ? 1 : 0);
})();
