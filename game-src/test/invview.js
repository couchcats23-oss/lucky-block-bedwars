// Inventory (drag/drop, sort, reset, Esc/E, avatar follows cursor) and third-person views.
const { open } = require("./harness");
const HTML = require("path").resolve(process.argv[2]);
let fails = 0;
const ok = (name, cond, extra) => { if (!cond) fails++; console.log((cond ? "PASS " : "FAIL ") + name + (extra !== undefined ? "  " + JSON.stringify(extra) : "")); };
async function fresh(opts = {}) {
  const t = await open(HTML, { w: 1100, h: 640, ...opts });
  await t.page.click('[data-m="2"]');
  await t.page.evaluate(() => {
    __frames(30);
    P.pk = 2; P.sw = 1; P.bow = 1; P.ar = 2; Object.assign(P.inv, { arrow: 18, wool: 64, clay: 20, wood: 5, end: 10, glass: 8, obs: 2, apple: 4, fire: 2, tnt: 3, pearl: 2, egg: 1, speed: 1 });
    P.r.iron = 37; P.r.gold = 9; P.r.dia = 2; P.r.em = 1; __frames(6);
  });
  return t;
}
const centre = (page, a, i) => page.evaluate(([a, i]) => { const r = document.querySelector(`#ip .iv-s[data-a="${a}"][data-i="${i}"]`).getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, [a, i]);
const st = page => page.evaluate(() => ({ hot: V2.GP.INV.hot.slice(), bag: V2.GP.INV.bag.slice(), sel, open: !document.getElementById("inv").hidden, drops: V2.GP.DI.length, inv: { ...P.inv } }));
const drag = async (page, from, to) => {
  const [x0, y0] = await centre(page, ...from); await page.mouse.move(x0, y0); await page.mouse.down();
  const [x1, y1] = Array.isArray(to[0]) ? to[0] : await centre(page, ...to);
  await page.mouse.move((x0 + x1) / 2, (y0 + y1) / 2, { steps: 4 }); await page.mouse.move(x1, y1, { steps: 4 }); await page.mouse.up();
  await page.evaluate(() => __frames(3));
};
(async () => {
  let { browser, page, errors } = await fresh();
  // ---------- open / close
  let s = await st(page);
  ok("hotbar capped at 9, extras wait in the backpack", s.hot.length === 9 && s.bag.filter(Boolean).length === 6, { hot: s.hot, bag: s.bag.filter(Boolean) });
  ok("slots() only returns hotbar items", await page.evaluate(() => slots(P).map(x => x.id).join() === V2.GP.INV.hot.join()));
  await page.keyboard.press("KeyE"); await page.evaluate(() => __frames(3));
  s = await st(page); ok("E opens the inventory", s.open);
  await page.keyboard.press("KeyE"); s = await st(page); ok("E closes it again", !s.open);
  await page.keyboard.press("KeyE"); await page.keyboard.press("Escape"); s = await st(page); ok("Esc closes the inventory", !s.open);
  await page.click("#binv"); s = await st(page); ok("backpack button opens it", s.open);
  await page.keyboard.press("Escape");
  // ---------- avatar follows the cursor
  await page.evaluate(() => V2.GP.invOpen());
  await page.mouse.move(1050, 300); await page.evaluate(() => __frames(40)); const fr = await page.evaluate(() => V2.GP.AV.f);
  await page.mouse.move(20, 300); await page.evaluate(() => __frames(40)); const fl = await page.evaluate(() => V2.GP.AV.f);
  await page.mouse.move(300, 20); await page.evaluate(() => __frames(40)); const pu = await page.evaluate(() => V2.GP.AV.p);
  await page.mouse.move(300, 620); await page.evaluate(() => __frames(40)); const pd = await page.evaluate(() => V2.GP.AV.p);
  ok("avatar turns toward the cursor (left/right)", fr > .5 && fl < -.5, { fr, fl });
  ok("avatar looks up/down with the cursor", pu < pd - .5, { pu, pd });
  const nonBlank = await page.evaluate(() => { const c = document.getElementById("ivc"), d = c.getContext("2d").getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 0) n++; return n });
  ok("avatar canvas actually has pixels", nonBlank > 3000, nonBlank);
  const csz = await page.evaluate(() => { const r = document.getElementById("ivc").getBoundingClientRect(); return [r.width | 0, r.height | 0, getComputedStyle(document.getElementById("ivc")).position] });
  ok("avatar canvas is inside its column, not full-screen", csz[0] < 300 && csz[1] < 500 && csz[2] === "static", csz);
  // ---------- drag: hotbar <-> hotbar (selection follows the item)
  s = await st(page); const sel0 = s.sel, selId = s.hot[sel0];
  await drag(page, ["h", 0], ["h", 3]); s = await st(page);
  ok("drag hotbar slot 1 onto 4 swaps them", s.hot[3] === "sw" && s.hot[0] !== "sw", s.hot);
  ok("selected item stays selected after a move", s.hot[s.sel] === selId, { sel: s.sel, selId });
  // ---------- backpack -> hotbar swap
  const bagFirst = s.bag[0], hotTarget = s.hot[5];
  await drag(page, ["b", 0], ["h", 5]); s = await st(page);
  ok("backpack item swaps into the hotbar", s.hot[5] === bagFirst && s.bag[0] === hotTarget, { hot5: s.hot[5], bag0: s.bag[0] });
  ok("slots() follows the new order", await page.evaluate(() => slots(P).map(x => x.id).join() === V2.GP.INV.hot.join()));
  // ---------- backpack -> empty backpack cell, then Sort
  await drag(page, ["b", 1], ["b", 20]); s = await st(page); ok("move to an empty backpack cell", s.bag[20] && !s.bag[1]);
  await page.click("#isort"); s = await st(page);
  const packed = s.bag.findIndex(x => !x), firstNull = s.bag.indexOf(null), after = s.bag.slice(firstNull).every(x => !x);
  ok("Sort packs the backpack to the front", after && firstNull === s.bag.filter(Boolean).length, s.bag.filter(Boolean));
  // ---------- hover + digit key swap
  const [bx, by] = await centre(page, "b", 2); const hovered = s.bag[2]; await page.mouse.move(bx, by); await page.keyboard.press("Digit2"); s = await st(page);
  ok("hover backpack slot + digit swaps into hotbar", s.hot[1] === hovered, { hot1: s.hot[1], hovered });
  // ---------- click-to-pick then click-to-place
  s = await st(page); const a0 = s.hot[6], a1 = s.hot[7];
  const [cx, cy] = await centre(page, "h", 6); await page.mouse.click(cx, cy);
  const holding = await page.evaluate(() => document.getElementById("iv-g").style.display);
  const [dx, dy] = await centre(page, "h", 7); await page.mouse.click(dx, dy); s = await st(page);
  ok("click then click swaps two slots", holding === "block" && s.hot[6] === a1 && s.hot[7] === a0, { holding, hot: s.hot });
  // ---------- Reset
  await page.click("#ireset"); s = await st(page);
  ok("Reset restores the default order", s.hot.join() === "sw,pk,bow,wool,clay,wood,end,glass,obs", s.hot);
  // ---------- drops
  const tntSlot = s.bag.indexOf("tnt"), dropsBefore = s.drops, tnt0 = s.inv.tnt;
  await drag(page, ["b", tntSlot], [[40, 40]]); s = await st(page);
  ok("dragging a stack outside the panel drops all of it", s.inv.tnt === 0 && tnt0 === 3 && s.drops > dropsBefore, { tnt: s.inv.tnt, drops: s.drops });
  ok("emptied stack disappears from the backpack", !s.bag.includes("tnt"), s.bag.filter(Boolean));
  const ap = s.bag.indexOf("apple"), ap0 = s.inv.apple; const [ax, ay] = await centre(page, "b", ap);
  await page.mouse.click(ax, ay, { button: "right" }); s = await st(page);
  ok("right-click drops one item", s.inv.apple === ap0 - 1 && ap0 === 4, { apple: s.inv.apple });
  const sword = s.hot.indexOf("sw"); await drag(page, ["h", sword], [[40, 40]]); s = await st(page);
  ok("tools can't be dropped", s.hot.includes("sw") && s.inv.sw === undefined || s.hot.includes("sw"), s.hot);
  const wool0 = s.inv.wool; await page.click('#ip [data-r="iron"]'); const iron1 = await page.evaluate(() => P.r.iron);
  ok("resource chip drops one", iron1 === 36, iron1);
  // ---------- new item when hotbar is full lands in the backpack
  await page.evaluate(() => { V2.GP.invClose(); P.inv.lucky = 2; __frames(4); slots(P); }); s = await st(page);
  ok("new item goes to backpack when hotbar is full", !s.hot.includes("lucky") && s.bag.includes("lucky"), { hot: s.hot, bag: s.bag.filter(Boolean) });
  // ---------- freeing a hotbar slot, keys while open
  await page.evaluate(() => { V2.GP.invOpen() }); await page.keyboard.down("KeyW"); await page.keyboard.up("KeyW");
  await page.keyboard.press("Escape"); const ks = await page.evaluate(() => !!ks.KeyW); ok("movement key pressed inside inventory doesn't latch", !ks);
  ok("no page errors (inventory)", errors.length === 0, errors.slice(0, 2));
  await browser.close();

  // ---------- selection survives the hotbar shrinking
  ({ browser, page, errors } = await fresh());
  await page.evaluate(() => { sel = 8; });
  await page.evaluate(() => { P.inv.obs = 0; __frames(3); });
  s = await st(page); ok("selection clamps when hotbar shrinks", s.sel <= s.hot.length - 1 && s.hot.length >= 1, { sel: s.sel, n: s.hot.length });
  await page.evaluate(() => { for (const k of Object.keys(P.inv)) P.inv[k] = 0; P.pk = 0; P.bow = 0; __frames(3); });
  ok("hotbar is never empty", await page.evaluate(() => slots(P).length >= 1));
  await browser.close();

  // ---------- third person
  ({ browser, page, errors } = await fresh());
  const V = () => page.evaluate(() => { const eye = new THREE.Vector3(P.p.x, P.p.y + 1.62, P.p.z), d = cam.position.clone().sub(eye), fwd = new THREE.Vector3(-Math.sin(P.yaw) * Math.cos(P.pitch), Math.sin(P.pitch), -Math.cos(P.yaw) * Math.cos(P.pitch)); return { m: V2.GP.VW.m, k: V2.GP.VW.k, dist: d.length(), dot: d.length() ? d.dot(fwd) / d.length() : 0, vis: P.mesh.visible, fp: !!V2.FP.vis, xh: document.getElementById("x").style.visibility, ry: cam.rotation.y, yaw: P.yaw } });
  await page.evaluate(() => { P.p.set(0, 60, 0); P.v.set(0, 0, 0); P.yaw = .7; P.pitch = -.1; for (let x = -6; x < 6; x++) for (let z = -6; z < 6; z++) if (!W.has(K(x, 59, z))) setB(x, 59, z, "w3", 0); __frames(10); });
  let v = await V(); ok("first person: camera at the eye, body hidden", v.m === 0 && v.dist < .15 && !v.vis, v);
  await page.keyboard.press("KeyV"); await page.evaluate(() => __frames(40)); v = await V();
  ok("V -> behind view, camera ~3.7 behind the eye", v.m === 1 && Math.abs(v.dist - 3.7) < .3 && v.dot < -.9 && v.vis && !v.fp, v);
  await page.keyboard.press("KeyV"); await page.evaluate(() => __frames(40)); v = await V();
  ok("V -> front view, camera ~3.3 ahead, turned around", v.m === 2 && Math.abs(v.dist - 3.3) < .3 && v.dot > .9 && Math.abs(Math.abs(v.ry - v.yaw) - Math.PI) < .05 && v.vis && v.xh === "hidden", v);
  await page.keyboard.press("KeyV"); await page.evaluate(() => __frames(40)); v = await V();
  ok("V -> back to first person", v.m === 0 && v.dist < .15 && !v.vis && v.xh !== "hidden", v);
  await page.keyboard.press("F5"); await page.evaluate(() => __frames(40)); v = await V(); ok("F5 also cycles the view", v.m === 1, v.m);
  // wall behind the player pulls the camera in (yaw 0: behind = +z, wall face at z=2)
  await page.evaluate(() => { P.yaw = 0; P.pitch = 0; for (let y = 58; y < 66; y++) for (let x = -4; x <= 4; x++) setB(x, y, 2, "w3", 0); __frames(30); });
  v = await V(); ok("a wall 2 blocks behind pulls the camera in front of it", v.dist > 1.3 && v.dist < 1.9, v);
  await page.evaluate(() => { for (let y = 58; y < 66; y++) for (let x = -4; x <= 4; x++) delB(x, y, 2); __frames(30); });
  v = await V(); ok("camera eases back out once the wall is gone", Math.abs(v.dist - 3.7) < .3, v);
  // shooting in third person still starts at the player, not the camera
  await page.evaluate(() => { sel = V2.GP.INV.hot.indexOf("bow"); P.bt = 0; PR.length = 0; P.yaw = 0.7; inp.use = 1; __frames(25); inp.use = 0; __frames(1); });
  const arrow = await page.evaluate(() => { const q = PR.find(x => x.k === "arrow"); if (!q) return null; return { d: Math.hypot(q.p.x - P.p.x, q.p.y - (P.p.y + 1.62), q.p.z - P.p.z) } });
  ok("arrow spawns at the player's eye in third person", arrow && arrow.d < 2.4, arrow);
  await page.evaluate(() => { kill(P, null); P.rs = 100; __frames(40); }); v = await V(); ok("dead: own body hidden (game death camera takes over)", !v.vis, v);
  await page.click("#bview").catch(() => {}); await page.evaluate(() => { kill(P, null); P.rs = 100; __frames(5); }); const m2 = await page.evaluate(() => V2.GP.VW.m); ok("view can't be changed while dead", m2 === 1, m2);
  await page.evaluate(() => { P.rs = 0; __frames(40); }); v = await V();
  const al = await page.evaluate(() => !!P.alive);
  ok("after respawn third person works again", al && v.m === 1 && v.vis && Math.abs(v.dist - 3.7) < .4, v);
  ok("no page errors (views)", errors.length === 0, errors.slice(0, 2));
  await browser.close();

  // ---------- Esc closes everything
  ({ browser, page, errors } = await fresh());
  await page.evaluate(() => tg && 0); await page.keyboard.press("KeyB").catch(() => {});
  for (const id of ["shop", "cmd", "inv"]) {
    await page.evaluate(id => { for (const x of ["shop", "cmd", "inv"]) document.getElementById(x).hidden = true; if (id === "inv") V2.GP.invOpen(); else document.getElementById(id).hidden = false; __frames(3); }, id);
    await page.keyboard.press("Escape"); await page.evaluate(() => __frames(3));
    const open = await page.evaluate(id => !document.getElementById(id).hidden, id); ok("Esc closes #" + id, !open);
  }
  await browser.close();
  console.log(fails ? "FAILURES: " + fails : "ALL PASS"); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
