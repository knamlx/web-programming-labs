import { categories } from "../data.js";
export default function CategoryTabs({ active, events, onChange }) {
  return (
    <div
      className="category-tabs"
      role="group"
      aria-label="Категории мероприятий"
    >
      {categories.map((x) => (
        <button key={x} aria-pressed={x === active} onClick={() => onChange(x)}>
          {x}
          <span>
            {" "}
            (
            {x === "Все события"
              ? events.length
              : events.filter((e) => e.category === x).length}
            )
          </span>
        </button>
      ))}
    </div>
  );
}
