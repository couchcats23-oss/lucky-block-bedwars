// third-person: a bot draws a bow 5 blocks in front of the player. usage: node tp.js html outprefix [side]
const { open, shot } = require("./harness");
const HTML = process.argv[2], OUT = process.argv[3], SIDE = +(process.argv[4] || 0);
(async () => {
  const { browser, page, errors } = await open(HTML, { w: 850, h: 306, touch: true, dsf: 1 });
  await page.evaluate(() => { localStorage.bwKit = "arch"; });
  await page.reload(); await page.waitForTimeout(100);
  await page.click('[data-m="2"]');
  await page.evaluate((SIDE) => {
    __frames(40);
    const me = P, g = gens[me.team * 2];
    for (const e of E) if (e !== me) { e.ai.hold = 999; e.prot = 0; }
    me.p.set(g.x + 3.2, 10, g.z + 3.2); me.prot = 0; me.v.set(0, 0, 0);
    const foe = E.find(e => e.team !== me.team);
    foe.bow = 1; foe.inv.arrow = 30; foe.bt = 0; foe.itKey = null;
    window.__foe = foe;
    window.__pin = () => {
      // foe stands 5 blocks away, rotated SIDE radians around the player's view axis so we can look at it from different angles
      foe.p.set(me.p.x + Math.sin(SIDE) * 5 * -1 * -1, me.p.y, me.p.z - Math.cos(SIDE) * 5); foe.v.set(0, 0, 0);
      me.yaw = 0; me.pitch = -0.08;
      foe.yaw = Math.atan2(-(me.p.x - foe.p.x), -(me.p.z - foe.p.z)) + SIDE * 0;
    };
    for (let i = 0; i < 12; i++) { __pin(); __frames(1); }
  }, SIDE);
  const seq = [];
  const marks = [1, 6, 14, 24, 33, 38, 44];  // frames after the shot is triggered
  let done = 0;
  await page.evaluate(() => { const me = P, foe = __foe; proj(foe, "arrow", new THREE.Vector3(foe.p.x, foe.p.y + 1.62, foe.p.z), new THREE.Vector3(me.p.x - foe.p.x, 0.05, me.p.z - foe.p.z).normalize(), 26); });
  for (let i = 0; i < marks.length; i++) {
    const r = await page.evaluate((n) => { for (let k = 0; k < n; k++) { __pin(); __frames(1); } const foe = __foe; return { dr: +(foe.dr || 0).toFixed(2), bw: +(foe.bw || 0).toFixed(2), arrows: PR.length }; }, marks[i] - done);
    done = marks[i]; seq.push(r);
    await shot(page, `${OUT}-${i}.png`, { q: 1 });
  }
  console.log(JSON.stringify(seq));
  console.log("errors", errors.length, errors.slice(0, 3));
  await browser.close();
})();
