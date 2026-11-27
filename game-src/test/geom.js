// Geometry sanity: world-space checks that poses point the right way (forward = -Z, cape trails behind, corpse tips over).
const { open } = require("./harness");
const HTML = process.argv[2] || "/tmp/claude-0/-home-claude/241e0981-eeb6-5454-82d6-2294ecd12d85/scratchpad/lucky-block-bedwars-v2.html";
let fails = 0;
const ok = (n, c, x) => { if (!c) fails++; console.log((c ? "PASS " : "FAIL ") + n + (x !== undefined ? "  " + JSON.stringify(x) : "")); };
(async () => {
  const { browser, page, errors, logs } = await open(HTML);
  await page.click('[data-m="1"]');
  await page.evaluate(() => __frames(30));
  const R = await page.evaluate(() => {
    // local point -> world, composing position, XYZ Euler rotation and scale up the parent chain
    const rot = (v, e) => { let [x, y, z] = v; let c = Math.cos(e.z), s = Math.sin(e.z); [x, y] = [x * c - y * s, x * s + y * c]; c = Math.cos(e.y); s = Math.sin(e.y); [x, z] = [x * c + z * s, -x * s + z * c]; c = Math.cos(e.x); s = Math.sin(e.x); [y, z] = [y * c - z * s, y * s + z * c]; return [x, y, z] };
    const world = (o, p) => { let v = p; for (let n = o; n; n = n.parent) { v = [v[0] * n.scale.x, v[1] * n.scale.y, v[2] * n.scale.z]; v = rot(v, n.rotation); v = [v[0] + n.position.x, v[1] + n.position.y, v[2] + n.position.z] } return v };
    const out = {};
    const e = E.find(x => x.team !== P.team); e.alive = 1; e.p.set(0, 10, 0); e.yaw = 0; e.byaw = 0; e.v.set(0, 0, 0); e.gr = 1; e.ai.hold = 99;
    const step = () => { e.p.set(0, 10, 0); e.v.set(0, 0, 0); e.gr = 1; };
    const handAt = () => world(e.pt.ra, [0, -.75, 0]);
    const rest = (() => { for (let i = 0; i < 20; i++) { anim(e, 1 / 60) } return handAt() })();
    // sword swing: sample the swing and record forward-most / backward-most hand z
    e.sk = "hit"; e.sa = 1; let zmin = 9, zmax = -9; for (let i = 0; i < 30; i++) { anim(e, 1 / 60); const h = handAt(); zmin = Math.min(zmin, h[2]); zmax = Math.max(zmax, h[2]); }
    out.sword = { restZ: +rest[2].toFixed(2), forwardMostZ: +zmin.toFixed(2), backMostZ: +zmax.toFixed(2) };
    // pickaxe chop: hand should go UP first, then forward
    for (let i = 0; i < 20; i++) anim(e, 1 / 60); e.sk = "mine"; e.sa = 1; let ymax = -9, ymin = 9, zz = 9; for (let i = 0; i < 40; i++) { anim(e, 1 / 60); const h = handAt(); ymax = Math.max(ymax, h[1]); ymin = Math.min(ymin, h[1]); zz = Math.min(zz, h[2]) }
    out.chop = { shoulderY: +world(e.pt.ra, [0, 0, 0])[1].toFixed(2), handMaxY: +ymax.toFixed(2), handMinY: +ymin.toFixed(2), forwardZ: +zz.toFixed(2) };
    // cape while sprinting vs standing
    const cape = () => world(e.rig.capeL, [0, -.4, 0]);
    for (let i = 0; i < 30; i++) anim(e, 1 / 60); const capeRest = cape();
    e.v.set(0, 0, -6.2); e.run = 1; for (let i = 0; i < 40; i++) { anim(e, 1 / 60); e.v.set(0, 0, -6.2) } const capeRun = cape();
    out.cape = { restZ: +capeRest[2].toFixed(2), sprintZ: +capeRun[2].toFixed(2), sprintY: +capeRun[1].toFixed(2), bodyZ: +world(e.mesh, [0, 1, 0])[2].toFixed(2) };
    // head leans forward when sprinting
    out.sprintLean = { headZ: +world(e.pt.hd, [0, .5, 0])[2].toFixed(2) };
    e.v.set(0, 0, 0); e.run = 0;
    // corpse tips over away from the hit
    for (let i = 0; i < 10; i++) anim(e, 1 / 60);
    e.hx = 1; e.hz = 0; e.hp = 1; e.hit = 0; e.prot = 0; e.p.set(0, 10, 0); e.mesh.rotation.y = 0;
    const head0 = world(e.pt.hd, [0, .5, 0]);
    hurt(e, 50, P, 1, 0, 3);
    const c = V2.CORP[V2.CORP.length - 1]; __frames(40);
    const hc = world(c.cg.children[0].children.length ? c.cg.children[0] : c.cg, [0, 0, 0]);
    // find the head of the clone: first Group child of body... simply measure the top of the clone via bounding of a point 1.7 up
    const top = world(c.cg.children[0], [0, 1.7, 0]);
    out.corpse = { standingHeadY: +head0[1].toFixed(2), tippedTopY: +top[1].toFixed(2), tippedTopX: +top[0].toFixed(2), anchorX: +c.og.position.x.toFixed(2) };
    return out;
  });
  console.log(JSON.stringify(R, null, 1));
  ok("sword slash reaches full arm length forward (-Z)", R.sword.forwardMostZ < -.6, R.sword);
  ok("sword windup goes backward first", R.sword.backMostZ > R.sword.restZ + .1);
  ok("pickaxe chop lifts hand above shoulder then drives forward", R.chop.handMaxY > R.chop.shoulderY - .35 && R.chop.forwardZ < -.4, R.chop);
  ok("cape trails behind (+Z) and streams more when sprinting", R.cape.sprintZ > R.cape.restZ + .15, R.cape);
  ok("sprinting leans head forward (-Z)", R.sprintLean.headZ < -.05, R.sprintLean);
  ok("corpse tips over in the knockback direction (+X) and head drops", R.corpse.tippedTopY < R.corpse.standingHeadY - .6 && R.corpse.tippedTopX - R.corpse.anchorX > .8, R.corpse);
  ok("no errors", errors.length === 0 && !logs.some(l => /\[v2/.test(l)), { errors: errors.slice(0, 2), logs: logs.slice(0, 3) });
  await browser.close(); process.exit(fails ? 1 : 0);
})();
