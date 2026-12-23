import React, { useState, useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import {
  Footprints,
  Home,
  Dumbbell,
  ChartNoAxesColumn,
  Heart,
  UserRound,
  Cloud,
  CloudOff,
  RefreshCw,
  Plus,
  ChevronRight,
  Target,
  Play,
  Pause,
  Flame,
  Clock3,
  MapPin,
  Download,
  X,
  ArrowRight,
  ArrowLeft,
  Search,
  Trash2,
  CalendarDays,
  Star,
} from "lucide-react";
import { useJournal, add, signIn, signOut, sync } from "./journal";

const localOnly = location.hostname.endsWith(".github.io");
const workouts = [
  {
    title: "Силовая тренировка",
    group: "Силовые",
    level: "Средний",
    minutes: 30,
    items: [
      "Отжимания",
      "Приседания",
      "Планка",
      "Обратные выпады",
      "Ягодичный мост",
    ],
  },
  {
    title: "Кардио на улице",
    group: "Кардио",
    level: "Лёгкий",
    minutes: 20,
    items: ["Быстрый шаг", "Лёгкий бег", "Бег с ускорением", "Спокойный шаг"],
  },
  {
    title: "Мягкая растяжка",
    group: "Растяжка",
    level: "Лёгкий",
    minutes: 15,
    items: [
      "Боковые наклоны",
      "Круги плечами",
      "Повороты корпуса",
      "Наклон сидя",
      "Вытяжение рук",
    ],
  },
  {
    title: "С гантелями",
    group: "Силовые",
    level: "Средний",
    minutes: 20,
    items: ["Сгибание рук", "Жим вверх", "Тяга в наклоне", "Разведение рук"],
  },
];
const tabs = [
  ["Сегодня", Home],
  ["Тренировки", Dumbbell],
  ["Статистика", ChartNoAxesColumn],
  ["Избранное", Heart],
];
const num = (n) => new Intl.NumberFormat("ru-RU").format(n);
function day(n = 0) {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-");
}
const format = (date, props = { day: "numeric", month: "long" }) =>
  new Date(date + "T12:00:00").toLocaleDateString("ru-RU", props);
const total = (entries) =>
  entries.reduce(
    (s, e) => ({
      steps: s.steps + e.steps,
      kcal: s.kcal + e.kcal,
      minutes: s.minutes + e.minutes,
      workouts: s.workouts + (e.workout ? 1 : 0),
    }),
    { steps: 0, kcal: 0, minutes: 0, workouts: 0 },
  );
const timerText = (t) =>
  String(Math.floor(t / 60)).padStart(2, "0") +
  ":" +
  String(t % 60).padStart(2, "0");
const unit = (n, one, two, many) =>
  n % 100 >= 11 && n % 100 <= 14
    ? many
    : n % 10 === 1
      ? one
      : n % 10 >= 2 && n % 10 <= 4
        ? two
        : many;

let promptInstall = null;
window.addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  promptInstall = e;
});
function useWorker() {
  const [waiting, set] = useState(null);
  useEffect(() => {
    if (!navigator.serviceWorker) return;
    let updating = false;
    navigator.serviceWorker.addEventListener("controllerchange", () => {
      if (updating) location.reload();
    });
    navigator.serviceWorker
      .register("./service-worker.js", { scope: "./", updateViaCache: "none" })
      .then((reg) => {
        function offer() {
          if (reg.waiting && navigator.serviceWorker.controller)
            set(() => () => {
              updating = true;
              reg.waiting.postMessage("activate");
            });
        }
        offer();
        reg.addEventListener("updatefound", () =>
          reg.installing?.addEventListener("statechange", offer),
        );
        window.addEventListener("online", () => reg.update().catch(() => {}));
        window.addEventListener("focus", () => reg.update().catch(() => {}));
      })
      .catch(() => {});
  }, []);
  return waiting;
}

