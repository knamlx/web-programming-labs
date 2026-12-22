import { Router } from "express";
import { pool, transaction } from "../db/database.js";
import { ApiError, id } from "../services/orders.js";

// Имена таблиц и колонок поступают только из этого списка.
const catalogs = {
  pizzas: ["name", "description", "base_price"],
  sizes: ["diameter", "price"],
  bases: ["name", "price"],
  ingredients: ["name", "category", "price"],
};

function values(data, fields) {
  if (!data || typeof data !== "object" || Array.isArray(data))
    throw new ApiError(400, "Ожидается JSON-объект.");
  return fields.map((field) => {
    const value = data[field];
    if (["price", "base_price", "diameter"].includes(field)) {
      const [min, max] = field === "diameter" ? [1, 200] : [0, 1000000];
      if (!Number.isInteger(value) || value < min || value > max)
        throw new ApiError(
          400,
          `Поле ${field} должно быть целым числом от ${min} до ${max}.`,
        );
      return value;
    }
    const limit = field === "description" ? 1000 : 100;
    if (
      typeof value !== "string" ||
      !value.trim() ||
      value.trim().length > limit ||
      value.includes("\0")
    )
      throw new ApiError(
        400,
        `Заполните поле ${field} (до ${limit} символов).`,
      );
    return value.trim();
  });
}

function one(result) {
  if (!result.rowCount)
    throw new ApiError(404, "Запись справочника не найдена.");
  return result.rows[0];
}

export const catalogRoutes = Router();
catalogRoutes.get("/ingredients/categories", async (req, res) => {
  const { rows } = await pool.query(
    "SELECT DISTINCT category FROM ingredients ORDER BY category",
  );
  res.json(rows.map((row) => row.category));
});

for (const [table, fields] of Object.entries(catalogs)) {
  const path = "/" + table;
  catalogRoutes.get(path, async (req, res) => {
    const result = await pool.query(`SELECT * FROM ${table} ORDER BY id`);
    res.json(result.rows);
  });
  catalogRoutes.get(path + "/:id", async (req, res) => {
    res.json(
      one(
        await pool.query(`SELECT * FROM ${table} WHERE id=$1`, [
          id(req.params.id),
        ]),
      ),
    );
  });
  catalogRoutes.post(path, async (req, res) => {
    const params = values(req.body, fields);
    const placeholders = fields.map((_, i) => "$" + (i + 1));
    const sql = `INSERT INTO ${table} (${fields}) VALUES (${placeholders}) RETURNING *`;
    res.status(201).json(one(await pool.query(sql, params)));
  });
  catalogRoutes.put(path + "/:id", async (req, res) => {
    const key = id(req.params.id);
    const params = values(req.body, fields);
    const changes = fields.map((field, i) => field + "=$" + (i + 2));
    const updated = await transaction(async (db) => {
      one(
        await db.query(`SELECT id FROM ${table} WHERE id=$1 FOR UPDATE`, [key]),
      );
      const relation = table === "ingredients" ? "order_ingredients" : "orders";
      const column = {
        pizzas: "pizza_id",
        sizes: "size_id",
        bases: "base_id",
        ingredients: "ingredient_id",
      }[table];
      const used = await db.query(
        `SELECT 1 FROM ${relation} WHERE ${column}=$1 LIMIT 1`,
        [key],
      );
      if (used.rowCount)
        throw new ApiError(
          409,
          "Запись используется в заказе. Создайте отдельный вариант.",
        );
      return one(
        await db.query(
          `UPDATE ${table} SET ${changes} WHERE id=$1 RETURNING *`,
          [key, ...params],
        ),
      );
    });
    res.json(updated);
  });
  catalogRoutes.delete(path + "/:id", async (req, res) => {
    one(
      await pool.query(`DELETE FROM ${table} WHERE id=$1 RETURNING id`, [
        id(req.params.id),
      ]),
    );
    res.status(204).end();
  });
}
