import React from "react";

// Каждая поза задана положением плеч, таза, локтей, кистей, коленей и стоп.
// В паре сохраняем масштаб и общую линию пола.
const side = {
  hip: [0, 0],
  shoulder: [1, -38],
  legs: [
    [-5, 31, -6, 62],
    [3, 31, 2, 62],
  ],
  arms: [
    [-5, -16, -4, 5],
    [5, -16, 6, 5],
  ],
};
const front = {
  hip: [0, 0],
  shoulder: [0, -38],
  front: true,
  legs: [
    [-10, 31, -14, 62],
    [10, 31, 14, 62],
  ],
  arms: [
    [-17, -16, -18, 5],
    [17, -16, 18, 5],
  ],
};
const high = {
  hip: [-6, 37],
  shoulder: [31, 23],
  legs: [
    [-35, 48, -64, 58],
    [-33, 49, -61, 58],
  ],
  arms: [
    [28, 43, 25, 65],
    [31, 44, 31, 65],
  ],
  floor: true,
};
const low = {
  ...high,
  hip: [0, 51],
  shoulder: [39, 46],
  legs: [
    [-31, 55, -62, 58],
    [-29, 55, -59, 58],
  ],
  arms: [
    [19, 45, 24, 65],
    [24, 44, 31, 65],
  ],
};
const forearm = {
  ...high,
  hip: [-5, 51],
  shoulder: [34, 43],
  legs: [
    [-35, 55, -65, 58],
    [-33, 55, -62, 58],
  ],
  arms: [
    [31, 65, 52, 65],
    [35, 65, 57, 65],
  ],
};
const squat = {
  hip: [-17, 28],
  shoulder: [1, -6],
  legs: [
    [12, 31, 0, 62],
    [16, 31, 5, 62],
  ],
  arms: [
    [22, -8, 42, -9],
    [22, -5, 43, -6],
  ],
};
const lunge = {
  hip: [-3, 28],
  shoulder: [0, -10],
  legs: [
    [-22, 55, -51, 58],
    [29, 30, 27, 62],
  ],
  arms: [
    [-13, 8, 0, 23],
    [13, 6, 4, 23],
  ],
};
const supine = {
  hip: [-3, 57],
  shoulder: [-43, 57],
  legs: [
    [15, 30, 28, 62],
    [20, 31, 34, 62],
  ],
  arms: [
    [-22, 62, 0, 63],
    [-21, 64, 2, 64],
  ],
  face: -80,
};
const bridge = {
  ...supine,
  hip: [-7, 39],
  legs: [
    [21, 26, 28, 62],
    [24, 27, 34, 62],
  ],
};
function stride(speed, alternate = false) {
  const reach = [12, 20, 24, 30][speed];
  const lean = [1, 3, 6, 12][speed];
  const hip = [0, speed >= 2 ? 2 : 4];
  const shoulder = [lean, hip[1] - 38];
  const arms =
    speed >= 2
      ? [
          [lean - 19, -21, lean - 6, -6],
          [lean + 9, -15, lean + 28, -25],
        ]
      : [
          [lean - 10, -12, lean - 16, 7],
          [lean + 9, -13, lean + 20, 1],
        ];
  const legs =
    speed >= 2
      ? [
          [-12, 31, -42, 28],
          [reach, 19, reach - 11, 49],
        ]
      : [
          [-reach * 0.65, 33, -reach, 60],
          [reach * 0.6, 32, reach, 62],
        ];
  if (alternate) {
    if (speed >= 2) {
      legs.splice(0, 2, [reach - 3, 22, reach + 6, 50], [-12, 31, -28, 59]);
      arms.splice(
        0,
        2,
        [lean + 8, -13, lean + 29, -23],
        [lean - 20, -22, lean - 9, -6],
      );
    } else {
      legs.splice(
        0,
        2,
        [reach * 0.65, 33, reach, 62],
        [-reach * 0.5, 34, -reach, 60],
      );
      arms.reverse();
    }
  }
  return { hip, shoulder, arms, legs };
}
const bent = {
  ...front,
  shoulder: [-19, -32],
  arms: [
    [-32, -10, -31, 10],
    [3, -51, -15, -64],
  ],
  face: -24,
};
const raised = {
  ...front,
  arms: [
    [-13, -59, -6, -80],
    [13, -59, 6, -80],
  ],
};
const rotate = {
  ...front,
  arms: [
    [-19, -20, -2, -32],
    [19, -20, 2, -32],
  ],
};
const sitting = {
  hip: [-25, 56],
  shoulder: [-23, 18],
  legs: [
    [6, 57, 38, 57],
    [7, 59, 39, 59],
  ],
  arms: [
    [-3, 25, 17, 34],
    [-4, 29, 16, 37],
  ],
  seated: true,
};
const forward = {
  ...sitting,
  shoulder: [0, 27],
  arms: [
    [18, 37, 37, 46],
    [16, 39, 36, 49],
  ],
};
const press = {
  ...front,
  arms: [
    [-32, -36, -32, -57],
    [32, -36, 32, -57],
  ],
};
const row = {
  ...side,
  hip: [-10, 5],
  shoulder: [19, -20],
  legs: [
    [3, 33, -5, 62],
    [8, 32, 2, 62],
  ],
  arms: [
    [15, 1, 14, 20],
    [20, 1, 21, 22],
  ],
};

