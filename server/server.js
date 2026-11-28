/* Lucky Block Bedwars: matchmaking + relay server.
   Zero dependencies (Node 18+). Speaks WebSocket (RFC 6455) directly so it deploys anywhere with `node server.js`.
   - Players pick a mode (1 solo, 2 doubles, 3 trios, 4 squads = players per team, 4 teams) and join that mode's queue.
   - A match starts when the queue is full (4 x mode players), or FILL_MS after the queue first holds MIN_PLAYERS people.
     Empty slots are filled by bots inside the game.
   - Players waiting in a queue can vote to start now: when more than half of them vote, the match starts at once (needs MIN_PLAYERS).
   - One player is picked as host (best reported performance). The server only relays messages inside a room.
   - While waiting in a queue, players can also set up voice chat with each other: only "rtc" set-up messages are relayed between queue members.
*/
"use strict";
const http = require("http"), crypto = require("crypto");

const PORT = +process.env.PORT || 8080;
const FILL_MS = +process.env.FILL_MS || 30000;       /* wait after the queue first has MIN_PLAYERS people */
const MIN_PLAYERS = Math.max(1, +process.env.MIN_PLAYERS || 2);
const MAX_CLIENTS = +process.env.MAX_CLIENTS || 600;
const MAX_MSG = 512 * 1024;                           /* largest accepted message (the match-start world sync is ~100 KB) */
const RATE = +process.env.RATE || 300, BURST = +process.env.BURST || 900;   /* messages per second, sustained / burst */
const ORIGINS = (process.env.ALLOWED_ORIGINS || "").split(",").map(s => s.trim()).filter(Boolean);
const GUID = "258EAFA5-E914-47DA-95CA-C5AB0DC85B11";
const VERSION = 1;

const clients = new Map();            /* id -> client */
const rooms = new Map();              /* id -> room */
const queues = { 1: [], 2: [], 3: [], 4: [] };
const fillAt = { 1: 0, 2: 0, 3: 0, 4: 0 };
let nextId = 1, nextRoom = 1;

/* ---------------- WebSocket framing ---------------- */
function frame(op, payload) {
  const len = payload.length;
  let h;
  if (len < 126) { h = Buffer.allocUnsafe(2); h[1] = len; }
  else if (len < 65536) { h = Buffer.allocUnsafe(4); h[1] = 126; h.writeUInt16BE(len, 2); }
  else { h = Buffer.allocUnsafe(10); h[1] = 127; h.writeUInt32BE(0, 2); h.writeUInt32BE(len, 6); }
  h[0] = 0x80 | op;
  return Buffer.concat([h, payload]);
}
const textFrame = s => frame(1, Buffer.from(s, "utf8"));

function rawSend(c, buf) {
  const s = c.sock;
  if (!s || s.destroyed || !s.writable) return;
  if (s.writableLength > 8e6) { s.destroy(); return; }       /* hopelessly slow reader */
  s.write(buf);
}
const send = (c, obj) => rawSend(c, textFrame(JSON.stringify(obj)));

function closeClient(c, code, reason) {
  if (c.closing) return;
  c.closing = true;
  try {
    const r = Buffer.from(String(reason || "").slice(0, 100), "utf8"), p = Buffer.allocUnsafe(2 + r.length);
    p.writeUInt16BE(code || 1000, 0); r.copy(p, 2);
    rawSend(c, frame(8, p));
    c.sock.end();
  } catch (e) { /* socket already gone */ }
  setTimeout(() => { try { c.sock.destroy(); } catch (e) { } }, 1500).unref();
}

