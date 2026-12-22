import React, { useEffect, useState, useRef } from "react";
import { createRoot } from "react-dom/client";
import { Pizza, Food } from "./Pizza";

const rub = (value) => new Intl.NumberFormat("ru-RU").format(value) + " ₽";
const states = {
  draft: "В корзине",
  confirmed: "Оформлен",
  cancelled: "Отменён",
};
const pages = [
  "Конструктор",
  "Готовые пиццы",
  "Корзина",
  "Мои заказы",
  "Профиль",
];
const steps = ["Размер и основа", "Соус", "Ингредиенты", "Итог"];
const icons = ["chef", "home", "shopping-cart", "clipboard", "user"];
const defaults = ["Пепперони", "Шампиньоны", "Оливки", "Моцарелла", "Перец"];
const names = [
  "Пепперони",
  "Курица",
  "Бекон",
  "Шампиньоны",
  "Томаты",
  "Перец",
  "Лук",
  "Оливки",
];
const icon = (name) => (
  <img alt="" className="icon" src={"icons/" + name + ".svg"} />
);

import { demoRequest } from "./demo.js";
const demo = location.hostname.endsWith(".github.io");
async function request(path, method = "GET", data, signal) {
  if (demo) return demoRequest(path, method, data);
  const response = await fetch("/api/" + path, {
    method,
    signal,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (response.status === 204) return;
  const result = await response.json();
  if (!response.ok)
    throw new Error(result.error || "Не удалось выполнить запрос.");
  return result;
}
const readConfig = ({ pizza_id, size_id, base_id, ingredient_ids }) => ({
  pizza_id,
  size_id,
  base_id,
  ingredient_ids,
});
function initial(menu) {
  return {
    pizza_id: menu.pizzas[0].id,
    size_id: (menu.sizes.find((x) => x.diameter === 32) || menu.sizes[0]).id,
    base_id: menu.bases[0].id,
    ingredient_ids: defaults
      .map((name) => menu.ingredients.find((i) => i.name === name)?.id)
      .filter(Boolean),
  };
}
const shortName = (x) =>
  x.name === "Шампиньоны" ? "Грибы" : x.name === "Томаты" ? "Помидоры" : x.name;
// При снятии выбора оставляем слой и строку до завершения перехода.
// Быстрый повторный клик возвращает тот же элемент без дублирования.
function useLayerIds(ids) {
  const [retained, setRetained] = useState([]);
  useEffect(() => {
    if (!ids) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setRetained(ids);
      return;
    }
    setRetained((previous) => [...new Set([...previous, ...ids])]);
    const cleanup = setTimeout(() => {
      setRetained((previous) => previous.filter((id) => ids.includes(id)));
    }, 240);
    return () => clearTimeout(cleanup);
  }, [ids]);
  return retained;
}

function Summary({ quote, remove, layers, pending = false, failed = false }) {
  if (!quote) return <p role="status">Рассчитываем стоимость…</p>;
  const { pizza, base, size, total } = quote;
  const ingredients = layers ?? quote.ingredients;
  return (
    <>
      <div className="line">
        <span>
          Размер:{" "}
          <b>
            {size.diameter} см{size.diameter === 32 ? " (большая)" : ""}
          </b>
        </span>
        <strong>{rub(pizza.base_price + size.price)}</strong>
      </div>
      <div className="line">
        <span>
          Основа: <b>{base.name}</b>
        </span>
        <strong>{rub(base.price)}</strong>
      </div>
      <div className="line">
        <span>
          Соус: <b>{pizza.description.split(" соус")[0]}</b>
        </span>
        <strong>0 ₽</strong>
      </div>
      <h3>Ингредиенты</h3>
      <div className="summary-items">
        {!ingredients.length && <p>Без дополнительных ингредиентов</p>}
        {ingredients.map((item) => (
          <div
            className="summary-row"
            key={item.id}
            data-leaving={item.leaving}
            inert={item.leaving}
          >
            <div className="row-clip">
              <div className="line extra">
                <Food name={item.name} />
                <span>{shortName(item)}</span>
                <strong>+{rub(item.price)}</strong>
                {remove && (
                  <button
                    className="remove"
                    aria-label={"Убрать " + item.name}
                    onClick={() => remove(item.id)}
                  >
                    ×
                  </button>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
      <div className="total" aria-live="polite" aria-busy={pending}>
        Итого: <strong>{failed ? "—" : rub(total)}</strong>
      </div>
    </>
  );
}
function Options({ list, active, onSelect, title, subtitle }) {
  return (
    <div className="options">
      {list.map((x) => (
        <button
          key={x.id}
          aria-pressed={active === x.id}
          onClick={() => onSelect(x.id)}
        >
          <b>{title(x)}</b>
          <small>{subtitle(x)}</small>
        </button>
      ))}
    </div>
  );
}
function Ingredients({ items, selected, toggle }) {
  const [expanded, expand] = useState(false);
  const [tab, setTab] = useState("Все");
  const tabs = ["Все", "Мясо", "Овощи", "Сыры", "Соусы", "Другое"];
  const category = (item) =>
    tabs.includes(item.category) ? item.category : "Другое";
  const ordered = [...items].sort(
    (a, b) =>
      (names.indexOf(a.name) + 1 || 99) - (names.indexOf(b.name) + 1 || 99),
  );
  return (
    <>
      <h2>Выберите ингредиенты</h2>
      <div className="tabs">
        {tabs.map((t) => (
          <button
            aria-pressed={t === tab}
            key={t}
            onClick={() => {
              setTab(t);
              expand(false);
            }}
          >
            {t}
          </button>
        ))}
      </div>
      <div className="ingredients">
        {ordered
          .filter((x) => tab === "Все" || category(x) === tab)
          .slice(0, expanded || tab !== "Все" ? items.length : 8)
          .map((item) => {
            const added = selected.includes(item.id);
            return (
              <button
                className="ingredient"
                key={item.id}
                aria-pressed={added}
                onClick={() => toggle(item.id)}
              >
                <Food name={item.name} />
                <b>{shortName(item)}</b>
                <small>+{rub(item.price)}</small>
                <span className="round" aria-hidden="true" />
              </button>
            );
          })}
      </div>
      {tab === "Все" && items.length > 8 && (
        <button
          className="more"
          aria-expanded={expanded}
          onClick={() => expand(!expanded)}
        >
          {expanded
            ? "Свернуть"
            : "Ещё ингредиенты (" + (items.length - 8) + ")"}
        </button>
      )}
      {tab !== "Все" && !items.some((x) => category(x) === tab) && (
        <p>В этой категории пока нет добавок.</p>
      )}
    </>
  );
}
function App() {
  const [menu, setMenu] = useState(null);
  const [page, go] = useState(0),
    [step, setStep] = useState(2);
  const [config, setConfig] = useState(null),
    [result, setResult] = useState(null);
  const [orders, setOrders] = useState([]),
    [editing, edit] = useState(null),
    [detail, show] = useState(null);
  const [name, setName] = useState(
    () => localStorage.getItem("pizza.name") || "Гость",
  );
  const [profile, setProfile] = useState(name);
  const [error, fail] = useState(""),
    [busy, setBusy] = useState(false);
  const [retry, reload] = useState(0);
  const dialog = useRef(null);
  const layerIds = useLayerIds(config?.ingredient_ids);
  const quote = result?.config === config ? result.quote : null;
  const refresh = async () => setOrders(await request("orders"));
  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      const keys = ["pizzas", "sizes", "bases", "ingredients", "orders"];
      const lists = await Promise.all(
        keys.map((k) => request(k, "GET", undefined, controller.signal)),
      );
      const data = Object.fromEntries(keys.map((k, i) => [k, lists[i]]));
      if (!data.pizzas.length || !data.bases.length || !data.sizes.length)
        throw new Error("Не заполнен каталог пицц, размеров или основ.");
      data.sizes.sort((a, b) => a.diameter - b.diameter);
      setMenu(data);
      setOrders(data.orders);
      edit(null);
      setConfig(initial(data));
      fail("");
    }
    load().catch((e) => {
      if (!controller.signal.aborted) fail(e.message);
    });
    return () => controller.abort();
  }, [retry]);
  useEffect(() => {
    if (!config) return;
    const controller = new AbortController();
    fail("");
    request("quote", "POST", config, controller.signal)
      .then((value) => {
        if (!controller.signal.aborted) setResult({ config, quote: value });
      })
      .catch((e) => {
        if (!controller.signal.aborted) fail(e.message);
      });
    return () => controller.abort();
  }, [config]);
  useEffect(() => {
    if (detail) dialog.current?.showModal();
  }, [detail]);
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [page]);
  async function run(task) {
    if (busy) return;
    setBusy(true);
    fail("");
    try {
      await task();
    } catch (e) {
      fail(e.message);
    } finally {
      setBusy(false);
    }
  }
  function navigate(index) {
    go(index);
    fail("");
    if (index === 0 && !quote) setConfig((c) => ({ ...c }));

    if (index === 2 || index === 3) run(refresh);
  }
  function change(field, value) {
    setConfig((c) => ({ ...c, [field]: value }));
  }
  function toggle(id) {
    setConfig((c) => ({
      ...c,
      ingredient_ids: c.ingredient_ids.includes(id)
        ? c.ingredient_ids.filter((i) => i !== id)
        : [...c.ingredient_ids, id],
    }));
  }
  function reset() {
    setName(localStorage.getItem("pizza.name") || "Гость");
    edit(null);
    setConfig(initial(menu));
    setStep(2);
  }
  function save() {
    if (!name.trim()) {
      setStep(3);
      fail("Укажите имя заказчика.");
      return;
    }
    run(async () => {
      const order = await request(
        editing ? "orders/" + editing.id : "orders",
        editing ? "PUT" : "POST",
        { ...config, customer: name.trim() },
      );
      reset();
      go(order.status === "draft" ? 2 : 3);
      await refresh();
    });
  }
  function openOrder(order) {
    edit(order);
    setName(order.customer);
    setConfig(readConfig(order));
    setStep(2);
    go(0);
    dialog.current.close();
  }
  function updateOrder(order, status) {
    run(async () => {
      const path = "orders/" + order.id;
      if (status === "delete") await request(path, "DELETE");
      else await request(path + "/status", "PUT", { status });
      if (editing?.id === order.id) reset();
      dialog.current.close();
      if (status === "confirmed") go(3);
      await refresh();
    });
  }
  const warning = error && (
    <div className="error" role="alert">
      {error}{" "}
      <button
        onClick={() => {
          if (!menu) reload((n) => n + 1);
          else if (page === 0 && !quote) setConfig((c) => ({ ...c }));
          else fail("");
        }}
      >
        {!menu || (page === 0 && !quote) ? "Повторить" : "Закрыть"}
      </button>
    </div>
  );
  if (!menu || !config) return <main>{warning || "Загружаем меню…"}</main>;
  const find = (key, id) => menu[key].find((x) => x.id === id);
  const ingredients = layerIds
    .map((id) => find("ingredients", id))
    .filter(Boolean)
    .map((item) => ({
      ...item,
      leaving: !config.ingredient_ids.includes(item.id),
    }));
  const pizza = find("pizzas", config.pizza_id);
  const cart = orders.filter((o) => o.status === "draft");
  const rows = page === 2 ? cart : orders.filter((o) => o.status !== "draft");
  return (
    <div className="shell">
      <aside className="sidebar">
        <button className="brand" onClick={() => navigate(0)}>
          {icon("pizza")}
          <span>
            PizzaBuilder<small>{demo ? "Демо · заказы в браузере" : "Собери свою идеальную пиццу"}</small>
          </span>
        </button>
        <nav>
          {pages.map((title, i) => (
            <button
              key={i}
              aria-current={page === i ? "page" : undefined}
              onClick={() => navigate(i)}
            >
              {icon(icons[i])}
              {title}
              {i === 2 && cart.length > 0 && <b>{cart.length}</b>}
            </button>
          ))}
        </nav>
      </aside>
      {page === 0 ? (
        <main className="builder">
          <div className="workspace">
            <div className="steps">
              {steps.map((label, i) => (
                <button
                  key={label}
                  aria-current={step === i ? "step" : undefined}
                  onClick={() => setStep(i)}
                >
                  <span>{i + 1}</span>
                  {label}
                </button>
              ))}
            </div>
            <div className="work">
              <Pizza
                items={ingredients}
                size={find("sizes", config.size_id)}
                base={find("bases", config.base_id)}
                sauce={pizza}
              />
              <section className="controls">
                {step === 0 && (
                  <>
                    <h2>Размер пиццы</h2>
                    <Options
                      list={menu.sizes}
                      active={config.size_id}
                      onSelect={(id) => change("size_id", id)}
                      title={(x) => x.diameter + " см"}
                      subtitle={(x) => rub(x.price + pizza.base_price)}
                    />
                    <h2>Основа</h2>
                    <Options
                      list={menu.bases}
                      active={config.base_id}
                      onSelect={(id) => change("base_id", id)}
                      title={(x) => x.name}
                      subtitle={(x) => "+" + rub(x.price)}
                    />
                  </>
                )}
                {step === 1 && (
                  <>
                    <h2>Выберите соус</h2>
                    <Options
                      list={menu.pizzas}
                      active={config.pizza_id}
                      onSelect={(id) => change("pizza_id", id)}
                      title={(x) => x.name + " · " + rub(x.base_price)}
                      subtitle={(x) => x.description}
                    />
                  </>
                )}
                {step === 2 && (
                  <Ingredients
                    items={menu.ingredients}
                    selected={config.ingredient_ids}
                    toggle={toggle}
                  />
                )}
                {step === 3 && (
                  <>
                    <h2>Проверьте заказ</h2>
                    <p>
                      {pizza.name} · {pizza.description}
                    </p>
                    <label>
                      Ваше имя
                      <input
                        required
                        maxLength={100}
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                      />
                    </label>
                    <button
                      className="secondary"
                      onClick={() => change("ingredient_ids", [])}
                    >
                      Убрать все добавки
                    </button>
                  </>
                )}
                {step < 2 && (
                  <button
                    className="primary next"
                    onClick={() => setStep(step + 1)}
                  >
                    Далее →
                  </button>
                )}
              </section>
            </div>
          </div>
          <section className="summary">
            <h2>{editing ? "Заказ № " + editing.id : "Ваша пицца"}</h2>
            <Summary
              quote={quote ?? result?.quote}
              layers={ingredients}
              pending={!quote && !error}
              failed={!quote && Boolean(error)}
              remove={toggle}
            />
            <button
              disabled={busy || !quote}
              className="primary save"
              onClick={save}
            >
              {icon("shopping-cart")}
              {editing ? "Сохранить изменения" : "Добавить в корзину"}
            </button>
            {editing && (
              <button className="secondary" onClick={reset}>
                Отменить изменения
              </button>
            )}
          </section>
        </main>
      ) : (
        <main className="panel">
          <h1>{pages[page]}</h1>
          {page === 1 && (
            <div className="recipes">
              {menu.pizzas.map((x) => (
                <article key={x.id}>
                  <Pizza small items={[]} sauce={x} />
                  <h2>{x.name}</h2>
                  <p>{x.description}</p>
                  <button
                    className="primary"
                    onClick={() => {
                      reset();
                      setConfig({
                        ...initial(menu),
                        pizza_id: x.id,
                        ingredient_ids: [],
                      });
                      go(0);
                      setStep(0);
                    }}
                  >
                    Выбрать · от{" "}
                    {rub(
                      x.base_price +
                        Math.min(...menu.sizes.map((s) => s.price)) +
                        Math.min(...menu.bases.map((b) => b.price)),
                    )}
                  </button>
                </article>
              ))}
            </div>
          )}
          {(page === 2 || page === 3) && (
            <>
              <button className="secondary" onClick={() => run(refresh)}>
                Обновить
              </button>
              {!rows.length && (
                <p>
                  {page === 2
                    ? "В корзине пока нет пиццы."
                    : "Оформленных заказов пока нет."}
                </p>
              )}
              {rows.map((o) => (
                <article key={o.id} className="order">
                  <span>
                    <b>
                      № {o.id} · {find("pizzas", o.pizza_id)?.name},{" "}
                      {find("sizes", o.size_id)?.diameter} см
                    </b>
                    <small>
                      {o.customer} ·{" "}
                      {new Date(o.created_at).toLocaleString("ru-RU")}
                    </small>
                  </span>
                  <span>{states[o.status]}</span>
                  <strong>{rub(o.total)}</strong>
                  <button
                    className="secondary"
                    onClick={() =>
                      run(async () => show(await request("orders/" + o.id)))
                    }
                  >
                    Состав и действия
                  </button>
                  {page === 2 && (
                    <button
                      disabled={busy}
                      className="primary"
                      onClick={() => updateOrder(o, "confirmed")}
                    >
                      Оформить
                    </button>
                  )}
                </article>
              ))}
              {page === 2 && cart.length > 0 && (
                <div className="total">
                  В корзине{" "}
                  <strong>
                    {rub(cart.reduce((sum, row) => sum + row.total, 0))}
                  </strong>
                </div>
              )}
              <button className="secondary" onClick={() => navigate(0)}>
                К конструктору
              </button>
            </>
          )}
          {page === 4 && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!profile.trim()) return fail("Укажите имя.");
                localStorage.setItem("pizza.name", profile.trim());
                if (!editing) setName(profile.trim());
                navigate(0);
              }}
            >
              <label>
                Имя для новых заказов
                <input
                  maxLength={100}
                  required
                  value={profile}
                  onChange={(e) => setProfile(e.target.value)}
                />
              </label>
              <button className="primary">Сохранить</button>
            </form>
          )}
        </main>
      )}
      {!detail && warning}
      <dialog ref={dialog} onClose={() => show(null)}>
        {detail && (
          <>
            <button
              className="close"
              aria-label="Закрыть"
              onClick={() => dialog.current.close()}
            >
              ×
            </button>
            <h2>Заказ № {detail.id}</h2>
            <p>
              {detail.customer} · {states[detail.status]}
            </p>
            <p>
              {new Date(detail.created_at).toLocaleString("ru-RU")} ·{" "}
              {detail.pizza.name}
            </p>
            <Summary quote={detail} />
            {detail.status !== "cancelled" && (
              <>
                <button className="primary" onClick={() => openOrder(detail)}>
                  Изменить состав
                </button>
                <button
                  disabled={busy}
                  className="secondary"
                  onClick={() => updateOrder(detail, "cancelled")}
                >
                  Отменить заказ
                </button>
              </>
            )}
            <button
              className="remove"
              disabled={busy}
              onClick={() => {
                if (
                  window.confirm(
                    "Удалить заказ без возможности восстановления?",
                  )
                )
                  updateOrder(detail, "delete");
              }}
            >
              Удалить
            </button>
            {warning}
          </>
        )}
      </dialog>
    </div>
  );
}
createRoot(document.getElementById("root")).render(<App />);
