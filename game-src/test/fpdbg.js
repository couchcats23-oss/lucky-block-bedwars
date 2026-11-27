const { open, shot } = require("./harness");
const HTML = process.argv[2];
(async () => {
  const { browser, page, errors } = await open(HTML, { w: 850, h: 306, touch: true, dsf: 1 });
  await page.evaluate(() => { localStorage.bwKit = "arch"; });
  await page.reload(); await page.waitForTimeout(100);
  await page.click('[data-m="2"]');
  const r = await page.evaluate(() => {
    __frames(40);
    const me = P, g = gens[me.team * 2];
    for (const e of E) if (e !== me) { e.ai.hold = 999; e.prot = 0; }
    me.p.set(g.x + 3.2, 10, g.z + 3.2); me.yaw = Math.atan2(-(g.x - me.p.x), -(g.z - me.p.z)); me.pitch = -0.1; me.prot = 0;
    me.inv.arrow = 20; me.pk = 2; me.sw = 1; sel = 2; __frames(40);
    const FP = V2.FP, it = FP.items[hand.k];
    const o = it.o; FP.sync(cam); FP.scene.updateMatrixWorld(true); cam.updateMatrixWorld(true);
    const proj = (v) => { const w = v.clone().applyMatrix4(o.matrixWorld); const loc = w.clone().applyMatrix4(new THREE.Matrix4().copy(FP.root.matrixWorld).invert()); const th = Math.tan(cam.fov * Math.PI / 360), ndx = loc.x / (-loc.z) / (th * cam.aspect), ndy = loc.y / (-loc.z) / th; return { cam: [+loc.x.toFixed(3), +loc.y.toFixed(3), +loc.z.toFixed(3)], px: [Math.round((ndx + 1) / 2 * 850), Math.round((1 - ndy) / 2 * 306)] }; };
    const V = (x, y, z) => new THREE.Vector3(x, y, z);
    return { key: hand.k, kind: it.kind, pos: o.position.toArray(), rot: [o.rotation.x, o.rotation.y, o.rotation.z], scale: o.scale.x, grip: proj(V(0, 0, 0)), tipTop: proj(V(0, .46, .088)), tipBot: proj(V(0, -.46, .088)), arrowTip: proj(V(0, 0, -.5)),
      R: FP.R.fist.position.toArray(), L: FP.L.fist.position.toArray(), dr: me.dr, camfov: cam.fov, aspect: cam.aspect };
  });
  console.log(JSON.stringify(r, null, 1));
  console.log(errors.slice(0,3));
  await browser.close();
})();
