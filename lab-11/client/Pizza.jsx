import React, { useState } from "react";

const sprites = {
  Пепперони: [2, 0],
  Курица: [3, 0],
  Бекон: [2, 1],
  Шампиньоны: [3, 1],
  Томаты: [0, 2],
  Перец: [1, 2],
  Лук: [2, 2],
  Оливки: [3, 2],
  Базилик: [0, 3],
  Моцарелла: [1, 3],
  Чеддер: [2, 3],
  Ветчина: [3, 3],
};
export function Food({ name }) {
  const coords = Object.hasOwn(sprites, name) && sprites[name];
  if (name === "Песто" || name === "Барбекю")
    return (
      <span
        className={"food sauce " + (name === "Песто" ? "green" : "")}
        aria-hidden="true"
      />
    );
  if (!coords)
    return <span className="food fallback">{name?.slice(0, 1)}</span>;
  return (
    <span
      className="food"
      aria-hidden="true"
      style={{
        backgroundPosition: coords.map((n) => (n * 100) / 3 + "%").join(" "),
      }}
    />
  );
}

// Положение центра каждой добавки и её ширина в процентах от диаметра пиццы.
const layout = {
  Пепперони: [
    [45, 22, 21],
    [24, 45, 21],
    [52, 45, 21],
    [75, 57, 21],
    [48, 77, 21],
  ],
  Шампиньоны: [
    [68, 26, 17],
    [28, 67, 17],
    [39, 53, 14],
    [82, 43, 14],
    [54, 61, 13],
  ],
  Оливки: [
    [29, 29, 11],
    [60, 18, 10],
    [40, 40, 11],
    [57, 53, 10],
    [20, 57, 10],
    [33, 76, 10],
    [65, 71, 11],
    [79, 38, 10],
    [49, 63, 9],
    [64, 35, 10],
  ],
  Моцарелла: [
    [35, 20, 12],
    [45, 32, 11],
    [18, 38, 10],
    [70, 45, 11],
    [47, 57, 11],
    [38, 68, 10],
    [61, 79, 11],
    [83, 52, 10],
  ],
  Перец: [
    [35, 34, 17],
    [64, 48, 17],
    [39, 62, 17],
    [73, 68, 16],
    [55, 30, 14],
  ],
  Томаты: [
    [25, 35, 19],
    [60, 23, 18],
    [70, 53, 19],
    [44, 69, 19],
  ],
  Лук: [
    [36, 25, 16],
    [72, 39, 16],
    [56, 66, 16],
    [25, 54, 15],
  ],
  Базилик: [
    [35, 45, 14],
    [52, 25, 14],
    [72, 48, 14],
    [39, 79, 14],
    [62, 58, 14],
  ],
};
function pieces(item) {
  if (Object.hasOwn(layout, item.name)) return layout[item.name];
  return Array.from({ length: 7 }, (_, i) => {
    const a = i * 2.4 + item.id * 1.13;
    const radius = 10 + i * 4;
    return [
      50 + Math.cos(a) * radius,
      50 + Math.sin(a) * radius,
      item.category === "Соусы" ? 7 : 15,
    ];
  });
}
export function Pizza({ items, size, base, sauce, small = false }) {
  const [tilt, setTilt] = useState(false);
  const [angle, rotate] = useState(0);
  const scale = small
    ? 1
    : Math.max(0.72, Math.min(1, (size?.diameter || 32) / 32));
  return (
    <div className={small ? "thumbnail" : "preview"}>
      <div className="stage">
        <div
          className={"pie" + (tilt ? " angled" : "")}
          style={{
            "--scale": scale,
            "--turn": angle + "deg",
            "--depth": base?.name === "Тонкая" ? "4px" : "12px",
          }}
        >
          <div
            className={"crust" + (sauce?.name === "Белая" ? " cream" : "")}
          />
          {base?.name === "Сырный борт" && <span className="rim" />}
          {items.map((item) => (
            <React.Fragment key={item.id}>
              {pieces(item).map(([x, y, w], i) => (
                <span
                  className="piece"
                  key={i}
                  data-leaving={item.leaving}
                  style={{
                    "--delay": Math.min(i * 19, 135) + "ms",
                    left: x + "%",
                    top: y + "%",
                    width: w + "%",
                    transform:
                      "translate(-50%,-50%) rotate(" +
                      ((i * 83 + item.id * 31) % 360) +
                      "deg)",
                  }}
                >
                  <Food name={item.name} />
                </span>
              ))}
            </React.Fragment>
          ))}
        </div>
      </div>
      {!small && (
        <div className="view">
          Вид:
          <div className="switch">
            {["2D", "3D"].map((label, i) => (
              <button
                key={label}
                aria-pressed={Boolean(i) === tilt}
                onClick={() => {
                  setTilt(Boolean(i));
                  rotate(0);
                }}
              >
                {label}
              </button>
            ))}
          </div>
          {tilt && (
            <input
              type="range"
              min="-180"
              max="180"
              aria-label="Повернуть пиццу"
              value={angle}
              onChange={(e) => rotate(e.target.value)}
            />
          )}
        </div>
      )}
    </div>
  );
}
