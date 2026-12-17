"use strict";
const $ = (s, root = document) => root.querySelector(s);
const $$ = (s, root = document) => [...root.querySelectorAll(s)];
const dialog = $("#section-dialog");
const content = $("#dialog-content");
const popover = $("#header-popover");
const dishDialog = $("#new-dish");
const orderDialog = $("#edit-order");
const dishMessage = $("#dish-status");
const period = $(".period-control select");
const chartMetric = $(".chart select");
const dishForm = $("#dish-form");
const orderStatus = $("#order-status");
const dishPhoto = $("#dish-photo");
const dishPreview = $("#dish-preview");
const money = (n) => `${n.toLocaleString("ru-RU")} ₽`;
const dishes = [
  { name: "Пицца Маргарита", price: 590, sales: 24960, photo: "margherita.jpg", category: "Пицца" },
  { name: "Паста Карбонара", price: 620, sales: 23040, photo: "carbonara.jpg", category: "Паста" },
  { name: "Салат Цезарь", price: 490, sales: 17000, photo: "caesar.jpg", category: "Салаты" },
  { name: "Тирамису", price: 420, sales: 10220, photo: "tiramisu.jpg", category: "Десерты" },
  { name: "Брускетта с томатами", price: 340, sales: 8840, photo: "bruschetta.jpg", category: "Закуски" },
];
const orderItems = {
  "#1025": [[0, 590], [1, 620], [2, 1240]],
  "#1024": [[1, 620], [0, 1160]],
  "#1023": [[0, 590], [1, 620], [2, 970], [3, 940]],
  "#1022": [[0, 1180], [1, 1240], [2, 980], [3, 840], [4, 410]],
};
const orders = $$(".orders tbody tr").map((row) => ({
  id: row.cells[0].textContent.trim(), time: row.cells[1].textContent.trim(),
  guest: row.cells[2].textContent.trim(), count: row.cells[3].textContent.trim(),
  sum: row.cells[4].textContent.trim(), state: $("mark", row).textContent.trim(),
  items: orderItems[row.cells[0].textContent.trim()].map(([index, price]) => {
    const { name, photo } = dishes[index];
    return { name, photo, price };
  }),
}));
const bookings = [
  { time: "19:00", guest: "Иван Петров", seats: 2, state: "Подтверждено" },
  { time: "20:00", guest: "Ольга Сидорова", seats: 4, state: "Подтверждено" },
  { time: "21:00", guest: "Максим Кузнецов", seats: 2, state: "Ожидает" },
];
const weeks = [
  { stats: ["245 680 ₽", "128", "1 920 ₽", "4.8"], y: [150,110,110,80,95,70,85,40], days: [13,14,15,16,17,18,19] },
  { stats: ["219 360 ₽", "119", "1 843 ₽", "4.7"], y: [110,95,125,70,85,102,64,78], days: [6,7,8,9,10,11,12] },
];
const badgeClass = { "Новый":"new", "Готовится":"cooking", "Готов":"ready", "Завершен":"done", "Отменен":"cancelled" };
let filter = "Все";
let selectedOrder;
let selectedDish;
let view = "dashboard";
let dishPhotoUrl = "";
let unreadCount = 5;
function line(title, detail) {
  const row = document.createElement("div"); row.className = "view-row";
  const strong = document.createElement("strong"); strong.textContent = title;
  const span = document.createElement("span"); span.textContent = detail;
  row.append(strong, span); return row;
}
function photoSource(photo) {
  return photo.startsWith("blob:") ? photo : `assets/dishes/${photo}`;
}
function renderDishes() {
  $(".dishes").replaceChildren(...dishes.filter((dish) => dish.sales && dish.status !== "Скрыто").map((dish) => {
    const li = document.createElement("li"), img = document.createElement("img"), label = document.createElement("span"), amount = document.createElement("b");
    img.src = photoSource(dish.photo);
    img.alt = "";
    label.textContent = dish.name;
    amount.textContent = money(dish.sales);
    li.append(img, label, amount);
    return li;
  }));
}
function editButton(text, dataKey, value, label) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "editor-button secondary";
  button.textContent = text;
  button.dataset[dataKey] = value;
  if (label) button.setAttribute("aria-label", label);
  return button;
}
function openDish(dish) {
  selectedDish = dish;
  dishForm.reset();
  dishMessage.textContent = "";
  $("#dish-title").textContent = dish ? "Редактирование блюда" : "Добавить блюдо в меню";
  $("#submit-dish").textContent = dish ? "Сохранить" : "Добавить";
  if (dish) {
    for (const key of ["name", "category", "price", "description", "status", "tags"]) {
      dishForm.elements.namedItem(key).value = dish[key] ?? (key === "status" ? "В меню" : "");
    }
    if (dish.photo) dishPreview.src = photoSource(dish.photo);
  }
  dishPreview.hidden = !dish?.photo;
  dishDialog.showModal();
}
function openOrder(order) {
  selectedOrder = order;
  $("#order-title").textContent = `Редактирование заказа ${order.id}`;
  $("#order-guest").value = order.guest;
  $("#order-time").value = order.time;
  orderStatus.value = order.state;
  $("#cancel-order").disabled = order.state === "Отменен";
  $("#order-total").textContent = order.sum;
  $("#order-items").replaceChildren(...order.items.map((item) => {
    const row = document.createElement("li");
    const photo = document.createElement("img");
    photo.src = photoSource(item.photo);
    photo.alt = "";
    const name = document.createElement("span");
    name.textContent = item.name;
    const price = document.createElement("strong");
    price.textContent = money(item.price);
    row.append(photo, name, price);
    return row;
  }));
  orderDialog.showModal();
}
function renderOrders() {
  const body = $(".orders tbody");
  const shown = orders.filter((o) => filter === "Все" || o.state === filter);
  body.replaceChildren(...shown.map((o) => {
    const row = document.createElement("tr");
    [o.id,o.time,o.guest,o.count,o.sum].forEach((value) => { const td = document.createElement("td"); td.textContent = value; row.append(td); });
    const td = document.createElement("td"), mark = document.createElement("mark"); mark.textContent = o.state; mark.className = badgeClass[o.state] || "done"; td.append(mark); row.append(td);
    const actions = document.createElement("td"), button = document.createElement("button"); button.type = "button"; button.className = "row-action"; button.dataset.order = o.id; button.textContent = "···"; button.setAttribute("aria-label", `Открыть заказ ${o.id}`); actions.append(button); row.append(actions);
    return row;
  }));
  if (!shown.length) { const td = body.insertRow().insertCell(); td.colSpan = 7; td.textContent = "Заказов с таким статусом пока нет."; td.className = "empty-state"; }
}
function renderBookings() {
  $(".booking-list").replaceChildren(...bookings.map((booking,index) => {
    const row = document.createElement("div"); row.className = "booking-row";
    const time = document.createElement("time"); time.textContent = booking.time;
    const details = document.createElement("span"); details.textContent = `Столик на ${booking.seats} персоны`;
    const guest = document.createElement("small"); guest.textContent = booking.guest; details.append(guest);
    const button = document.createElement("button"); button.type = "button"; button.className = `booking-toggle${booking.state === "Ожидает" ? " pending" : ""}`; button.dataset.booking = String(index); button.setAttribute("aria-pressed", String(booking.state === "Подтверждено")); button.textContent = booking.state === "Подтверждено" ? "✓ Подтверждено" : "Подтвердить";
    row.append(time,details,button); return row;
  }));
}
function renderChart() {
  const data = weeks[period.selectedIndex] || weeks[0];
  const y = chartMetric.value === "Заказы" ? data.y.map((value) => Math.min(155, value * .75 + 15)) : data.y;
  const points = y.map((value,i) => `${i * 100} ${value}`).join("L");
  $(".chart .fill").setAttribute("d", `M${points}V180H0Z`);
  $(".chart .stroke").setAttribute("d", `M${points}`);
  $$(".chart-dots circle").forEach((dot,i) => dot.setAttribute("cy", y[i]));
  $$(".days span").forEach((day,i) => day.textContent = `${data.days[i]} окт`);
  $(".chart svg").setAttribute("aria-label", `${chartMetric.value} за ${period.value}`);
}
function renderPeriod() {
  const data = weeks[period.selectedIndex] || weeks[0];
  $$(".stats strong").forEach((node,i) => node.textContent = data.stats[i]);
  renderChart();
}
function openView(name) {
  popover.hidden = true;
  view = name;
  $$(".side nav a, .mobile-nav [data-view]").forEach((a) => a.classList.toggle("active", a.dataset.view === name));
  if (name === "dashboard") { if (dialog.open) dialog.close(); return; }
  const titles = {orders:"Заказы",menu:"Меню",bookings:"Бронирования",clients:"Клиенты",finance:"Финансы",analytics:"Аналитика",reviews:"Отзывы",settings:"Настройки"};
  $("#dialog-title").textContent = titles[name] || "Раздел";
  const rows = [];
  if (name === "orders") orders.forEach((order) => {
    const row = line(`${order.id} · ${order.guest}`, `${order.time} · ${order.sum} · ${order.state}`);
    row.append(editButton("Открыть", "order", order.id, `Открыть заказ ${order.id}`));
    rows.push(row);
  });
  if (name === "menu") {
    rows.push(editButton("Добавить блюдо", "dish", "new"));
    dishes.forEach((dish, index) => {
      const row = line(dish.name, [dish.category, money(dish.price), dish.status || "В меню", dish.tags].filter(Boolean).join(" · "));
      row.append(editButton("Изменить", "dish", index, `Редактировать блюдо «${dish.name}»`));
      rows.push(row);
    });
  }
  if (name === "bookings") bookings.forEach((b) => rows.push(line(`${b.time} · ${b.guest}`, `Столик на ${b.seats} персоны · ${b.state}`)));
  if (name === "clients") [...new Set(orders.map((o) => o.guest))].forEach((guest) => rows.push(line(guest, `${orders.filter((o) => o.guest === guest).length} заказ`)));
  if (name === "finance") rows.push(line("Выручка", $(".stats article:nth-child(1) strong").textContent), line("Средний чек", $(".stats article:nth-child(3) strong").textContent));
  if (name === "analytics") rows.push(line("Период", period.value), line("Количество заказов", $(".stats article:nth-child(2) strong").textContent), line("Популярное блюдо", dishes[0].name));
  if (name === "reviews") rows.push(line("Оценка гостей", `${$(".stats article:nth-child(4) strong").textContent} из 5`), line("Отзывы", "Новых отзывов пока нет."));
  if (name === "settings") rows.push(line("Ресторан", "Bella Italia"), line("Управляющий", "Иван Петров"));
  content.replaceChildren(...rows);
  if (!dialog.open) dialog.showModal();
}
function togglePopover(kind) {
  const trigger = kind === "notifications" ? $(".notification") : $(".profile");
  const opening = popover.hidden || popover.dataset.kind !== kind;
  popover.dataset.kind = kind; popover.hidden = !opening;
  $$(".notification,.profile").forEach((button) => button.setAttribute("aria-expanded", String(button === trigger && opening)));
  if (opening) {
    const box = trigger.getBoundingClientRect();
    popover.style.left = `${Math.max(8, Math.min(box.left, innerWidth - 275))}px`;
    popover.style.top = `${box.bottom + 5}px`;
    popover.replaceChildren(...(kind === "notifications" ? [line("Уведомления", unreadCount ? `${unreadCount} новых событий` : "Новых событий нет"),line("Новый заказ", "Заказ #1025 от Анны Смирновой"),line("Бронирование", "Столик на 21:00 ожидает подтверждения")] : [line("Иван Петров", "Управляющий · Bella Italia")]));
    if (kind === "notifications" && unreadCount) { const read = document.createElement("button"); read.type = "button"; read.className = "mark-read"; read.textContent = "Отметить прочитанным"; popover.append(read); }
  }
}
document.addEventListener("click", (event) => {
  const link = event.target.closest("[data-view]");
  if (link) { event.preventDefault(); openView(link.dataset.view); return; }
  const action = event.target.closest("[data-order]");
  if (action) {
    openOrder(orders.find((order) => order.id === action.dataset.order));
    return;
  }
  const dishButton = event.target.closest("[data-dish]");
  if (dishButton) {
    openDish(dishes[dishButton.dataset.dish]);
    return;
  }
  const closeEditor = event.target.closest("[data-close-editor]");
  if (closeEditor) {
    closeEditor.closest("dialog").close();
    return;
  }
  const bookingButton = event.target.closest(".booking-toggle");
  if (bookingButton) {
    const booking = bookings[Number(bookingButton.dataset.booking)];
    booking.state = booking.state === "Подтверждено" ? "Ожидает" : "Подтверждено";
    renderBookings();
    if (view === "bookings") openView("bookings");
    return;
  }
  if (event.target.closest(".mark-read")) {
    unreadCount = 0;
    $(".notification-count").hidden = true;
    $(".notification").setAttribute("aria-label", "Уведомления: новых нет");
    togglePopover("notifications");
    return;
  }
  if (!event.target.closest(".user, #header-popover")) popover.hidden = true;
});
$(".notification").addEventListener("click", () => togglePopover("notifications"));
$(".profile").addEventListener("click", () => togglePopover("profile"));
$("#dialog-close").addEventListener("click", () => dialog.close());
dialog.addEventListener("close", () => { view = "dashboard"; $$(".side nav a, .mobile-nav [data-view]").forEach((a) => a.classList.toggle("active", a.dataset.view === "dashboard")); });
period.addEventListener("change", renderPeriod);
chartMetric.addEventListener("change", renderChart);
$(".tabs").addEventListener("click", (event) => {
  if (!event.target.matches("button")) return;
  $$(".tabs button").forEach((button) => button.classList.toggle("on", button === event.target));
  const label = event.target.textContent.trim();
  filter = label.startsWith("Все") ? "Все" : label.startsWith("Новые") ? "Новый" : label.startsWith("Готовятся") ? "Готовится" : label.startsWith("Готовы") ? "Готов" : "Завершен";
  renderOrders();
});
dishForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const data = new FormData(dishForm);
  const name = data.get("name").trim();
  if (!name) {
    dishMessage.textContent = "Укажите название блюда.";
    return;
  }
  if (dishes.some((dish) => dish !== selectedDish && dish.name.toLowerCase() === name.toLowerCase())) {
    dishMessage.textContent = "Такое блюдо уже есть в меню.";
    return;
  }

  const previousPhoto = selectedDish?.photo;
  const dish = {
    name,
    price: Number(data.get("price")),
    category: data.get("category"),
    description: data.get("description").trim(),
    status: data.get("status"),
    tags: data.get("tags").trim(),
    photo: dishPhotoUrl || previousPhoto || "",
  };
  if (selectedDish) {
    Object.assign(selectedDish, dish);
  } else {
    selectedDish = dish;
    dishes.push(dish);
  }
  if (dishPhotoUrl && previousPhoto?.startsWith("blob:")) URL.revokeObjectURL(previousPhoto);
  dishPhotoUrl = "";
  dishDialog.close();
  renderDishes();
  openView("menu");
  $(`[data-dish="${dishes.indexOf(selectedDish)}"]`, content).focus();
});
dishPhoto.addEventListener("change", () => {
  const file = dishPhoto.files[0];
  if (!file) return;
  if (!file.type.startsWith("image/")) {
    dishMessage.textContent = "Выберите файл изображения.";
    dishPhoto.value = "";
    return;
  }
  if (dishPhotoUrl) URL.revokeObjectURL(dishPhotoUrl);
  dishPhotoUrl = URL.createObjectURL(file);
  dishPreview.src = dishPhotoUrl;
  dishPreview.hidden = false;
  dishMessage.textContent = "";
});
dishDialog.addEventListener("close", () => {
  if (dishPhotoUrl) URL.revokeObjectURL(dishPhotoUrl);
  dishPhotoUrl = "";
  dishPreview.removeAttribute("src");
});
function saveOrder(state) {
  selectedOrder.state = state;
  orderDialog.close();
  renderOrders();
  if (view === "orders") openView("orders");
  const trigger = $(`[data-order="${selectedOrder.id}"]`, dialog.open ? content : $(".orders"));
  (trigger || $(".tabs .on")).focus();
}
$("#order-form").addEventListener("submit", (event) => {
  event.preventDefault();
  saveOrder(orderStatus.value);
});
$("#cancel-order").addEventListener("click", () => saveOrder("Отменен"));
renderDishes(); renderOrders(); renderBookings(); renderPeriod();
