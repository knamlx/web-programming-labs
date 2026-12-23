import { chromium } from "playwright";
import { randomUUID } from "node:crypto";
import assert from "node:assert/strict";
import fs from "node:fs";

const url = process.argv[2] || "http://127.0.0.1:5013/";
const browser = await chromium.launch();
const login = "qa_" + randomUUID().slice(0, 12),
  password = randomUUID();
const errors = [];
fs.mkdirSync("test-output", { recursive: true });
async function device(width, height, mobile) {
  const ctx = await browser.newContext({
    viewport: { width, height },
    isMobile: mobile,
    hasTouch: mobile,
    locale: "ru-RU",
  });
  const p = await ctx.newPage();
  p.setDefaultTimeout(45000);
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("console", (m) => {
    if (m.type() === "error") console.log(m.text().slice(0, 140));
  });
  await p.goto((mobile && process.argv[3]) || url);
  await p.waitForFunction(() => navigator.serviceWorker?.controller);
  assert(
    await p.evaluate(async () =>
      (await caches.keys()).some((k) => k.startsWith("ritm-")),
    ),
  );
  await p.waitForSelector(".daily");
  await p.evaluate(() => document.fonts.ready);
  return p;
}
async function screen(p, name) {
  await p.screenshot({ path: "test-output/" + name + ".png" });
  assert(
    await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
    name + " overflow",
  );
}
async function auth(p, register) {
  await p.click(".account");
  if (register) await p.getByText("Регистрация", { exact: true }).click();
  await p.fill("[name=login]", login);
  await p.fill("[name=password]", password);
  await p.click("dialog form .primary");
  await p.waitForSelector(".account b");
  await p.waitForSelector("dialog", { state: "hidden" });
}
async function record(p, n) {
  await p.click(".heading .primary");
  await p.fill("[name=steps]", String(n));
  await p.fill("[name=kcal]", "185");
  await p.fill("[name=minutes]", "23");
  await p.click("dialog .primary");
  await p.waitForSelector("dialog", { state: "hidden" });
}
const expectSteps = (p, n) =>
  p.waitForFunction(
    (n) =>
      document.querySelector(".ring strong")?.textContent.replace(/\s/g, "") ===
      String(n),
    n,
  );
async function measure(from, to, amount, expected, label) {
  await from.click(".heading .primary");
  await from.fill("[name=steps]", String(amount));
  const start = Date.now();
  await from.click("dialog .primary");
  await expectSteps(to, expected);
  console.log(label, Date.now() - start, "ms");
}
try {
  const a = await device(1366, 900, false),
    b = await device(390, 844, true);
  await screen(a, "start");
  await auth(b, true);
  await auth(a, false);
  await measure(a, b, 5000, 5000, "desktop -> phone");
  await measure(b, a, 240, 5240, "phone -> desktop");
  await b.context().setOffline(true);
  await b.reload({ waitUntil: "domcontentloaded" });
  await expectSteps(b, 5240);
  await record(b, 2000);
  await b.locator(".heart").first().click();
  await b.reload({ waitUntil: "domcontentloaded" });
  await expectSteps(b, 7240);
  await screen(b, "offline");
  await record(a, 100);
  await b.context().setOffline(false);
  await expectSteps(a, 7340);
  await expectSteps(b, 7340);
  assert.equal(await a.locator(".liked").count(), 1);
  await screen(a, "desktop");
  await screen(b, "phone");
  await b.locator(".show").first().click();
  await b.getByText("Начать", { exact: true }).click();
  await b.getByText("00:59").waitFor();
  await b.getByText("Пауза", { exact: true }).click();
  await screen(b, "timer");
  await b.click(".finish");
  await b.click("dialog form .primary");
  await b.locator("nav button").nth(2).click();
  await screen(b, "stats");
  await a
    .locator(".record")
    .filter({ hasText: "Силовая тренировка" })
    .waitFor();
  await a
    .locator(".record")
    .filter({ hasText: "Силовая тренировка" })
    .locator("button")
    .click();
  await a.click(".danger");
  await b
    .locator(".record")
    .filter({ hasText: "Силовая тренировка" })
    .waitFor({ state: "detached" });
  for (const width of [320, 768, 1024]) {
    await a.setViewportSize({ width, height: 900 });
    await screen(a, "width" + width);
  }
  assert.deepEqual(errors, []);
  console.log(
    "PASS: cached shell, offline reload, 2 devices, concurrent entries, favorites, timer, deletion and responsive layouts.",
  );
} finally {
  console.log(errors);
  await browser.close();
}
