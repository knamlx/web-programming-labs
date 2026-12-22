import { readFile } from "node:fs/promises";
import { pool, transaction } from "../src/db/database.js";
try {
  await transaction(async (db) => {
    for (const name of ["schema", "seed"])
      await db.query(
        await readFile(new URL(`../sql/${name}.sql`, import.meta.url), "utf8"),
      );
  });
  console.log("Таблицы и начальные данные готовы.");
} finally {
  await pool.end();
}
