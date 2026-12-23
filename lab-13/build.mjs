import { build } from "esbuild";
import fs from "node:fs";
import { createHash } from "node:crypto";
await build({
  entryPoints: ["src/main.jsx"],
  bundle: true,
  minify: true,
  legalComments: "inline",
  outfile: "public/app.js",
});
const files = fs
  .readdirSync("public", { recursive: true })
  .map((f) => f.replaceAll("\\", "/"))
  .filter(
    (f) =>
      fs.statSync("public/" + f).isFile() &&
      f !== "service-worker.js" &&
      !f.endsWith(".txt") &&
      !/ext-wght|vietnamese/.test(f),
  )
  .sort();
const sw = fs.readFileSync("src/worker.js", "utf8");
const hash = createHash("sha256").update(sw);
for (const f of files) hash.update(f).update(fs.readFileSync("public/" + f));
const version = hash.digest("hex").slice(0, 14);
fs.writeFileSync(
  "public/service-worker.js",
  sw.replace("VERSION", version).replace("PRECACHE", JSON.stringify(files)),
);
console.log("Ритм", version, files.length, "ресурсов");
