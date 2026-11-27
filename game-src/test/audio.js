// Renders every sound offline (OfflineAudioContext) and reports peak / RMS / length so silent, clipping or never-ending sounds show up.
const { open } = require("./harness");
const HTML = process.argv[2] || "/tmp/claude-0/-home-claude/241e0981-eeb6-5454-82d6-2294ecd12d85/scratchpad/lucky-block-bedwars-v2.html";
(async () => {
  const { browser, page, errors, logs } = await open(HTML);
  const res = await page.evaluate(async () => {
    const args = { place: ["w0", "wood", "glass", "obs", "stone"], dig: ["wool", "wood", "glass", "stone"], brk: ["wool", "wood", "glass", "obs", "stone"], stepS: ["stone", "wood", "wool", "glass", "grass"], pickup: ["iron", "gold", "dia", "em"], lucky: ["trap", "empty", "res", "item", "buff"], ability: ["barb", "arch", "ninja", "medic", "build", "frost"], land: [.3, 1], explode: [1, 3], streak: [2, 4] };
    const out = [];
    const names = Object.keys(V2.SND);
    for (const name of names) for (const a of (args[name] || [undefined])) {
      const SR = 44100, c = new OfflineAudioContext(2, SR * 3, SR);
      V2.AU.ctx = null; V2.AU.test = 1; V2.aInit(c);
      V2.SND[name](c, V2.AU.sfx, .05, 1, a);
      const buf = await c.startRendering(), d0 = buf.getChannelData(0), d1 = buf.getChannelData(1);
      let pk = 0, sum = 0, last = 0;
      for (let i = 0; i < d0.length; i++) { const v = Math.max(Math.abs(d0[i]), Math.abs(d1[i])); if (v > pk) pk = v; sum += d0[i] * d0[i]; if (v > .01) last = i; }
      out.push({ name: name + (a !== undefined ? ":" + a : ""), peak: +pk.toFixed(3), rms: +Math.sqrt(sum / d0.length).toFixed(4), tail: +(last / SR - .05).toFixed(2) });
    }
    // music: render 24 steps (about 8.5 s) incl. combat layer
    const SR = 44100, c = new OfflineAudioContext(2, SR * 14, SR); V2.AU.ctx = null; V2.aInit(c); V2.MUS.int = 1;
    for (let b = 0; b < 40; b++) V2.musStep(c, .1 + b * .357, b);
    const buf = await c.startRendering(), d = buf.getChannelData(0); let pk = 0, sum = 0; for (let i = 0; i < d.length; i++) { pk = Math.max(pk, Math.abs(d[i])); sum += d[i] * d[i] }
    out.push({ name: "music(40 beats, combat layer)", peak: +pk.toFixed(3), rms: +Math.sqrt(sum / d.length).toFixed(4), tail: 0 });
    return out;
  });
  let bad = 0;
  for (const r of res) {
    const flag = r.peak < .02 ? "SILENT" : r.peak >= .999 ? "CLIPS" : r.tail > 2.4 && !/music/.test(r.name) ? "LONG" : "";
    if (flag) bad++;
    console.log(r.name.padEnd(30), "peak", String(r.peak).padEnd(6), "rms", String(r.rms).padEnd(7), "tail", String(r.tail).padEnd(5), flag);
  }
  console.log("\nsounds checked:", res.length, "problems:", bad, "pageerrors:", errors.length, errors.slice(0, 2), logs.filter(l => /v2|error/i.test(l)).slice(0, 3));
  await browser.close();
})();
