const { open, shot } = require("./harness");
const path = require("path");
(async () => {
  const html = path.resolve(process.argv[2]);
  for (const [name, o] of [["desk", { w: 1366, h: 657, args: ["--use-fake-device-for-media-stream"] }], ["phone", { w: 780, h: 390, touch: true, dsf: 2, args: ["--use-fake-device-for-media-stream"] }]]) {
    const { browser, page, errors } = await open(html, o);
    await page.click('[data-m="2"]'); await page.evaluate(() => __frames(30));
    await page.evaluate(async () => {
      const N = NETDBG.NET; N.role = "client"; N.live = 1; N.st = "playing"; N.me = 1;
      N.players = [{ id: 1, name: "You", team: P.team }, { id: 2, name: "Alex", team: (P.team + 1) % 4 }, { id: 3, name: "Sam", team: P.team }, { id: 4, name: "Mika_77", team: (P.team + 2) % 4 }];
      E.forEach((e, i) => { if (!e.isP && i < 4) e.pid = 0 });
      await N.voice.setMode("ptt");
      const V = N.voiceState;
      V.theirs.add(2); V.theirs.add(3); V.muted.add("Mika_77");
      V.peers.set(2, { id: 2, state: "ok", sp: 1, aud_g: .8, pc: { close() {} }, sender: { replaceTrack() { return Promise.resolve() } } });
      V.peers.set(3, { id: 3, state: "connecting", sp: 0, aud_g: 0, pc: { close() {} }, sender: { replaceTrack() { return Promise.resolve() } } });
      N.voice.open();
    });
    await page.evaluate(() => __frames(5));
    await shot(page, path.resolve(__dirname, "../shots/voice-panel-" + name + ".png"));
    await page.evaluate(() => { NETDBG.NET.voice.close(); document.getElementById("gear") && 0 });
    await page.evaluate(() => __frames(5));
    await shot(page, path.resolve(__dirname, "../shots/voice-hud-" + name + ".png"));
    console.log(name, "errors:", errors.length, errors.slice(0, 2));
    await browser.close();
  }
})();
