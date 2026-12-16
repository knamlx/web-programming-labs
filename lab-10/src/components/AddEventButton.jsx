import { Icon } from "./Sidebar";
import { useEffect, useRef, useState } from "react";
import { categories } from "../data.js";
import DateField from "./DateField.jsx";

export default function AddEventButton({ onAdd }) {
  const dialog = useRef(null);
  const [date, setDate] = useState("");
  const [error, setError] = useState(null);

  useEffect(() => {
    const element = dialog.current;
    const close = (event) => {
      if (event.target === element) element.close();
    };
    element.addEventListener("click", close);
    return () => element.removeEventListener("click", close);
  }, []);

  function submit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = Object.fromEntries(
      [...new FormData(form)].map(([key, value]) => [
        key,
        String(value).trim(),
      ]),
    );
    const fail = (field, message) => {
      setError({ field, message });
      if (field === "date") form.querySelector(".date-trigger").focus();
      else form.elements[field]?.focus();
    };
    for (const [field, label, max] of [
      ["title", "название", 120],
      ["city", "город", 80],
      ["place", "место проведения", 120],
      ["organizer", "организатора", 100],
    ]) {
      if (!data[field] || data[field].length > max)
        return fail(field, `Укажите ${label} (до ${max} символов).`);
    }
    if (!categories.slice(1).includes(data.category))
      return fail("category", "Выберите категорию из списка.");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(data.date))
      return fail("date", "Выберите дату мероприятия.");
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(data.time))
      return fail("time", "Укажите время в формате ЧЧ:ММ, например 17:30.");
    const price = Number(data.price);
    if (
      !data.price ||
      !Number.isFinite(price) ||
      price < 0 ||
      price > 1000000 ||
      !/^\d+(\.\d{1,2})?$/.test(data.price)
    ) {
      return fail(
        "price",
        "Укажите стоимость от 0 до 1 000 000 ₽, не более двух знаков после точки.",
      );
    }
    onAdd({ ...data, price, id: crypto.randomUUID(), mine: true });
    form.reset();
    setDate("");
    dialog.current.close();
    setError(null);
  }
  const invalid = (field) => error?.field === field || undefined;

  return (
    <>
      <button
        className="primary"
        onClick={() => {
          setError(null);
          dialog.current.showModal();
        }}
      >
        <Icon name="plus" /> Добавить событие
      </button>
      <dialog ref={dialog} aria-labelledby="dialog-title">
        <form
          onSubmit={submit}
          noValidate
          onChange={(event) => {
            if (error?.field === event.target.name) setError(null);
          }}
        >
          <div className="dialog-head">
            <h2 id="dialog-title">Новое мероприятие</h2>
            <button
              type="button"
              aria-label="Закрыть"
              onClick={() => dialog.current.close()}
            >
              ×
            </button>
          </div>
          <label>
            Название
            <input
              name="title"
              required
              maxLength="120"
              autoFocus
              aria-invalid={invalid("title")}
            />
          </label>
          <div className="form-grid">
            <label>
              Категория
              <select name="category" aria-invalid={invalid("category")}>
                {categories.slice(1).map((category) => (
                  <option key={category}>{category}</option>
                ))}
              </select>
            </label>
            <label>
              Город
              <input
                name="city"
                required
                maxLength="80"
                aria-invalid={invalid("city")}
              />
            </label>
            <DateField
              value={date}
              onChange={(value) => {
                setDate(value);
                if (error?.field === "date") setError(null);
              }}
              invalid={invalid("date")}
            />
            <label>
              Время
              <input
                name="time"
                type="text"
                inputMode="numeric"
                placeholder="ЧЧ:ММ"
                maxLength="5"
                required
                aria-invalid={invalid("time")}
              />
            </label>
          </div>
          <label>
            Место проведения
            <input
              name="place"
              required
              maxLength="120"
              aria-invalid={invalid("place")}
            />
          </label>
          <label>
            Организатор
            <input
              name="organizer"
              required
              maxLength="100"
              aria-invalid={invalid("organizer")}
            />
          </label>
          <label>
            Стоимость билета, ₽
            <input
              name="price"
              type="number"
              min="0"
              max="1000000"
              step="0.01"
              defaultValue="0"
              required
              aria-invalid={invalid("price")}
            />
          </label>
          <p role="alert" className="error">
            {error?.message}
          </p>
          <button className="primary">Сохранить мероприятие</button>
        </form>
      </dialog>
    </>
  );
}
