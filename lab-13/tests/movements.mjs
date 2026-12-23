import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
const browser = await chromium.launch();
try {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
    locale: "ru-RU",
  });
  const p = await context.newPage();
  const url = process.argv[2] || "http://127.0.0.1:15013/";
  await p.goto(url);
  await p.waitForFunction(() => navigator.serviceWorker?.controller, null, {
    timeout: 60000,
  });
  await context.setOffline(true);
  await p.reload({ waitUntil: "domcontentloaded" });
  await p.waitForSelector(".show");
  fs.mkdirSync("test-output", { recursive: true });
  const seen = new Set(),
    drawings = new Set(),
    tips = new Set();
  const name = () => p.locator(".instruction h2").innerText();
  const next = p.getByRole("button", { name: "Следующее упражнение" });
  const prev = p.getByRole("button", { name: "Предыдущее упражнение" });
  for (const [w, count] of [5, 4, 5, 4].entries()) {
    await p.locator(".show").nth(w).click();
    for (let i = 0; i < count; i++) {
      const title = await name();
      assert.equal(
        await p.locator(".movement").getAttribute("aria-label"),
        title,
      );
      seen.add(title);
      drawings.add(await p.locator(".movement").innerHTML());
      tips.add(await p.locator(".instruction p").innerText());
      if (w === 0 && i === 1) {
        assert.equal(title, "Приседания");
        await p.screenshot({ path: "test-output/squat.png" });
        await prev.click();
        assert.equal(await name(), "Отжимания");
        await next.click();
        assert.equal(await name(), title);
      }
      await p
        .locator(".movement")
        .screenshot({ path: "test-output/move" + w + i + ".png" });
      await next.click();
    }
    await p.click("dialog header button");
  }
  for (const set of [seen, drawings, tips]) assert.equal(set.size, 18);
  console.log(
    "PASS",
    seen.size,
    "different exercises, captions and drawings offline; previous/next",
  );
} finally {
  await browser.close();
}
