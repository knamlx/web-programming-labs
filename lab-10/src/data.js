export const categories = [
  "Все события",
  "Концерты",
  "Конференции",
  "Выставки",
  "Мастер-классы",
  "Спорт",
];
export const labels = [
  "Другие",
  "Концерт",
  "Конференция",
  "Выставка",
  "Мастер-класс",
  "Спорт",
  "Развлечения",
  "Фестиваль",
];
export const colors = [
  "#8992ac",
  "#ff8717",
  "#932bff",
  "#675aff",
  "#ff417d",
  "#17b49e",
  "#ef45a1",
  "#ef5946",
];
export const kind = (x) =>
  Math.max(
    0,
    labels.indexOf(x.label || labels[categories.indexOf(x.category)]),
  );
export const money = (n) =>
  n ? "от " + new Intl.NumberFormat("ru").format(n) + " ₽" : "Бесплатно";
const rows = [
  [
    "Концерт Imagine Dragons",
    1,
    "10-24",
    "19:00",
    "ВТБ Арена",
    3500,
    "Live Music",
  ],
  [
    "Tech Summit 2026",
    2,
    "10-28",
    "10:00",
    "Центр событий",
    5000,
    "Tech Summit",
  ],
  [
    "Современное искусство",
    3,
    "11-05",
    "11:00",
    "Новая Третьяковка",
    700,
    "Третьяковская галерея",
  ],
  [
    "Кулинарный мастер-класс",
    4,
    "11-12",
    "16:00",
    "Кулинарная студия",
    2000,
    "Школа вкуса",
  ],
  [
    "Московский марафон",
    5,
    "10-18",
    "09:00",
    "Лужники",
    1500,
    "Беговое сообщество",
    5,
  ],
  [
    "Бизнес-нетворкинг",
    2,
    "10-20",
    "18:00",
    "Цифровое деловое пространство",
    2500,
    "Бизнес-клуб",
    2,
  ],
  [
    "Stand Up вечер",
    6,
    "10-22",
    "20:00",
    "Comedy Club",
    1800,
    "Comedy Club",
    3,
  ],
  [
    "Гастрономический фестиваль",
    7,
    "10-26",
    "12:00",
    "Парк Горького",
    800,
    "Город еды",
    4,
  ],
];
export const initialEvents = rows.map(
  ([title, k, date, time, place, price, organizer, km], i) => ({
    id: "demo" + i,
    title,
    category: categories[k] || labels[k],
    label: labels[k],
    date: "2026-" + date,
    time,
    place,
    price,
    organizer,
    km,
    city: "Москва",
    photo: i,
  }),
);
// Фокус кадра задаётся отдельно для афиши и квадратной миниатюры.
const photos = [
  ["concert", "50% 55%"],
  ["event-2", "50% 50%"],
  ["event-3", "50% 77%"],
  ["event-4", "50% 69%"],
  ["marathon", "50% 54%"],
  ["networking", "50% 45%"],
  ["standup", "50% 61%", "50% 58%"],
  ["festival", "50% 20%"],
];

export function photoStyle(event, thumb = false) {
  const index = event.photo ?? [0, 0, 1, 2, 3, 4, 6, 7][kind(event)];
  const [name, position, square = position] = photos[index] ?? photos[0];
  return {
    backgroundImage: `url("${import.meta.env.BASE_URL}images/${name}.jpg")`,
    backgroundSize: "cover",
    backgroundPosition: thumb ? square : position,
    backgroundRepeat: "no-repeat",
  };
}

const program = [
  [
    1,
    "Вечер джаза",
    "Камерный оркестр",
    "Песни о Москве",
    "Музыка кино",
    "Осенний блюз",
    "Симфонический рок",
    "Джаз на крыше",
  ],
  [
    2,
    "Дизайн и город",
    "Форум предпринимателей",
    "День разработчика",
    "Образование будущего",
  ],
  [3, "Графика XX века", "Город в объективе", "Русский пейзаж", "Цвет и форма"],
  [
    4,
    "Домашняя паста",
    "Школа кондитеров",
    "Хлеб на закваске",
    "Итальянская кухня",
    "Искусство сервировки",
    "Секреты выпечки",
  ],
  [5, "Осенний кросс", "Забег у реки"],
];
const dates = [
  "10-10",
  "10-12",
  "10-13",
  "10-14",
  "10-15",
  "10-17",
  "10-21",
  "10-25",
  "10-27",
  "10-29",
  "10-30",
  "10-31",
];
for (const [k, ...titles] of program)
  for (const title of titles) {
    const i = initialEvents.length - 8;
    initialEvents.push({
      ...initialEvents[k - 1],
      km: null,
      title,
      id: "extra" + i,
      date: "2026-" + (dates[i] || "11-" + (i - 2)),
    });
  }
initialEvents.push(
  {
    ...initialEvents[0],
    id: "jazz",
    title: "Джаз в старом городе",
    city: "Йошкар-Ола",
    place: "Театр оперы и балета",
    date: "2026-11-30",
    price: 800,
  },
  {
    ...initialEvents[2],
    id: "gallery",
    title: "Казанская осень",
    city: "Казань",
    place: "Галерея современного искусства",
    date: "2026-12-02",
    price: 300,
  },
);
initialEvents.push({
  ...initialEvents[6],
  km: null,
  id: "open-mic",
  title: "Открытый микрофон",
  date: "2026-11-25",
});
