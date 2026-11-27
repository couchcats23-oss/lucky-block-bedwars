// Proximity voice chat with REAL WebRTC between three headless Chromium pages (fake microphone), through the in-process relay server.
process.env.FILL_MS = "1500"; process.env.MIN_PLAYERS = "2"; process.env.PORT = "0";
const path = require("path");
const S = require(path.resolve(__dirname, "../mp-server/server.js"));
const { open } = require("./harness");
const HTML = path.resolve(process.argv[2]);
let fails = 0;
const ok = (n, c, x) => { if (!c) fails++; console.log((c ? "PASS " : "FAIL ") + n + (x !== undefined ? "  " + JSON.stringify(x) : "")); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  await new Promise(r => S.server.listen(0, r));
  const port = S.server.address().port, q = "?server=" + encodeURIComponent("ws://127.0.0.1:" + port + "/ws");
  const args = ["--use-fake-device-for-media-stream", "--disable-features=WebRtcHideLocalIpsWithMdns"];
  const hw = [16, 8, 2];
  const pages = [];
  for (let i = 0; i < 3; i++) pages.push(await open(HTML, { w: 1000, h: 600, query: q, args, init: `Object.defineProperty(navigator,"hardwareConcurrency",{get:()=>${hw[i]}})` }));
  const [A, B, C] = pages.map(p => p.page);
  const all = fn => Promise.all([A, B, C].map(p => p.evaluate(fn)));
  const pump = async (n = 10, fr = 2, ms = 30) => { for (let i = 0; i < n; i++) { await Promise.all([A, B, C].filter(p => !p.isClosed()).map(p => p.evaluate(f => __frames(f), fr))); await sleep(ms) } };
  await A.waitForSelector("#mp");
  await sleep(400);
  await all(() => { document.querySelector('#mpg [data-mp="2"]').click() });
  let st = [];
  for (let i = 0; i < 160; i++) { await pump(1, 1, 50); st = await all(() => NETDBG.NET.st); if (st.every(s => s === "playing")) break }
  ok("3 humans in one doubles match", st.every(s => s === "playing"), st);
  await pump(10);

  /* button + hint */
  const ui = await all(() => ({ btn: !document.getElementById("bmic").hidden, panel: !!document.getElementById("vp"), live: NETDBG.NET.live }));
  ok("voice button shows for all three in an online match", ui.every(u => u.btn && u.panel), ui);

  /* everyone gets entities with pid so voice can find them */
  const pids = await all(() => E.filter(e => e.pid).map(e => e.pid).sort().join(","));
  ok("entities carry player ids on host and clients", pids[0] === pids[1] && pids[1] === pids[2] && pids[0].split(",").length === 3, pids);

  /* nobody is connected until people opt in */
  let peers = await all(() => NETDBG.NET.voiceState.peers.size);
  ok("no connections before anyone joins voice", peers.every(n => n === 0), peers);

  /* A: open mic, B: listen only, C: not in voice. Only A<->B may connect. */
  await A.evaluate(() => NETDBG.NET.voice.setMode("open"));
  await B.evaluate(() => NETDBG.NET.voice.setMode("listen"));
  const mic = await all(() => ({ mode: NETDBG.NET.voiceState.mode, tx: NETDBG.NET.voiceState.tx, err: NETDBG.NET.voiceState.err, ac: NETDBG.NET.voiceState.ac && NETDBG.NET.voiceState.ac.state }));
  ok("A has an open mic, B listens, C is off", mic[0].mode === "open" && mic[0].tx === 1 && !mic[0].err && mic[1].mode === "listen" && mic[2].mode === "off", mic);
  let sA, sB;
  for (let i = 0; i < 100; i++) {
    await pump(1, 2, 60);
    [sA, sB] = await Promise.all([A, B].map(p => p.evaluate(() => [...NETDBG.NET.voiceState.peers.values()].map(x => x.state))));
    if (sA.length === 1 && sA[0] === "ok" && sB.length === 1 && sB[0] === "ok") break;
  }
  ok("A and B connected to each other over WebRTC", sA.join() === "ok" && sB.join() === "ok", { sA, sB });
  const pc = await C.evaluate(() => NETDBG.NET.voiceState.peers.size);
  ok("C (voice off) has no connection", pc === 0, pc);
  const csee = await C.evaluate(() => [...NETDBG.NET.voiceState.theirs]);
  ok("C still learns who is in voice", csee.length === 2, csee);

  /* audio really arrives: B's analyser for A */
  await pump(30, 2, 40);
  const stats = await B.evaluate(async () => { const p = [...NETDBG.NET.voiceState.peers.values()][0]; const r = await p.pc.getStats(); let b = 0, lv = 0; r.forEach(s => { if (s.type === "inbound-rtp" && s.kind === "audio") { b = s.bytesReceived; lv = s.audioLevel || 0 } }); return { b, lv, ac: NETDBG.NET.voiceState.ac.state } });
  ok("B receives audio packets from A", stats.b > 500, stats);
  let lvl = 0;
  for (let i = 0; i < 60 && !(lvl > 0.01); i++) { await pump(1, 2, 60); lvl = await B.evaluate(() => [...NETDBG.NET.voiceState.peers.values()][0].lvl) }
  ok("Web Audio analyser hears A's microphone on B", lvl > 0.01, lvl);

  /* distance: A and B standing together, then far apart */
  const pidA = await A.evaluate(() => NETDBG.NET.me), pidB = await B.evaluate(() => NETDBG.NET.me);
  const place = async (page, x, z) => page.evaluate(([x, z]) => { P.p.set(x, P.p.y, z); P.v.set(0, 0, 0) }, [x, z]);
  const gOf = (page, pid) => page.evaluate(pid => { const p = NETDBG.NET.voiceState.peers.get(pid); return p ? [p.aud_g, p.pan.pan.value] : null }, pid);
  /* make B see A at a known spot: B's entity for A is driven by snapshots; teleport A with the host-side helper where possible */
  const eA = await B.evaluate(pid => { const e = E.find(x => x.pid === pid); return [e.p.x, e.p.y, e.p.z] }, pidA);
  await B.evaluate(([x, y, z]) => { P.p.set(x + 2, y, z); P.yaw = 0 }, eA);
  await pump(12, 2, 40);
  let g = await gOf(B, pidA);
  ok("close by: full volume", g && g[0] > .95, g);
  await B.evaluate(([x, y, z]) => { P.p.set(x + 22, y, z) }, eA);
  await pump(12, 2, 40);
  g = await gOf(B, pidA);
  ok("22 blocks away: quieter but audible", g && g[0] > .02 && g[0] < .6, g);
  await B.evaluate(([x, y, z]) => { P.p.set(x + 120, y, z) }, eA);
  await pump(12, 2, 40);
  g = await gOf(B, pidA);
  ok("far away: silent", g && g[0] < .01, g);
  /* direction: B faces -z (yaw 0); A to B's right (+x) means pan > 0, to the left pan < 0 */
  await B.evaluate(([x, y, z]) => { P.p.set(x - 8, y, z); P.yaw = 0 }, eA);
  await pump(14, 2, 40);
  g = await gOf(B, pidA);
  ok("A is on B's right: sound pans right", g && g[1] > .3, g);
  await B.evaluate(([x, y, z]) => { P.p.set(x + 8, y, z); P.yaw = 0 }, eA);
  await pump(14, 2, 40);
  g = await gOf(B, pidA);
  ok("A is on B's left: sound pans left", g && g[1] < -.3, g);

  /* speaking icon over A's head on B */
  await B.evaluate(([x, y, z]) => { P.p.set(x + 3, y, z) }, eA);
  let sp = false;
  for (let i = 0; i < 80 && !sp; i++) { await pump(1, 2, 60); sp = await B.evaluate(pid => { const e = E.find(x => x.pid === pid); return !!(e._vs && e._vs.visible) }, pidA) }
  ok("speaking icon appears over A's head on B", sp);

  /* mute by name */
  const nameA = await B.evaluate(pid => E.find(x => x.pid === pid).name, pidA);
  await B.evaluate(n => { NETDBG.NET.voiceState.muted.add(n) }, nameA);
  await pump(12, 2, 40);
  g = await gOf(B, pidA);
  ok("muting A silences A for B", g && g[0] < .01, g);
  await B.evaluate(n => { NETDBG.NET.voiceState.muted.delete(n) }, nameA);

  /* C joins: three-way mesh (client<->client signalling goes straight through the relay) */
  await C.evaluate(() => NETDBG.NET.voice.setMode("ptt"));
  let cs = [];
  for (let i = 0; i < 120; i++) { await pump(1, 2, 60); cs = await all(() => [...NETDBG.NET.voiceState.peers.values()].map(x => x.state).join()); if (cs.every(s => s === "ok,ok")) break }
  ok("all three connected to each other", cs.every(s => s === "ok,ok"), cs);
  /* push to talk: key X */
  let tx = await C.evaluate(() => NETDBG.NET.voiceState.tx);
  ok("push to talk starts silent", tx === 0, tx);
  await C.keyboard.down("KeyX"); tx = await C.evaluate(() => NETDBG.NET.voiceState.tx);
  await C.keyboard.up("KeyX"); const tx2 = await C.evaluate(() => NETDBG.NET.voiceState.tx);
  ok("holding X transmits, releasing stops", tx === 1 && tx2 === 0, [tx, tx2]);

  /* panel + Esc */
  await A.evaluate(() => { document.getElementById("bmic").click() });
  const pn = await A.evaluate(() => ({ open: !document.getElementById("vp").hidden, rows: document.querySelectorAll("#vpl .vr").length, st: document.getElementById("vps").textContent, btns: document.querySelectorAll("#vpm [data-vm]").length }));
  ok("panel opens with a row per other player", pn.open && pn.rows === 2 && pn.btns === 4, pn);
  await A.keyboard.press("Escape");
  ok("Esc closes the panel", await A.evaluate(() => document.getElementById("vp").hidden));

  /* B leaves voice: A and C drop B only */
  await B.evaluate(() => NETDBG.NET.voice.setMode("off"));
  await pump(25, 2, 40);
  const left = await all(() => ({ n: NETDBG.NET.voiceState.peers.size, mode: NETDBG.NET.voiceState.mode, theirs: NETDBG.NET.voiceState.theirs.size }));
  ok("after B leaves voice: B has none, A and C keep one each", left[1].n === 0 && left[0].n === 1 && left[2].n === 1, left);
  /* mic stops when off (privacy) */
  ok("B's microphone is released", await B.evaluate(() => !NETDBG.NET.voiceState.track && !NETDBG.NET.voiceState.stream));
  /* player leaves the match: peers dropped */
  await C.close().catch(() => {});
  await pump(40, 2, 50);
  const aft = await A.evaluate(() => NETDBG.NET.voiceState.peers.size);
  ok("when C leaves the match, A drops C", aft === 0, aft);

  const errs = pages.map(p => p.errors).flat();
  ok("no page errors", errs.length === 0, errs.slice(0, 3));
  for (const p of pages) await p.browser.close().catch(() => {});
  S.close && S.close();
  console.log(fails ? "FAILED " + fails : "ALL PASSED");
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2) });
