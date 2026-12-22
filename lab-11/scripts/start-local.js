import "dotenv/config";
import { existsSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const directory = fileURLToPath(
  new URL("../../tmp/labs9-12/pgdata", import.meta.url),
);
const log = fileURLToPath(
  new URL("../../tmp/labs9-12/postgres.log", import.meta.url),
);
const port = process.env.PORT || 3011;
const url = "http://127.0.0.1:" + port;
if (
  ["localhost", "127.0.0.1"].includes(process.env.DB_HOST) &&
  process.env.DB_PORT === "55439" &&
  existsSync(directory + "/PG_VERSION")
) {
  const ready = spawnSync("pg_isready", [
    "-q",
    "-h",
    "127.0.0.1",
    "-p",
    "55439",
  ]);
  if (ready.status === 2) {
    const started = spawnSync(
      "pg_ctl",
      ["-D", directory, "-l", log, "-o", "-h 127.0.0.1 -p 55439", "start"],
      { stdio: "inherit" },
    );
    if (started.status !== 0) process.exit(1);
  }
}
const running = await fetch(url + "/api/health", {
  signal: AbortSignal.timeout(4000),
})
  .then((response) => response.json())
  .catch(() => null);
if (running?.status === "ok" && running.database === "PostgreSQL") {
  console.log("PizzaBuilder уже работает:", url);
} else {
  await import("../src/server.js");
}
