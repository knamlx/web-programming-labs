import { transaction } from "../db/database.js";
export class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}
export function id(value) {
  if (!/^[1-9]\d{0,8}$/.test(String(value)))
    throw new ApiError(400, "ID должен быть положительным целым числом.");
  return Number(value);
}
export function validate(data, customer = true) {
  if (!data || typeof data !== "object" || Array.isArray(data))
    throw new ApiError(400, "Ожидается JSON-объект.");
  for (const key of ["pizza_id", "size_id", "base_id"])
    if (!Number.isInteger(data[key]) || data[key] < 1 || data[key] > 999999999)
      throw new ApiError(400, `Некорректное поле ${key}.`);
  if (
    !Array.isArray(data.ingredient_ids) ||
    data.ingredient_ids.length > 50 ||
    data.ingredient_ids.some(
      (x) => !Number.isInteger(x) || x < 1 || x > 999999999,
    )
  )
    throw new ApiError(400, "ingredient_ids должен быть массивом ID.");
  if (new Set(data.ingredient_ids).size !== data.ingredient_ids.length)
    throw new ApiError(400, "Ингредиенты не должны повторяться.");
  if (
    customer &&
    (typeof data.customer !== "string" ||
      !data.customer.trim() ||
      data.customer.includes("\0") ||
      data.customer.trim().length > 100)
  )
    throw new ApiError(400, "Укажите имя заказчика длиной до 100 символов.");
  if (
    data.status !== undefined &&
    !["draft", "confirmed", "cancelled"].includes(data.status)
  )
    throw new ApiError(400, "Недопустимый статус заказа.");
  return {
    ...data,
    customer:
      typeof data.customer === "string" ? data.customer.trim() : undefined,
  };
}
export async function calculate(db, data) {
  const pizza = (
    await db.query("SELECT * FROM pizzas WHERE id=$1 FOR SHARE", [
      data.pizza_id,
    ])
  ).rows[0];
  const size = (
    await db.query("SELECT * FROM sizes WHERE id=$1 FOR SHARE", [data.size_id])
  ).rows[0];
  const base = (
    await db.query("SELECT * FROM bases WHERE id=$1 FOR SHARE", [data.base_id])
  ).rows[0];
  const ingredients = (
    await db.query(
      "SELECT * FROM ingredients WHERE id=ANY($1::int[]) ORDER BY id FOR SHARE",
      [data.ingredient_ids],
    )
  ).rows;
  if (
    !pizza ||
    !size ||
    !base ||
    ingredients.length !== data.ingredient_ids.length
  )
    throw new ApiError(400, "Пицца, размер, основа или ингредиент не найдены.");
  return {
    pizza,
    size,
    base,
    ingredients,
    total:
      pizza.base_price +
      size.price +
      base.price +
      ingredients.reduce((s, x) => s + x.price, 0),
  };
}
export async function readOrder(db, orderId, lock = false) {
  const order = (
    await db.query(
      `SELECT * FROM orders WHERE id=$1 ${lock ? "FOR UPDATE" : ""}`,
      [orderId],
    )
  ).rows[0];
  if (!order) throw new ApiError(404, "Заказ не найден.");
  const ingredients = (
    await db.query(
      "SELECT i.* FROM ingredients i JOIN order_ingredients oi ON i.id=oi.ingredient_id WHERE oi.order_id=$1 ORDER BY i.id",
      [orderId],
    )
  ).rows;
  const pizza = (
    await db.query("SELECT * FROM pizzas WHERE id=$1", [order.pizza_id])
  ).rows[0];
  const size = (
    await db.query("SELECT * FROM sizes WHERE id=$1", [order.size_id])
  ).rows[0];
  const base = (
    await db.query("SELECT * FROM bases WHERE id=$1", [order.base_id])
  ).rows[0];
  return {
    ...order,
    pizza,
    size,
    base,
    ingredients,
    ingredient_ids: ingredients.map((x) => x.id),
  };
}
async function writeItems(db, orderId, ids) {
  await db.query("DELETE FROM order_ingredients WHERE order_id=$1", [orderId]);
  for (const item of ids)
    await db.query(
      "INSERT INTO order_ingredients(order_id,ingredient_id) VALUES($1,$2)",
      [orderId, item],
    );
}
export async function create(data) {
  data = validate(data);
  if (data.status === "cancelled")
    throw new ApiError(400, "Нельзя создать отменённый заказ.");
  return transaction(async (db) => {
    const quote = await calculate(db, data);
    const row = (
      await db.query(
        "INSERT INTO orders(pizza_id,size_id,base_id,customer,status,total) VALUES($1,$2,$3,$4,$5,$6) RETURNING id",
        [
          data.pizza_id,
          data.size_id,
          data.base_id,
          data.customer,
          data.status || "draft",
          quote.total,
        ],
      )
    ).rows[0];
    await writeItems(db, row.id, data.ingredient_ids);
    return readOrder(db, row.id);
  });
}
export async function update(orderId, data) {
  data = validate(data);
  return transaction(async (db) => {
    const old = await readOrder(db, orderId, true);
    if (old.status === "cancelled")
      throw new ApiError(409, "Отменённый заказ нельзя изменить.");
    const quote = await calculate(db, data);
    await db.query(
      "UPDATE orders SET pizza_id=$1,size_id=$2,base_id=$3,customer=$4,status=$5,total=$6 WHERE id=$7",
      [
        data.pizza_id,
        data.size_id,
        data.base_id,
        data.customer,
        data.status || old.status,
        quote.total,
        orderId,
      ],
    );
    await writeItems(db, orderId, data.ingredient_ids);
    return readOrder(db, orderId);
  });
}
export async function changeIngredient(orderId, ingredientId, add) {
  return transaction(async (db) => {
    const old = await readOrder(db, orderId, true);
    if (old.status === "cancelled")
      throw new ApiError(409, "Отменённый заказ нельзя изменить.");
    const ids = new Set(old.ingredient_ids);
    if (add && ids.has(ingredientId))
      throw new ApiError(409, "Ингредиент уже добавлен.");
    if (!add && !ids.has(ingredientId))
      throw new ApiError(404, "В заказе нет такого ингредиента.");
    if (add) ids.add(ingredientId);
    else ids.delete(ingredientId);
    const data = { ...old, ingredient_ids: [...ids] };
    const quote = await calculate(db, data);
    await writeItems(db, orderId, data.ingredient_ids);
    await db.query("UPDATE orders SET total=$1 WHERE id=$2", [
      quote.total,
      orderId,
    ]);
    return readOrder(db, orderId);
  });
}
export async function remove(orderId) {
  return transaction(async (db) => {
    await readOrder(db, orderId, true);
    await db.query("DELETE FROM orders WHERE id=$1", [orderId]);
  });
}
