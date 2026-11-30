import {money} from '../data.js';

export default function EventCard({event}) {
  const date = new Date(event.date + 'T12:00:00');
  return (
    <article className="event-card">
      <time className="event-day" dateTime={event.date}>
        <strong>{date.getDate()}</strong>
        <span>{date.toLocaleDateString('ru-RU', {month: 'short'})}</span>
      </time>
      <div className="event-info">
        <p className="event-category">{event.category}</p>
        <h3>{event.title}</h3>
        <p><time dateTime={`${event.date}T${event.time}`}>{event.time}</time>, {event.city}</p>
        <p>{event.place}</p>
        <p className="hint">Организатор: {event.organizer}</p>
      </div>
      <strong className="event-price">{money(event.price)}</strong>
    </article>
  );
}
