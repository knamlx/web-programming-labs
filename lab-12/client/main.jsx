import { preview, previewApi } from "./preview";
import React, { useState, useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";

const icons = {
  check: "m5 12 4 4L20 5",
  add: "M12 5v14M5 12h14",
  tasks: "M10 6h11M10 12h11M10 18h11M2 5l2 2 3-4M2 11l2 2 3-4M2 17l2 2 3-4",
  categories: "M3 4h7l2 3h9v13H3zM3 10h18",
  users:
    "M15 20v-2a5 5 0 0 0-5-5H7a5 5 0 0 0-5 5v2M8.5 3a4 4 0 1 0 0 8 4 4 0 1 0 0-8M16 4a4 4 0 0 1 0 7M18 14q4 1 4 6",
  stats: "M3 3v18h18M8 16v-4m5 4V6m5 10V9",
  edit: "m15 5 4 4M4 16 17 3a2 2 0 0 1 4 4L8 20l-5 1z",
  trash: "M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7",
  close: "M6 6l12 12M6 18 18 6",
  exit: "M10 4H3v16h7M8 12h13l-5-5m5 5-5 5",
  search: "M10 3a7 7 0 1 0 0 14 7 7 0 1 0 0-14M15 15l6 6",
  comment: "M3 4h18v13H9l-6 4z",
  calendar: "M3 5h18v16H3zM3 10h18M8 3v4m8-4v4",
};
function Icon({ name }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d={icons[name]} />
    </svg>
  );
}
function Tool({ name, label, onClick }) {
  return (
    <button
      type="button"
      className={"tool " + name}
      title={label}
      aria-label={label}
      onClick={onClick}
    >
      <Icon name={name} />
    </button>
  );
}
const logo = (
  <strong className="logo">
    <i>
      <Icon name="check" />
    </i>
    TaskManager
  </strong>
);
const pages = {
  tasks: "Задачи",
  categories: "Категории",
  users: "Пользователи",
  stats: "Статистика",
};
const states = { new: "Новая", in_progress: "В работе", done: "Выполнена" };
const priority = { high: "Высокий", medium: "Средний", low: "Низкий" };
const tabs = { "": "Все", active: "Активные", done: "Выполненные" };
const dateText = (day) =>
  day ? day.split("-").reverse().join(".") : "Без срока";
const options = (obj) =>
  Object.entries(obj).map(([v, t]) => (
    <option value={v} key={v}>
      {t}
    </option>
  ));
const catOptions = (cats) =>
  cats.map((c) => (
    <option key={c.id} value={c.id}>
      {c.name}
    </option>
  ));
async function api(path, method = "GET", data) {
  if (preview) return previewApi(path, method, data);
  const response = await fetch("/api/" + path, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (response.status === 204) return;
  const json = await response.json();
  if (!response.ok)
    throw Object.assign(new Error(json.error), { status: response.status });
  return json;
}

function Login({ login, demo, busy, error }) {
  const [register, set] = useState(false);
  return (
    <div className="login">
      <section>
        {logo}
        <h1>{register ? "Регистрация" : "Вход в аккаунт"}</h1>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            login(
              register ? "register" : "login",
              Object.fromEntries(new FormData(e.target)),
            );
          }}
        >
          {register && (
            <label>
              Имя и фамилия
              <input name="full_name" required maxLength={255} />
            </label>
          )}
          <label>
            Электронная почта
            <input
              type="email"
              autoComplete="email"
              name="email"
              required
              maxLength={255}
            />
          </label>
          <label>
            Пароль
            <input
              type="password"
              name="password"
              required
              minLength={8}
              maxLength={128}
              autoComplete={register ? "new-password" : "current-password"}
              placeholder="От 8 символов"
            />
          </label>
          {error && <p role="alert">{error}</p>}
          <button className="primary" disabled={busy}>
            {register ? "Зарегистрироваться" : "Войти"}
          </button>
        </form>
        <button className="link" onClick={() => set(!register)}>
          {register ? "Уже есть аккаунт" : "Создать аккаунт"}
        </button>
        {demo && (
          <button
            className="secondary"
            disabled={busy}
            onClick={() => login("demo", {})}
          >
            Войти в демоверсию
          </button>
        )}
      </section>
    </div>
  );
}

