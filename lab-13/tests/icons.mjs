import { chromium } from "playwright";
import { readFileSync } from "node:fs";
const browser = await chromium.launch();
const p = await browser.newPage();
for (const width of [192, 512]) {
  await p.setViewportSize({ width, height: width });
  await p.setContent(
    "<style>body{margin:0}svg{display:block}</style>" +
      readFileSync("public/icons/ritm.svg", "utf8"),
  );
  await p.screenshot({ path: "public/icons/icon-" + width + ".png" });
}
await browser.close();