function parse(c) {
  let buf = c.buf;
  while (buf.length >= 2) {
    const b0 = buf[0], b1 = buf[1], fin = !!(b0 & 128), op = b0 & 15, masked = !!(b1 & 128);
    let len = b1 & 127, off = 2;
    if (b0 & 0x70) return closeClient(c, 1002, "reserved bits");
    if (len === 126) { if (buf.length < 4) break; len = buf.readUInt16BE(2); off = 4; }
    else if (len === 127) { if (buf.length < 10) break; if (buf.readUInt32BE(2)) return closeClient(c, 1009, "too big"); len = buf.readUInt32BE(6); off = 10; }
    if (len > MAX_MSG) return closeClient(c, 1009, "too big");
    if (!masked) return closeClient(c, 1002, "unmasked frame");
    if (op >= 8 && (!fin || len > 125)) return closeClient(c, 1002, "bad control frame");
    if (buf.length < off + 4 + len) break;
    const mask = buf.subarray(off, off + 4), payload = Buffer.allocUnsafe(len);
    for (let i = 0; i < len; i++) payload[i] = buf[off + 4 + i] ^ mask[i & 3];
    buf = buf.subarray(off + 4 + len);
    if (op === 8) { closeClient(c, 1000, ""); c.buf = Buffer.alloc(0); return; }
    if (op === 9) { rawSend(c, frame(10, payload)); continue; }
    if (op === 10) { c.alive = true; continue; }
    if (op === 1 || op === 2) {
      if (c.frag) return closeClient(c, 1002, "bad fragmentation");
      if (fin) onText(c, payload, op === 2); else c.frag = { op, parts: [payload], n: len };
    } else if (op === 0) {
      if (!c.frag) return closeClient(c, 1002, "bad continuation");
      c.frag.parts.push(payload); c.frag.n += len;
      if (c.frag.n > MAX_MSG) return closeClient(c, 1009, "too big");
      if (fin) { const f = c.frag; c.frag = null; onText(c, Buffer.concat(f.parts), f.op === 2); }
    } else return closeClient(c, 1002, "bad opcode");
  }
  c.buf = buf;
}

/* ---------------- protocol ---------------- */
const cleanName = n => String(n == null ? "" : n).replace(/[^\w .-]/g, "").trim().slice(0, 16) || "Player";
const cap = m => 4 * m;

function onText(c, payload, isBin) {
  if (isBin) return;
  /* token bucket */
  const now = Date.now();
  c.tok = Math.min(BURST, c.tok + (now - c.tt) * RATE / 1000); c.tt = now;
  if (c.tok < 1) { if (++c.over > 200) closeClient(c, 1008, "rate limit"); return; }
  c.tok--; c.over = 0;
  let m;
  try { m = JSON.parse(payload.toString("utf8")); } catch (e) { return; }
  if (!m || typeof m !== "object") return;
  switch (m.t) {
    case "hi":
      c.name = cleanName(m.name);
      c.perf = Math.max(0, Math.min(10000, +m.perf || 0));
      c.kit = /^[a-z]{2,12}$/.test(m.kit || "") ? m.kit : "";
      c.hi = true;
      send(c, { t: "hello", id: c.id, v: VERSION, online: status() });
      break;
    case "q": {
      if (!c.hi || c.room) return;
      const mode = m.mode | 0; if (!queues[mode]) return;
      if (m.name) c.name = cleanName(m.name);
      if (typeof m.kit === "string" && /^[a-z]{2,12}$/.test(m.kit)) c.kit = m.kit;
      if (m.perf != null) c.perf = Math.max(0, Math.min(10000, +m.perf || 0));
      joinQueue(c, mode);
      break; }
    case "uq": leaveQueue(c); send(c, { t: "qx" }); break;
    case "vote": if (c.q && !c.room) { c.vote = m.on ? 1 : 0; matchTick(); } break;
    case "to": relay(c, m); break;
    case "leave": leaveRoom(c, "left"); break;
    case "ping": send(c, { t: "pong", ts: m.ts }); break;
  }
}

function status() {
  const q = {}; for (const k in queues) q[k] = queues[k].length;
  return { q, players: clients.size, rooms: rooms.size };
}

