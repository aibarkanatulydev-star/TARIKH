import { chromium } from "@playwright/test";
import assert from "node:assert/strict";
const b = await chromium.launch({ channel: process.env.BROWSER || "chrome" });
try {
  const p = await b.newPage();
  await p.goto(process.env.TEST_URL || "http://127.0.0.1:4174/");
  await p.waitForSelector("h1", { timeout: 5000 });
  const session = await p.context().newCDPSession(p);
  await session.send("DOM.enable");
  await session.send("CSS.enable");
  await p.evaluate(async () => {
    const probe = document.createElement("div");
    probe.id = "font-test";
    probe.textContent = "Әә Ғғ Ққ Ңң Өө Ұұ Үү Һһ Іі Қазақстан тарихы";
    document.body.appendChild(probe);
    await document.fonts.ready;
  });
  const { root } = await session.send("DOM.getDocument");
  for (const selector of [
    "#font-test",
    "h1",
    ".hero h2",
    ".hero p",
    "nav a:nth-child(1)",
  ]) {
    const { nodeId } = await session.send("DOM.querySelector", {
      nodeId: root.nodeId,
      selector,
    });
    const { fonts } = await session.send("CSS.getPlatformFontsForNode", {
      nodeId,
    });
    console.log(
      selector,
      fonts.map((x) => [x.familyName, x.glyphCount]),
    );
    assert.ok(
      fonts.length &&
        fonts.every(
          (x) => x.isCustomFont && x.familyName.startsWith("Noto Sans"),
        ),
    );
  }
  for (const route of [
    "",
    "topics",
    "topic/1",
    "tests",
    "exam",
    "flash",
    "timeline",
    "people",
    "errors",
    "plan",
    "stats",
    "settings",
  ]) {
    await p.goto(
      (process.env.TEST_URL || "http://127.0.0.1:4174/") + "#/" + route,
    );
    await p.waitForTimeout(150);
    const weights = await p.evaluate(() =>
      Array.from(
        new Set(
          Array.from(document.querySelectorAll("#root *"))
            .filter((el) =>
              Array.from(el.childNodes).some(
                (n) => n.nodeType === Node.TEXT_NODE && n.textContent.trim(),
              ),
            )
            .map((el) => getComputedStyle(el).fontWeight),
        ),
      ),
    );
    assert.deepEqual(weights, ["400"], route || "dashboard");
  }
  console.log("Regular weight on all pages");
} finally {
  await b.close();
}
