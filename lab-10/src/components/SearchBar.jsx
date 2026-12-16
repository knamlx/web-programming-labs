import { Icon } from "./Sidebar";
export default function SearchBar({ query, city, cities, onQuery, onCity }) {
  return (
    <>
      <label>
        <Icon name="search" />
        <input
          aria-label="Поиск мероприятий"
          type="search"
          placeholder="Поиск событий, мест, организаторов..."
          value={query}
          onChange={(e) => onQuery(e.target.value)}
        />
      </label>
      <label>
        <Icon name="map-pin" />
        <select
          aria-label="Город"
          value={city}
          onChange={(e) => onCity(e.target.value)}
        >
          <option value="">Все города</option>
          {cities.map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
      </label>
    </>
  );
}
