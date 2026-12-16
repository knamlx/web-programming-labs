import { Icon } from "./Sidebar";
import { colors, kind, categories } from "../data";
import { useEffect, useRef, useState } from "react";
import { monthGrid, shiftDay } from "../calendar.js";

export default function Calendar({
  initialMonth,
  selected,
  onSelect,
  events = [],
  picker = false,
  onClose,
}) {
  const now = new Date();
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  const [month, setMonth] = useState(() => {
    const date = new Date(
      (selected || initialMonth || (picker ? today : "2026-10-16")) +
        "T00:00:00Z",
    );
    return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), 1));
  });
  const calendar = useRef(null);
  const pendingFocus = useRef(null);
  const year = month.getUTCFullYear();
  const monthIndex = month.getUTCMonth();
  const days = monthGrid(year, monthIndex);
  if (!days[35].current) days.splice(35);
  const label = new Intl.DateTimeFormat("ru-RU", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  })
    .format(month)
    .replace(" г.", "");

  useEffect(() => {
    if (!pendingFocus.current) return;
    calendar.current
      ?.querySelector(`[data-date="${pendingFocus.current}"]`)
      ?.focus();
    pendingFocus.current = null;
  }, [month]);

  function moveMonth(delta) {
    setMonth(new Date(Date.UTC(year, monthIndex + delta, 1)));
  }

  function choose(iso) {
    const date = new Date(iso + "T00:00:00Z");
    if (date.getUTCMonth() !== monthIndex || date.getUTCFullYear() !== year) {
      setMonth(
        new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), 1)),
      );
    }
    onSelect(iso);
  }

  function key(event, iso) {
    const offsets = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };
    if (offsets[event.key] === undefined) return;
    event.preventDefault();
    const next = shiftDay(iso, offsets[event.key]);
    const date = new Date(next + "T00:00:00Z");
    pendingFocus.current = next;
    setMonth(new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), 1)));
  }

  return (
    <section
      className="calendar"
      ref={calendar}
      aria-label={picker ? "Выбор даты мероприятия" : "Календарь мероприятий"}
    >
      <div className="calendar-head">
        <button
          type="button"
          aria-label="Предыдущий месяц"
          onClick={() => moveMonth(-1)}
        >
          <Icon name="chevron-left" />
        </button>
        <h2 aria-live="polite">{label}</h2>
        <button
          type="button"
          aria-label="Следующий месяц"
          onClick={() => moveMonth(1)}
        >
          <Icon name="chevron-right" />
        </button>
      </div>
      <div className="calendar-week" aria-hidden="true">
        {["пн", "вт", "ср", "чт", "пт", "сб", "вс"].map((day) => (
          <span key={day}>{day}</span>
        ))}
      </div>
      <div className="days">
        {days.map((day) => {
          const entries = events.filter((event) => event.date === day.iso);
          const count = entries.length;
          const classes = [
            !day.current && "outside",
            day.iso === (picker ? today : "2026-10-16") && !selected && "today",
            day.iso === selected && "selected",
          ]
            .filter(Boolean)
            .join(" ");
          return (
            <button
              type="button"
              key={day.iso}
              className={classes}
              data-date={day.iso}
              aria-label={`${day.iso}${count ? `, событий: ${count}` : ""}`}
              aria-pressed={day.iso === selected}
              onClick={() => choose(day.iso)}
              onKeyDown={(event) => key(event, day.iso)}
            >
              {day.day}
              {count > 0 && (
                <i style={{ background: colors[kind(entries[0])] }} />
              )}
            </button>
          );
        })}
      </div>
      {(picker || selected) && (
        <div className="calendar-footer">
          <button type="button" onClick={() => choose(today)}>
            Сегодня
          </button>
          {picker ? (
            <button type="button" onClick={onClose}>
              Закрыть
            </button>
          ) : (
            <button
              type="button"
              disabled={!selected}
              onClick={() => onSelect("")}
            >
              Все даты
            </button>
          )}
        </div>
      )}
      {!picker && (
        <div className="legend">
          {[1, 2, 3, 4, 5, 0].map((k) => (
            <span key={k}>
              <i style={{ background: colors[k] }} />
              {k ? categories[k] : "Другие"}
            </span>
          ))}
        </div>
      )}
    </section>
  );
}


