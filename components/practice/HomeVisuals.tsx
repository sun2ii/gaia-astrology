/**
 * Drawings for the home page, all plain SVG (no data, no client code).
 * ChartRecipe: how a chart is made, in three plates: the sky (measured) → the wheel (a tradition) → the talk (a conversation).
 * FinalOrbit: the closing cosmos: the ten bodies in their own colours, orbiting the zodiac.
 */

const PLANETS = [
  { g: "☉", c: "var(--p-sun)" },
  { g: "☽", c: "var(--p-moon)" },
  { g: "☿", c: "var(--p-mercury)" },
  { g: "♀", c: "var(--p-venus)" },
  { g: "♂", c: "var(--p-mars)" },
  { g: "♃", c: "var(--p-jupiter)" },
  { g: "♄", c: "var(--p-saturn)" },
  { g: "♅", c: "var(--p-uranus)" },
  { g: "♆", c: "var(--p-neptune)" },
  { g: "♇", c: "var(--p-pluto)" },
];

const T = "︎";
const SIGNS = [
  "♈",
  "♉",
  "♊",
  "♋",
  "♌",
  "♍",
  "♎",
  "♏",
  "♐",
  "♑",
  "♒",
  "♓",
].map((s) => s + T);
const EL = ["#ff8a6a", "#9ad17f", "#f4f1ea", "#6fb8ff"]; // fire, earth, air, water: the order repeats around the zodiac

const polar = (deg: number, r: number) => {
  const a = ((deg - 90) * Math.PI) / 180;
  return [Math.cos(a) * r, Math.sin(a) * r] as const;
};

function SkyPlate() {
  // Planets sit along the ecliptic, the Sun's path, over a horizon.
  const pts = [
    { x: 30, y: 74, p: 0 },
    { x: 62, y: 52, p: 1 },
    { x: 100, y: 40, p: 3 },
    { x: 140, y: 42, p: 4 },
    { x: 176, y: 56, p: 6 },
  ];
  return (
    <svg viewBox="0 0 210 120" className="rc-art" aria-hidden="true">
      {Array.from({ length: 26 }, (_, i) => (
        <circle
          key={i}
          cx={(i * 47) % 205}
          cy={(i * 29) % 95}
          r={i % 5 === 0 ? 0.9 : 0.5}
          fill="#efeadf"
          opacity={0.25 + (i % 3) * 0.2}
        />
      ))}
      <path
        d="M8 86 Q105 10 202 70"
        fill="none"
        stroke="rgba(233,203,142,0.45)"
        strokeDasharray="2 3"
      />
      {pts.map((d, i) => (
        <g
          key={i}
          className="rc-planet"
          style={{ animationDelay: `${i * 0.35}s` }}
        >
          <circle
            cx={d.x}
            cy={d.y}
            r="6.5"
            fill="#05060d"
            stroke={PLANETS[d.p].c}
            strokeWidth="1"
          />
          <text
            x={d.x}
            y={d.y + 3.4}
            textAnchor="middle"
            fontSize="9"
            fill={PLANETS[d.p].c}
          >
            {PLANETS[d.p].g}
          </text>
        </g>
      ))}
      <path d="M0 100 H210" stroke="rgba(239,234,223,0.3)" />
      <text
        x="4"
        y="114"
        fontSize="7"
        fill="rgba(239,234,223,0.5)"
        fontFamily="var(--mono)"
        letterSpacing="1"
      >
        HORIZON · THE MINUTE YOU ARRIVED
      </text>
    </svg>
  );
}

function WheelPlate() {
  return (
    <svg viewBox="-60 -60 120 120" className="rc-art" aria-hidden="true">
      <g className="rc-turn">
        {SIGNS.map((s, i) => {
          const a0 = i * 30;
          const [x1, y1] = polar(a0, 54);
          const [x2, y2] = polar(a0 + 30, 54);
          const [x3, y3] = polar(a0 + 30, 40);
          const [x4, y4] = polar(a0, 40);
          const [tx, ty] = polar(a0 + 15, 47);
          return (
            <g key={i}>
              <path
                d={`M${x1} ${y1} A54 54 0 0 1 ${x2} ${y2} L${x3} ${y3} A40 40 0 0 0 ${x4} ${y4}Z`}
                fill={EL[i % 4]}
                fillOpacity="0.12"
                stroke="rgba(239,234,223,0.12)"
              />
              <text
                x={tx}
                y={ty + 2.6}
                textAnchor="middle"
                fontSize="7.5"
                fill={EL[i % 4]}
              >
                {s}
              </text>
            </g>
          );
        })}
      </g>
      <circle r="40" fill="none" stroke="rgba(239,234,223,0.15)" />
      <path
        d="M-22 14 L18 -24 L26 10Z"
        fill="none"
        stroke="#7fb3ff"
        strokeOpacity="0.7"
      />
      <path d="M-22 14 L26 10" stroke="#ff8a7a" strokeOpacity="0.8" />
      {[
        [-22, 14, 0],
        [18, -24, 3],
        [26, 10, 4],
      ].map(([x, y, p], i) => (
        <circle key={i} cx={x} cy={y} r="3.2" fill={PLANETS[p].c} />
      ))}
    </svg>
  );
}

