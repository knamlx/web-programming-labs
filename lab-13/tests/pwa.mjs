import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";

const url = process.argv[2] || "http://127.0.0.1:5013/";
const browser = await chromium.launch();
try {
  const ctx = await browser.newContext({
    isMobile: true,
    hasTouch: true,
    viewport: { width: 390, height: 844 },
  });
  const page = await ctx.newPage();
  await page.goto(url);
  await page.waitForFunction(() => navigator.serviceWorker?.controller, null, {
    timeout: 60000,
  });
  const cdp = await ctx.newCDPSession(page);
  const report = await cdp.send("Page.getAppManifest");
  assert.equal(report.errors.filter((e) => e.critical).length, 0);
  const manifest = JSON.parse(report.data);
  const { installabilityErrors } = await cdp.send(
    "Page.getInstallabilityErrors",
  );
  const state = await page.evaluate(async () => {
    const reg = await navigator.serviceWorker.ready;
    const name = (await caches.keys()).find((n) => n.startsWith("ritm-"));
    const cache = await caches.open(name);
    const resources = (await cache.keys()).map((r) =>
      r.url.slice(reg.scope.length),
    );
    const icons = await Promise.all(
      [192, 512].map(async (size) => {
        const i = new Image();
        i.src = "./icons/icon-" + size + ".png";
        await i.decode();
        return [i.naturalWidth, i.naturalHeight];
      }),
    );
    return {
      scope: reg.scope,
      worker: reg.active.state,
      cache: name,
      resources,
      icons,
    };
  });
  await ctx.setOffline(true);
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.waitForSelector(".daily");
  const summary = {
    ...state,
    display: manifest.display,
    offlineReload: true,
    installabilityErrors,
  };
  console.log(JSON.stringify(summary, null, 2));
  assert.equal(state.scope, url);
  assert.equal(state.worker, "activated");
  assert.deepEqual(state.icons, [
    [192, 192],
    [512, 512],
  ]);
  assert.equal(manifest.display, "standalone");
  assert(
    state.resources.includes("index.html") &&
      state.resources.includes("app.js"),
  );
  assert(!state.resources.some((x) => x.startsWith("api/")));
  assert.deepEqual(installabilityErrors, []);
  fs.mkdirSync("test-output", { recursive: true });
  fs.writeFileSync("test-output/pwa.json", JSON.stringify(summary, null, 2));
} finally {
  await browser.close();
}