function Modal({ item, close, save, run, cats, busy, error, reload }) {
  const ref = useRef(null);
  const { kind, row = {}, remove } = item;
  const task = kind === "tasks";
  const [comments, setComments] = useState([]);
  const [text, setText] = useState("");
  const [color, setColor] = useState(row.color || "#2563eb");
  const path = kind + (row.id ? "/" + row.id : "");
  useEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    if (task && row.id && !remove) run(load);
    return () => dialog.close();
  }, []);
  async function load() {
    setComments(await api("tasks/" + row.id + "/comments"));
  }
  function submit(e) {
    e.preventDefault();
    if (remove) return save(path, "DELETE");
    const data = Object.fromEntries(new FormData(e.currentTarget));
    if (task) {
      data.category_id = Number(data.category_id) || null;
      data.due_date = data.due_date || null;
    }
    save(path, row.id ? "PUT" : "POST", data);
  }
  const heading = remove
    ? task
      ? "Удалить задачу?"
      : "Удалить категорию?"
    : task
      ? row.id
        ? "Изменить задачу"
        : "Новая задача"
      : row.id
        ? "Изменить категорию"
        : "Новая категория";
  return (
    <dialog
      ref={ref}
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) close();
      }}
      aria-labelledby="heading"
    >
      <header>
        <h2 id="heading">{heading}</h2>
        <Tool name="close" label="Закрыть" onClick={() => !busy && close()} />
      </header>
      <form onSubmit={submit}>
        {remove ? (
          <p>
            «{row.title || row.name}»
            {task ? " и все комментарии будут удалены." : " будет удалена."}
          </p>
        ) : (
          <>
            <label>
              Название
              <input
                autoFocus
                name={task ? "title" : "name"}
                defaultValue={row.title || row.name}
                maxLength={255}
                required
              />
            </label>
            {task ? (
              <>
                <label>
                  Описание
                  <textarea
                    name="description"
                    rows="2"
                    defaultValue={row.description}
                    maxLength={5000}
                  />
                </label>
                <div className="pair">
                  <label>
                    Категория
                    <select
                      name="category_id"
                      defaultValue={row.category_id || ""}
                    >
                      <option value="">Без категории</option>
                      {catOptions(cats)}
                    </select>
                  </label>
                  <label>
                    Срок
                    <input
                      name="due_date"
                      type="date"
                      defaultValue={row.due_date || ""}
                    />
                  </label>
                  <label>
                    Приоритет
                    <select
                      name="priority"
                      defaultValue={row.priority || "medium"}
                    >
                      {options(priority)}
                    </select>
                  </label>
                  <label>
                    Статус
                    <select name="status" defaultValue={row.status || "new"}>
                      {options(states)}
                    </select>
                  </label>
                </div>
              </>
            ) : (
              <label>
                Цвет
                <input
                  name="color"
                  type="color"
                  value={color}
                  onChange={(e) => setColor(e.target.value)}
                />
              </label>
            )}
          </>
        )}
        {error && <p role="alert">{error}</p>}
        <footer>
          <button
            type="button"
            className="secondary"
            disabled={busy}
            onClick={close}
          >
            Отмена
          </button>
          <button className={remove ? "danger" : "primary"} disabled={busy}>
            {remove ? "Удалить" : "Сохранить"}
          </button>
        </footer>
      </form>
      {task && row.id && !remove && (
        <div className="comments">
          <h3>Комментарии</h3>
          {comments.map((c) => (
            <article key={c.id}>
              <div>
                <b>{c.full_name}</b>
                <p>{c.text}</p>
              </div>
              <Tool
                name="trash"
                label="Удалить комментарий"
                onClick={() =>
                  run(async () => {
                    await api("comments/" + c.id, "DELETE");
                    await load();
                    reload();
                  })
                }
              />
            </article>
          ))}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              run(async () => {
                await api("comments", "POST", { task_id: row.id, text });
                setText("");
                await load();
                reload();
              });
            }}
          >
            <input
              aria-label="Комментарий"
              placeholder="Написать комментарий"
              required
              maxLength={3000}
              value={text}
              onChange={(e) => setText(e.target.value)}
            />
            <button className="secondary" disabled={!text.trim() || busy}>
              Отправить
            </button>
          </form>
        </div>
      )}
    </dialog>
  );
}

