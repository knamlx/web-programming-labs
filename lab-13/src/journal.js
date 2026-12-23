import { useSyncExternalStore } from "react";

const prefix = "ritm.v1.";
const pages = location.origin === "https://knamlx.github.io";
const base = pages
  ? "https://ritm.185-174-138-60.sslip.io/ritm/api/"
  : "./api/";
const accountKey = prefix + "account";
const read = (key) => JSON.parse(localStorage.getItem(key) || "null");
const storageKey = () => prefix + (account?.id || "guest");
let account = read(accountKey);
const load = () => read(storageKey()) || { cursor: 0, events: [], pending: [] };
let journal = load(),
  busy = false,
  expired = false,
  unavailable = false,
  snapshot;
const listeners = new Set();
const subscribe = (fn) => {
  listeners.add(fn);
  return () => listeners.delete(fn);
};
function publish() {
  const state = {
    entries: [],
    goal: 10000,
    favs: [],
    account,
    expired,
    busy,
    offline: !navigator.onLine || unavailable,
    pending: journal.pending.length,
  };
  const entries = new Map(),
    removed = new Set();
  for (const e of [...journal.events, ...journal.pending]) {
    if (e.type === "goal") state.goal = e.goal;
    if (e.type === "fav") state.favs[e.index] = e.value;
    if (e.type === "entry") entries.set(e.id, e);
    if (e.type === "delete") removed.add(e.target);
  }
  state.entries = [...entries.values()]
    .filter((e) => !removed.has(e.id))
    .reverse()
    .sort((a, b) => b.day.localeCompare(a.day));
  snapshot = state;
  listeners.forEach((fn) => fn());
}
publish();
export const useJournal = () => useSyncExternalStore(subscribe, () => snapshot);
function save(j) {
  try {
    localStorage.setItem(storageKey(), JSON.stringify(j));
  } catch {
    throw new Error(
      "Не удалось сохранить запись. Освободите место в браузере.",
    );
  }
  journal = j;
  publish();
}
export function add(data) {
  const current = load();
  save({
    ...current,
    pending: [...current.pending, { ...data, id: crypto.randomUUID() }],
  });
  sync();
}
async function post(endpoint, data) {
  const headers = { "Content-Type": "application/json" };
  if (pages && account?.session) headers["X-Ritm-Session"] = account.session;
  const r = await fetch(base + endpoint, {
    method: "POST",
    headers,
    credentials: pages ? "omit" : "same-origin",
    redirect: "error",
    body: JSON.stringify(data),
    signal: AbortSignal.timeout(12000),
    cache: "no-store",
  });
  const json = await r.json().catch(() => ({}));
  if (r.status === 429)
    throw Object.assign(
      new Error("Слишком много попыток. Повторите через минуту."),
      { status: 429 },
    );
  if (!r.ok)
    throw Object.assign(new Error(json.error || "Ошибка запроса"), {
      status: r.status,
    });
  return json;
}
export async function sync() {
  if (!account || busy || !navigator.onLine || expired) {
    publish();
    return;
  }
  const owner = account.id;
  busy = true;
  publish();
  try {
    let more = true;
    while (more && account?.id === owner) {
      const cur = load(),
        batch = cur.pending.slice(0, 100);
      const result = await post("sync", {
        owner,
        cursor: cur.cursor,
        events: batch,
      });
      if (account?.id !== owner) return;
      unavailable = false;
      const latest = load();
      if (latest.cursor !== cur.cursor) continue;
      const sent = new Set(batch.map((e) => e.id));
      save({
        cursor: result.cursor,
        events: latest.events.concat(result.events),
        pending: latest.pending.filter((e) => !sent.has(e.id)),
      });
      more = result.more || journal.pending.length > 0;
    }
  } catch (err) {
    if (err.status === 401) expired = true;
    else unavailable = true;
  } finally {
    busy = false;
    publish();
  }
}
export async function signIn(action, form) {
  if (account && form.login.toLowerCase() !== account.login)
    throw new Error(
      "Сначала войдите в прежний профиль и завершите синхронизацию.",
    );
  let profile;
  try {
    profile = await post(action, form);
  } catch (err) {
    throw err.status
      ? err
      : new Error(
          "Нет ответа от сервера. Записи сохранены на устройстве. Проверьте соединение или смените сеть.",
        );
  }
  const guest = !account ? load().pending : [];
  account = profile;
  expired = false;
  unavailable = false;
  localStorage.setItem(accountKey, JSON.stringify(account));
  const current = load();
  save({ ...current, pending: current.pending.concat(guest) });
  localStorage.removeItem(prefix + "guest");
  await sync();
}
export async function signOut() {
  if (journal.pending.length || busy)
    throw new Error("Сначала дождитесь синхронизации всех записей.");
  try {
    await post("logout", {});
  } catch {
    throw new Error("Для выхода нужно подключение к серверу.");
  }
  localStorage.removeItem(storageKey());
  localStorage.removeItem(accountKey);
  account = null;
  expired = false;
  unavailable = false;
  journal = load();
  publish();
}
window.addEventListener("storage", (e) => {
  if (e.key === accountKey) location.reload();
  if (e.key === storageKey()) {
    journal = load();
    publish();
  }
});
window.addEventListener("online", sync);
window.addEventListener("offline", publish);
document.addEventListener("visibilitychange", () => {
  if (!document.hidden) sync();
});
setInterval(() => {
  if (!document.hidden && account) sync();
}, 10000);
sync();
