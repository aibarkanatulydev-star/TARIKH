import { chromium } from "@playwright/test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { byId } from "../src/model.ts";
const url = process.env.TEST_URL || "http://127.0.0.1:4174/";
fs.mkdirSync("tmp", { recursive: true });
const browser = await chromium.launch({
  channel: process.env.BROWSER || "chrome",
});
try {
  const ctx = await browser.newContext({
    viewport: { width: 1440, height: 960 },
  });
  const p = await ctx.newPage(),
    errors = [];
  p.setDefaultTimeout(5000);
  p.on("pageerror", (e) => {
    errors.push(e);
    console.log(e.message);
  });
  p.on("dialog", (d) => d.accept());
  const go = async (route) => {
    await p.goto(url + "#/" + route);
    await p.waitForTimeout(150);
  };
  const click = (s) => p.locator(s).first().click();
  const named = (t) =>
    p.getByRole("button", { name: t, exact: true }).first().click();
  const shot = async (name) => {
    await p.waitForTimeout(350);
    await p.screenshot({ path: "tmp/" + name + ".png" });
  };
  await go("");
  await p.waitForSelector(".hero");
  await p.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  await shot("desktop");
  await p.setViewportSize({ width: 390, height: 844 });
  await shot("mobile");
  for (const path of [
    "",
    "topics",
    "topic/1",
    "topic/53",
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
    await go(path);
    assert.ok(await p.locator("main").isVisible());
    const overflow = await p.evaluate(
      () => document.body.scrollWidth - innerWidth,
    );
    assert.ok(overflow <= 1, path + " overflow " + overflow);
  }
  console.log("routes and mobile OK");
  await p.locator('input[placeholder="Оқушы"]').fill("Аян");
  await p.locator("input[type=number]").last().fill("1");
  await named("Сақтау");
  await p.reload();
  await p.waitForSelector("form");
  assert.equal(
    await p.locator('input[placeholder="Оқушы"]').inputValue(),
    "Аян",
  );
  await click(".theme");
  await go("topic/1");
  await click("section .ghost");
  await p.locator("textarea").fill("Ботай");
  await p.reload();
  await p.waitForSelector("textarea");
  assert.equal(await p.locator("textarea").inputValue(), "Ботай");
  await shot("dark");
  await go("flash");
  await click(".flash");
  await click(".ratings button");
  await go("timeline");
  for (const t of ["Ретін анықтау", "Жылын табу", "Оқиғаны табу"]) {
    await named(t);
    for (let i = 0; i < (t === "Ретін анықтау" ? 4 : 1); i++)
      await p.locator(".answer").nth(i).click();
    await named("Келесі");
  }
  await go("tests");
  await click(".tiles section:nth-child(6) button");
  await click(".answer");
  assert.equal(await p.locator(".explain").count(), 1);
  await p.reload();
  await p.waitForSelector(".explain");
  for (let i = 1; i < 5; i++) {
    await named("Келесі");
    await click(".answer");
  }
  await named("Аяқтау");
  await p.waitForTimeout(150);
  await p.waitForURL(/#\/result\//);
  console.log("practice, flashcards, timeline, reload OK");
  await go("exam");
  await named("Емтиханды бастау");
  await click(".quiz .ghost");
  await named("Өткізу");
  await click(".numbers button");
  await p.reload();
  await p.waitForSelector(".flagged");
  const saved = () =>
    p.evaluate(
      () =>
        new Promise((resolve, reject) => {
          const req = indexedDB.open("keyval-store");
          req.onsuccess = () => {
            const q = req.result
              .transaction("keyval")
              .objectStore("keyval")
              .get("tarikh-v1");
            q.onsuccess = () => resolve(q.result);
            q.onerror = reject;
          };
          req.onerror = reject;
        }),
    );
  const { active } = await saved();
  assert.equal(active.end - active.start, 60000);
  for (let i = 0; i < 20; i++) {
    if (i === 10 || i === 15)
      assert.equal(await p.locator(".passage").count(), 1);
    await p
      .locator(".answer")
      .nth(active.order[i].indexOf(i < 16 ? 0 : 1))
      .click();
    assert.equal(await p.locator(".explain").count(), 0);
    if (i < 19) await named("Келесі");
  }
  await named("Аяқтау");
  await p.waitForURL(/#\/result\//);
  await p.waitForTimeout(200);
  assert.match(await p.locator("main h2").first().innerText(), /16\/20/);
  const { logs } = await saved();
  assert.equal(logs.length, 2);
  assert.ok(logs[1].ids.every((id) => byId[id]));
  console.log("exam 16/20 OK");
  await ctx.setOffline(true);
  await go("topics");
  p.on("requestfailed", (r) => console.log("failed", r.url(), r.failure()));
  await p.reload();
  await p.waitForSelector(".num");
  await go("topic/2");
  await named("Тест тапсыру");
  await click(".answer");
  await p.waitForSelector(".explain");
  console.log("offline OK");
  await ctx.setOffline(false);
  await go("settings");
  const event = p.waitForEvent("download");
  await named("Экспорт");
  const dl = await event;
  await dl.saveAs("tmp/test.json");
  await named("Деректерді өшіру");
  await p.locator("input[type=file]").setInputFiles("tmp/test.json");
  await p.waitForTimeout(300);
  assert.equal(
    await p.locator('input[placeholder="Оқушы"]').inputValue(),
    "Аян",
  );
  await go("exam");
  await named("Емтиханды бастау");
  await p.waitForSelector(".quiz");
  await p.clock.install();
  await p.clock.fastForward(62500);
  await p.waitForURL(/#\/result\//);
  assert.match(await p.locator("main h2").first().innerText(), /0\/20/);
  assert.deepEqual(errors, []);
  console.log("backup, reset, import, timeout OK");
} finally {
  await browser.close();
}
