/* Server tests: node test.js  (uses Node's built-in WebSocket client, so no packages are needed) */
process.env.FILL_MS = "1500"; process.env.MIN_PLAYERS = "2"; process.env.PORT = "0"; process.env.RATE = "300"; process.env.BURST = "900";
const net = require("net"), crypto = require("crypto");
const S = require("./server.js");
let fails = 0;
const ok = (n, c, x) => { if (!c) fails++; console.log((c ? "PASS " : "FAIL ") + n + (x !== undefined ? "  " + JSON.stringify(x) : "")); };
const sleep = ms => new Promise(r => setTimeout(r, ms));

function client(port, name, perf, kit) {
  const ws = new WebSocket("ws://127.0.0.1:" + port + "/ws");
  const c = { ws, inbox: [], id: 0 };
  ws.onmessage = e => { const m = JSON.parse(e.data); c.inbox.push(m); if (m.t === "hello") c.id = m.id; };
  c.open = new Promise((res, rej) => { ws.onopen = res; ws.onerror = () => rej(new Error("ws error")); });
  c.send = o => ws.send(JSON.stringify(o));
  c.wait = async (pred, ms = 6000) => { const t0 = Date.now(); for (;;) { const i = c.inbox.findIndex(pred); if (i >= 0) return c.inbox.splice(i, 1)[0]; if (Date.now() - t0 > ms) return null; await sleep(15); } };
  c.hi = async () => { await c.open; c.send({ t: "hi", name, perf, kit }); return c.wait(m => m.t === "hello"); };
  return c;
}

