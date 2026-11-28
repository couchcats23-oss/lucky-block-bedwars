// Two simulated players end to end: queue -> host picked -> shared match -> movement, blocks, combat, beds, respawn, leaving.
process.env.FILL_MS = "1200"; process.env.MIN_PLAYERS = "2"; process.env.PORT = "0";
const path = require("path");
const S = require(path.resolve(__dirname, "../../server/server.js"));
const { open } = require("./harness");
const HTML = path.resolve(process.argv[2]);
let fails = 0;
const ok = (n, c, x) => { if (!c) fails++; console.log((c ? "PASS " : "FAIL ") + n + (x !== undefined ? "  " + JSON.stringify(x) : "")); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  await new Promise(r => S.server.listen(0, r));
  const port = S.server.address().port, q = "?server=" + encodeURIComponent("ws://127.0.0.1:" + port + "/ws");
  const A = await open(HTML, { w: 1000, h: 600, query: q, init: () => Object.defineProperty(navigator, "hardwareConcurrency", { get: () => 16 }) });
  const B = await open(HTML, { w: 1000, h: 600, query: q, init: () => Object.defineProperty(navigator, "hardwareConcurrency", { get: () => 2 }) });
  const pa = A.page, pb = B.page;
  const settle = async () => { await pa.evaluate(() => NETDBG.flushSnap()); await sleep(150); await pb.evaluate(() => __frames(1)); };
  const pump = async (n = 10, fr = 2, ms = 25) => { for (let i = 0; i < n; i++) { await Promise.all([pa.evaluate(f => __frames(f), fr), pb.evaluate(f => __frames(f), fr)]); await sleep(ms) } };
  const both = fn => Promise.all([pa.evaluate(fn), pb.evaluate(fn)]);

  /* ---- menu + queue ---- */
  await pa.waitForSelector("#mp");
  const menu = await pa.evaluate(() => ({ btn: document.querySelectorAll("#mpg [data-mp]").length, off: document.querySelectorAll('#menu .g button[data-m]').length, mq: !!document.getElementById("mq") }));
  ok("menu has 4 online buttons and the 4 offline ones", menu.btn === 4 && menu.off === 4 && menu.mq, menu);
  await sleep(500); await pump(2);
  const cnt = await pa.evaluate(() => document.getElementById("mps").textContent);
  console.log("menu status line:", JSON.stringify(cnt));
  await both(() => { document.querySelector('#mpg [data-mp="2"]').click() });
  for (let i = 0; i < 60; i++) { await pump(1, 1, 50); const st = await both(() => NETDBG.NET.st); if (st.every(s => s === "queued")) break }
  const qtxt = await pa.evaluate(() => ({ t: document.getElementById("mqt").textContent, n: document.getElementById("mqn").textContent, vis: !document.getElementById("mq").hidden }));
  ok("both players are queued, queue screen shows", qtxt.vis, qtxt);
  let st = [];
  for (let i = 0; i < 120; i++) { await pump(1, 1, 50); st = await both(() => NETDBG.NET.st + ":" + NETDBG.NET.role + ":" + (E.length)); if (st.every(s => s.startsWith("playing") && /:(1[0-9]|[2-9][0-9])$/.test(s))) break }
  ok("match started for both (A host: 16 perf score, B client)", st[0].startsWith("playing:host") && st[1].startsWith("playing:client"), st);
  await pump(10);

  await pa.evaluate(() => E.forEach(e => { if (!e.remote && !e.isP) e.ab = 1e6 })); /* no bot medic healing during the test */
  /* ---- same world and same roster ---- */
  const ra = await pa.evaluate(() => ({ names: E.map(e => e.name + "|" + e.team + "|" + e.kit), me: E.indexOf(P), pid: NETDBG.NET.me, hash: [...W.values()].filter(b => b.t === "log" || b.t === "leaf").reduce((h, b) => (h + ((b.x * 73856093) ^ (b.y * 19349663) ^ (b.z * 83492791) ^ (b.t === "log" ? 1 : 2))) | 0, 7), n: W.size, remotes: E.filter(e => e.remote).map(e => e.pid) }));
  const rb = await pb.evaluate(() => ({ names: E.map(e => e.name + "|" + e.team + "|" + e.kit), me: E.indexOf(P), pid: NETDBG.NET.me, hash: [...W.values()].filter(b => b.t === "log" || b.t === "leaf").reduce((h, b) => (h + ((b.x * 73856093) ^ (b.y * 19349663) ^ (b.z * 83492791) ^ (b.t === "log" ? 1 : 2))) | 0, 7), n: W.size }));
  ok("same 8 entities (doubles), names, teams, kits", JSON.stringify(ra.names) === JSON.stringify(rb.names) && ra.names.length === 8, ra.names.map((n, i) => n === rb.names[i] ? null : [n, rb.names[i]]).filter(Boolean).slice(0, 3));
  ok("trees identical after world sync", ra.hash === rb.hash && Math.abs(ra.n - rb.n) <= 3, /* bots build while the two pages are sampled one after the other */ { a: ra.hash, b: rb.hash, na: ra.n, nb: rb.n });
  ok("different entities for the two humans; host sees B as remote", ra.me !== rb.me && ra.remotes.length === 1 && ra.remotes[0] === rb.pid, { a: ra.me, b: rb.me, remotes: ra.remotes });
  const teams = await both(() => P.team);
  ok("humans on different teams", teams[0] !== teams[1], teams);

  /* ---- movement: B walks, A sees B; A walks, B sees A ---- */
  await pb.evaluate(() => { P.p.set(P.p.x + 0, P.p.y, P.p.z); window.__ks = ks; ks.KeyW = true });
  await pump(30, 2, 25);
  const mv = await Promise.all([pa.evaluate(pid => { const e = E.find(x => x.pid === pid); return [e.p.x, e.p.y, e.p.z] }, rb.pid), pb.evaluate(() => [P.p.x, P.p.y, P.p.z])]);
  const dd = Math.hypot(mv[0][0] - mv[1][0], mv[0][1] - mv[1][1], mv[0][2] - mv[1][2]);
  await pb.evaluate(() => { ks.KeyW = false });
  ok("host sees remote player where it really is (<1.5 blocks)", dd < 1.5, { a: mv[0].map(v => +v.toFixed(2)), b: mv[1].map(v => +v.toFixed(2)), dd: +dd.toFixed(2) });
  await pa.evaluate(() => { ks.KeyD = true }); await pump(25, 2, 25); await pa.evaluate(() => { ks.KeyD = false }); await pump(10);
  const mv2 = await Promise.all([pa.evaluate(() => [P.p.x, P.p.y, P.p.z]), pb.evaluate(ai => { const e = E[ai]; return [e.p.x, e.p.y, e.p.z] }, ra.me)]);
  const d2 = Math.hypot(mv2[0][0] - mv2[1][0], mv2[0][1] - mv2[1][1], mv2[0][2] - mv2[1][2]);
  ok("client sees host player where it is (<1.5 blocks)", d2 < 1.5, { a: mv2[0].map(v => +v.toFixed(2)), b: mv2[1].map(v => +v.toFixed(2)) });

  /* ---- blocks: B places wool, both see it; B mines it, both lose it ---- */
  await pa.evaluate(pid => { const e = E.find(x => x.pid === pid); e.inv.wool = 64; e.pk = 3; e._oj = ""; }, rb.pid);
  await pump(15);
  const inv = await pb.evaluate(() => P.inv.wool);
  ok("host inventory reaches the client (own message)", inv === 64, inv);
  const place = await pb.evaluate(() => {
    const o = cam.position.clone(), d = new T.Vector3(0, -1, 0), y = Math.floor(P.p.y);
    let spot = null;
    for (let dx = -4; dx <= 4 && !spot; dx++) for (let dz = -4; dz <= 4 && !spot; dz++) {
      const x = Math.floor(P.p.x) + dx, z = Math.floor(P.p.z) + dz;
      if (!W.has(K(x, y, z)) && W.has(K(x, y - 1, z)) && !W.has(K(x, y + 1, z)) && Math.hypot(x + .5 - P.p.x, z + .5 - P.p.z) > 1.6 && E.every(e => Math.hypot(e.p.x - x - .5, e.p.z - z - .5) > 1.8)) spot = [x, y, z];
    }
    if (!spot) return { x: 0, y: 0, z: 0, had: true, under: false, nospot: true };
    const [x, z] = [spot[0], spot[2]];
    const hb = { b: W.get(K(x, y - 1, z)) || null, x, y: y - 1, z, n: [0, 1, 0] };
    use(P, "wool", o, d, hb);
    return { x, y, z, had: false, under: !!hb.b };
  });
  await pump(15);
  const placed = await Promise.all([pa.evaluate(() => { const s = window.__spot; return null }), pa.evaluate(s => !!W.has(K(s[0], s[1], s[2])), place ? [place.x, place.y, place.z] : [0, 0, 0]), pb.evaluate(s => !!W.has(K(s[0], s[1], s[2])), [place.x, place.y, place.z])]);
  ok("wool placed by client exists on host AND client", !place.had && placed[1] && placed[2], { place, host: placed[1], client: placed[2] });
  const woolLeft = await pb.evaluate(() => P.inv.wool);
  ok("wool count dropped to 63 on the client", woolLeft === 63, woolLeft);
  await pb.evaluate(s => { const b = W.get(K(s[0], s[1], s[2])); P.pk = 3; for (let i = 0; i < 30; i++) mine(P, b, .3) }, [place.x, place.y, place.z]);
  await pump(15);
  const mined = await Promise.all([pa.evaluate(s => W.has(K(s[0], s[1], s[2])), [place.x, place.y, place.z]), pb.evaluate(s => W.has(K(s[0], s[1], s[2])), [place.x, place.y, place.z])]);
  ok("block mined by client is gone on host AND client", !mined[0] && !mined[1], mined);

  /* ---- combat: B hits an enemy bot; host applies damage; B sees hp change; kill feed reaches B ---- */
  const tgt = await pa.evaluate(pid => { const me = E.find(x => x.pid === pid); const t = E.find(e => e.team !== me.team && !e.isP && !e.remote); t.ai.hold = 9999; t.prot = 0; me.p.set(t.p.x + 1.5, t.p.y, t.p.z); me._lp = me.p.clone(); return E.indexOf(t) }, rb.pid);
  await pb.evaluate(([i, x, y, z]) => { P.p.set(x + 1.5, y, z); }, await pa.evaluate(i => { const t = E[i]; return [i, t.p.x, t.p.y, t.p.z] }, tgt));
  await pump(8);
  const hp0 = await pa.evaluate(i => E[i].hp, tgt);
  await pb.evaluate(i => { P.sw = 0; attack(P, E[i]) }, tgt);
  await pump(12);
  const hp1 = await pa.evaluate(i => E[i].hp, tgt), hpB = await pb.evaluate(i => E[i].hp, tgt);
  ok("client's sword hit damages the bot on the host", hp1 < hp0, { hp0, hp1 });
  ok("client sees the bot's reduced hp", Math.abs(hpB - hp1) < 1.5, { hp1, hpB });

  /* ---- death + respawn of B ---- */
  await pa.evaluate(pid => { const e = E.find(x => x.pid === pid); kill(e, null); e.rs = 1 }, rb.pid);
  await pump(10);
  const dead = await pb.evaluate(() => ({ alive: P.alive, out: P.out }));
  ok("client learns it died", dead.alive === 0 || dead.alive === false, dead);
  await pump(40, 3, 25);
  const rev = await pb.evaluate(() => ({ alive: P.alive, hp: P.hp, p: [P.p.x, P.p.y, P.p.z].map(v => +v.toFixed(1)) }));
  const revH = await pa.evaluate(pid => { const e = E.find(x => x.pid === pid); return { alive: e.alive, p: [e.p.x, e.p.y, e.p.z].map(v => +v.toFixed(1)) } }, rb.pid);
  ok("client respawns, at the same place the host has it", rev.alive && revH.alive && Math.hypot(rev.p[0] - revH.p[0], rev.p[2] - revH.p[2]) < 2, { rev, revH });

  /* ---- bed destroyed on host shows on client ---- */
  const bed = await pa.evaluate(() => { const i = [0, 1, 2, 3].find(i => i !== P.team && TM[i].ba); killBed(i, P); return i });
  await pump(12);
  const bedB = await pb.evaluate(i => ({ ba: TM[i].ba, cells: TM[i].bed.some(c => W.has(K(c[0], c[1], c[2]))) }), bed);
  ok("bed destroyed on host is destroyed on client", !bedB.ba && !bedB.cells, bedB);
  const feed0 = await pb.evaluate(() => document.getElementById("log").textContent);
  ok("bed-destroyed line reaches the client kill feed", /BED DESTROYED/.test(feed0), feed0.slice(0, 160));

  /* ---- teleport (pearl style) ---- */
  await pa.evaluate(pid => { const e = E.find(x => x.pid === pid); e.p.set(e.p.x + 4, e.p.y + 1, e.p.z) }, rb.pid);
  const before = await pb.evaluate(() => P.p.x);
  await pump(12);
  const after = await pb.evaluate(() => P.p.x);
  ok("host-side teleport moves the client's player", Math.abs(after - before - 4) < 1.5, { before, after });


  /* ---- arrows ---- */
  await pa.evaluate(pid => { const e = E.find(x => x.pid === pid); e.bow = 1; e.inv.arrow = 10; e._oj = "" }, rb.pid);
  await pump(10);
  await pb.evaluate(() => { P.bt = 0; const d = new T.Vector3(0, .05, -1).normalize(); use(P, "bow", cam.position.clone(), d, null) });
  await pump(3);
  const ar = await Promise.all([pa.evaluate(() => PR.filter(q => q.k === "arrow").length), pb.evaluate(() => PR.filter(q => q.k === "arrow" && q.nid).length)]);
  ok("arrow shot by client exists on host and shows on client", ar[0] >= 1 && ar[1] >= 1, ar);
  await pump(110, 6, 12);
  const ar2 = await Promise.all([pa.evaluate(() => PR.filter(q => q.k === "arrow").length), pb.evaluate(() => PR.filter(q => q.k === "arrow").length)]);
  ok("arrows disappear on both after they land", ar2[0] === 0 && ar2[1] === 0, ar2);
  const arrowsLeft = await pb.evaluate(() => P.inv.arrow);
  ok("arrow count on client went down", arrowsLeft === 9, arrowsLeft);

  /* ---- explosion: blocks vanish on both, client gets knocked back ---- */
  const bx = await pb.evaluate(() => { const x = Math.floor(P.p.x), y = Math.floor(P.p.y), z = Math.floor(P.p.z); return [x + 2, y, z, P.p.x, P.p.y, P.p.z] });
  await pa.evaluate(b => { for (let dx = -1; dx <= 1; dx++) if (!W.has(K(b[0] + dx, b[1] + 1, b[2]))) setB(b[0] + dx, b[1] + 1, b[2], "wood", 1) }, bx);
  await pump(6);
  const has0 = await pb.evaluate(b => W.has(K(b[0], b[1] + 1, b[2])), bx);
  const dbg = await pa.evaluate((b) => { const pid = NETDBG.NET.players.find(p => p.id !== NETDBG.NET.me).id; const e = E.find(x => x.pid === pid); const v0 = [e.v.x, e.v.y, e.v.z]; boom(b[0] + .5, b[1] + 1.5, b[2] + .5, 3.2, E.find(x => x.isP)); return { pos: [e.p.x, e.p.y, e.p.z].map(v => +v.toFixed(1)), c: [b[0], b[1], b[2]], v0, v1: [e.v.x, e.v.y, e.v.z], kb: e.kb, alive: e.alive, evq: NETDBG.NET.evq.map(x => x.k) } }, bx);
  console.log("boom debug", JSON.stringify(dbg), "client P", JSON.stringify(bx.slice(3)));
  await pb.evaluate(() => { window.__vmax = 0; const o = anim; });
  let vmax = 0; for (let i = 0; i < 12; i++) { await pump(1, 1, 20); vmax = Math.max(vmax, await pb.evaluate(() => Math.hypot(P.v.x, P.v.z))) }
  const has1 = await Promise.all([pa.evaluate(b => W.has(K(b[0], b[1] + 1, b[2])), bx), pb.evaluate(b => W.has(K(b[0], b[1] + 1, b[2])), bx)]);
  ok("explosion removes blocks on host and client", has0 && !has1[0] && !has1[1], { has0, has1 });
  ok("explosion knocks the client's own player back", vmax > 3, vmax);

  /* ---- drops ---- */
  await pa.evaluate(() => { P.inv.wool = 20; V2.GP.dropInv(P, "wool", 5) });
  await pa.evaluate(() => { const m = new T.Mesh(dm, dmat.iron); m.position.set(150, 10.6, 150); sc.add(m); DR.push({ k: "iron", x: 150, z: 150, m, o: 0 }) });
  await pump(10); await settle();
  const dr = await Promise.all([pa.evaluate(() => ({ di: V2.GP.DI.length, dr: DR.length })), pb.evaluate(() => ({ di: V2.GP.DI.length, dr: DR.length }))]);
  ok("dropped items and generator loot show on the client", dr[1].di === dr[0].di && dr[1].dr === dr[0].dr && dr[1].di >= 1 && dr[1].dr >= 1, dr);

  /* ---- shop, upgrades, abilities ---- */
  await pa.evaluate(pid => { const e = E.find(x => x.pid === pid); e.r.iron = 50; e.r.dia = 10; e.inv.wool = 0; e._oj = "" }, rb.pid);
  await pump(8);
  await pb.evaluate(() => { buy(P, SH.wool); });
  await pump(8);
  const sh = await Promise.all([pa.evaluate(pid => { const e = E.find(x => x.pid === pid); return [e.inv.wool, e.r.iron] }, rb.pid), pb.evaluate(() => [P.inv.wool, P.r.iron])]);
  ok("shop purchase made by the client is charged on host and shows on client", sh[0][0] === 16 && sh[1][0] === 16 && sh[0][1] < 50 && sh[1][1] === sh[0][1], sh);
  await pb.evaluate(() => { buyUp(P, "sharp") });
  await pump(10);
  const up = await Promise.all([pa.evaluate(pid => TM[E.find(x => x.pid === pid).team].sharp, rb.pid), pb.evaluate(() => TM[P.team].sharp)]);
  ok("team upgrade bought by the client applies on host and client", up[0] === 1 && up[1] === 1, up);
  await pb.evaluate(() => { P.ab = 0 }); await pa.evaluate(pid => { const e = E.find(x => x.pid === pid); e.ab = 0; e._oj = "" }, rb.pid); await pump(6);
  await pb.evaluate(() => { P.ab = 0; ability(P) });
  await pump(6);
  const ab = await pa.evaluate(pid => { const e = E.find(x => x.pid === pid); return { ab: e.ab, rage: e.rage, kit: e.kit } }, rb.pid);
  ok("ability used by the client runs on the host", ab.ab > 5, ab);

  /* ---- being hurt ---- */
  const hp = await pb.evaluate(() => P.hp); console.log("hp before (client, host)", hp, await pa.evaluate(pid => E.find(x => x.pid === pid).hp, rb.pid));
  const hd = await pa.evaluate(pid => { const e = E.find(x => x.pid === pid); e.prot = 0; e.hit = 0; const f = E.find(x => x.team !== e.team && !x.remote && !x.isP); const b = [e.alive, e.hp, e.ar, e.out]; hurt(e, 4, f, 1, 0, 3); return { b, a: [e.alive, e.hp], over, f: !!f } }, rb.pid);
  console.log("hurt debug", JSON.stringify(hd));
  await pump(12);
  const hp2 = await pb.evaluate(() => P.hp); console.log("hp after (client, host)", hp2, await pa.evaluate(pid => E.find(x => x.pid === pid).hp, rb.pid));
  ok("damage dealt on the host lowers the client's hearts", hp2 < hp - 1, { hp, hp2 });

  /* ---- game end ---- */
  await pa.evaluate(() => finish(TM[0]));
  await pump(10);
  const fin = await pb.evaluate(() => ({ over, shown: !document.getElementById("end").hidden, t: document.getElementById("et").textContent }));
  ok("end screen appears on the client", fin.over && fin.shown && /Victory|Defeat/.test(fin.t), fin);

  /* ---- errors ---- */
  ok("no page errors on host", A.errors.length === 0, A.errors.slice(0, 2));
  ok("no page errors on client", B.errors.length === 0, B.errors.slice(0, 2));
  if (A.errors.length) console.log(A.errors.join("\n").slice(0, 1500));
  if (B.errors.length) console.log(B.errors.join("\n").slice(0, 1500));

  /* ---- B leaves: a bot takes the entity ---- */
  await B.browser.close();
  await sleep(600); await pa.evaluate(() => __frames(5));
  const left = await pa.evaluate(pid => { const e = E.find(x => x.pid === pid); return { remote: !!e.remote } }, rb.pid);
  ok("when the client leaves a bot takes over", left.remote === false, left);

  console.log(fails ? "\n" + fails + " FAILED" : "\nALL PASSED");
  await A.browser.close(); S.close(); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
