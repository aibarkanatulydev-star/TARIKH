import { chromium } from "@playwright/test";
import assert from "node:assert/strict";

const url = process.env.TEST_URL || "http://127.0.0.1:4174/";
const browser = await chromium.launch({
  channel: process.env.BROWSER || "chrome",
});
try {
  const p = await browser.newPage();
  p.setDefaultTimeout(5000);
  await p.emulateMedia({ reducedMotion: "no-preference" });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e));
  const click = (selector) => p.locator(selector).first().click();
  const resize = (width) => p.setViewportSize({ width, height: 850 });
  const go = async (route) => {
    await p.goto(url + "#/" + route);
    await p.waitForSelector(`.page[data-path="/${route}"]`);
  };
  const shot = async (name) => {
    await p.evaluate(async () => {
      await document.fonts.ready;
      await Promise.allSettled(document.getAnimations().map((a) => a.finished));
    });
    await p.screenshot({ path: "tmp/design-" + name + ".png" });
  };
  await go("");
  await p.waitForSelector(".hero");
  await click(".theme");
  await shot("dark");
  await resize(375);
  await shot("phone");
  assert.equal(await p.locator("aside").isVisible(), false);
  await click("header .mobile");
  await p.waitForSelector("aside.open");
  assert.ok(await p.locator("main").evaluate((el) => el.inert));
  await p.keyboard.press("Escape");
  await p.waitForSelector("aside", { state: "hidden" });
  assert.ok(
    await p
      .locator("header .mobile")
      .evaluate((el) => el === document.activeElement),
  );
  await click("header .mobile");
  await click('nav a[href="#/flash"]');
  await p.waitForSelector("aside", { state: "hidden" });
  assert.equal(await p.locator("main").evaluate((el) => el.inert), false);
  await click(".theme");
  await shot("front");
  const card = p.locator(".flash");
  const face = p.locator('.face[aria-hidden="false"] strong');
  const front = await face.textContent();
  // Pause at the midpoint and reverse in flight to exercise interrupted transitions.
  const mid = await card.evaluate(async (el) => {
    el.click();
    await new Promise(requestAnimationFrame);
    const animation = el
      .getAnimations()
      .find((a) => a.transitionProperty === "transform");
    if (!animation) return null;
    await animation.ready;
    animation.pause();
    animation.currentTime = animation.effect.getComputedTiming().duration / 2;
    const transform = getComputedStyle(el).transform;
    el.click();
    return transform;
  });
  assert.match(mid || "", /^matrix3d/);
  await p.waitForFunction(
    () =>
      getComputedStyle(document.querySelector(".flash")).transform === "none",
  );
  assert.equal(await face.textContent(), front);
  await card.click();
  await shot("back");
  assert.notEqual(await face.textContent(), front);
  await card.press("Enter");
  await p.waitForSelector(".flash:not(.back)");
  assert.equal(await card.evaluate((el) => el.getAnimations().length), 0);
  await card.press("Enter");
  await click(".ratings button");
  await go("");
  await p.waitForSelector(".week [aria-current] svg");
  await click(".countdown");
  await p.waitForURL(/#\/settings/);
  console.log("Menu focus, card reversal, activity and date link OK");
  await p.emulateMedia({ reducedMotion: "reduce" });
  await go("flash");
  await card.click();
  await p.waitForSelector(".flash.back");
  assert.equal(await p.evaluate(() => document.getAnimations().length), 0);
  await p.emulateMedia({ reducedMotion: "no-preference" });
  await resize(1280);
  await go("tests");
  await p.waitForSelector(".tiles");
  await shot("tests");
  await go("topics");
  await shot("topics");
  await go("tests");
  await click(".tiles section:nth-child(6) button");
  await click(".answer");
  await p.waitForSelector(".explain");
  await shot("question");
  assert.equal(
    await p.locator(".quiz .bar span").evaluate((el) => el.style.transform),
    "scaleX(0.2)",
  );
  assert.equal(
    await p.locator('.numbers [aria-current="step"]').textContent(),
    "1",
  );
  for (const width of [320, 375, 600, 768, 851, 1051, 1280, 1600]) {
    await resize(width);
    for (const path of [
      "session",
      "",
      "topics",
      "topic/1",
      "tests",
      "exam",
      "flash",
      "timeline",
      "people",
      "plan",
      "stats",
      "settings",
    ]) {
      await go(path);
      await p.evaluate(() => document.fonts.ready.then(() => true));
      const delta = await p.evaluate(
        () => document.documentElement.scrollWidth - innerWidth,
      );
      assert.ok(
        delta <= 1,
        path + " overflow at " + width + " by " + delta + "px",
      );
    }
  }
  await go("session");
  p.once("dialog", (dialog) => dialog.accept());
  await click(".quiz .btn.w-full");
  await p.waitForURL(/#\/result\//);
  await resize(320);
  await go("topic/25");
  await click(".theme");
  await go("");
  await p.waitForSelector('.hero a[href="#/topic/25"]');
  await shot("resume");
  const space = await p.locator(".hero").evaluate((hero) => {
    const bottom = hero.getBoundingClientRect().bottom;
    return bottom - hero.querySelector("p").getBoundingClientRect().bottom;
  });
  assert.ok(space > 160, "Long topic should stay above the illustration");
  assert.deepEqual(errors, []);
  console.log("Reduced motion, quiz progress and responsive layouts OK");
} finally {
  await browser.close();
}
