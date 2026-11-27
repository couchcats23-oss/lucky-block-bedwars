const { open } = require("./harness");
(async () => {
  const { browser, page, errors } = await open(process.argv[2]);
  await page.click('[data-q="1"]'); await page.click('[data-m="2"]');
  await page.evaluate(() => __frames(60));
  const r = await page.evaluate(() => {
    P.alive = 1; P.hp = 20; const o = new THREE.Vector3(P.p.x, P.p.y + 1.6, P.p.z), d = new THREE.Vector3(0, 0, -1);
    for (const k of ["arrow", "fire", "pearl", "egg"]) proj(P, k, o, d, 14);
    proj(P, "tnt", new THREE.Vector3(P.p.x + 3, 10.5, P.p.z), new THREE.Vector3(), 0);
    const out = []; for (let i = 0; i < 8; i++) { __frames(50); out.push(PR.map(q => q.k + ":" + q.m.position.y.toFixed(1) + (q.off ? "(off)" : "") + (q.age !== undefined ? " age" + q.age.toFixed(2) : "")).join(",")); }
    return out;
  });
  console.log(r); console.log(errors);
  await browser.close();
})();