function leaveQueue(c) {
  if (!c.q) return;
  const q = queues[c.q], i = q.indexOf(c); if (i >= 0) q.splice(i, 1);
  const was = c.q; c.q = 0; c.vote = 0;
  if (queues[was].length < MIN_PLAYERS) fillAt[was] = 0;
}
function joinQueue(c, mode) {
  leaveQueue(c);
  c.q = mode; queues[mode].push(c);
  matchTick();
}

const votesOf = q => q.reduce((n, c) => n + (c.vote ? 1 : 0), 0);
const needOf = q => Math.floor(q.length / 2) + 1;          /* more than half of the people waiting */
function qStatus(mode) {
  const q = queues[mode], now = Date.now();
  const startIn = fillAt[mode] ? Math.max(0, Math.ceil((fillAt[mode] - now) / 1000)) : null;
  const votes = votesOf(q), need = needOf(q), players = q.map(c => ({ id: c.id, name: c.name }));
  for (const c of q) send(c, { t: "qs", mode, n: q.length, cap: cap(mode), min: MIN_PLAYERS, startIn, votes, need, voted: c.vote ? 1 : 0, players });
}

function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; }

function startMatch(mode, list) {
  for (const c of list) { c.q = 0; c.vote = 0; }
  list = shuffle(list.slice());
  /* host = best performance score; ties go to whoever waited longest (list order before shuffle isn't kept, so use join time) */
  let host = list[0];
  for (const c of list) if (c.perf > host.perf || (c.perf === host.perf && c.qt < host.qt)) host = c;
  const room = { id: nextRoom++, mode, host: host.id, members: new Map() };
  rooms.set(room.id, room);
  const off = Math.random() * 4 | 0;
  list.forEach((c, i) => { c.room = room; room.members.set(c.id, c); c.team = (i + off) % 4; c.slot = (i / 4) | 0; });
  const players = list.map(c => ({ id: c.id, name: c.name, team: c.team, slot: c.slot, kit: c.kit }));
  for (const c of list) send(c, { t: "match", room: room.id, mode, you: c.id, host: room.host, players });
}

let tickN = 0;
function matchTick() {
  const now = Date.now();
  if (++tickN % 5 === 0) {                      /* menu screens show how many people are waiting */
    const on = JSON.stringify({ t: "on", ...status() }), f = textFrame(on);
    for (const c of clients.values()) if (c.hi && !c.q && !c.room) rawSend(c, f);
  }
  for (const mode of [1, 2, 3, 4]) {
    const q = queues[mode];
    for (;;) {
      if (q.length >= cap(mode)) { startMatch(mode, q.splice(0, cap(mode))); fillAt[mode] = 0; continue; }
      if (q.length >= MIN_PLAYERS && votesOf(q) >= needOf(q)) { startMatch(mode, q.splice(0, q.length)); fillAt[mode] = 0; continue; }
      if (q.length >= MIN_PLAYERS) {
        if (!fillAt[mode]) fillAt[mode] = now + FILL_MS;
        else if (now >= fillAt[mode]) { startMatch(mode, q.splice(0, q.length)); fillAt[mode] = 0; }
      } else fillAt[mode] = 0;
      break;
    }
    qStatus(mode);
  }
}

const QUEUE_RTC_MAX = 32 * 1024;
function relay(c, m) {
  if (m.d === undefined) return;
  const to = m.to;
  const out = textFrame(JSON.stringify({ t: "m", from: c.id, d: m.d }));
  if (!c.room) {                                 /* waiting in a queue: only voice-chat set-up messages go between queue members */
    if (!c.q || !m.d || m.d.k !== "rtc" || out.length > QUEUE_RTC_MAX) return;
    const q = queues[c.q];
    if (to === "all") { for (const o of q) if (o !== c) rawSend(o, out); }
    else { const o = q.find(x => x.id === (to | 0)); if (o && o !== c) rawSend(o, out); }
    return;
  }
  const room = c.room;
  if (to === "all") { for (const o of room.members.values()) if (o !== c) rawSend(o, out); }
  else if (to === "host") { const h = room.members.get(room.host); if (h && h !== c) rawSend(h, out); }
  else { const o = room.members.get(to | 0); if (o && o !== c) rawSend(o, out); }
}

