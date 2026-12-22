import app from "./app.js";
import { pool } from "./db/database.js";
const port = Number(process.env.PORT || 3011);
const server = app.listen(port, "127.0.0.1", () =>
  console.log(`Пицца API: http://127.0.0.1:${port}`),
);
for (const signal of ["SIGINT", "SIGTERM"])
  process.on(signal, () =>
    server.close(() => pool.end().then(() => process.exit(0))),
  );
