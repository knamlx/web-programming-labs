# Практическая работа 10

Вариант 10 — EventHub, афиша мероприятий. React, функциональные компоненты,
props, useState и useEffect.

## Запуск

Требуется Node.js 20.19+ или 22.12+ и npm.

```powershell
npm ci
npm run dev -- --port 8010
```

Откройте http://127.0.0.1:8010/ . Команда `start.cmd` запускает ту же страницу.

```powershell
npm run build
npm run preview -- --port 8010
```

Готовая статическая версия находится в `dist/`. Относительный base позволяет
размещать сборку в подпапке. Открывать dist/index.html нужно через HTTP-сервер.

## Возможности

Навигация; поиск по названию, месту и организатору; фильтрация по городу,
категории и дате; счётчики; календарь; добавление мероприятий в модальном окне.
«Мои события» показывает записи, добавленные пользователем.
Профиль открывает «Мои события». Добавленные записи, избранное и список билетов хранятся в localStorage (eventhub.mine.v2, eventhub.favorites, eventhub.tickets). При первом запуске импортируются пользовательские записи из eventhub.events.v1.
На главной выбраны Москва и октябрь 2026 года. В каталоге 32 демонстрационных события Москвы и два события в других городах.

Календарь реализован отдельным React-компонентом. Geist Variable подключён локально.
Файлы шрифта находятся в `src/assets/fonts/`; лицензия — OFL.txt.
Календарь использует UTC при построении сетки, поддерживает стрелки клавиатуры
и показывает 35 или 42 дня, включая соседние месяцы.

Источник задания: практикум, часть 2 (v2), с. 53–57 и 68–69.
Проверка — `Проверка_по_чеклисту.md`, отчёт — `Отчет_практическая_работа_10.docx`.

DateField в форме использует тот же Calendar, что и афиша. Время вводится
в формате ЧЧ:ММ; ошибки показаны внутри формы без системных всплывающих окон.

## Изображения и иконки

Аватар профиля — собственная векторная иллюстрация вымышленного персонажа в `public/images/avatar.svg`. Значки EventHub, событий и билетов нарисованы в SVG. Остальные значки — Feather Icons, лицензия в `public/icons/LICENSE`.

Карточки и миниатюры используют отдельные фотографии. Положение кадра задаёт функция `photoStyle` в `src/data.js`. Источники фотографий ([лицензия Unsplash](https://unsplash.com/license)):

- [Концерт](https://images.unsplash.com/photo-1470229722913-7c0e2dbbafd3)
- [Конференция](https://unsplash.com/photos/speaker-presenting-on-stage-to-an-audience-AsxOJcsaR4g)
- [Выставка](https://unsplash.com/photos/people-browse-art-exhibits-in-a-large-well-lit-gallery-Qdzt6baIg_o)
- [Мастер-класс](https://unsplash.com/photos/people-preparing-food-in-a-kitchen-rX8aCCd14ws)
- [Забег](https://images.unsplash.com/photo-1452626038306-9aae5e071dd3)
- [Нетворкинг](https://unsplash.com/photos/a-group-of-people-standing-in-a-room-yTsy3PYFPtc)
- [Stand Up](https://unsplash.com/photos/a-microphone-with-a-red-curtain-behind-it-pg_bgl0qk9o)
- [Гастрономический фестиваль](https://unsplash.com/photos/man-serving-food-at-an-outdoor-market-stall-zU92oCQ1AqQ)
