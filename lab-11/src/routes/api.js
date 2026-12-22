import { catalogRoutes } from "./catalogs.js";
import { Router } from "express";
import { pool, transaction } from "../db/database.js";
import {
  ApiError,
  id,
  validate,
  calculate,
  readOrder,
  create,
  update,
  changeIngredient,
  remove,
} from "../services/orders.js";
export const api = Router();
api.get("/health", async (req, res) => {
  await pool.query("SELECT 1");
  res.json({ status: "ok", database: "PostgreSQL", backend: "Node.js" });
});
api.use(catalogRoutes);
api.put("/orders/:id/status", async (req, res) => {
  const status = req.body?.status;
  if (!["confirmed", "cancelled"].includes(status))
    throw new ApiError(400, "Укажите confirmed или cancelled.");
  const result = await transaction(async (db) => {
    const current = await readOrder(db, id(req.params.id), true);
    if (
      current.status === "cancelled" ||
      (current.status === "confirmed" && status === "confirmed")
    )
      throw new ApiError(409, "Недопустимое изменение статуса.");
    const { total } = await calculate(db, current);
    await db.query("UPDATE orders SET status=$1, total=$2 WHERE id=$3", [
      status,
      total,
      current.id,
    ]);
    return readOrder(db, current.id);
  });
  res.json(result);
});
api.post("/quote", async (req, res) => {
  const data = validate(req.body, false);
  res.json(await transaction((db) => calculate(db, data)));
});
api.get("/orders", async (req, res) =>
  res.json((await pool.query("SELECT * FROM orders ORDER BY id DESC")).rows),
);
api.get("/orders/:id", async (req, res) =>
  res.json(await transaction((db) => readOrder(db, id(req.params.id)))),
);
api.post("/orders", async (req, res) =>
  res.status(201).json(await create(req.body)),
);
api.put("/orders/:id", async (req, res) =>
  res.json(await update(id(req.params.id), req.body)),
);
api.delete("/orders/:id", async (req, res) => {
  await remove(id(req.params.id));
  res.status(204).end();
});
api.post("/orders/:id/ingredients", async (req, res) => {
  if (!Number.isInteger(req.body?.ingredient_id))
    throw new ApiError(400, "Укажите ingredient_id.");
  res.json(
    await changeIngredient(id(req.params.id), id(req.body.ingredient_id), true),
  );
});
api.delete("/orders/:id/ingredients/:ingredientId", async (req, res) =>
  res.json(
    await changeIngredient(
      id(req.params.id),
      id(req.params.ingredientId),
      false,
    ),
  ),
);
