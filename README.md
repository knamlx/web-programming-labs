# Практические работы

Практические работы 1–13 по дисциплине «Технологии программирования и создание WEB приложений».

## Все работы

| № | Практическая работа | Материалы | Отчёт | Результат |
|---|---|---|---|---|
| 1 | Утилиты работы с сетью | [Папка](lab-1/) | [Word](lab-1/Отчет_практическая_работа_1.docx) | Отчёт |
| 2 | Настройка среды Веб-разработки | [Папка](lab-2/) | [Word](lab-2/Отчет_практическая_работа_2.docx) | Отчёт |
| 3 | Анализ протокола HTTP | [Папка](lab-3/) | [Word](lab-3/Отчет_практическая_работа_3.docx) | [Открыть страницу](https://knamlx.github.io/web-programming-labs/lab-3/) |
| 4 | Знакомство с базовыми тегами HTML | [Папка](lab4/) | [Word](lab4/Отчет_практическая_работа_4.docx) | [Открыть страницу](https://knamlx.github.io/web-programming-labs/lab4/) |
| 5 | Структурные элементы HTML5 | [Папка](lab5/) | [Word](lab5/Отчет_практическая_работа_5.docx) | [Открыть страницу](https://knamlx.github.io/web-programming-labs/lab5/) |
| 6 | Введение в CSS3 | [Папка](lab6/) | [Word](lab6/Отчет_практическая_работа_6.docx) | [Открыть страницу](https://knamlx.github.io/web-programming-labs/lab6/) |
| 7 | Размещение и методы компоновки | [Папка](lab-7/) | [Word](lab-7/Отчет_практическая_работа_7.docx) | [Открыть страницу](https://knamlx.github.io/web-programming-labs/lab-7/site/) |
| 8 | Создание веб-интерфейса с использованием Bootstrap | [Папка](lab-8/) | [Word](lab-8/Отчет_практическая_работа_8.docx) | [Открыть страницу](https://knamlx.github.io/web-programming-labs/lab-8/) |
| 9 | Использование JavaScript для взаимодействия с DOM | [Папка](lab-9/) | [Word](lab-9/Отчет_практическая_работа_9.docx) | [Открыть страницу](https://knamlx.github.io/web-programming-labs/lab-9/) |
| 10 | Создание и интеграция React компонент | [Папка](lab-10/) | [Word](lab-10/Отчет_практическая_работа_10.docx) | [Открыть страницу](https://knamlx.github.io/web-programming-labs/lab-10/dist/) |
| 11 | Разработка Backend-приложения на Node.js с использованием PostgreSQL | [Папка](lab-11/) | [Word](lab-11/Отчет_практическая_работа_11.docx) | [Открыть демо](https://knamlx.github.io/web-programming-labs/lab-11/public/) · [Запуск API](lab-11/README.md) |
| 12 | Разработка Backend-приложения на Python Flask с использованием PostgreSQL | [Папка](lab-12/) | [Word](lab-12/Отчет_практическая_работа_12.docx) | [Открыть трекер](https://knamlx.github.io/web-programming-labs/lab-12/) · [Запуск API](lab-12/README.md) |
| 13 | Прогрессивное web-приложение «Ритм» · фитнес-трекер | [Папка](lab-13/) | [Word](lab-13/Отчет_практическая_работа_13.docx) | [Открыть PWA](https://ritm.185-174-138-60.sslip.io/ritm/) · [Установка](lab-13/README.md) |

## Запуск

- Работы 1 и 2 представлены отчётами в Word.
- Страницы работ 3–9 доступны по ссылкам в таблице.
- Для работы 10 опубликована сборка React. Команды разработки и сборки приведены в [README работы 10](lab-10/README.md).
- Работы 11 и 12 запускаются вместе с PostgreSQL. Подготовка базы и запуск описаны в [работе 11](lab-11/README.md) и [работе 12](lab-12/README.md).
- Для работы 13 откройте [Ритм](https://ritm.185-174-138-60.sslip.io/ritm/) на телефоне и компьютере. Войдите в один аккаунт на обоих устройствах.

## GitHub Actions

| Работы | Workflow и назначение |
|---|---|
| №1–2 | Отчёты Word; отдельные workflow не предусмотрены |
| №3–8 | [GitHub Pages](https://github.com/knamlx/web-programming-labs/actions/workflows/pages/pages-build-deployment) — общая сборка и публикация страниц |
| [№9](https://github.com/knamlx/web-programming-labs/actions/workflows/lab-9.yml) | Синтаксис JavaScript, локальные ресурсы страницы и наличие отчёта |
| [№10](https://github.com/knamlx/web-programming-labs/actions/workflows/lab-10.yml) | Сборка React и работа календаря на границах месяцев и лет |
| [№11](https://github.com/knamlx/web-programming-labs/actions/workflows/lab-11.yml) | REST API на Node.js с отдельной PostgreSQL |
| [№12](https://github.com/knamlx/web-programming-labs/actions/workflows/lab-12.yml) | REST API на Flask с отдельной PostgreSQL |

Для страниц работ 9–12 также используется общий [workflow GitHub Pages](https://github.com/knamlx/web-programming-labs/actions/workflows/pages/pages-build-deployment). Все запуски доступны в разделе [Actions](https://github.com/knamlx/web-programming-labs/actions). Серверные приложения работ 11 и 12 требуют работающих сервера и базы данных.