function Ring({ value, goal, label }) {
  const progress = Math.min(100, (value / goal) * 100);
  return (
    <div className="ring">
      <svg viewBox="0 0 200 200" aria-hidden="true">
        <defs>
          <linearGradient id="paint" x1="0" y1="1" x2="1" y2="1">
            <stop stopColor="#5142df" />
            <stop offset=".48" stopColor="#0fa6ea" />
            <stop offset="1" stopColor="#10c997" />
          </linearGradient>
        </defs>
        <circle
          cx="100"
          cy="100"
          r="86"
          stroke="#e5e8fa"
          strokeWidth="14"
          fill="none"
        />
        <circle
          cx="100"
          cy="100"
          r="86"
          stroke="url(#paint)"
          strokeWidth="14"
          fill="none"
          pathLength="100"
          strokeDasharray={progress + " 100"}
          strokeLinecap="round"
          transform="rotate(-90 100 100)"
        />
      </svg>
      <div>
        <Footprints size={24} />
        <strong>{num(value)}</strong>
        <span>{label || "из " + num(goal) + " шагов"}</span>
      </div>
    </div>
  );
}
function Metrics({ s, stats = false }) {
  const items = [
    [MapPin, (s.steps * 0.00072).toFixed(1).replace(".", ","), "км"],
    [Flame, num(s.kcal), "ккал"],
    [Clock3, num(s.minutes), "мин"],
  ];
  if (stats) items.push([Dumbbell, s.workouts, "трен."]);
  return (
    <div className="metrics">
      {items.map(([Icon, v, k]) => (
        <div key={k}>
          <Icon size={20} />
          <span>
            <b>{v}</b> {k}
          </span>
        </div>
      ))}
    </div>
  );
}
function Chart({ entries, len = 7 }) {
  const [selected, pick] = useState(0);
  const list = Array.from({ length: len }, (_, i) => day(i - len + 1));
  const values = list.map(
    (d) => total(entries.filter((e) => e.day === d)).steps,
  );
  const max = Math.max(...values, 1);
  const index = len - 1 + Math.max(1 - len, selected);
  return (
    <div className="chart">
      <div className="line">
        <b>{format(list[index])}</b>
        <span>{num(values[index])} шагов</span>
      </div>
      <div className="bars" data-len={len}>
        {list.map((d, i) => (
          <button
            key={d}
            className={i === index ? "chosen" : ""}
            aria-label={format(d) + ", " + values[i] + " шагов"}
            onClick={() => pick(i - len + 1)}
          >
            <div>
              <i style={{ height: (values[i] / max) * 100 + "%" }} />
            </div>
            <span>
              {len === 7
                ? format(d, { weekday: "short" })
                : i % 5 === 0 || i === len - 1
                  ? +d.slice(-2)
                  : " "}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
function Favorite({ index }) {
  const { favs } = useJournal();
  return (
    <button
      className={"heart " + (favs[index] ? "liked" : "")}
      aria-label={
        (favs[index] ? "Убрать из избранного — " : "В избранное — ") +
        workouts[index].title
      }
      aria-pressed={!!favs[index]}
      onClick={() => add({ type: "fav", index, value: !favs[index] })}
    >
      <Heart size={19} fill={favs[index] ? "currentColor" : "none"} />
    </button>
  );
}
function Photo({ index }) {
  return (
    <div className={"photo p" + index} aria-hidden="true">
      <div />
    </div>
  );
}
function Catalog({ go, open, mode }) {
  const { favs } = useJournal();
  const [q, search] = useState(""),
    [group, filter] = useState("Все");
  const mini = mode === 0;
  const list = workouts
    .map((w, i) => ({ ...w, i }))
    .filter(
      (w) =>
        (mode !== 3 || favs[w.i]) &&
        (group === "Все" || w.group === group) &&
        w.title.toLowerCase().includes(q.toLowerCase().trim()),
    );
  return (
    <section className="catalog">
      {mini ? (
        <header>
          <h2>Тренировки</h2>
          <button className="link" onClick={() => go(1)}>
            Все тренировки <ArrowRight size={17} />
          </button>
        </header>
      ) : (
        <>
          <label className="search">
            <Search />
            <input
              placeholder="Поиск тренировок"
              type="search"
              value={q}
              onChange={(e) => search(e.target.value)}
            />
          </label>
          <div className="filters">
            {["Все", "Силовые", "Кардио", "Растяжка"].map((v) => (
              <button
                key={v}
                aria-pressed={group === v}
                onClick={() => filter(v)}
              >
                {v}
              </button>
            ))}
          </div>
        </>
      )}
      <div className="cards">
        {list.map((w) => (
          <article key={w.i} className="work">
            <button
              className="show"
              onClick={() => open({ kind: "work", index: w.i })}
            >
              <Photo index={w.i} />
              <div>
                <strong>{w.title}</strong>
                <span>
                  {w.minutes} мин · {w.level}
                </span>
              </div>
            </button>
            <Favorite index={w.i} />
          </article>
        ))}
      </div>
      {!list.length && (
        <p>
          {mode === 3 && !favs.some(Boolean)
            ? "Нажмите на сердечко у тренировки, чтобы сохранить её здесь."
            : "Тренировок с такими параметрами нет."}
        </p>
      )}
    </section>
  );
}
function History({ entries, open }) {
  return (
    <section className="history">
      <header>
        <h2>Дневник</h2>
        <button className="link" onClick={() => open({ kind: "entry" })}>
          <Plus size={18} />
          Запись
        </button>
      </header>
      {!entries.length && (
        <p>Здесь появятся ваши шаги и тренировки за выбранный период.</p>
      )}
      {entries.map((e) => (
        <div className="record" key={e.id}>
          <div>
            <b>{e.name}</b>
            <small>{format(e.day)}</small>
          </div>
          <span>
            {[
              e.steps && num(e.steps) + " шаг.",
              e.minutes && e.minutes + " мин",
              e.kcal && e.kcal + " ккал",
            ]
              .filter(Boolean)
              .join(" · ")}
          </span>
          <button
            aria-label={"Удалить " + e.name}
            onClick={() => open({ kind: "delete", entry: e })}
          >
            <Trash2 size={18} />
          </button>
        </div>
      ))}
    </section>
  );
}
function Stats({ open }) {
  const [len, change] = useState(7);
  const { entries } = useJournal();
  const filtered = entries.filter(
    (e) => e.day >= day(1 - len) && e.day <= day(),
  );
  const s = total(filtered);
  return (
    <>
      <div className="filters">
        {[
          [1, "День"],
          [7, "Неделя"],
          [30, "30 дней"],
        ].map(([v, l]) => (
          <button key={v} aria-pressed={len === v} onClick={() => change(v)}>
            {l}
          </button>
        ))}
      </div>
      <section className="panel stats">
        <h2>
          {num(s.steps)} {unit(s.steps, "шаг", "шага", "шагов")}
        </h2>
        <Metrics s={s} stats />
        {len > 1 && <Chart entries={filtered} len={len} key={len} />}
      </section>
      <History entries={filtered} open={open} />
    </>
  );
}
function Workout({ index, close, open }) {
  const w = workouts[index];
  const [pos, setPos] = useState(0),
    [left, setLeft] = useState(60),
    [end, run] = useState(null);
  const count = w.minutes;
  useEffect(() => {
    if (!end) return;
    const tick = () => {
      const remaining = Math.max(0, Math.ceil((end - Date.now()) / 1000));
      setLeft(remaining);
      if (!remaining) run(null);
    };
    const timer = setInterval(tick, 250);
    return () => clearInterval(timer);
  }, [end]);
  function move(dir) {
    run(null);
    setLeft(60);
    setPos(pos + dir);
  }
  function finish() {
    open({
      kind: "entry",
      title: w.title,
      minutes: Math.max(1, Math.ceil((pos * 60 + 60 - left) / 60)),
      workout: true,
    });
  }
  return (
    <>
      <div className="detail">
        <Photo index={index} />
        <Favorite index={index} />
      </div>
      <progress max={count * 60} value={(pos + 1) * 60 - left} />
      <p>
        Интервал {pos + 1} из {count} · {w.level}
      </p>
      <h2>{w.items[pos % w.items.length]}</h2>
      <div className="timer">
        <button
          disabled={!pos}
          aria-label="Предыдущее упражнение"
          onClick={() => move(-1)}
        >
          <ArrowLeft />
        </button>
        <strong>{timerText(left)}</strong>
        <button
          aria-label="Следующее упражнение"
          onClick={() => (pos === count - 1 ? finish() : move(1))}
        >
          <ArrowRight />
        </button>
      </div>
      <button
        className="primary"
        onClick={() => {
          if (!left) {
            if (pos === count - 1) finish();
            else move(1);
          } else run(end ? null : Date.now() + left * 1000);
        }}
      >
        {end ? <Pause /> : <Play />}
        {end
          ? "Пауза"
          : !left
            ? "Дальше"
            : left === 60
              ? "Начать"
              : "Продолжить"}
      </button>
      <button className="link finish" onClick={finish}>
        Завершить и записать
      </button>
    </>
  );
}
function Account({ close }) {
  const { account, expired, pending, offline, busy } = useJournal();
  const [register, set] = useState(false),
    [error, fail] = useState(""),
    [sending, wait] = useState(false);
  if (localOnly)
    return (
      <>
        <p>
          На GitHub Pages дневник хранится только в этом браузере. Записи не
          переносятся на сервер.
        </p>
        <p>
          Для общего дневника откройте версию с синхронизацией на обоих
          устройствах и войдите в один аккаунт.
        </p>
        <a href="https://185.174.138.60/ritm/">Открыть Ритм на сервере</a>
      </>
    );
  async function act(fn) {
    wait(true);
    fail("");
    try {
      await fn();
      close();
    } catch (err) {
      fail(err.message);
    } finally {
      wait(false);
    }
  }
  return (
    <>
      {account && !expired ? (
        <>
          <b>{account.login}</b>
          <p>
            {offline
              ? "Нет связи с сервером. Записи остаются на этом устройстве."
              : pending
                ? "Записей в очереди: " + pending
                : "Дневник синхронизирован. Для доступа на другом устройстве войдите там под тем же логином."}
          </p>
          <button className="primary" disabled={busy} onClick={sync}>
            <RefreshCw />
            Обновить данные
          </button>
          <button
            className="link finish"
            disabled={sending || busy || !!pending}
            onClick={() => act(signOut)}
          >
            Выйти из аккаунта
          </button>
        </>
      ) : (
        <>
          <p>
            {expired
              ? "Войдите ещё раз, чтобы отправить записи."
              : "Войдите на телефоне и компьютере с одним логином. Записи с этого устройства добавятся в ваш дневник."}
          </p>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const obj = Object.fromEntries(new FormData(e.target));
              act(() => signIn(register ? "register" : "login", obj));
            }}
          >
            <label>
              Логин
              <input
                name="login"
                autoComplete="username"
                defaultValue={account?.login}
                readOnly={expired}
                placeholder="От 3 символов"
                required
                minLength="3"
                maxLength="36"
              />
            </label>
            <label>
              Пароль
              <input
                type="password"
                name="password"
                autoComplete={register ? "new-password" : "current-password"}
                placeholder="От 8 символов"
                minLength="8"
                maxLength="128"
                required
              />
            </label>
            <button className="primary" disabled={sending}>
              {register ? "Создать аккаунт" : "Войти"}
            </button>
          </form>
          {!expired && (
            <button
              className="link finish"
              onClick={() => {
                fail("");
                set(!register);
              }}
            >
              {register ? "Уже есть аккаунт" : "Регистрация"}
            </button>
          )}
        </>
      )}
      {error && <p role="alert">{error}</p>}
    </>
  );
}
function Dialog({ modal, open, close }) {
  const ref = useRef(null),
    { goal } = useJournal();
  const { kind, index, entry } = modal;
  const [error, fail] = useState("");
  useEffect(() => {
    const el = ref.current;
    el.showModal();
    return () => el.close();
  }, []);
  const title = {
    goal: "Цель по шагам",
    entry: "Добавить активность",
    account: "Синхронизация",
    install: "Установить Ритм",
    delete: "Удалить запись?",
    work: workouts[index]?.title,
  }[kind];
  function submit(e) {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.target));
    try {
      if (kind === "entry") {
        const steps = +data.steps,
          kcal = +data.kcal,
          minutes = +data.minutes;
        if (!steps && !minutes && !kcal)
          throw Error("Укажите шаги, время или калории.");
        add({
          type: "entry",
          day: data.day,
          steps,
          kcal,
          minutes,
          name: data.name.trim() || "Прогулка",
          workout: !!modal.workout || (!steps && minutes > 0),
        });
      } else if (kind === "goal") add({ type: "goal", goal: +data.goal });
      else if (kind === "delete") add({ type: "delete", target: entry.id });
      close();
    } catch (err) {
      fail(err.message);
    }
  }
  return (
    <dialog ref={ref} aria-labelledby="modal-title" onCancel={close}>
      <header>
        <h2 id="modal-title">{title}</h2>
        <button aria-label="Закрыть" onClick={close}>
          <X />
        </button>
      </header>
      {kind === "account" ? (
        <Account close={close} />
      ) : kind === "work" ? (
        <Workout {...{ index, close, open }} />
      ) : kind === "install" ? (
        <>
          <p>
            В Chrome на Android откройте меню ⋮ и выберите «Добавить на главный
            экран» → «Установить». Откройте Ритм с появившегося значка.
          </p>
          <p>
            На компьютере выберите установку приложения в адресной строке Chrome
            или Edge.
          </p>
          <p>
            {navigator.serviceWorker?.controller
              ? "Ресурсы сохранены. Можно работать без сети."
              : "Дождитесь первой загрузки при подключённом интернете."}
          </p>
        </>
      ) : (
        <form onSubmit={submit}>
          {kind === "entry" ? (
            <>
              <label>
                Название
                <input
                  name="name"
                  defaultValue={modal.title || "Прогулка"}
                  maxLength="80"
                  required
                />
              </label>
              <label>
                Дата
                <input
                  type="date"
                  name="day"
                  required
                  max={day()}
                  defaultValue={day()}
                />
              </label>
              <label>
                Шаги за эту активность
                <input
                  name="steps"
                  type="number"
                  min="0"
                  max="200000"
                  placeholder="0"
                  inputMode="numeric"
                />
              </label>
              <div className="pair">
                <label>
                  Минуты
                  <input
                    name="minutes"
                    type="number"
                    placeholder="0"
                    defaultValue={modal.minutes}
                    min="0"
                    max="1440"
                    inputMode="numeric"
                  />
                </label>
                <label>
                  Калории, ккал
                  <input
                    type="number"
                    name="kcal"
                    min="0"
                    max="50000"
                    placeholder="0"
                    inputMode="numeric"
                  />
                </label>
              </div>
              <small>
                Значения прибавятся к дневному итогу. Расстояние рассчитывается
                по средней длине шага 72 см.
              </small>
            </>
          ) : kind === "goal" ? (
            <label>
              Шагов в день
              <input
                type="number"
                min="100"
                max="100000"
                inputMode="numeric"
                required
                name="goal"
                defaultValue={goal}
              />
            </label>
          ) : (
            <p>
              {entry.name} · {format(entry.day)}. Запись будет удалена из
              дневника на всех подключённых устройствах.
            </p>
          )}
          {error && <p role="alert">{error}</p>}
          <button className={kind === "delete" ? "primary danger" : "primary"}>
            {kind === "delete" ? "Удалить" : "Сохранить"}
          </button>
        </form>
      )}
    </dialog>
  );
}
function App() {
  const state = useJournal();
  const { entries, goal, offline, expired, account, pending, busy } = state;
  const [page, go] = useState(0),
    [modal, open] = useState(null),
    [installed, install] = useState(
      matchMedia("(display-mode: standalone)").matches,
    );
  const update = useWorker();
  const [today, change] = useState(day());
  useEffect(() => {
    const t = setInterval(() => change(day()), 20000);
    window.addEventListener("appinstalled", () => install(true));
    return () => clearInterval(t);
  }, []);
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [page]);
  const s = total(entries.filter((e) => e.day === today));
  const status = localOnly
    ? "Локально"
    : offline
      ? "Без сети"
      : expired
        ? "Нужен вход"
        : !account
          ? "Войти"
          : pending
            ? "В очереди: " + pending
            : "Синхронизировано";
  async function setup() {
    if (promptInstall) {
      await promptInstall.prompt();
      promptInstall = null;
    } else open({ kind: "install" });
  }
  const installer = !installed && (
    <button className="install" onClick={setup}>
      <Download size={19} />
      Установить
    </button>
  );
  return (
    <div className="layout">
      <aside>
        <div className="brand">
          <img src="./icons/icon-192.png" alt="" />
          Ритм
        </div>
        <nav>
          {tabs.map(([name, Icon], i) => (
            <button
              key={i}
              aria-current={page === i ? "page" : undefined}
              onClick={() => go(i)}
            >
              <Icon />
              {name}
            </button>
          ))}
        </nav>
        {installer}
      </aside>
      <main>
        <header className="top">
          <div className="brand">
            <img src="./icons/icon-192.png" alt="" />
            Ритм
          </div>
          <time>
            <CalendarDays size={18} />
            {format(today, { weekday: "long", day: "numeric", month: "long" })}
          </time>
          <div className="tools">
            {installer}
            <button
              className="account"
              aria-label={"Профиль · " + status}
              onClick={() => open({ kind: "account" })}
            >
              {offline ? (
                <CloudOff />
              ) : !account || expired ? (
                <UserRound />
              ) : (
                <Cloud />
              )}
              <span>{status}</span>
              {account && <b>{account.login[0].toUpperCase()}</b>}
            </button>
          </div>
        </header>
        {update && (
          <button className="notice" onClick={update}>
            Новая версия · Обновить <RefreshCw size={16} />
          </button>
        )}
        {offline && (
          <div role="status" className="notice">
            {account
              ? "Без сети. Изменения отправятся при подключении."
              : "Без сети. Записи хранятся на устройстве."}
          </div>
        )}
        <header className="heading">
          <h1>{page ? tabs[page][0] : "Моя активность"}</h1>
          <button className="primary" onClick={() => open({ kind: "entry" })}>
            <Plus />
            Добавить<span> активность</span>
          </button>
        </header>
        {page === 0 ? (
          <>
            <div className="overview">
              <section className="panel daily">
                <header>
                  <h2>Сегодня</h2>
                  <button
                    className="link"
                    onClick={() => open({ kind: "goal" })}
                  >
                    <Target size={18} />
                    Цель
                  </button>
                </header>
                <Ring value={s.steps} goal={goal} />
                <Metrics s={s} />
              </section>
              <section className="panel week">
                <header>
                  <h2>Шаги за неделю</h2>
                  <button
                    className="link"
                    aria-label="Открыть статистику"
                    onClick={() => go(2)}
                  >
                    <ChevronRight />
                  </button>
                </header>
                <Chart entries={entries} />
                <div className="line average">
                  <span>В среднем за день</span>
                  <b>
                    {num(
                      Math.round(
                        total(
                          entries.filter(
                            (e) => e.day >= day(-6) && e.day <= today,
                          ),
                        ).steps / 7,
                      ),
                    )}{" "}
                    шагов
                  </b>
                </div>
              </section>
            </div>
            <div className="quick">
              {[
                [Footprints, "Шаги", () => open({ kind: "entry" })],
                [Dumbbell, "Тренировки", () => go(1)],
                [Target, "Цели", () => open({ kind: "goal" })],
                [Star, "Избранное", () => go(3)],
              ].map(([Icon, text, action]) => (
                <button key={text} onClick={action}>
                  <Icon />
                  {text}
                </button>
              ))}
            </div>
            <Catalog go={go} mode={0} open={open} />
            <History
              entries={entries.filter((e) => e.day === today)}
              open={open}
            />
          </>
        ) : page === 2 ? (
          <Stats open={open} />
        ) : (
          <Catalog key={page} go={go} mode={page} open={open} />
        )}
        {!account && (
          <button className="local" onClick={() => open({ kind: "account" })}>
            <UserRound size={18} />
            {localOnly
              ? "Данные только в этом браузере · О синхронизации"
              : "Записи на этом устройстве · Подключить синхронизацию"}
          </button>
        )}
      </main>
      {modal && (
        <Dialog
          key={modal.kind}
          modal={modal}
          open={open}
          close={() => open(null)}
        />
      )}
    </div>
  );
}
createRoot(document.getElementById("root")).render(<App />);
