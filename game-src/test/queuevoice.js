// Waiting in the queue: roster, vote-to-start, and voice chat that starts in the queue and carries on into the match.
process.env.FILL_MS = "60000"; process.env.MIN_PLAYERS = "2"; process.env.PORT = "0";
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
  const args = ["--use-fake-device-for-media-stream", "--disable-features=WebRtcHideLocalIpsWithMdns"], hw = [16, 8, 2];
  const pages = [];
  for (let i = 0; i < 3; i++) pages.push(await open(HTML, { w: 1000, h: 600, query: q, args, init: `Object.defineProperty(navigator,"hardwareConcurrency",{get:()=>${hw[i]}})` }));
  const [A, B, C] = pages.map(p => p.page);
  const all = fn => Promise.all([A, B, C].map(p => p.evaluate(fn)));
  const pump = async (n = 10, fr = 2, ms = 30) => { for (let i = 0; i < n; i++) { await Promise.all([A, B, C].map(p => p.evaluate(f => { try { __frames(f) } catch (e) { } }, fr))); await sleep(ms) } };
  await A.waitForSelector("#mp"); await sleep(400);
  /* the first two join Solo; the third a moment later */
  await A.evaluate(() => document.querySelector('#mpg [data-mp="1"]').click());
  await B.evaluate(() => document.querySelector('#mpg [data-mp="1"]').click());
  let st = [];
  for (let i = 0; i < 60; i++) { await pump(1, 1, 50); st = await Promise.all([A, B].map(p => p.evaluate(() => NETDBG.NET.st))); if (st.every(s => s === "queued")) break }
  ok("two players are queued", st.every(s => s === "queued"), st);
  await C.evaluate(() => document.querySelector('#mpg [data-mp="1"]').click());
  for (let i = 0; i < 60; i++) { await pump(1, 1, 50); st = await all(() => NETDBG.NET.st); if (st.every(s => s === "queued")) break }
  await pump(25, 1, 50);

  /* queue screen: roster, vote button, voice button */
  const ui = await all(() => ({ vote: document.getElementById("mqv").hidden ? "" : document.getElementById("mqv").textContent, voice: !document.getElementById("mqm").hidden, who: document.getElementById("mqp").textContent, n: NETDBG.NET.qplayers.length }));
  ok("queue screen shows the vote button with 0 of 2 needed", ui.every(u => /Vote to start now \(0\/2\)/.test(u.vote)), ui.map(u => u.vote));
  ok("queue screen lists who is in the queue", ui.every(u => u.n === 3 && /In this queue: /.test(u.who)), ui.map(u => u.who));
  ok("voice button shows in the queue screen", ui.every(u => u.voice));

  /* voice before the match: A open mic, B listen only, C stays out */
  await A.evaluate(() => NETDBG.NET.voice.setMode("open"));
  await B.evaluate(() => NETDBG.NET.voice.setMode("listen"));
  let sA = [], sB = [];
  for (let i = 0; i < 100; i++) {
    await pump(1, 2, 60);
    [sA, sB] = await Promise.all([A, B].map(p => p.evaluate(() => [...NETDBG.NET.voiceState.peers.values()].map(x => x.state))));
    if (sA.join() === "ok" && sB.join() === "ok") break;
  }
  ok("A and B connect by voice while still in the queue", sA.join() === "ok" && sB.join() === "ok", { sA, sB });
  ok("C (voice off) has no connection", (await C.evaluate(() => NETDBG.NET.voiceState.peers.size)) === 0);
  await pump(25, 2, 40);
  let lvl = 0;
  for (let i = 0; i < 60 && !(lvl > 0.01); i++) { await pump(1, 2, 60); lvl = await B.evaluate(() => [...NETDBG.NET.voiceState.peers.values()][0].lvl) }
  ok("B hears A's microphone in the queue", lvl > 0.01, lvl);
  const gq = await B.evaluate(() => [...NETDBG.NET.voiceState.peers.values()][0].aud_g);
  ok("in the queue everyone is heard clearly (no distance)", gq === 1, gq);

  /* panel in the queue; Esc closes the panel first, then the queue */
  await A.evaluate(() => document.getElementById("mqm").click());
  const pn = await A.evaluate(() => ({ open: !document.getElementById("vp").hidden, rows: document.querySelectorAll("#vpl .vr").length, visible: !!document.getElementById("vp").offsetParent }));
  ok("voice panel opens over the queue screen", pn.open && pn.rows === 2 && pn.visible, pn);
  await A.keyboard.press("Escape");
  const e1 = await A.evaluate(() => ({ panel: document.getElementById("vp").hidden, st: NETDBG.NET.st }));
  ok("first Esc only closes the panel", e1.panel && e1.st === "queued", e1);

  /* vote to start: one vote is not enough, two of three starts it right away */
  await A.evaluate(() => document.getElementById("mqv").click());
  await pump(12, 1, 60);
  const v1 = await all(() => ({ t: document.getElementById("mqv").textContent, st: NETDBG.NET.st }));
  ok("one vote is counted for everybody, nobody starts yet", v1.every(v => v.st === "queued") && /\(1\/2\)/.test(v1[1].t) && /Voted to start/.test(v1[0].t), v1.map(v => v.t));
  const t0 = Date.now();
  await B.evaluate(() => document.getElementById("mqv").click());
  for (let i = 0; i < 160; i++) { await pump(1, 1, 50); st = await all(() => NETDBG.NET.st); if (st.every(s => s === "playing")) break }
  ok("the second vote starts the match for all three at once", st.every(s => s === "playing") && Date.now() - t0 < 20000, st);
  await pump(20, 2, 40);

  /* the voice connection from the queue carries over into the match */
  const A2 = await A.evaluate(() => { const v = NETDBG.NET.voiceState; return { mode: v.mode, peers: [...v.peers.values()].map(p => p.pc.connectionState) } });
  const B2 = await B.evaluate(() => { const v = NETDBG.NET.voiceState; return { mode: v.mode, peers: [...v.peers.values()].map(p => p.pc.connectionState) } });
  ok("voice survives queue to match for A and B", A2.mode === "open" && A2.peers.join() === "connected" && B2.mode === "listen" && B2.peers.join() === "connected", { A2, B2 });
  const C2 = await C.evaluate(() => ({ mode: NETDBG.NET.voiceState.mode, n: NETDBG.NET.voiceState.peers.size, btn: !document.getElementById("bmic").hidden }));
  ok("C is still out of voice, and the in-game voice button is there", C2.mode === "off" && C2.n === 0 && C2.btn, C2);
  /* now it is proximity voice: A's body is somewhere in the world, so the volume follows distance */
  await pump(20, 2, 40);
  const pidA = await A.evaluate(() => NETDBG.NET.me);
  const eA = await B.evaluate(pid => { const e = E.find(x => x.pid === pid); return [e.p.x, e.p.y, e.p.z] }, pidA);
  await B.evaluate(([x, y, z]) => { P.p.set(x + 150, y, z) }, eA);
  await pump(14, 2, 40);
  const far = await B.evaluate(pid => NETDBG.NET.voiceState.peers.get(pid).aud_g, pidA);
  ok("in the match the volume follows distance again", far < 0.01, far);
  await B.evaluate(([x, y, z]) => { P.p.set(x + 2, y, z) }, eA);
  await pump(14, 2, 40);
  const near = await B.evaluate(pid => NETDBG.NET.voiceState.peers.get(pid).aud_g, pidA);
  ok("and full volume when standing next to each other", near > 0.95, near);

  const errs = pages.map(p => p.errors).flat();
  ok("no page errors", errs.length === 0, errs.slice(0, 3));
  for (const p of pages) await p.browser.close().catch(() => {});
  S.close && S.close();
  console.log(fails ? "FAILED " + fails : "ALL PASSED");
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2) });
