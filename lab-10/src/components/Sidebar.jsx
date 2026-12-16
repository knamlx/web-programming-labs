export function Icon({ name }) {
  return (
    <i
      aria-hidden="true"
      className="icon"
      style={{
        maskImage:
          "url(" + import.meta.env.BASE_URL + "icons/" + name + ".svg)",
      }}
    />
  );
}
export function Profile() {
  return (
    <>
      <i className="avatar" />
      <span>
        Иван Петров<small>Пользователь</small>
      </span>
    </>
  );
}
const items = {
  Главная: "home",
  События: "calendar",
  "Мои билеты": "credit-card",
  Избранное: "headphones",
  Календарь: "calendar",
  Категории: "tag",
  Организаторы: "users",
  Уведомления: "bell",
  Настройки: "settings",
};
export default function Sidebar({ active, onChange }) {
  return (
    <aside className="sidebar">
      <div className="brand">
        <b>
          <Icon name="calendar" />
          <Icon name="star" />
        </b>
        <span>
          EventHub<small>Твои события рядом</small>
        </span>
      </div>
      <nav>
        {Object.entries(items).map(([name, icon]) => (
          <button
            key={name}
            aria-current={active === name ? "page" : undefined}
            onClick={() => onChange(name)}
          >
            <Icon name={icon} />
            {name}
          </button>
        ))}
      </nav>
      <button className="profile" onClick={() => onChange("Мои события")}>
        <Profile />
        <Icon name="chevron-right" />
      </button>
    </aside>
  );
}
