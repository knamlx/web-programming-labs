// Только для статической страницы GitHub Pages.
export const preview = document.documentElement.dataset.preview === "true";
const key = "knamlx.lab12.tasks.v1";
const user = {
  id: 1,
  full_name: "Анна Смирнова",
  email: "demo@example.test",
  role: "user",
};
function day(offset = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-");
}
function initial() {
  const categories = [
    ["Работа", "#2563eb"],
    ["Учёба", "#8051c7"],
    ["Личное", "#09856a"],
    ["Дом", "#bb570a"],
  ].map(([name, color], i) => ({ id: i + 1, name, color }));
  const tasks = [
    [
      "Сдать отчёт по проекту",
      1,
      "in_progress",
      "high",
      0,
      "Проверить расчёты и отправить итоговый файл руководителю.",
    ],
    [
      "Записаться к стоматологу",
      3,
      "done",
      "medium",
      1,
      "Выбрать вечернее время.",
    ],
    [
      "Подготовиться к защите Flask",
      2,
      "new",
      "high",
      1,
      "Показать запросы к API, схему PostgreSQL и результаты тестов.",
    ],
    [
      "Согласовать макет презентации",
      1,
      "in_progress",
      "medium",
      2,
      "Обсудить с командой первые три слайда.",
    ],
    [
      "Купить продукты на неделю",
      4,
      "new",
      "low",
      3,
      "Овощи, молоко, сыр и хлеб.",
    ],
    [
      "Разобрать примеры SQL",
      2,
      "done",
      "medium",
      4,
      "Повторить LEFT JOIN и GROUP BY.",
    ],
    ["Вернуть книги в библиотеку", 3, "new", "low", 6, ""],
  ].map(([title, category_id, status, priority, offset, description], i) => ({
    id: i + 1,
    title,
    category_id,
    status,
    priority,
    due_date: day(offset),
    description,
  }));
  const comments = [
    {
      id: 1,
      task_id: 1,
      full_name: user.full_name,
      text: "Осталось сверить итоговую таблицу с данными за месяц.",
    },
  ];
  return { tasks, categories, comments, next: 8 };
}
function list(db, query) {
  const {
    status,
    category_id,
    due,
    q,
    page = 1,
  } = Object.fromEntries(new URLSearchParams(query));
  const limit = 20;
  const rows = db.tasks
    .filter((t) => {
      if (category_id && t.category_id !== Number(category_id)) return false;
      if (
        status &&
        (status === "active" ? t.status === "done" : status !== t.status)
      )
        return false;
      if (
        q &&
        !(t.title + " " + t.description)
          .toLowerCase()
          .includes(q.trim().toLowerCase())
      )
        return false;
      if (due === "today") return t.due_date === day();
      if (due === "week") return t.due_date >= day() && t.due_date <= day(6);
      if (due === "overdue")
        return t.due_date && t.due_date < day() && t.status !== "done";
      if (due === "none") return !t.due_date;
      return true;
    })
    .sort(
      (a, b) =>
        (a.due_date || "z").localeCompare(b.due_date || "z") || a.id - b.id,
    );
  const data = rows
    .slice((page - 1) * limit, page * limit)
    .map((t) => ({
      ...t,
      category: db.categories.find((c) => c.id === t.category_id),
      comment_count: db.comments.filter((c) => c.task_id === t.id).length,
    }));
  return { data, meta: { page: Number(page), limit, total: rows.length } };
}
export function previewApi(path, method, data) {
  if (path === "health") return { signed_in: true, demo: true };
  if (path === "users/me") return user;
  if (path === "users") return [user];
  const raw = localStorage.getItem(key);
  const db = raw ? JSON.parse(raw) : initial();
  if (!raw) localStorage.setItem(key, JSON.stringify(db));
  const [route, query] = path.split("?");
  const [kind, number, child] = route.split("/");
  const id = Number(number);
  if (method === "GET") {
    if (child === "comments")
      return db.comments.filter((c) => c.task_id === id);
    if (kind === "categories")
      return db.categories.map((c) => ({
        ...c,
        task_count: db.tasks.filter((t) => t.category_id === c.id).length,
      }));
    if (kind === "tasks") return list(db, query);
    if (kind === "stats") {
      const stats = {
        new: 0,
        done: 0,
        in_progress: 0,
        total: db.tasks.length,
        overdue: 0,
      };
      for (const t of db.tasks) {
        stats[t.status]++;
        if (t.due_date && t.due_date < day() && t.status !== "done")
          stats.overdue++;
      }
      return stats;
    }
  }
  const rows = db[kind];
  const row = rows.find((r) => r.id === id);
  if (number && !row) throw new Error("Запись уже удалена. Обновите страницу.");
  if (method === "DELETE") {
    if (kind === "categories" && db.tasks.some((t) => t.category_id === id))
      throw new Error("Сначала перенесите задачи в другую категорию.");
    if (kind === "tasks")
      db.comments = db.comments.filter((c) => c.task_id !== id);
    db[kind] = rows.filter((r) => r.id !== id);
  } else {
    const updated = { ...row, ...data };
    const name = { tasks: "title", categories: "name", comments: "text" }[kind];
    updated[name] = updated[name].trim();
    if (!updated[name]) throw new Error("Заполните обязательное поле.");
    if (
      kind === "categories" &&
      rows.some(
        (c) =>
          c.id !== id && c.name.toLowerCase() === updated.name.toLowerCase(),
      )
    )
      throw new Error("Такая категория уже существует.");
    if (kind === "comments") updated.full_name = user.full_name;
    if (method === "POST") rows.push({ ...updated, id: db.next++ });
    else Object.assign(row, updated);
  }
  localStorage.setItem(key, JSON.stringify(db));
}