function leaveRoom(c, why) {
  const room = c.room; if (!room) return;
  c.room = null; room.members.delete(c.id);
  if (c.id === room.host) {
    for (const o of room.members.values()) { o.room = null; send(o, { t: "end", why: "host-left" }); }
    room.members.clear(); rooms.delete(room.id);
  } else {
    for (const o of room.members.values()) send(o, { t: "gone", id: c.id, why });
    if (!room.members.size) rooms.delete(room.id);
  }
}

function drop(c) {
  if (!clients.delete(c.id)) return;
  leaveQueue(c); leaveRoom(c, "disconnect");
}

/* ---------------- HTTP + upgrade ---------------- */
const cors = { "Access-Control-Allow-Origin": "*", "Cache-Control": "no-store" };
const server = http.createServer((req, res) => {
  const u = req.url.split("?")[0];
  if (u === "/health" || u === "/status") { res.writeHead(200, { ...cors, "Content-Type": "application/json" }); res.end(JSON.stringify({ ok: true, v: VERSION, features: ["vote", "queue-voice"], ...status() })); return; }
  res.writeHead(200, { ...cors, "Content-Type": "text/plain; charset=utf-8" });
  res.end("Lucky Block Bedwars matchmaking server\nWebSocket endpoint: /ws\nHealth: /health\n");
});
server.on("upgrade", (req, sock) => {
  const key = req.headers["sec-websocket-key"], up = String(req.headers.upgrade || "").toLowerCase();
  const origin = req.headers.origin || "";
  const bad = code => { sock.write(`HTTP/1.1 ${code}\r\nConnection: close\r\nContent-Length: 0\r\n\r\n`); sock.destroy(); };
  if (!key || up !== "websocket") return bad("400 Bad Request");
  if (ORIGINS.length && !ORIGINS.includes(origin)) return bad("403 Forbidden");
  if (clients.size >= MAX_CLIENTS) return bad("503 Service Unavailable");
  const accept = crypto.createHash("sha1").update(key + GUID).digest("base64");
  sock.write("HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: " + accept + "\r\n\r\n");
  sock.setNoDelay(true); sock.setKeepAlive(true, 20000); sock.setTimeout(0);
  const c = { id: nextId++, sock, buf: Buffer.alloc(0), frag: null, alive: true, closing: false, hi: false, name: "Player", perf: 0, kit: "", q: 0, qt: Date.now(), room: null, tok: BURST, tt: Date.now(), over: 0 };
  clients.set(c.id, c);
  sock.on("data", d => { if (c.closing) return; c.alive = true; c.buf = c.buf.length ? Buffer.concat([c.buf, d]) : d; try { parse(c); } catch (e) { closeClient(c, 1011, "error"); } });
  sock.on("close", () => drop(c));
  sock.on("error", () => { try { sock.destroy(); } catch (e) { } });
});

const mt = setInterval(matchTick, 1000);
const hb = setInterval(() => {
  for (const c of clients.values()) {
    if (!c.alive) { c.sock.destroy(); continue; }
    c.alive = false; rawSend(c, frame(9, Buffer.alloc(0)));
  }
}, 20000);

if (require.main === module) {
  server.listen(PORT, () => console.log(`matchmaking server on :${PORT} (fill ${FILL_MS} ms, min ${MIN_PLAYERS})`));
}
module.exports = { server, clients, rooms, queues, status, close() { clearInterval(hb); clearInterval(mt); for (const c of clients.values()) try { c.sock.destroy(); } catch (e) { } server.close(); } };
