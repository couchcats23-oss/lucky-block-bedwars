// Noise filter: a synthetic microphone with steady background noise plus "speech" bursts goes through the real gate (AudioWorklet).
const { open } = require("./harness");
const path = require("path");
let fails = 0;
const ok = (n, c, x) => { if (!c) fails++; console.log((c ? "PASS " : "FAIL ") + n + (x !== undefined ? "  " + JSON.stringify(x) : "")); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const { browser, page, errors } = await open(path.resolve(process.argv[2]), { w: 1000, h: 600 });
  await page.click('[data-m="2"]'); await page.evaluate(() => __frames(20));
  await page.evaluate(async () => {
    /* pretend we are waiting in a queue with one other player so the voice module stays active */
    const N = NETDBG.NET; N.st = "queued"; N.me = 1; N.qplayers = [{ id: 1, name: "Me" }, { id: 2, name: "Zed" }];
    /* synthetic microphone: steady noise (rms about .017) plus an on/off 3-tone "voice" */
    const ac2 = new AudioContext(), dst = ac2.createMediaStreamDestination();
    const buf = ac2.createBuffer(1, ac2.sampleRate * 2, ac2.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * 0.03;
    const ns = ac2.createBufferSource(); ns.buffer = buf; ns.loop = true; ns.connect(dst); ns.start();
    const sg = ac2.createGain(); sg.gain.value = 0;
    for (const f of [180, 360, 540]) { const o = ac2.createOscillator(); o.frequency.value = f; o.connect(sg); o.start() }
    sg.connect(dst);
    navigator.mediaDevices.getUserMedia = async () => dst.stream;
    window.__speak = v => sg.gain.setTargetAtTime(v, ac2.currentTime, .01);
    await N.voice.setMode("open");
  });
  const V = () => page.evaluate(() => { const v = NETDBG.NET.voiceState; return { mode: v.mode, gate: !!v.gate, lvl: v.lvl, err: v.err, ac: v.ac && v.ac.state, tx: v.tx } });
  const level = async (ms) => { let mx = 0, sum = 0, n = 0; const t0 = Date.now(); while (Date.now() - t0 < ms) { await page.evaluate(() => __frames(3)); const v = await V(); mx = Math.max(mx, v.lvl); sum += v.lvl; n++; await sleep(40) } return { mx, avg: sum / n } };
  let v = await V();
  ok("microphone opened through the filter chain (AudioWorklet gate)", v.mode === "open" && v.gate && !v.err, v);
  await level(2500);   /* let the gate learn the room */
  let r = await level(1200);
  ok("steady background noise is silenced when nobody is talking", r.avg < 0.004, r);
  await page.evaluate(() => __speak(0.1));
  await sleep(300);
  r = await level(800);
  ok("speech goes through", r.avg > 0.05, r);
  await page.evaluate(() => __speak(0));
  await sleep(500);
  r = await level(1000);
  ok("silenced again after speech stops", r.avg < 0.004, r);
  /* the checkbox switches the filter off: the noise is passed through */
  await page.evaluate(() => { const c = document.getElementById("vpf"); c.checked = false; c.onchange() });
  await sleep(300);
  r = await level(1200);
  ok("with the filter off the noise comes through", r.avg > 0.008, r);
  await page.evaluate(() => { const c = document.getElementById("vpf"); c.checked = true; c.onchange() });
  await sleep(300);
  r = await level(1500);
  ok("and the filter can be switched back on", r.avg < 0.006, r);
  ok("the choice is remembered", await page.evaluate(() => localStorage.getItem("bwVoiceNF")) === "1");
  /* mic is released when voice is turned off */
  await page.evaluate(() => NETDBG.NET.voice.setMode("off"));
  ok("mic released on Off", await page.evaluate(() => !NETDBG.NET.voiceState.track && !NETDBG.NET.voiceState.gate));
  ok("no page errors", errors.length === 0, errors.slice(0, 3));
  await browser.close();
  console.log(fails ? "FAILED " + fails : "ALL PASSED"); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2) });
