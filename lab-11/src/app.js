import express from "express";
import { fileURLToPath } from "node:url";
import { api } from "./routes/api.js";
const app = express();
app.disable("x-powered-by");
app.use(express.json({ limit: "32kb", strict: false }));
app.use("/api", api);
app.use(express.static(fileURLToPath(new URL("../public/", import.meta.url))));
app.use((req, res) => res.status(404).json({ error: "Маршрут не найден." }));
app.use((error, req, res, next) => {
  if (error.type === "entity.parse.failed")
    return res.status(400).json({ error: "Некорректный JSON." });
  if (error.type === "entity.too.large")
    return res.status(413).json({ error: "Слишком большой запрос." });
  if (error.status)
    return res.status(error.status).json({ error: error.message });
  if (error.code === "23503")
    return res.status(409).json({ error: "Запись используется в заказе." });
  if (error.code === "23505")
    return res.status(409).json({ error: "Такая запись уже существует." });
  if (
    [
      "ECONNREFUSED",
      "ETIMEDOUT",
      "ENOTFOUND",
      "57P01",
      "28P01",
      "3D000",
    ].includes(error.code) ||
    error.message === "timeout exceeded when trying to connect"
  )
    return res
      .status(503)
      .json({ error: "База данных недоступна. Повторите попытку позже." });
  if (["23514", "22P02", "22003", "22021"].includes(error.code))
    return res.status(400).json({ error: "Нарушены ограничения данных." });
  console.error("Ошибка обработки запроса:", error.code || error.name);
  res.status(500).json({ error: "Не удалось обработать запрос." });
});
export default app;
