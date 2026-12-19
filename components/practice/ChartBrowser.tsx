"use client";

import { houseRulers } from "@/lib/astrology/rulership";
import { RefLink } from "@/components/learn/RefLink";
import { BODY_INFO, type SolarSystemBodyId } from "@/lib/astronomy/solarSystem";
import type { NatalChart } from "@/lib/astrology/natal";
import {
  ELEMENT_INFO,
  PERSONAL,
  SIGN_HOW,
  chartGlance,
  houseWhere,
} from "@/lib/practice/glance";
import { SIGN_GLYPH } from "@/lib/practice/glyphs";
import type { GuideAnswer } from "@/lib/practice/sessionGuide";
import { ChartWheel } from "./ChartWheel";
import { Points } from "./ChartGlance";
import { HouseIcon } from "./HouseIcon";
import { wheelFromChart } from "./wheelProps";

/**
 * Browsing a chart one thing at a time: a list on the left, the one you picked on the right.
 *
 *   Planets: pick a planet → what part of them / how it behaves (sign) / where it shows up (house)
 *   Houses:  pick a house  → what area of life / the sign on it / the planets in it
 *
 * Arrow keys move through the list. Nothing else on the page changes.
 */

type Voice = "you" | "they";

function arrowKeys<T>(items: T[], current: T, pick: (x: T) => void) {
  return (e: React.KeyboardEvent) => {
    const i = items.indexOf(current);
    if (e.key === "ArrowDown" || e.key === "ArrowRight") {
      e.preventDefault();
      pick(items[(i + 1) % items.length]);
    }
    if (e.key === "ArrowUp" || e.key === "ArrowLeft") {
      e.preventDefault();
      pick(items[(i - 1 + items.length) % items.length]);
    }
  };
}

