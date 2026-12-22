import menu from "./menu.json";

const key = "lab11.demo.orders";
function quote(data) {
  const pizza = menu.pizzas.find(x => x.id === data.pizza_id);
  const size = menu.sizes.find(x => x.id === data.size_id);
  const base = menu.bases.find(x => x.id === data.base_id);
  const ingredients = menu.ingredients.filter(x => data.ingredient_ids.includes(x.id));
  const total = pizza.base_price + size.price + base.price +
    ingredients.reduce((sum, item) => sum + item.price, 0);
  return { pizza, size, base, ingredients, total };
}

export function demoRequest(path, method, data) {
  if (Object.hasOwn(menu, path)) return menu[path];
  if (path === "quote") return quote(data);
  const orders = JSON.parse(localStorage.getItem(key) || "[]");
  const [, id, action] = path.split("/");
  if (!id && method === "GET") return orders;
  let order = orders.find(item => item.id === Number(id));
  if (id && !order) throw new Error("Заказ не найден.");
  if (method === "GET") return order;
  if (method === "DELETE") {
    orders.splice(orders.indexOf(order), 1);
  } else {
    if (!order) {
      order = { id: (orders[0]?.id || 0) + 1, created_at: new Date().toISOString(), status: "draft" };
      orders.unshift(order);
    }
    if (order.status === "cancelled") throw new Error("Заказ отменён.");
    if (action === "status") order.status = data.status;
    else Object.assign(order, data, quote(data));
  }
  localStorage.setItem(key, JSON.stringify(orders));
  return order;
}
