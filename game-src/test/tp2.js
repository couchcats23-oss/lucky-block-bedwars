// third-person inspection camera orbiting a bot that draws and fires a bow. usage: node tp2.js html outprefix
const { open } = require("./harness");
const HTML = process.argv[2], OUT = process.argv[3];
(async () => {
  const { browser, page, errors } = await open(HTML, { w: 850, h: 306, touch: true, dsf: 1 });
  await page.evaluate(() => { localStorage.bwKit = "arch"; });
  await page.reload(); await page.waitForTimeout(100);
  await page.click('[data-m="2"]');
  await page.evaluate(() => {
    __frames(40);
    const me = P, g = gens[me.team * 2];
    for (const e of E) if (e !== me) { e.ai.hold = 999; e.prot = 0; }
    me.p.set(g.x + 3.2, 10, g.z + 3.2); me.prot = 0; me.v.set(0, 0, 0); me.yaw = 0;
    const foe = E.find(e => e.team !== me.team);
    foe.bow = 1; foe.inv.arrow = 30; foe.bt = 0;
    window.__foe = foe;
    const tgt = new THREE.Vector3(me.p.x - 6, me.p.y, me.p.z - 14);
    window.__tgt = tgt;
    window.__pin = () => { foe.p.set(me.p.x + 2, me.p.y, me.p.z - 4); foe.v.set(0, 0, 0); foe.yaw = Math.atan2(-(tgt.x - foe.p.x), -(tgt.z - foe.p.z)); };
    for (let i = 0; i < 12; i++) { __pin(); __frames(1); }
    window.__cam2 = new THREE.PerspectiveCamera(45, 850 / 306, .05, 300);
    window.__look = (kind) => {
      const f = new THREE.Vector3(-Math.sin(foe.yaw), 0, -Math.cos(foe.yaw)), r = new THREE.Vector3(Math.cos(foe.yaw), 0, -Math.sin(foe.yaw)), c = window.__cam2;
      const o = kind === "left" ? [-3.3, 0.3] : kind === "front" ? [-1.6, 3.4] : [3.3, 0.3];   // [right, forward]
      c.position.set(foe.p.x + r.x * o[0] + f.x * o[1], foe.p.y + 1.7, foe.p.z + r.z * o[0] + f.z * o[1]); c.lookAt(foe.p.x + f.x * .3, foe.p.y + 1.1, foe.p.z + f.z * .3); c.updateMatrixWorld(true);
    };
  });
  const marks = [6, 16, 26, 34, 36, 41];
  const out = {};
  for (const kind of ["left", "right"]) {
    await page.evaluate(() => { const me = P, foe = __foe; foe.dq = null; foe.dr = 0; foe.bw = 0; foe.rc = 0; for (const q of PR) q.m.visible = false; PR.length = 0;
      proj(foe, "arrow", new THREE.Vector3(foe.p.x, foe.p.y + 1.62, foe.p.z), new THREE.Vector3(__tgt.x - foe.p.x, 0.05, __tgt.z - foe.p.z).normalize(), 26); });
    let done = 0;
    for (let i = 0; i < marks.length; i++) {
      const r = await page.evaluate(([n, kind]) => { for (let k = 0; k < n; k++) { __pin(); __frames(1); } __look(kind); const foe = __foe; return { dr: +(foe.dr || 0).toFixed(2), bw: +(foe.bw || 0).toFixed(2) }; }, [marks[i] - done, kind]);
      done = marks[i];
      await page.evaluate(() => { __soft.present(sc, __cam2, rn.domElement, { q: 1, ss: 1 }); });
      await page.screenshot({ path: `${OUT}-${kind}-${i}.png` });
      (out[kind] = out[kind] || []).push(r);
    }
  }
  console.log(JSON.stringify(out));
  console.log("errors", errors.length, errors.slice(0, 3));
  await browser.close();
})();