export function PlanetBrowser({
  chart,
  voice = "they",
  selected,
  onSelect,
  answers = [],
  onOpenAnswers,
  onOpenHouse,
}: {
  chart: NatalChart;
  voice?: Voice;
  selected: SolarSystemBodyId;
  onSelect: (b: SolarSystemBodyId) => void;
  answers?: GuideAnswer[];
  onOpenAnswers?: () => void;
  onOpenHouse?: (n: number) => void;
}) {
  const g = chartGlance(chart, { voice });
  const p = g.planets.find((x) => x.body === selected) ?? g.planets[0];
  const order = g.planets.map((x) => x.body);
  const keys = arrowKeys(order, p.body, onSelect);
  const usedIn = answers.filter((a) => a.bodies.includes(p.body));
  const sharing = p.house
    ? g.planets.filter((x) => x.house === p.house && x.body !== p.body)
    : [];
  const w = wheelFromChart(chart);

  return (
    <div className="cb">
      <ul
        className="cb-list"
        role="listbox"
        aria-label="Planets"
        tabIndex={0}
        onKeyDown={keys}
      >
        {g.planets.map((x, i) => (
          <li
            key={x.body}
            className={i === PERSONAL.length ? "cb-split" : undefined}
          >
            {i === PERSONAL.length ? (
              <span className="cb-group">Slower planets</span>
            ) : null}
            <button
              type="button"
              role="option"
              aria-selected={x.body === p.body}
              className={x.body === p.body ? "on" : ""}
              onClick={() => onSelect(x.body)}
              style={{ "--pc": `var(--p-${x.body})` } as React.CSSProperties}
            >
              <b>{BODY_INFO[x.body].symbol}</b>
              <span>{BODY_INFO[x.body].name}</span>
              <small>
                {SIGN_GLYPH[x.sign]} {x.house ? `· ${x.house}` : ""}
              </small>
            </button>
          </li>
        ))}
      </ul>

      <div
        className="cb-detail"
        style={{ "--pc": `var(--p-${p.body})` } as React.CSSProperties}
      >
        <div className="cb-detail-text">
          <p className="cb-title">
            <b>{BODY_INFO[p.body].symbol}</b>
            <RefLink planet={p.body}>{BODY_INFO[p.body].name}</RefLink>
            <em>{p.stands}</em>
          </p>

          <div className="cb-rows">
            <div>
              <span className="cb-k">What</span>
              <strong>{BODY_INFO[p.body].name}</strong>
              <small>{p.stands}</small>
            </div>
            <div
              style={
                { "--el": ELEMENT_INFO[p.element].color } as React.CSSProperties
              }
            >
              <span className="cb-k">How</span>
              <strong className="cb-el">
                <RefLink sign={p.sign}>
                  {SIGN_GLYPH[p.sign]} {p.sign}
                </RefLink>{" "}
                <i>{p.element}</i>
              </strong>
              <small>{p.howLong}</small>
            </div>
            <div>
              <span className="cb-k">Where</span>
              {p.house ? (
                <>
                  <strong>
                    <button
                      type="button"
                      className="cb-link"
                      onClick={() => onOpenHouse?.(p.house!)}
                    >
                      <HouseIcon n={p.house} /> House {p.house} · {p.houseName}
                    </button>
                  </strong>
                  <small>{p.where}</small>
                </>
              ) : (
                <>
                  <strong>House unknown</strong>
                  <small>needs a birth time</small>
                </>
              )}
            </div>
          </div>

          <Points
            points={[
              { label: "In short", text: p.sentence },
              ...(sharing.length
                ? [
                    {
                      label: "Shares with",
                      text: `${sharing.map((s) => BODY_INFO[s.body].name).join(", ")} in the same house`,
                    },
                  ]
                : []),
              ...(PERSONAL.includes(p.body)
                ? []
                : [
                    {
                      label: "Note",
                      text: "a slow planet: people born within a few years share its sign",
                    },
                  ]),
            ]}
          />

          <p className="cb-more">
            <a
              href={`/learn/planets/${p.body}`}
              target="_blank"
              rel="noreferrer"
            >
              All about {BODY_INFO[p.body].name} →
            </a>
            <a
              href={`/learn/signs/${p.sign.toLowerCase()}`}
              target="_blank"
              rel="noreferrer"
            >
              All about {p.sign} →
            </a>
            {p.house ? (
              <a
                href={`/learn/houses/${p.house}`}
                target="_blank"
                rel="noreferrer"
              >
                All about house {p.house} →
              </a>
            ) : null}
          </p>

          {usedIn.length ? (
            <div className="cb-used">
              <span className="cb-k">Used in</span>
              <ul>
                {usedIn.map((a) => (
                  <li key={a.q}>
                    <button
                      type="button"
                      className="cb-link"
                      onClick={onOpenAnswers}
                    >
                      {a.q}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>

        <div className="cb-wheel">
          <ChartWheel
            {...w}
            houseIcons
            hideDegrees
            highlight={{ bodies: [p.body] }}
            selected={p.body}
            onSelectBody={onSelect}
            label="Birth chart"
          />
        </div>
      </div>
    </div>
  );
}

export function HouseBrowser({
  chart,
  voice = "they",
  selected,
  onSelect,
  onOpenPlanet,
}: {
  chart: NatalChart;
  voice?: Voice;
  selected: number;
  onSelect: (n: number) => void;
  onOpenPlanet?: (b: SolarSystemBodyId) => void;
}) {
  const g = chartGlance(chart, { voice });
  if (!g.houses)
    return <p className="pr-note">The houses need a birth time.</p>;
  const h = g.houses.find((x) => x.n === selected) ?? g.houses[0];
  const keys = arrowKeys(
    g.houses.map((x) => x.n),
    h.n,
    onSelect,
  );
  const inHere = g.planets.filter((p) => p.house === h.n);
  const w = wheelFromChart(chart);
  const ruler = chart.houses
    ? houseRulers(chart.houses, chart.planets).find((r) => r.house === h.n)
    : undefined;

  return (
    <div className="cb">
      <ul
        className="cb-list"
        role="listbox"
        aria-label="Houses"
        tabIndex={0}
        onKeyDown={keys}
      >
        {g.houses.map((x) => (
          <li key={x.n}>
            <button
              type="button"
              role="option"
              aria-selected={x.n === h.n}
              className={`${x.n === h.n ? "on" : ""}${x.bodies.length >= 2 ? " key" : x.bodies.length ? "" : " empty"}`}
              onClick={() => onSelect(x.n)}
              style={{ "--pc": "#b9a6ff" } as React.CSSProperties}
            >
              <b>
                <HouseIcon n={x.n} />
              </b>
              <span>
                {x.n} · {x.name}
              </span>
              <small>
                {x.bodies.map((b) => (
                  <i
                    key={b}
                    style={{ color: `var(--p-${b})`, fontStyle: "normal" }}
                  >
                    {BODY_INFO[b].symbol}
                  </i>
                ))}
              </small>
            </button>
          </li>
        ))}
      </ul>

      <div
        className="cb-detail"
        style={{ "--pc": "#b9a6ff" } as React.CSSProperties}
      >
        <div className="cb-detail-text">
          <p className="cb-title">
            <b>
              <HouseIcon n={h.n} />
            </b>
            <RefLink house={h.n}>
              House {h.n} · {h.name}
            </RefLink>
            <em>{houseWhere(h.n, voice)}</em>
          </p>

          <div className="cb-rows">
            <div>
              <span className="cb-k">Area of life</span>
              <strong>{h.name}</strong>
              <small>{houseWhere(h.n, voice)}</small>
            </div>
            <div
              style={
                {
                  "--el": ELEMENT_INFO[SIGN_ELEMENT[h.sign]].color,
                } as React.CSSProperties
              }
            >
              <span className="cb-k">Begins in</span>
              <strong className="cb-el">
                <RefLink sign={h.sign}>
                  {SIGN_GLYPH[h.sign]} {h.sign}
                </RefLink>
              </strong>
              <small>
                {voice === "you" ? "you" : "they"} handle this area{" "}
                {SIGN_HOW[h.sign]}
              </small>
              <small>
                Runs {h.span}. A planet here keeps its own sign.
              </small>
            </div>
            {ruler ? (
              <div>
                <span className="cb-k">Ruler</span>
                <strong>
                  <RefLink planet={ruler.ruler}>
                    {BODY_INFO[ruler.ruler].symbol} {BODY_INFO[ruler.ruler].name}
                  </RefLink>
                </strong>
                <small>
                  rules {h.sign}; it sits in {SIGN_GLYPH[ruler.rulerSign]}{" "}
                  {ruler.rulerSign}
                  {ruler.rulerHouse
                    ? ruler.inOwnHouse
                      ? ", in this house"
                      : `, in house ${ruler.rulerHouse}, so this area is steered from there`
                    : ""}
                </small>
              </div>
            ) : null}
            <div>
              <span className="cb-k">Planets here</span>
              <strong>
                {inHere.length
                  ? `${inHere.length} planet${inHere.length > 1 ? "s" : ""}`
                  : "None"}
              </strong>
              <small>
                {inHere.length >= 2
                  ? "a key house: life pulls hard here"
                  : inHere.length
                    ? "an active area"
                    : "a quieter area, not a missing one"}
              </small>
            </div>
          </div>

          <p className="cb-more">
            <a href={`/learn/houses/${h.n}`} target="_blank" rel="noreferrer">
              All about house {h.n} →
            </a>
            <a
              href={`/learn/signs/${h.sign.toLowerCase()}`}
              target="_blank"
              rel="noreferrer"
            >
              All about {h.sign} →
            </a>
          </p>

          {inHere.length ? (
            <ul className="cb-planets">
              {inHere.map((p) => (
                <li key={p.body}>
                  <button
                    type="button"
                    className="cb-link"
                    onClick={() => onOpenPlanet?.(p.body)}
                    style={{ color: `var(--p-${p.body})` }}
                  >
                    {BODY_INFO[p.body].symbol} {BODY_INFO[p.body].name}
                  </button>
                  <span>
                    {p.stands} · {SIGN_GLYPH[p.sign]} {p.sign}
                  </span>
                </li>
              ))}
            </ul>
          ) : null}
        </div>

        <div className="cb-wheel">
          <ChartWheel
            {...w}
            houseIcons
            hideDegrees
            highlight={{ houses: [h.n], bodies: inHere.map((p) => p.body) }}
            label="Birth chart"
          />
        </div>
      </div>
    </div>
  );
}

const SIGN_ELEMENT: Record<string, "Fire" | "Earth" | "Air" | "Water"> = {
  Aries: "Fire",
  Leo: "Fire",
  Sagittarius: "Fire",
  Taurus: "Earth",
  Virgo: "Earth",
  Capricorn: "Earth",
  Gemini: "Air",
  Libra: "Air",
  Aquarius: "Air",
  Cancer: "Water",
  Scorpio: "Water",
  Pisces: "Water",
};