export const exercises = {
  Отжимания: [
    high,
    low,
    "Держите тело ровно. Согните локти, опустите грудь, затем оттолкнитесь от пола.",
  ],
  Приседания: [
    side,
    squat,
    "Поставьте стопы на ширине плеч. Отведите таз назад, согните колени и плавно встаньте. Пятки остаются на полу.",
  ],
  Планка: [
    forearm,
    null,
    "Поставьте локти под плечи. Удерживайте тело на одной линии от головы до пяток и дышите ровно.",
  ],
  "Обратные выпады": [
    side,
    lunge,
    "Шагните одной ногой назад и согните оба колена. Вернитесь в стойку и смените ногу.",
  ],
  "Ягодичный мост": [
    supine,
    bridge,
    "Лягте на спину, согните колени. Поднимите таз до прямой линии от плеч до колен и опустите.",
  ],
  "Быстрый шаг": [
    stride(1),
    stride(1, true),
    "Идите бодро, помогая себе руками. Ставьте стопу с пятки и перекатывайтесь на носок.",
  ],
  "Лёгкий бег": [
    stride(2),
    stride(2, true),
    "Бегите короткими мягкими шагами в удобном темпе. Расслабьте плечи, согните руки.",
  ],
  "Бег с ускорением": [
    stride(2),
    stride(3, true),
    "Плавно увеличьте частоту шагов. Затем вернитесь к лёгкому бегу.",
  ],
  "Спокойный шаг": [
    stride(0),
    stride(0, true),
    "Замедлите шаг. Опустите плечи, свободно двигайте руками и выровняйте дыхание.",
  ],
  "Боковые наклоны": [
    front,
    bent,
    "Поднимите руку и потянитесь в противоположную сторону. Вернитесь в центр и смените сторону.",
  ],
  "Круги плечами": [
    front,
    {
      ...front,
      shoulder: [0, -42],
      arms: [
        [-21, -22, -19, 0],
        [21, -22, 19, 0],
      ],
      circle: true,
    },
    "Поднимите плечи, отведите их назад и опустите. Сделайте несколько кругов, затем смените направление.",
  ],
  "Повороты корпуса": [
    rotate,
    {
      ...rotate,
      turn: true,
      arms: [
        [-2, -20, 13, -31],
        [21, -22, 10, -33],
      ],
    },
    "Скрестите руки на груди. Плавно поверните плечи вправо и влево, оставляя таз неподвижным.",
  ],
  "Наклон сидя": [
    sitting,
    forward,
    "Сядьте с вытянутыми ногами. Наклонитесь от бёдер, потянитесь руками вдоль ног и выпрямитесь.",
  ],
  "Вытяжение рук": [
    front,
    raised,
    "Поднимите руки над головой, потянитесь вверх без прогиба в пояснице. Плавно опустите руки.",
  ],
  "Сгибание рук": [
    front,
    {
      ...front,
      arms: [
        [-16, -16, -19, -36],
        [16, -16, 19, -36],
      ],
    },
    "Держите локти рядом с корпусом. Согните руки с гантелями, затем медленно опустите.",
    true,
  ],
  "Жим вверх": [
    press,
    {
      ...front,
      arms: [
        [-17, -59, -15, -80],
        [17, -59, 15, -80],
      ],
    },
    "Держите гантели у плеч. Выжмите их вверх, затем плавно верните к плечам.",
    true,
  ],
  "Тяга в наклоне": [
    row,
    {
      ...row,
      arms: [
        [-6, -14, 2, 5],
        [0, -12, 8, 8],
      ],
    },
    "Наклонитесь от бёдер, сохраняя спину ровной. Подтяните гантели к поясу и плавно опустите.",
    true,
  ],
  "Разведение рук": [
    front,
    {
      ...front,
      arms: [
        [-33, -39, -54, -36],
        [33, -39, 54, -36],
      ],
    },
    "Слегка согните локти. Разведите руки с гантелями до уровня плеч, затем опустите.",
    true,
  ],
};
function segment(a, b, width, color) {
  return (
    <path
      d={`M${a} L${b}`}
      stroke={color}
      strokeWidth={width}
      strokeLinecap="round"
    />
  );
}
function Person({ pose: p, x, scale, weights }) {
  const { hip: h, shoulder: s, front } = p;
  const angle = (Math.atan2(s[0] - h[0], h[1] - s[1]) * 180) / Math.PI;
  const face = p.face ?? angle;
  const neck = [
    s[0] + Math.sin((face * Math.PI) / 180) * 16,
    s[1] - Math.cos((face * Math.PI) / 180) * 16,
  ];
  const skin = "#e9976f",
    hair = "#25264b",
    top = "#6352e1";
  function leg(i) {
    const [x, y, a, b] = p.legs[i],
      k = [x, y],
      foot = [a, b],
      dark = i === 0 && !front;
    const hip = [h[0] + (front ? (i ? 5 : -5) : 0), h[1]];
    const tilt = p.seated
      ? -80
      : p.floor || (p === lunge && !i)
        ? 51
        : front && !i
          ? 165
          : 0;
    return (
      <g>
        {segment(hip, k, 13, dark ? "#20254c" : "#343969")}
        {segment(k, foot, 9, dark ? "#20254c" : "#343969")}
        <g
          transform={`translate(${a} ${b}) rotate(${tilt}) scale(1 ${tilt === 165 ? -1 : 1})`}
        >
          <path
            d="M-5 -1h9l7 4q3 1 2 4H-5Z"
            fill={dark ? "#087f79" : "#099e8b"}
          />
          <path d="M-5 7H13" stroke="#fff" strokeWidth="2" />
        </g>
      </g>
    );
  }
  function arm(i) {
    const [x, y, a, b] = p.arms[i],
      elbow = [x, y],
      hand = [a, b],
      dark = !front && !i;
    const shoulder = [
      s[0] + (front ? (i ? 1 : -1) * (p.turn ? 6 : 11) : 0),
      s[1],
    ];
    const short = [(shoulder[0] + x) / 2, (shoulder[1] + y) / 2];
    return (
      <g>
        {segment(shoulder, elbow, 8, dark ? "#ba654d" : skin)}
        {segment(elbow, hand, 6.5, dark ? "#ba654d" : skin)}
        {segment(shoulder, short, 10, dark ? "#4537ab" : top)}
        {p.floor && segment(hand, [a + 7, b], 5, skin)}
        {weights && (
          <g transform={`translate(${a} ${b})`} fill={hair}>
            <rect x="-8" y="-2" width="16" height="4" rx="2" />
            <rect x="-10" y="-5" width="5" height="10" rx="1.8" />
            <rect x="5" y="-5" width="5" height="10" rx="1.8" />
            <circle r="3.5" fill={skin} />
          </g>
        )}
      </g>
    );
  }
  return (
    <g transform={`translate(${x} ${160 - 70 * scale}) scale(${scale})`}>
      {leg(0)}
      {!front && arm(0)}
      {leg(1)}
      {segment(h, s, front ? 23 : 19, top)}
      {segment([h[0] - 4, h[1]], [h[0] + 4, h[1]], 14, "#343969")}
      {segment(s, neck, 8, skin)}
      <g transform={`translate(${neck}) rotate(${face})`}>
        <rect x="-8" y="-9" width="17" height="20" rx="8" fill={skin} />
        <path
          d={
            front && !p.turn
              ? "M-8 3Q-14 -13 0 -12Q13 -12 8 3L6 -4Q-1 -1 -6 -5Z"
              : "M-8 5Q-16 -12 0 -12Q7 -13 11 -7Q7 -3 0 -4L-3 3Z"
          }
          fill={hair}
        />
        <circle cx={front && !p.turn ? 3 : 6} cy="1" r="1" fill={hair} />
        {front && !p.turn ? (
          <circle cx="-3" cy="1" r="1" fill={hair} />
        ) : (
          <path d="M8 -1l3 5H8" fill={skin} />
        )}
      </g>
      {front && arm(0)}
      {arm(1)}
      {p.circle && (
        <g stroke="#07867c" fill="none" strokeWidth="2.5" strokeLinecap="round">
          <path d="M-24 -30a11 11 0 1 1 6 -16l-1 -6m1 6 -6 -1M24 -30a11 11 0 1 0 -6 -16l1 -6m-1 6 6 -1" />
        </g>
      )}
      {p.turn && (
        <path
          d="M-24 -9q22 13 48 0l-9 0m9 0 -4 7"
          fill="none"
          stroke="#07867c"
          strokeWidth="3"
          strokeLinecap="round"
        />
      )}
    </g>
  );
}
export function Movement({ name }) {
  const [a, b, , weights] = exercises[name];
  const scale = a.floor
    ? b
      ? 1.16
      : 1.65
    : a === supine
      ? 1.05
      : a === sitting
        ? 1.4
        : b === raised || a === press || b === bent
          ? 0.92
          : 1.06;
  const lift = a.floor ? -32 : a === supine ? -46 : a === sitting ? -28 : 0;
  return (
    <svg
      viewBox="0 0 400 178"
      role="img"
      aria-label={name}
      className="movement"
    >
      <g transform={`translate(0 ${lift})`}>
        <path
          d={b ? "M15 161H173 M221 161H379" : "M59 161H341"}
          stroke="#c8c6ef"
          strokeWidth="4"
          strokeLinecap="round"
        />
        <Person
          pose={a}
          x={b ? (a === supine ? 108 : 94) : 200}
          scale={scale}
          weights={weights}
        />
        {b && (
          <Person
            pose={b}
            x={a === supine ? 304 : 297}
            scale={scale}
            weights={weights}
          />
        )}
      </g>
      {b && (
        <path
          d="M180 90H211M201 80L211 90L201 100"
          stroke="#7565df"
          fill="none"
          strokeWidth="4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
    </svg>
  );
}