(async () => {
  await new Promise(r => S.server.listen(0, r));
  const port = S.server.address().port;

  /* 1. health + plain http */
  let r = await fetch("http://127.0.0.1:" + port + "/health").then(r => r.json());
  ok("health endpoint", r.ok === true && r.players === 0, r);
  const home = await fetch("http://127.0.0.1:" + port + "/").then(r => r.text());
  ok("root page", /matchmaking/.test(home));

  /* 2. two players in squads: timer starts, match after FILL_MS, host = best perf, different teams */
  const a = client(port, "Alice", 100, "arch"), b = client(port, "Bob", 400, "medic");
  const ha = await a.hi(), hb = await b.hi();
  ok("hello gives ids", ha && hb && ha.id !== hb.id);
  a.send({ t: "q", mode: 4 });
  const qa = await a.wait(m => m.t === "qs");
  ok("queue status (1 waiting, no timer)", qa && qa.n === 1 && qa.cap === 16 && qa.startIn === null, qa);
  b.send({ t: "q", mode: 4 });
  const qb = await b.wait(m => m.t === "qs" && m.n === 2);
  ok("timer starts when 2 are queued", qb && qb.startIn >= 1 && qb.startIn <= 2, qb);
  const t0 = Date.now();
  const ma = await a.wait(m => m.t === "match"), mb = await b.wait(m => m.t === "match");
  ok("match starts after the fill time", ma && mb && Date.now() - t0 > 600 && Date.now() - t0 < 4000, Date.now() - t0);
  ok("both get same room/host; host is best perf (Bob)", ma.room === mb.room && ma.host === mb.host && ma.host === hb.id, { host: ma.host, bob: hb.id });
  ok("two players on different teams, slot 0", ma.players.length === 2 && ma.players[0].team !== ma.players[1].team && ma.players.every(p => p.slot === 0));
  ok("kit and name carried", ma.players.find(p => p.name === "Alice").kit === "arch" && ma.players.find(p => p.name === "Bob").kit === "medic");
  ok("you field", ma.you === ha.id && mb.you === hb.id);

  /* 3. relay */
  a.send({ t: "to", to: "host", d: { hello: 1 } });
  const rb = await b.wait(m => m.t === "m");
  ok("client -> host relay", rb && rb.from === ha.id && rb.d.hello === 1);
  b.send({ t: "to", to: "all", d: { snap: [1, 2, 3] } });
  const ra = await a.wait(m => m.t === "m");
  ok("host -> all relay", ra && ra.from === hb.id && ra.d.snap.length === 3);
  b.send({ t: "to", to: ha.id, d: "direct" });
  const rd = await a.wait(m => m.t === "m");
  ok("direct relay by id", rd && rd.d === "direct");
  const big = "x".repeat(200000);
  b.send({ t: "to", to: "all", d: big });
  const rbig = await a.wait(m => m.t === "m", 4000);
  ok("200 KB message relays", rbig && rbig.d.length === 200000);
  const lone = client(port, "Eve", 1); await lone.hi(); lone.send({ t: "to", to: "all", d: "x" });
  await sleep(150); ok("relay needs a room", !a.inbox.some(m => m.t === "m"));

  /* 4. non-host leaves -> gone; host leaves -> end */
  a.ws.close();
  const gone = await b.wait(m => m.t === "gone");
  ok("host told when a player disconnects", gone && gone.id === ha.id);
  const c = client(port, "Cy", 10), d = client(port, "Di", 20); await c.hi(); await d.hi();
  c.send({ t: "q", mode: 1 }); d.send({ t: "q", mode: 1 });
  const mc = await c.wait(m => m.t === "match"), md = await d.wait(m => m.t === "match");
  ok("solo queue match", mc && md && mc.mode === 1);
  const hostIsD = mc.host === md.you; const hostC = hostIsD ? d : c, other = hostIsD ? c : d;
  hostC.ws.close();
  const end = await other.wait(m => m.t === "end");
  ok("room ends when host leaves", end && end.why === "host-left");

  /* 5. full queue starts immediately; cap is 4 x mode */
  const f = []; for (let i = 0; i < 4; i++) { const x = client(port, "F" + i, i); await x.hi(); f.push(x) }
  const tf = Date.now(); f.forEach(x => x.send({ t: "q", mode: 1 }));
  const mf = await Promise.all(f.map(x => x.wait(m => m.t === "match", 800)));
  ok("full solo queue (4) starts immediately", mf.every(Boolean) && Date.now() - tf < 900, Date.now() - tf);
  ok("4 players on 4 different teams", new Set(mf[0].players.map(p => p.team)).size === 4);
  const g = []; for (let i = 0; i < 9; i++) { const x = client(port, "G" + i, i); await x.hi(); g.push(x) }
  g.forEach(x => x.send({ t: "q", mode: 2 }));
  const mg = await Promise.all(g.map(x => x.wait(m => m.t === "match", 600)));
  ok("doubles: 8 of 9 start at once, 1 keeps waiting", mg.filter(Boolean).length === 8 && mg.filter(m => !m).length === 1);
  const teams = {}; mg.filter(Boolean)[0].players.forEach(p => { teams[p.team + ":" + p.slot] = 1 });
  ok("doubles: 4 teams x 2 slots all distinct", Object.keys(teams).length === 8, Object.keys(teams));

  /* 6. leaving the queue */
  const h1 = client(port, "H1", 1), h2 = client(port, "H2", 1); await h1.hi(); await h2.hi();
  h1.send({ t: "q", mode: 3 }); h2.send({ t: "q", mode: 3 });
  await h1.wait(m => m.t === "qs" && m.n === 2);
  h2.send({ t: "uq" });
  const qx = await h2.wait(m => m.t === "qx");
  const after = await h1.wait(m => m.t === "qs" && m.n === 1);
  ok("leave queue resets timer", qx && after && after.startIn === null, after);
  await sleep(1900);
  ok("no match with one player", !h1.inbox.some(m => m.t === "match"));

  /* 7. validation */
  const v = client(port, "x<script>alert(1)</script>y", 99999); const hv = await v.hi();
  v.send({ t: "q", mode: 9 }); v.send({ t: "q", mode: "3" }); v.ws.send("not json"); v.ws.send("[]");
  await sleep(200);
  const st = S.status();
  ok("bad queue modes ignored, junk survived", st.q[3] >= 1 && v.ws.readyState === 1, st);
  const cl = [...S.clients.values()].find(x => x.id === hv.id);
  ok("name is sanitised, perf clamped", cl && cl.name === "xscriptalert1scripty".slice(0, 16) && cl.perf === 10000, cl && cl.name);

  /* 8. raw socket: fragmented + masked frames, ping, oversize */
  const raw = await new Promise((res, rej) => {
    const s = net.connect(port, "127.0.0.1"), key = crypto.randomBytes(16).toString("base64");
    s.write("GET /ws HTTP/1.1\r\nHost: x\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Key: " + key + "\r\nSec-WebSocket-Version: 13\r\n\r\n");
    let head = ""; s.once("data", d => { head = d.toString(); res({ s, head, key }); }); s.on("error", rej);
  });
  const accept = crypto.createHash("sha1").update(raw.key + "258EAFA5-E914-47DA-95CA-C5AB0DC85B11").digest("base64");
  ok("handshake accept key", raw.head.includes("101") && raw.head.includes(accept));
  const mk = (op, payload, fin = true) => { const p = Buffer.from(payload), m = crypto.randomBytes(4), h = [(fin ? 128 : 0) | op, 128 | p.length], out = Buffer.concat([Buffer.from(h), m, Buffer.from(p.map((x, i) => x ^ m[i & 3]))]); return out; };
  let got = Buffer.alloc(0); raw.s.on("data", d => got = Buffer.concat([got, d]));
  const json = JSON.stringify({ t: "hi", name: "Raw", perf: 5 });
  raw.s.write(mk(1, json.slice(0, 10), false)); raw.s.write(mk(0, json.slice(10, 20), false)); raw.s.write(mk(0, json.slice(20), true));
  await sleep(200); ok("fragmented message parsed", got.toString("latin1").includes('"hello"'), got.length);
  got = Buffer.alloc(0); raw.s.write(mk(9, "yo")); await sleep(100);
  ok("ping answered with pong", got[0] === (0x80 | 10) && got.subarray(2).toString() === "yo");
  got = Buffer.alloc(0); raw.s.write(Buffer.from([0x81, 0x05, 1, 2, 3, 4, 5, 6, 7, 8, 9])); await sleep(200);
  ok("unmasked frame closes with 1002", got.length >= 4 && got[0] === 0x88 && got.readUInt16BE(2) === 1002, got.length);
  const huge = client(port, "Huge", 1); await huge.hi();
  const closed = new Promise(r => huge.ws.onclose = e => r(e.code));
  huge.ws.send(JSON.stringify({ t: "ping", pad: "z".repeat(600 * 1024) }));
  ok("oversize message closes with 1009", (await Promise.race([closed, sleep(3000).then(() => 0)])) === 1009);

  /* 9. rate limit: flooding is dropped, then closed */
  const fl = client(port, "Flood", 1); await fl.hi();
  const fc = new Promise(r => fl.ws.onclose = e => r(e.code));
  for (let i = 0; i < 4000; i++) fl.ws.send('{"t":"ping"}');
  ok("flood disconnects with 1008", (await Promise.race([fc, sleep(4000).then(() => 0)])) === 1008);

  /* 10. vote to start: more than half of the people waiting */
  S.queues[1].length = 0;
  const [v1, v2, v3] = [client(port, "V1", 1), client(port, "V2", 2), client(port, "V3", 3)];
  for (const x of [v1, v2, v3]) await x.hi();
  for (const x of [v1, v2, v3]) x.send({ t: "q", mode: 1 });
  const q3 = await v1.wait(m => m.t === "qs" && m.n === 3);
  ok("queue status lists the players and the votes needed", q3 && q3.players.length === 3 && q3.votes === 0 && q3.need === 2 && q3.voted === 0, q3 && { n: q3.n, need: q3.need, names: q3.players.map(p => p.name) });
  v1.send({ t: "vote", on: true });
  const qv = await v1.wait(m => m.t === "qs" && m.votes === 1);
  const qv2 = await v2.wait(m => m.t === "qs" && m.votes === 1);
  ok("one vote is counted and is private to the voter's own flag", qv && qv.voted === 1 && qv2 && qv2.voted === 0, [qv && qv.voted, qv2 && qv2.voted]);
  await sleep(250);
  ok("one of three is not enough", !v1.inbox.some(m => m.t === "match") && !v2.inbox.some(m => m.t === "match"));
  v1.send({ t: "vote", on: false });
  const qr = await v1.wait(m => m.t === "qs" && m.votes === 0);
  ok("a vote can be taken back", qr && qr.voted === 0, qr && qr.votes);
  v1.send({ t: "vote", on: true }); v3.send({ t: "vote", on: true });
  const tv = Date.now();
  const mv = await Promise.all([v1, v2, v3].map(x => x.wait(m => m.t === "match", 1200)));
  ok("two of three votes start the match at once (before the timer)", mv.every(Boolean) && Date.now() - tv < 900 && mv[0].players.length === 3, mv.map(Boolean));
  ok("votes are cleared after the match starts", [...S.clients.values()].filter(c => c.vote).length === 0 || [v1, v2, v3].every(x => ![...S.clients.values()].find(c => c.id === x.id).vote));
  /* alone, or two people who do not both agree, never starts */
  const w1 = client(port, "W1", 1), w2 = client(port, "W2", 1); await w1.hi(); await w2.hi();
  w1.send({ t: "q", mode: 1 }); w1.send({ t: "vote", on: true });
  await sleep(200);
  ok("a lone voter does not start a match", !w1.inbox.some(m => m.t === "match"));
  w2.send({ t: "q", mode: 1 });
  const qw = await w2.wait(m => m.t === "qs" && m.n === 2);
  ok("two players need both votes", qw && qw.need === 2 && qw.votes === 1, qw && [qw.votes, qw.need]);
  w1.send({ t: "uq" }); await w1.wait(m => m.t === "qx");
  w1.send({ t: "q", mode: 1 });
  const qw2 = await w2.wait(m => m.t === "qs" && m.n === 2);
  ok("leaving the queue drops your vote", qw2 && qw2.votes === 0, qw2 && qw2.votes);
  w1.send({ t: "uq" }); w2.send({ t: "uq" }); await sleep(100);

  /* 11. voice chat set-up between people waiting in the same queue */
  const [r1, r2, r3] = [client(port, "R1", 1), client(port, "R2", 1), client(port, "R3", 1)];
  for (const x of [r1, r2, r3]) await x.hi();
  r1.send({ t: "q", mode: 4 }); r2.send({ t: "q", mode: 4 }); r3.send({ t: "q", mode: 1 });
  await r1.wait(m => m.t === "qs" && m.n >= 2);
  r1.send({ t: "to", to: r2.id, d: { k: "rtc", t: "o", sdp: "x" } });
  const g1 = await r2.wait(m => m.t === "m" && m.d && m.d.t === "o", 800);
  ok("rtc set-up message reaches the other queue member", g1 && g1.from === r1.id && g1.d.sdp === "x", g1);
  r1.send({ t: "to", to: "all", d: { k: "rtc", t: "v", on: 1 } });
  const g2 = await r2.wait(m => m.t === "m" && m.d && m.d.t === "v", 800);
  ok("to all reaches the whole queue", !!g2);
  r1.send({ t: "to", to: r2.id, d: { k: "chat", text: "hi" } });
  r1.send({ t: "to", to: r3.id, d: { k: "rtc", t: "o", sdp: "x" } });
  await sleep(300);
  ok("other message kinds are not relayed in a queue", !r2.inbox.some(m => m.t === "m" && m.d && m.d.k === "chat"));
  ok("nothing leaks to a different queue", !r3.inbox.some(m => m.t === "m"));
  for (const x of [r1, r2, r3]) x.send({ t: "uq" });
  await sleep(100);

  console.log(fails ? "\n" + fails + " FAILED" : "\nALL PASSED");
  S.close(); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
