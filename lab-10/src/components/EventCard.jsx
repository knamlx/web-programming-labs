import { Icon } from "./Sidebar";
import { photoStyle, money, colors, kind } from "../data";
export const formatDay = (date) =>
  new Date(date + "T12:00")
    .toLocaleDateString("ru", { day: "numeric", month: "short" })
    .replace(".", "");
export default function EventCard({
  event: x,
  favorite,
  onFavorite,
  open,
  mini,
}) {
  const [day, month] = formatDay(x.date).split(" ");
  const heart = (
    <button
      className="heart"
      aria-label={"Избранное • " + x.title}
      aria-pressed={favorite}
      onClick={onFavorite}
    >
      <Icon name={favorite ? "heart-filled" : "heart"} />
    </button>
  );
  if (mini)
    return (
      <article className="mini">
        <button onClick={open}>
          <i style={photoStyle(x, true)} />
          <span>
            <strong>{x.title}</strong>
            <small>
              {formatDay(x.date)}. {x.date.slice(0, 4)} · {x.time}
            </small>
            <small>
              <b>{money(x.price)}</b>
              {x.place}
            </small>
          </span>
        </button>
        {heart}
      </article>
    );
  return (
    <article className="card">
      <div className="photo" style={photoStyle(x)}>
        {heart}
        <span>
          {day}
          <small>{month}</small>
        </span>
      </div>
      <div className="info">
        <strong title={x.title}>{x.title}</strong>
        <small>
          {x.place} • {x.km ? x.km + " км от вас" : x.city}
        </small>
        <em style={{ "--tone": colors[kind(x)] }}>{x.label || x.category}</em>
        <footer>
          <b>{money(x.price)}</b>
          <button className="primary" onClick={open}>
            Подробнее
          </button>
        </footer>
      </div>
    </article>
  );
}


