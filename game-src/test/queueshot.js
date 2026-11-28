process.env.FILL_MS = "600000"; process.env.MIN_PLAYERS = "2"; process.env.PORT = "0";
const path = require("path");
const S = require(path.resolve(__dirname, "../../server/server.js"));
const { open, shot } = require("./harness");
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  await new Promise(r => S.server.listen(0, r));
  const q = "?server=" + encodeURIComponent("ws://127.0.0.1:" + S.server.address().port + "/ws");
  const HTML = path.resolve(process.argv[2]);
  for (const [name, o] of [["desk", { w: 1366, h: 657 }], ["phone", { w: 780, h: 390, touch: true, dsf: 2 }]]) {
    const me = await open(HTML, { ...o, query: q, args: ["--use-fake-device-for-media-stream"] });
    const o2 = await open(HTML, { w: 800, h: 500, query: q }), o3 = await open(HTML, { w: 800, h: 500, query: q });
    for (const p of [o2, o3]) { await p.page.waitForSelector("#mp"); await p.page.evaluate(() => document.querySelector('#mpg [data-mp="2"]').click()); }
    await me.page.waitForSelector("#mp"); await sleep(300);
    await me.page.evaluate(() => document.querySelector('#mpg [data-mp="2"]').click());
    await sleep(2500);
    await me.page.evaluate(() => __frames(10));
    await shot(me.page, path.resolve(__dirname, "../shots/queue-" + name + ".png"));
    await me.page.evaluate(async () => { await NETDBG.NET.voice.setMode("ptt"); document.getElementById("mqm").click() });
    await sleep(500); await me.page.evaluate(() => __frames(10));
    await shot(me.page, path.resolve(__dirname, "../shots/queue-voice-" + name + ".png"));
    await me.page.keyboard.press("Escape"); await sleep(200);
    await me.page.evaluate(() => __frames(5));
    await shot(me.page, path.resolve(__dirname, "../shots/queue-ptt-" + name + ".png"));
    console.log(name, "errors", me.errors.length, me.errors.slice(0, 2));
    for (const p of [me, o2, o3]) await p.browser.close();
  }
  S.close && S.close(); process.exit(0);
})();
