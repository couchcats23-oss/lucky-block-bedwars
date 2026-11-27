// V3 features: bow draw (player + bots), first-person rig, phone HUD layout. usage: node v3.js html
const { open } = require("./harness");
const HTML = process.argv[2];
let fails = 0;
const ok = (name, cond, extra) => { if (!cond) fails++; console.log((cond ? "PASS " : "FAIL ") + name + (extra !== undefined ? "  " + JSON.stringify(extra) : "")); };
async function setup(w, h) {
  const t = await open(HTML, { w, h, touch: true, dsf: 1 });
  await t.page.evaluate(() => { localStorage.bwKit = "arch"; });
  await t.page.reload(); await t.page.waitForTimeout(100);
  await t.page.click('[data-m="2"]');
  await t.page.evaluate(() => {
    __frames(40); const me = P, g = gens[me.team * 2];
    for (const e of E) if (e !== me) { e.ai.hold = 999; e.prot = 0; }
    me.p.set(g.x + 3.2, 10, g.z + 3.2); me.yaw = 0; me.pitch = 0; me.prot = 0; me.inv.arrow = 30; me.pk = 2; me.sw = 1; me.bt = 0; __frames(20);
    window.__bowSel = () => { sel = slots(P).findIndex(s => s.id === "bow"); __frames(30); };
  });
  return t;
}
(async () => {
  let { browser, page, errors } = await setup(850, 306);
  // ---- player: hold to draw, release to loose; power scales speed
  const r1 = await page.evaluate(() => {
    __bowSel(); const out = {}; const a0 = P.inv.arrow, n0 = PR.length;
    inp.use = 1; __frames(4); out.early = { c: +V2.DRAW.c.toFixed(2), dr: +P.dr.toFixed(2), arrows: P.inv.arrow, fired: PR.length - n0 };
    __frames(20); out.mid = { c: +V2.DRAW.c.toFixed(2), dr: +P.dr.toFixed(2) };
    __frames(60); out.full = { c: +V2.DRAW.c.toFixed(2), dr: +P.dr.toFixed(2), fov: +cam.fov.toFixed(1) };
    inp.use = 0; __frames(1);
    const q = PR[PR.length - 1]; out.fullShot = { fired: PR.length - n0, left: P.inv.arrow, speed: q ? +Math.hypot(q.v.x, q.v.y, q.v.z).toFixed(1) : 0, dr: P.dr };
    __frames(60); P.bt = 0;
    inp.use = 1; __frames(14); inp.use = 0; __frames(1);
    const q2 = PR[PR.length - 1]; out.halfShot = { speed: q2 ? +Math.hypot(q2.v.x, q2.v.y, q2.v.z).toFixed(1) : 0 };
    __frames(60); P.bt = 0; const a1 = P.inv.arrow;
    inp.use = 1; __frames(3); inp.use = 0; __frames(1); out.tap = { fired: P.inv.arrow !== a1 };   // too short to fire
    __frames(60); P.bt = 0; const a2 = P.inv.arrow;
    inp.use = 1; __frames(30); sel = 0; __frames(2); inp.use = 0; __frames(2); out.cancel = { fired: P.inv.arrow !== a2, c: V2.DRAW.c, fovBack: +cam.fov.toFixed(1) };
    sel = slots(P).findIndex(s => s.id === "bow"); P.bt = 0; P.inv.arrow = 0; __frames(5);
    inp.use = 1; __frames(30); inp.use = 0; __frames(1); out.dry = { c: V2.DRAW.c, arrows: P.inv.arrow };
    return out;
  });
  console.log(JSON.stringify(r1));
  ok("player: holding use draws the bow gradually (dr rises 0 -> 1)", r1.early.dr < r1.mid.dr && r1.mid.dr < r1.full.dr && r1.full.dr > .95 && r1.early.fired === 0 && r1.early.arrows === 30);
  ok("player: draw zooms the view a little", r1.full.fov < 75);
  ok("player: releasing at full draw fires one arrow, using one arrow", r1.fullShot.fired === 1 && r1.fullShot.left === 29);
  ok("player: full draw is faster than half draw", r1.fullShot.speed > r1.halfShot.speed + 4 && r1.fullShot.speed > 27, [r1.fullShot.speed, r1.halfShot.speed]);
  ok("player: a quick tap does not waste an arrow", r1.tap.fired === false);
  ok("player: switching weapon cancels the draw", r1.cancel.fired === false && r1.cancel.c === 0 && r1.cancel.fovBack >= 74);
  ok("player: no arrows -> no draw", r1.dry.c === 0 && r1.dry.arrows === 0);

  // ---- bots: the draw is visible before the arrow leaves
  const r2 = await page.evaluate(() => {
    const me = P, foe = E.find(e => e.team !== me.team); foe.bow = 1; foe.inv.arrow = 10; foe.bt = 0; foe.alive = 1; foe.dq = null; foe.dr = 0; foe.bw = 0;
    const tr = []; const n0 = PR.length;
    const eye = new THREE.Vector3(foe.p.x, foe.p.y + 1.62, foe.p.z);
    proj(foe, "arrow", eye, new THREE.Vector3(me.p.x - foe.p.x, 0.05, me.p.z - foe.p.z).normalize(), 26);
    const out = { immediate: PR.length - n0, arrowsAfterCall: foe.inv.arrow };
    for (let i = 0; i < 60; i++) { __frames(1); if (i % 6 === 0) tr.push([PR.length - n0, +(foe.dr || 0).toFixed(2), +(foe.bw || 0).toFixed(2)]); if (PR.length > n0) { out.releasedAtFrame = i; out.released = PR.length - n0; break; } }
    out.trace = tr; out.arrowsAfter = foe.inv.arrow; out.drAtRelease = foe.dr; out.rc = foe.rc;
    const bow = foe.itW && foe.itW.g; out.bowShown = !!(bow && bow.visible) || tr.some(x => x[2] > .5);
    return out;
  });
  console.log(JSON.stringify(r2));
  ok("bot: the arrow does NOT appear instantly, it is drawn first", r2.immediate === 0 && r2.releasedAtFrame >= 20, [r2.immediate, r2.releasedAtFrame]);
  ok("bot: draw progress rises smoothly before release", r2.trace.length > 3 && r2.trace[1][1] > r2.trace[0][1] && r2.trace[2][1] > r2.trace[1][1], r2.trace);
  ok("bot: bow stance blends in (bw -> 1)", r2.trace.some(x => x[2] > .9));
  ok("bot: exactly one arrow is released per shot", r2.released === 1, r2.released);

  // ---- first person rig
  const r3 = await page.evaluate(() => {
    const out = {}; const FP = V2.FP;
    for (const k of ["sw", "pk", "bow"]) {
      sel = slots(P).findIndex(s => s.id === k); inp.use = 0; __frames(40);
      const it = FP.items[hand.k]; const T3 = THREE; const th = Math.tan(cam.fov * Math.PI / 360);
      const sp = v => { const l = v.clone().applyMatrix4(new T3.Matrix4().copy(FP.root.matrixWorld).invert()); return [Math.round((l.x / -l.z / (th * cam.aspect) + 1) / 2 * innerWidth), Math.round((1 - l.y / -l.z / th) / 2 * innerHeight)]; };
      FP.scene.updateMatrixWorld(true);
      const fist = new T3.Vector3(); FP.R.fist.getWorldPosition(fist);
      out[k] = { vis: FP.vis, oldHand: hand.visible, itemVisible: it.o.visible, fist: sp(fist), arm: FP.R.up.visible, left: FP.L.up.visible };
    }
    return out;
  });
  console.log(JSON.stringify(r3));
  for (const k of ["sw", "pk", "bow"]) ok(`first person (${k}): arm + item drawn, old hand hidden, fist on screen`, r3[k].vis && !r3[k].oldHand && r3[k].itemVisible && r3[k].arm && r3[k].fist[0] > 0 && r3[k].fist[0] < 850 && r3[k].fist[1] > 0 && r3[k].fist[1] < 306, r3[k].fist);
  ok("first person (bow): both arms are visible", r3.bow.left);
  ok("no page errors (850x306)", errors.length === 0, errors.slice(0, 3));
  await browser.close();

  // ---- phone HUD: layout audit on several landscape phone sizes
  for (const [w, h] of [[850, 306], [667, 375], [740, 360], [932, 430], [568, 320]]) {
    const t = await setup(w, h);
    const rep = await t.page.evaluate(() => {
      for (let i = 0; i < 12; i++) P.inv[["apple", "fire", "tnt", "pearl", "egg", "speed"][i % 6]] = 2;
      $("bs").hidden = false; $("gear").click(); __frames(20);
      const ids = ["hp", "res", "kit", "sb", "gear", "top", "bs", "bar", "ba", "bu", "bj", "bk", "bq", "jb"]; const R = {};
      for (const id of ids) { const e = $(id); if (!e || e.hidden) continue; const cs = getComputedStyle(e); if (cs.display === "none") continue; const r = e.getBoundingClientRect(); if (r.width * r.height === 0) continue; R[id] = [r.left, r.top, r.right, r.bottom]; }
      const bad = [], k = Object.keys(R);
      for (let i = 0; i < k.length; i++) for (let j = i + 1; j < k.length; j++) { const a = R[k[i]], b = R[k[j]]; if (a[0] < b[2] - 1 && b[0] < a[2] - 1 && a[1] < b[3] - 1 && b[1] < a[3] - 1) bad.push(k[i] + "x" + k[j]); }
      const off = k.filter(id => R[id][0] < -1 || R[id][1] < -1 || R[id][2] > innerWidth + 1 || R[id][3] > innerHeight + 1);
      const sz = id => Math.round(Math.min(R[id][2] - R[id][0], R[id][3] - R[id][1]));
      return { bad: bad, off, attack: sz("ba"), use: sz("bu"), jump: sz("bj"), sneak: sz("bk"), ability: sz("bq"), slot: Math.round($("bar").querySelector(".sl").getBoundingClientRect().width) };
    });
    console.log(w + "x" + h, JSON.stringify(rep));
    ok(`HUD ${w}x${h}: no overlapping controls`, rep.bad.length === 0, rep.bad);
    ok(`HUD ${w}x${h}: nothing off-screen`, rep.off.length === 0, rep.off);
    ok(`HUD ${w}x${h}: touch buttons big enough (>=44px, attack >=70px, slots >=34px)`, rep.attack >= 70 && Math.min(rep.use, rep.jump, rep.sneak, rep.ability) >= 44 && rep.slot >= 34, rep);
    ok(`HUD ${w}x${h}: no page errors`, t.errors.length === 0, t.errors.slice(0, 3));
    await t.browser.close();
  }
  console.log(fails ? fails + " FAILURES" : "ALL PASS");
  process.exit(fails ? 1 : 0);
})();
