import { useState, useEffect, useRef } from "react";
import Sidebar, { Icon, Profile } from "./components/Sidebar";
import SearchBar from "./components/SearchBar";
import CategoryTabs from "./components/CategoryTabs";
import Calendar from "./components/Calendar";
import EventCard, { formatDay } from "./components/EventCard";
import AddEventButton from "./components/AddEventButton";
import { initialEvents, categories, money } from "./data";
function read(key, fallback) {
  try {
    let data = JSON.parse(localStorage.getItem("eventhub." + key));
    if (Array.isArray(data)) return data;
  } catch {}
  return fallback;
}
function useList(key, fallback) {
  const [list, set] = useState(() => read(key, fallback));
  useEffect(() => {
    try {
      localStorage.setItem("eventhub." + key, JSON.stringify(list));
    } catch {
      console.warn("Хранилище недоступно");
    }
  }, [list]);
  return [list, set];
}
export default function App() {
  const [mine, setMine] = useList(
    "mine.v2",
    read("events.v1", []).filter((x) => x?.mine),
  );
  const events = [...mine, ...initialEvents];
  const [favorites, setFavorites] = useList("favorites", [
    "demo0",
    "demo2",
    "demo6",
  ]);
  const [tickets, setTickets] = useList("tickets", []);
  const [section, page] = useState("Главная"),
    [query, search] = useState(""),
    [city, setCity] = useState("Москва"),
    [category, choose] = useState(categories[0]),
    [date, setDate] = useState(""),
    [sort, order] = useState(""),
    [detail, show] = useState(null);
  const modal = useRef();
  const calendarPanel = useRef(null);
  const results = useRef(null);
  function selectDay(value) {
    setDate(value === date ? "" : value);
    if (window.matchMedia("(max-width: 720px)").matches) {
      requestAnimationFrame(() => results.current?.scrollIntoView({ block: "start" }));
    }
  }
  function navigate(name) {
    page(name);
    search("");
    choose(categories[0]);
    setDate("");
    order("");
    setCity(name === "Главная" ? "Москва" : "");
    if (name === "Календарь")
      requestAnimationFrame(() => calendarPanel.current?.scrollIntoView({ block: "center" }));
  }
  const scoped = events.filter(
    (x) =>
      (section !== "Избранное" || favorites.includes(x.id)) &&
      (section !== "Мои билеты" || tickets.includes(x.id)) &&
      (section !== "Мои события" || x.mine) &&
      (!city || city === x.city) &&
      [x.title, x.organizer, x.place]
        .join(" ")
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
  );
  const matches = scoped.filter(
    (x) => category === categories[0] || category === x.category,
  );
  const chronological = (a, b) =>
    (a.date + a.time).localeCompare(b.date + b.time);
  const filtered = matches
    .filter((x) => !date || date === x.date)
    .sort(
      sort === "price"
        ? (a, b) => a.price - b.price
        : sort === "late"
          ? (a, b) => chronological(b, a)
          : chronological,
    );
  const home =
    section === "Главная" &&
    !date &&
    !query &&
    !sort &&
    category === categories[0] &&
    city === "Москва";
  function toggle(list, set, id) {
    set(list.includes(id) ? list.filter((v) => v !== id) : [...list, id]);
  }
  function card(x, mini = false) {
    return (
      <EventCard
        key={x.id}
        event={x}
        mini={mini}
        open={() => {
          show(x);
          modal.current.showModal();
        }}
        favorite={favorites.includes(x.id)}
        onFavorite={() => toggle(favorites, setFavorites, x.id)}
      />
    );
  }
  function group(title, items) {
    return (
      <section className="group">
        <h2>
          {title}
          {home && (
            <button onClick={() => navigate("События")}>Все события ›</button>
          )}
        </h2>
        <div className="events">{items.map((x) => card(x))}</div>
        {!items.length && (
          <p>
            Событий пока нет.{" "}
            <button onClick={() => navigate("События")}>
              Показать все события
            </button>
          </p>
        )}
      </section>
    );
  }
  const pinned = home
    ? [...mine.filter((x) => x.city === city), ...initialEvents].slice(0, 4)
    : filtered;
  return (
    <div className="app">
      <Sidebar active={section} onChange={navigate} />
      <main>
        <header>
          <SearchBar
            query={query}
            city={city}
            cities={[...new Set(events.map((x) => x.city))]}
            onQuery={search}
            onCity={setCity}
          />
          <AddEventButton
            onAdd={(x) => {
              setMine([x, ...mine]);
              navigate("Мои события");
            }}
          />
          <button
            className="bell"
            aria-label="Уведомления"
            onClick={() => navigate("Уведомления")}
          >
            <Icon name="bell" />
            <sup>{Math.min(3, events.length)}</sup>
          </button>
          <button className="profile" onClick={() => navigate("Мои события")}>
            <Profile />
            <Icon name="chevron-down" />
          </button>
        </header>
        <div className="content">
          <div className="feed" ref={results}>
            <div className="filters">
              <CategoryTabs
                active={category}
                events={date ? scoped.filter(x => x.date === date) : scoped}
                onChange={choose}
              />
              <select
                aria-label="Сортировка"
                value={sort}
                onChange={(e) => order(e.target.value)}
              >
                <option value="">По дате (сначала ближайшие)</option>
                <option value="late">Сначала поздние</option>
                <option value="price">Сначала дешевле</option>
              </select>
            </div>
            {section === "Организаторы" && (
              <section>
                {[...new Set(events.map((x) => x.organizer))].map((o) => (
                  <button key={o} onClick={() => search(o)}>
                    {o}
                  </button>
                ))}
              </section>
            )}
            {section === "Настройки" && (
              <section>
                <button onClick={() => setCity("")}>
                  Показывать все города
                </button>
                <button onClick={() => navigate("Главная")}>
                  Восстановить начальные фильтры
                </button>
              </section>
            )}
            {group(
              date ? (
                <button onClick={() => setDate("")}>{formatDay(date)} ×</button>
              ) : home ? (
                "Популярные события"
              ) : section === "Главная" ? (
                "Результаты поиска"
              ) : (
                section
              ),
              section === "Уведомления" ? filtered.slice(0, 3) : pinned,
            )}
            {home &&
              group(
                "События рядом с вами",
                initialEvents.filter((x) => x.km),
              )}
          </div>
          <aside className="rail">
            <section ref={calendarPanel}>
              <h2>Календарь событий</h2>
              <Calendar
                key={section === "Мои события" ? mine[0]?.id : "main"}
                initialMonth={
                  section === "Мои события" ? mine[0]?.date : undefined
                }
                selected={date}
                onSelect={selectDay}
                events={matches}
              />
            </section>
            <section>
              <h2>
                Ближайшие события
                <button onClick={() => navigate("События")}>Все ›</button>
              </h2>
              {(home ? pinned : filtered).slice(0, 3).map((x) => card(x, true))}
            </section>
          </aside>
        </div>
      </main>
      <dialog ref={modal}>
        {detail && (
          <>
            <div className="dialog-head">
              <h2>{detail.title}</h2>
              <button
                aria-label="Закрыть"
                onClick={() => modal.current.close()}
              >
                ×
              </button>
            </div>
            <p>
              {detail.date} · {detail.time}
            </p>
            <p>
              {detail.city}, {detail.place}
            </p>
            <p>Организатор — {detail.organizer}</p>
            <p>{money(detail.price)}</p>
            <button
              className="primary"
              onClick={() => toggle(tickets, setTickets, detail.id)}
            >
              {tickets.includes(detail.id)
                ? "Убрать из моих билетов"
                : "Добавить в мои билеты"}
            </button>
          </>
        )}
      </dialog>
    </div>
  );
}