function TalkPlate() {
  return (
    <svg viewBox="0 0 210 120" className="rc-art" aria-hidden="true">
      <g className="rc-bubble">
        <rect
          x="10"
          y="14"
          width="128"
          height="34"
          rx="12"
          fill="rgba(239,234,223,0.06)"
          stroke="rgba(239,234,223,0.25)"
        />
        <path
          d="M24 48 l-6 9 l14 -9"
          fill="#0b0c16"
          stroke="rgba(239,234,223,0.25)"
        />
        <text
          x="22"
          y="35"
          fontSize="9.5"
          fill="#efeadf"
          fontFamily="var(--serif)"
          fontStyle="italic"
        >
          “Why do I always do this?”
        </text>
      </g>
      <g className="rc-bubble" style={{ animationDelay: "0.8s" }}>
        <rect
          x="64"
          y="64"
          width="136"
          height="38"
          rx="12"
          fill="rgba(233,203,142,0.12)"
          stroke="rgba(233,203,142,0.6)"
        />
        <path
          d="M186 102 l6 9 l-14 -9"
          fill="#14110a"
          stroke="rgba(233,203,142,0.6)"
        />
        <text x="76" y="80" fontSize="8.5" fill="#fff1cf">
          Your Moon is in Pisces: you
        </text>
        <text x="76" y="93" fontSize="8.5" fill="#fff1cf">
          feel everything first. Let’s see.
        </text>
      </g>
    </svg>
  );
}

const STEPS = [
  {
    n: "01",
    tag: "Measured",
    title: "The astronomy",
    line: "Where the Sun, Moon and planets really were, calculated for your minute and place.",
    Art: SkyPlate,
  },
  {
    n: "02",
    tag: "A tradition",
    title: "The meanings",
    line: "Laid on a wheel of twelve signs and twelve life areas, read for thousands of years.",
    Art: WheelPlate,
  },
  {
    n: "03",
    tag: "A conversation",
    title: "The interpretation",
    line: "Ben and you, turning the chart into words for what you already sense.",
    Art: TalkPlate,
  },
];

export function ChartRecipe() {
  return (
    <ol className="rc">
      {STEPS.map(({ n, tag, title, line, Art }) => (
        <li key={n} className="rc-step">
          <div className="rc-frame">
            <Art />
          </div>
          <p className="rc-tag">
            <span>{n}</span> {tag}
          </p>
          <h3>{title}</h3>
          <p className="rc-line">{line}</p>
        </li>
      ))}
    </ol>
  );
}

export function FinalOrbit() {
  return (
    <div className="fo" aria-hidden="true">
      <div className="fo-aurora" />
      <svg viewBox="-300 -300 600 600" className="fo-svg">
        <circle r="250" fill="none" stroke="rgba(239,234,223,0.08)" />
        <circle
          r="196"
          fill="none"
          stroke="rgba(233,203,142,0.18)"
          strokeDasharray="2 6"
        />
        <g className="fo-zodiac">
          {SIGNS.map((s, i) => {
            const [x, y] = polar(i * 30 + 15, 196);
            return (
              <text
                key={i}
                x={x}
                y={y + 5}
                textAnchor="middle"
                fontSize="15"
                fill={EL[i % 4]}
                opacity="0.75"
              >
                {s}
              </text>
            );
          })}
        </g>
        <g className="fo-planets">
          {PLANETS.map((p, i) => {
            const [x, y] = polar(i * 36, 250);
            return (
              <g key={i} transform={`translate(${x} ${y})`}>
                <circle
                  r="16"
                  fill="#05060d"
                  stroke={p.c}
                  strokeOpacity="0.8"
                />
                <circle r="22" fill={p.c} opacity="0.12" />
                <g className="fo-upright">
                  <text y="6" textAnchor="middle" fontSize="17" fill={p.c}>
                    {p.g}
                  </text>
                </g>
              </g>
            );
          })}
        </g>
      </svg>
    </div>
  );
}
