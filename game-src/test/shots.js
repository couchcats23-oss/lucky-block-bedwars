// DOM screenshots (the 3D canvas is a mock, so only the HTML UI layer is visible): menu, and HUD feedback overlays.
const { open } = require("./harness");
const HTML = process.argv[2] || "/tmp/claude-0/-home-claude/241e0981-eeb6-5454-82d6-2294ecd12d85/scratchpad/lucky-block-bedwars-v2.html";
const SP = "/tmp/claude-0/-home-claude/241e0981-eeb6-5454-82d6-2294ecd12d85/scratchpad/";
(async () => {
  for (const [name, w, h] of [["desktop", 1280, 720], ["phone", 390, 780]]) {
    const { browser, page, errors } = await open(HTML, { w, h });
    await page.screenshot({ path: SP + `shot-menu-${name}.png` });
    await page.click('[data-m="2"]');
    await page.evaluate(() => { __frames(30); P.ar = 2; hud();
      const en = E.find(e => e.team !== P.team); en.hp = 2; en.hit = 0; en.prot = 0; P.cd = 0; P.sw = 3; en.p.set(P.p.x, P.p.y, P.p.z - 1.5); attack(P, en); __frames(2);
      V2.banner("DOUBLE KILL", "#ffd23a", 40, "derpyWolf"); V2.CF.combo = 3; document.getElementById("cb").textContent = "COMBO x3"; document.getElementById("cb").className = "on";
      const di = document.getElementById("di"); di.style.transform = "rotate(60deg)"; di.className = "on";
      document.getElementById("hm").className = "k on";
      P.hp = 4; hud(); __frames(3); document.getElementById("kc").innerHTML = "☠ Eliminated by <b style='color:#e5393f'>Sweaty99</b> <small>❤ 6 left</small>"; document.getElementById("kc").className = "on";
    });
    await page.waitForTimeout(150);
    await page.screenshot({ path: SP + `shot-hud-${name}.png` });
    console.log(name, "errors:", errors.length);
    await browser.close();
  }
})();
