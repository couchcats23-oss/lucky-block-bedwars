// isolate one bot on a plain background; side/front views of the bow draw. usage: node studio.js html outprefix
const { open } = require("./harness");
const HTML = process.argv[2], OUT = process.argv[3];
(async () => {
  const { browser, page, errors } = await open(HTML, { w: 850, h: 306, touch: true, dsf: 1 });
  await page.evaluate(() => { localStorage.bwKit = "arch"; });
  await page.reload(); await page.waitForTimeout(100);
  await page.click('[data-m="2"]');
  await page.evaluate(() => {
    __frames(40);
    const me = P;
    for (const e of E) if (e !== me) { e.ai.hold = 999; e.prot = 0; }
    const foe = E.find(e => e.team !== me.team);
    foe.bow = 1; foe.inv.arrow = 30; foe.bt = 0; window.__foe = foe;
    foe.p.set(me.p.x, me.p.y + 40, me.p.z); foe.v.set(0, 0, 0);   // lift the foe into open sky so nothing else is near
    for (const e of E) if (e !== foe) e.mesh.visible = false;
    sc.fog = null; sc.background = new THREE.Color(0x9ab8d8);
    foe.yaw = 0;
    window.__pin = () => { foe.p.set(me.p.x, me.p.y + 40, me.p.z); foe.v.set(0, 0, 0); foe.yaw = 0; };
    // hide the ground / everything that is not a character or an arrow
    window.__hid = [];
    const keep = new Set(); foe.mesh.traverse(o => keep.add(o.id)); sc.traverse(o => { if (o.isMesh && !keep.has(o.id) && o.visible) { o.visible = false; __hid.push(o); } });
    for (let i = 0; i < 10; i++) { __pin(); __frames(1); }
    window.__cam2 = new THREE.PerspectiveCamera(38, 850 / 306, .05, 300);
    window.__look = (kind) => {
      const c = __cam2, p = foe.p;
      // foe faces -z at yaw 0: its left is -x, right is +x
      const o = kind === "left" ? [-3.4, 0.8, 0] : kind === "front" ? [-1.8, 0.4, -3.3] : [3.4, 0.8, 0];
      c.position.set(p.x + o[0], p.y + 1.4, p.z + o[2]); c.lookAt(p.x, p.y + 1.15, p.z - 0.5); c.updateMatrixWorld(true);
    };
  });
  const marks = [3, 12, 22, 31, 35, 38, 45];
  const out = {};
  for (const kind of ["left", "front"]) {
    await page.evaluate(() => { const foe = __foe; foe.dq = null; foe.dr = 0; foe.bw = 0; foe.rc = 0; PR.length = 0;
      proj(foe, "arrow", new THREE.Vector3(foe.p.x, foe.p.y + 1.62, foe.p.z), new THREE.Vector3(0, 0.03, -1).normalize(), 26); });
    let done = 0;
    for (let i = 0; i < marks.length; i++) {
      const r = await page.evaluate(([n, kind]) => { for (let k = 0; k < n; k++) { const foe = __foe; foe.yaw = 0; foe.p.set(P.p.x, P.p.y + 40, P.p.z); foe.v.set(0, 0, 0); __frames(1); } __look(kind); return { dr: +(__foe.dr || 0).toFixed(2), bw: +(__foe.bw || 0).toFixed(2), n: PR.length }; }, [marks[i] - done, kind]);
      done = marks[i];
      await page.evaluate(() => { __soft.present(sc, __cam2, rn.domElement, { q: 1, ss: 1 }); });
      await page.screenshot({ path: `${OUT}-${kind}-${i}.png`, clip: { x: 225, y: 0, width: 400, height: 306 } });
      (out[kind] = out[kind] || []).push(r);
    }
  }
  console.log(JSON.stringify(out)); console.log("errors", errors.length, errors.slice(0, 3));
  await browser.close();
})();
