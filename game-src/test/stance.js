// Regression: standing characters must have their feet on e.p.y and their head top ~1.8 above it (the hitbox height).
const { open } = require("./harness");
const HTML = process.argv[2];
let fails = 0; const ok = (n, c, x) => { if (!c) fails++; console.log((c ? "PASS " : "FAIL ") + n + (x !== undefined ? "  " + JSON.stringify(x) : "")); };
(async () => {
  const { browser, page, errors } = await open(HTML);
  await page.click('[data-m="2"]'); await page.evaluate(() => __frames(30));
  const R = await page.evaluate(() => {
    const bbox = root => { root.updateMatrixWorld(); let lo = 1e9, hi = -1e9, n = 0; const v = new THREE.Vector3();
      root.traverse(o => { if (!o.isMesh || o.userData.nc) return; for (let p = o; p; p = p.parent) if (p.visible === false) return; const a = o.geometry.attributes.position.array; for (let i = 0; i < a.length; i += 3) { v.set(a[i], a[i + 1], a[i + 2]).applyMatrix4(o.matrixWorld); lo = Math.min(lo, v.y); hi = Math.max(hi, v.y); } n++; });
      return { lo, hi, n }; };
    const out = {};
    const e = E.find(x => x.team !== P.team); e.ai.hold = 99; e.p.set(0, 10, 0); e.v.set(0, 0, 0); e.gr = 1;
    for (let i = 0; i < 20; i++) anim(e, 1 / 60); out.idle = bbox(e.mesh);
    e.v.set(0, 0, -5); e.run = 1; let mn = 1e9, mx = -1e9; for (let i = 0; i < 90; i++) { anim(e, 1 / 60); e.v.set(0, 0, -5); const b = bbox(e.mesh); mn = Math.min(mn, b.lo); mx = Math.max(mx, b.hi); } out.run = { lo: mn, hi: mx };  /* lowest foot over a whole stride */
    e.v.set(0, 0, 0); e.run = 0; for (let i = 0; i < 30; i++) anim(e, 1 / 60);
    const n = NPC[0]; n.p.y = 10; n.mesh.position.copy(n.p); out.npc = bbox(n.mesh);
    out.baseY = 10; return out; });
  console.log(JSON.stringify(R));
  ok("idle: feet on the ground (boots at e.p.y)", Math.abs(R.idle.lo - R.baseY) < .05, R.idle); ok("idle: head top about 1.8 above e.p.y", Math.abs(R.idle.hi - R.baseY - 1.8) < .08, R.idle); ok("running: lowest foot over a stride touches the ground, never below it", R.run.lo > R.baseY - .05 && R.run.lo < R.baseY + .05, R.run);
  ok("shopkeeper: feet on the ground", Math.abs(R.npc.lo - R.baseY) < .05, R.npc);
  ok("no page errors", errors.length === 0, errors.slice(0, 2));
  await browser.close(); process.exit(fails ? 1 : 0);
})();