function App() {
  const [user, setUser] = useState(undefined),
    [demo, setDemo] = useState(false);
  const [page, setPage] = useState("tasks"),
    [cats, setCats] = useState([]),
    [filters, setFilters] = useState({});
  const [result, setResult] = useState(null),
    [modal, open] = useState(null),
    [version, refresh] = useState(0);
  const [error, fail] = useState(""),
    [busy, setBusy] = useState(false);
  const reload = () => refresh((v) => v + 1);
  const filter = (key, value) =>
    setFilters({ ...filters, page: 1, [key]: value });
  function go(p, category_id = "") {
    setPage(p);
    setFilters({ category_id });
    setResult(null);
    fail("");
  }
  function close() {
    open(null);
    fail("");
  }
  async function run(action) {
    if (busy) return;
    setBusy(true);
    fail("");
    try {
      await action();
    } catch (err) {
      if (err.status === 401 && user) {
        setUser(null);
        close();
      }
      fail(err.message);
    } finally {
      setBusy(false);
    }
  }
  useEffect(() => {
    api("health")
      .then((r) => {
        setDemo(r.demo);
        return r.signed_in ? api("users/me") : null;
      })
      .then(setUser)
      .catch((err) => {
        setUser(null);
        if (err.status !== 401) fail(err.message);
      });
  }, []);
  useEffect(() => {
    if (!user) return;
    let valid = true;
    const params = new URLSearchParams(
      Object.entries(filters).filter(([, v]) => v),
    );
    const timer = setTimeout(
      async () => {
        try {
          const categories = await api("categories");
          const res =
            page === "categories"
              ? categories
              : await api(page === "tasks" ? "tasks?" + params : page);
          if (!valid) return;
          if (page === "tasks" && !res.data.length && filters.page > 1) {
            filter("page", 1);
            return;
          }
          setCats(categories);
          setResult(res);
        } catch (err) {
          if (valid) {
            fail(err.message);
            if (err.status === 401) setUser(null);
          }
        }
      },
      filters.q ? 180 : 0,
    );
    return () => {
      valid = false;
      clearTimeout(timer);
    };
  }, [user, page, filters, version]);
  function save(path, method, data) {
    run(async () => {
      await api(path, method, data);
      if (method === "POST" && path === "tasks") setFilters({});
      close();
      reload();
    });
  }
  if (user === undefined) return <p>Загрузка…</p>;
  if (!user)
    return (
      <Login
        {...{ demo, error, busy }}
        login={(action, data) =>
          run(async () => {
            const profile = await api("auth/" + action, "POST", data);
            go("tasks");
            setUser(profile);
          })
        }
      />
    );
  const tasks = page === "tasks",
    category = page === "categories";
  const current = filters.page || 1;
  function actions(row) {
    return (
      <div className="actions">
        {["edit", "trash"].map((name) => (
          <Tool
            key={name}
            name={name}
            label={
              (name === "edit" ? "Изменить " : "Удалить ") +
              (row.title || row.name)
            }
            onClick={() => {
              fail("");
              open({ kind: page, row, remove: name === "trash" });
            }}
          />
        ))}
      </div>
    );
  }
  return (
    <div className="layout">
      <aside>
        {logo}
        <nav>
          {Object.entries(pages).map(([key, label]) => (
            <button
              key={key}
              className={page === key ? "selected" : ""}
              onClick={() => go(key)}
            >
              <Icon name={key} />
              {label}
            </button>
          ))}
        </nav>
        <div className="shortcuts">
          <header>
            <h3>Категории</h3>
            <Tool
              name="add"
              label="Новая категория"
              onClick={() => open({ kind: "categories" })}
            />
          </header>
          {cats.map((c) => (
            <button key={c.id} onClick={() => go("tasks", c.id)}>
              <i style={{ background: c.color }} />
              <span>{c.name}</span>
              <small>{c.task_count}</small>
            </button>
          ))}
        </div>
        <div className="profile">
          <b>{user.full_name[0].toUpperCase()}</b>
          <span>{user.full_name}</span>
          {!preview && (
            <Tool
              name="exit"
              label="Выйти"
              onClick={() =>
                run(async () => {
                  await api("auth/logout", "POST");
                  setUser(null);
                  setCats([]);
                  go("tasks");
                })
              }
            />
          )}
        </div>
      </aside>
      <main>
        {preview && (
          <div className="notice">
            Демоверсия · Изменения сохраняются в этом браузере.{" "}
            <a href="https://github.com/knamlx/web-programming-labs/tree/main/lab-12">
              Код и запуск Flask
            </a>
          </div>
        )}
        <header>
          <h1>{tasks ? "Мои задачи" : pages[page]}</h1>
          {(tasks || category) && (
            <button
              className="primary"
              onClick={() => {
                fail("");
                open({ kind: page });
              }}
            >
              <Icon name="add" />
              {tasks ? "Добавить задачу" : "Добавить категорию"}
            </button>
          )}
        </header>
        {tasks && (
          <>
            <div className="filters">
              <section>
                {Object.entries(tabs).map(([v, label]) => (
                  <button
                    key={v}
                    aria-pressed={(filters.status || "") === v}
                    onClick={() => filter("status", v)}
                  >
                    {label}
                  </button>
                ))}
              </section>
              <select
                aria-label="Категория"
                value={filters.category_id || ""}
                onChange={(e) => filter("category_id", e.target.value)}
              >
                <option value="">Все категории</option>
                {catOptions(cats)}
              </select>
              <select
                aria-label="Срок"
                value={filters.due || ""}
                onChange={(e) => filter("due", e.target.value)}
              >
                {options({
                  "": "Все сроки",
                  today: "Сегодня",
                  week: "7 дней",
                  overdue: "Просрочены",
                  none: "Без срока",
                })}
              </select>
            </div>
            <label className="search">
              <Icon name="search" />
              <input
                type="search"
                aria-label="Поиск по задачам"
                placeholder="Поиск по задачам"
                maxLength={255}
                value={filters.q || ""}
                onChange={(e) => filter("q", e.target.value)}
              />
            </label>
          </>
        )}
        {!modal && error && <p role="alert">{error}</p>}
        {result && tasks && (
          <>
            <div className="row headings">
              <span>Задача</span>
              <span>Приоритет</span>
              <span>Категория</span>
              <span>Срок</span>
            </div>
            {result.data.map((t) => (
              <div key={t.id} className={"row " + t.status}>
                <div className="title">
                  <input
                    type="checkbox"
                    aria-label={"Выполнено — " + t.title}
                    checked={t.status === "done"}
                    disabled={busy}
                    onChange={(e) =>
                      save("tasks/" + t.id, "PUT", {
                        status: e.target.checked ? "done" : "new",
                      })
                    }
                  />
                  <button onClick={() => open({ kind: "tasks", row: t })}>
                    <span>{t.title}</span>
                    {t.status === "in_progress" && <small>В работе</small>}
                  </button>
                  {t.comment_count > 0 && (
                    <small>
                      <Icon name="comment" />
                      {t.comment_count}
                    </small>
                  )}
                </div>
                <span className={"priority " + t.priority}>
                  {priority[t.priority]}
                </span>
                <span className="category">
                  {t.category && <i style={{ background: t.category.color }} />}
                  {t.category?.name || "—"}
                </span>
                <time>{dateText(t.due_date)}</time>
                {actions(t)}
              </div>
            ))}
            {!result.data.length && <p>Задач по этим условиям нет.</p>}
            <footer className="count">
              Всего задач — {result.meta.total}
              {current > 1 && (
                <button onClick={() => filter("page", current - 1)}>
                  Назад
                </button>
              )}
              {current * result.meta.limit < result.meta.total && (
                <button onClick={() => filter("page", current + 1)}>
                  Далее
                </button>
              )}
            </footer>
          </>
        )}
        {result &&
          category &&
          (!result.length ? (
            <p>Категорий пока нет.</p>
          ) : (
            result.map((c) => (
              <article key={c.id}>
                <button className="category" onClick={() => go("tasks", c.id)}>
                  <i style={{ background: c.color }} />
                  {c.name} ({c.task_count})
                </button>
                {actions(c)}
              </article>
            ))
          ))}
        {result && page === "users" && (
          <>
            {result.map((u) => (
              <article key={u.id}>
                <div>
                  <b>{u.full_name}</b>
                  <p>{u.email}</p>
                </div>
                {u.role === "admin" ? "Администратор" : "Пользователь"}
              </article>
            ))}
            {user.role !== "admin" && (
              <p>Полный список доступен администратору.</p>
            )}
          </>
        )}
        {result &&
          page === "stats" &&
          Object.entries({
            total: "Всего задач",
            new: "Новые",
            in_progress: "В работе",
            done: "Выполненные",
            overdue: "Просроченные",
          }).map(([key, label]) => (
            <article key={key}>
              <span>{label}</span>
              <progress max={result.total || 1} value={result[key]} />
              <b>{result[key]}</b>
            </article>
          ))}
      </main>
      {modal && (
        <Modal
          {...{ item: modal, close, save, run, cats, busy, error, reload }}
        />
      )}
    </div>
  );
}
createRoot(document.getElementById("root")).render(<App />);
