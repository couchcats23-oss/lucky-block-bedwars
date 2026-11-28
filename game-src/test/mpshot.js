process.env.FILL_MS = "20000"; process.env.MIN_PLAYERS = "2"; process.env.PORT = "0";
const path = require("path"), S = require(path.resolve(__dirname, "../../server/server.js"));
const { open, shot } = require("./harness");
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  await new Promise(r => S.server.listen(0, r));
  const port = S.server.address().port, q = "?server=" + encodeURIComponent("ws://127.0.0.1:" + port + "/ws");
  const out = path.resolve(__dirname, "../shots"); require("fs").mkdirSync(out, { recursive: true });
  for (const [name, o] of [["desk", { w: 1366, h: 657 }], ["phone", { w: 780, h: 390, touch: true, dsf: 2 }]]) {
    const a = await open(path.resolve(process.argv[2]), { ...o, query: q });
    const b = await open(path.resolve(process.argv[2]), { ...o, query: q });
    await sleep(600); await a.page.evaluate(() => __frames(3));
    await shot(a.page, out + "/mp-menu-" + name + ".png");
    await a.page.evaluate(() => document.querySelector('#mpg [data-mp="4"]').click());
    await b.page.evaluate(() => document.querySelector('#mpg [data-mp="4"]').click());
    for (let i = 0; i < 20; i++) { await sleep(150); await a.page.evaluate(() => __frames(2)); await b.page.evaluate(() => __frames(2)) }
    await shot(a.page, out + "/mp-queue-" + name + ".png");
    console.log(name, await a.page.evaluate(() => [document.getElementById("mqt").textContent, document.getElementById("mqs").textContent, document.getElementById("mqn").textContent, document.getElementById("mqh").textContent]), a.errors.concat(b.errors));
    await a.browser.close(); await b.browser.close();
  }
  S.close(); process.exit(0);
})().catch(e => { console.error(e); process.exit(2) });
