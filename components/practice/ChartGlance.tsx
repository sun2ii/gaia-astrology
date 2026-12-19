"use client";

import { RefLink } from "@/components/learn/RefLink";
import { useEffect, useState } from "react";
import { BODY_INFO, type SolarSystemBodyId } from "@/lib/astronomy/solarSystem";
import { POINT_INFO } from "@/lib/astrology/points";
import type { NatalChart } from "@/lib/astrology/natal";
import type { ZodiacSign } from "@/lib/astrology/types";
import {
  ELEMENT_INFO,
  PERSONAL,
  connections,
  chartGlance,
  elementOf,
  planetsIn,
} from "@/lib/practice/glance";
import { STANDS_FOR } from "@/lib/practice/glance";
import { SIGN_GLYPH } from "@/lib/practice/glyphs";
import type { GuideHouse } from "@/lib/practice/sessionGuide";
import { ChartWheel } from "./ChartWheel";
import { HouseIcon } from "./HouseIcon";
import { ElementGlyph } from "./LearnAtlas";
import { wheelFromChart } from "./wheelProps";

/** A planet named in the text, drawn as its symbol in its own colour: the link back to the chart at a glance. */
export function PlanetChip({
  body,
  sign,
}: {
  body: SolarSystemBodyId;
  sign?: string;
}) {
  return (
    <span
      className="pchip"
      style={{ "--pc": `var(--p-${body})` } as React.CSSProperties}
    >
      <b aria-hidden="true">{BODY_INFO[body].symbol}</b>
      {BODY_INFO[body].name}
      {sign ? ` in ${sign}` : ""}
    </span>
  );
}

/** "Sun in Pisces, Friends house" → the planet chips it comes from, then the rest as a quiet note. */
export function FromChips({
  text,
  chart,
}: {
  text: string;
  chart?: NatalChart;
}) {
  const bodies = planetsIn(text);
  const rising =
    /\b(Aries|Taurus|Gemini|Cancer|Leo|Virgo|Libra|Scorpio|Sagittarius|Capricorn|Aquarius|Pisces) rising\b/.exec(
      text,
    )?.[1] as ZodiacSign | undefined;
  if (!bodies.length && rising)
    return (
      <span className="from-chips">
        <span
          className="pchip"
          style={
            {
              "--pc": ELEMENT_INFO[elementOf(rising)].color,
            } as React.CSSProperties
          }
        >
          <b aria-hidden="true">{SIGN_GLYPH[rising]}</b>
          {rising} rising
        </span>
      </span>
    );
  if (!bodies.length) return <small className="from-note">{text}</small>;
  return (
    <span className="from-chips">
      {bodies.map((b) => (
        <PlanetChip
          key={b}
          body={b}
          sign={chart?.planets.find((p) => p.body === b)?.zodiac.sign}
        />
      ))}
    </span>
  );
}

/**
 * The chart at a glance: the wheel, the four elements with the planets in each, and every planet
 * with its sign, house and what it stands for. Hover an element or a planet to light it on the wheel.
 */
export function ChartGlance({
  chart,
  voice = "you",
  moonSigns = null,
  wheel = true,
  compact = false,
  topOnly = false,
  part,
  onPickBody,
  onPickHouse,
  picked = null,
}: {
  chart: NatalChart;
  voice?: "you" | "they";
  moonSigns?: [string, string] | null;
  wheel?: boolean;
  /** Side-by-side use: wheel, elements and houses only, stacked in one column. */
  compact?: boolean;
  /** Just the overview (wheel, elements, houses): the guide shows the rest in its tabs. */
  topOnly?: boolean;
  /** One focused page: the wheel beside a single topic (the client page shows them one at a time). */
  part?: "glance" | "elements" | "houses" | "lines";
  onPickBody?: (b: SolarSystemBodyId) => void;
  onPickHouse?: (n: number) => void;
  /** The planet open in the tabs below, kept lit on the wheel. */
  picked?: SolarSystemBodyId | null;
}) {
  const brief = compact || topOnly;
  const showEl = !part || part === "elements";
  const showHo = !part || part === "houses";
  const showCx = !part || part === "lines";
  const showMore = part ? part === "glance" : !brief;
  const g = chartGlance(chart, { voice, moonSigns });
  const lines = connections(chart, voice);
  const [lit, setLit] = useState<SolarSystemBodyId[]>([]);
  // One line of the chart in focus (hovered on the wheel or in the list below it).
  const [pair, setPair] = useState<
    [SolarSystemBodyId, SolarSystemBodyId] | null
  >(null);
  const [tone, setTone] = useState<"flow" | "blend" | "friction" | null>(null);
  // Clicked filter: show only flow, only blend or only friction (null = all).
  const [pick, setPick] = useState<"flow" | "blend" | "friction">(
    () =>
      (["flow", "blend", "friction"] as const).find((t) =>
        lines.some((c) => c.tone === t),
      ) ?? "flow",
  );
  const shown = lines.filter((c) => c.tone === pick);
  const [all, setAll] = useState(false);
  // An answer card links here (#gp-mars): open the slow planets if needed and light that planet.
  useEffect(() => {
    const go = () => {
      const m = /^#gp-([a-z]+)$/.exec(window.location.hash);
      if (!m) return;
      const body = m[1] as SolarSystemBodyId;
      if (!PERSONAL.includes(body)) setAll(true);
      setLit([body]);
      window.setTimeout(() => {
        document
          .getElementById(`gp-${body}`)
          ?.scrollIntoView({ behavior: "smooth", block: "center" });
      }, 60);
    };
    go();
    window.addEventListener("hashchange", go);
    return () => window.removeEventListener("hashchange", go);
  }, []);
  const outer = g.planets.filter((p) => !PERSONAL.includes(p.body));
  const max = Math.max(...g.elements.map((e) => e.count), 1);
  const w = wheelFromChart(chart);
  /** A planet's own sign: in Placidus it can differ from the sign its house begins in. */
  const signOf = (b: SolarSystemBodyId) =>
    chart.planets.find((p) => p.body === b)?.zodiac.sign;
  const your = voice === "you" ? "Your" : "Their";

  return (
    <div
      className={`glance${wheel ? "" : " no-wheel"}${compact ? " compact" : ""}${part ? ` focus focus-${part}` : ""}`}
    >
      <div className="glance-top">
        {wheel ? (
          <div className="glance-wheel">
            <ChartWheel
              {...w}
              houseIcons
              hideDegrees
              links
              toned
              onHoverAspect={setPair}
              highlight={
                pair
                  ? { bodies: pair, aspects: [pair] }
                  : tone
                    ? {
                        bodies: [
                          ...new Set(
                            lines
                              .filter((c) => c.tone === tone)
                              .flatMap((c) => [c.a, c.b]),
                          ),
                        ],
                        aspects: lines
                          .filter((c) => c.tone === tone)
                          .map(
                            (c) =>
                              [c.a, c.b] as [
                                SolarSystemBodyId,
                                SolarSystemBodyId,
                              ],
                          ),
                      }
                    : lit.length
                      ? { bodies: lit }
                      : picked
                        ? { bodies: [picked] }
                        : undefined
              }
              onSelectBody={onPickBody}
              selected={picked}
              onHoverBody={(b) => setLit(b ? [b] : [])}
              label="Birth chart"
            />
            {w.points.length ? (
              <p className="wheel-key">
                {w.points.map((p) => (
                  <span key={p.id}>
                    <b>{POINT_INFO[p.id].symbol}</b> {POINT_INFO[p.id].name}
                  </span>
                ))}
                <a href="/learn/concepts/points" target="_blank" rel="noreferrer">
                  What are these?
                </a>
              </p>
            ) : null}
          </div>
        ) : null}
        {showEl ? (
          <div className="glance-elements">
            <h3>{your} elements</h3>
            <ul>
              {g.elements.map((e) => (
                <li
                  key={e.element}
                  style={
                    {
                      "--el": ELEMENT_INFO[e.element].color,
                    } as React.CSSProperties
                  }
                  onMouseEnter={() => setLit(e.bodies)}
                  onMouseLeave={() => setLit([])}
                >
                  <span className="glance-el-name">
                    <ElementGlyph el={e.element.toLowerCase()} />
                    {e.element}
                  </span>
                  <span className="glance-el-count">{e.count}</span>
                  <span className="glance-el-bar" aria-hidden="true">
                    <i style={{ width: `${(e.count / max) * 100}%` }} />
                  </span>
                  <span className="glance-el-planets">
                    {e.bodies.length ? (
                      e.bodies.map((b) => (
                        <span
                          key={b}
                          style={{ color: `var(--p-${b})` }}
                          title={BODY_INFO[b].name}
                        >
                          <RefLink planet={b}>
                            {BODY_INFO[b].symbol} <em>{BODY_INFO[b].name}</em>
                          </RefLink>
                        </span>
                      ))
                    ) : (
                      <span className="glance-none">none</span>
                    )}
                  </span>
                </li>
              ))}
            </ul>
            <Points points={g.elementPoints} />
          </div>
        ) : null}
        {showHo && g.houses ? (
          <div className="glance-houses">
            <h3>
              {your} houses <span>{g.occupied?.length} of 12 hold planets</span>
            </h3>
            {g.houses.some((h) => !h.oneSign) ? (
              <p className="gh-rule">
                Each card shows where the house runs, start → end. A planet
                keeps its own sign, shown after its name, even when the house
                begins in a different one.{" "}
                <a href="/learn/concepts/houses" target="_blank" rel="noreferrer">
                  Why?
                </a>
              </p>
            ) : null}
            <ol>
              {g.houses.map((h) => (
                <li
                  key={h.n}
                  className={
                    h.bodies.length >= 2
                      ? "key"
                      : h.bodies.length
                        ? ""
                        : "empty"
                  }
                  onMouseEnter={() => setLit(h.bodies)}
                  onMouseLeave={() => setLit([])}
                  onClick={onPickHouse ? () => onPickHouse(h.n) : undefined}
                  style={onPickHouse ? { cursor: "pointer" } : undefined}
                  title={`House ${h.n}: ${h.name}, ${h.span}`}
                >
                  <span className="gh-n">
                    <HouseIcon n={h.n} /> {h.n}
                  </span>
                  <span className="gh-name">{h.name}</span>
                  <span className="gh-sign">
                    {h.oneSign ? (
                      <RefLink sign={h.sign}>
                        {SIGN_GLYPH[h.sign]} {h.sign}
                      </RefLink>
                    ) : (
                      <>
                        <RefLink sign={h.sign}>
                          {SIGN_GLYPH[h.sign]} {h.startDegree}°
                        </RefLink>
                        {" → "}
                        <RefLink sign={h.end.sign}>
                          {SIGN_GLYPH[h.end.sign]} {h.end.degree}°
                        </RefLink>
                      </>
                    )}
                  </span>
                  <span className="gh-planets">
                    {h.bodies.map((b) => (
                      <RefLink
                        key={b}
                        planet={b}
                        className="gh-planet"
                        style={
                          { "--pc": `var(--p-${b})` } as React.CSSProperties
                        }
                        title={`${BODY_INFO[b].name}${signOf(b) ? ` in ${signOf(b)}` : ""}: ${STANDS_FOR[b]}`}
                      >
                        <b aria-hidden="true">{BODY_INFO[b].symbol}</b>
                        {BODY_INFO[b].name}
                        {signOf(b) ? (
                          <small className="gh-in">
                            {SIGN_GLYPH[signOf(b)!]}
                          </small>
                        ) : null}
                      </RefLink>
                    ))}
                  </span>
                </li>
              ))}
            </ol>
            {g.housePoints ? <Points points={g.housePoints} /> : null}
          </div>
        ) : null}
      </div>
      {showCx ? (
        <div className="cx">
          <div className="cx-head">
            <h3>The lines in {voice === "you" ? "your" : "their"} chart</h3>
            <p className="cx-key" role="tablist">
              {(["flow", "blend", "friction"] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  className={`cx-tone ${t}${pick === t ? " on" : ""}`}
                  onClick={() => setPick(t)}
                  onMouseEnter={() => setTone(t)}
                  onMouseLeave={() => setTone(null)}
                >
                  <i /> {CX_LABEL[t]}{" "}
                  <b>{lines.filter((c) => c.tone === t).length}</b>
                </button>
              ))}
            </p>
          </div>
          <ul className="cx-explain">
            {(["flow", "blend", "friction"] as const)
              .filter((t) => pick === t)
              .map((t) => (
                <li key={t} className={t}>
                  <b>{CX_LABEL[t]}</b> {CX_EXPLAIN[t]}
                </li>
              ))}
          </ul>
          {shown.length ? (
            <ul className="cx-list">
              {shown.map((c) => {
                const on = pair && pair[0] === c.a && pair[1] === c.b;
                return (
                  <li
                    key={`${c.a}-${c.b}`}
                    className={`${c.tone}${on ? " on" : ""}${tone && tone !== c.tone ? " dim" : ""}`}
                    onMouseEnter={() => setPair([c.a, c.b])}
                    onMouseLeave={() => setPair(null)}
                  >
                    <span className="cx-glyphs">
                      <b style={{ color: `var(--p-${c.a})` }}>
                        {BODY_INFO[c.a].symbol}
                      </b>
                      <em>{c.symbol}</em>
                      <b style={{ color: `var(--p-${c.b})` }}>
                        {BODY_INFO[c.b].symbol}
                      </b>
                    </span>
                    <span className="cx-text">
                      <strong>
                        {c.title} <i className="cx-shape">{c.shape}</i>
                      </strong>
                      <ul className="cx-points">
                        {c.points.map((pt) => (
                          <li key={pt.k}>
                            <b>{pt.k}</b> {pt.v}
                          </li>
                        ))}
                      </ul>
                    </span>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="pr-note">None in this chart.</p>
          )}
        </div>
      ) : null}
      {showMore && !part && g.weights.length ? (
        <div className="glance-weight">
          <h3>Where {voice === "you" ? "your" : "their"} life is weighted</h3>
          <ul>
            {g.weights.map((w) => (
              <li
                key={w.label}
                onMouseEnter={() => setLit(w.bodies)}
                onMouseLeave={() => setLit([])}
              >
                <strong>
                  {w.house ? <HouseIcon n={w.house} /> : null}
                  {w.sign ? `${SIGN_GLYPH[w.sign]} ` : ""}
                  {w.label}
                  <span className="gw-glyphs">
                    {w.bodies.map((b) => (
                      <b key={b} style={{ color: `var(--p-${b})` }}>
                        {BODY_INFO[b].symbol}
                      </b>
                    ))}
                  </span>
                </strong>
                <Points points={w.points} />
              </li>
            ))}
          </ul>
        </div>
      ) : null}
      {!showMore ? null : (
        <div
          className={`glance-pairs${all || part === "glance" ? " all" : ""}`}
        >
          <h3>How to read each planet</h3>
          <p className="glance-pairs-key">
            <span>
              <b>Planet</b> = what part of {voice === "you" ? "you" : "them"}
            </span>
            <span aria-hidden="true">→</span>
            <span>
              <b>Sign</b> = how it behaves
            </span>
            <span aria-hidden="true">→</span>
            <span>
              <b>House</b> = where in life it shows up
            </span>
          </p>
          <ul>
            {g.planets.map((p) => (
              <li
                key={p.body}
                id={`gp-${p.body}`}
                className={`${lit.includes(p.body) ? "lit" : ""}${PERSONAL.includes(p.body) ? "" : " gp-outer"}`}
                onMouseEnter={() => setLit([p.body])}
                onMouseLeave={() => setLit([])}
              >
                <span
                  className="gp-planet"
                  style={
                    { "--pc": `var(--p-${p.body})` } as React.CSSProperties
                  }
                >
                  <b aria-hidden="true">{BODY_INFO[p.body].symbol}</b>
                  <span>
                    <strong>
                      <RefLink planet={p.body}>
                        {BODY_INFO[p.body].name}
                      </RefLink>
                    </strong>
                    <small>{p.stands}</small>
                  </span>
                </span>
                <span className="gp-arrow" aria-hidden="true">
                  →
                </span>
                <span
                  className="gp-sign"
                  style={
                    {
                      "--el": ELEMENT_INFO[p.element].color,
                    } as React.CSSProperties
                  }
                >
                  <strong>
                    <RefLink sign={p.sign}>
                      {SIGN_GLYPH[p.sign]} {p.sign}
                    </RefLink>
                  </strong>
                  <small>{p.howLong}</small>
                </span>
                <span className="gp-arrow" aria-hidden="true">
                  →
                </span>
                <span className="gp-house">
                  {p.house ? (
                    <>
                      <strong>
                        <RefLink house={p.house}>
                          <HouseIcon n={p.house} /> House {p.house} ·{" "}
                          {p.houseName}
                        </RefLink>
                      </strong>
                      <small>{p.where}</small>
                    </>
                  ) : (
                    <>
                      <strong>House unknown</strong>
                      <small>needs a birth time</small>
                    </>
                  )}
                </span>
                <p className="gp-sentence">{p.sentence}</p>
              </li>
            ))}
          </ul>
          {outer.length && part !== "glance" ? (
            <button
              type="button"
              className="gp-more no-print"
              onClick={() => setAll((v) => !v)}
              aria-expanded={all}
            >
              {all
                ? "Show only the 5 personal planets"
                : `+ ${outer.length} slower planets (${outer.map((p) => BODY_INFO[p.body].symbol).join(" ")}): shared by people born around the same time`}
            </button>
          ) : null}
        </div>
      )}
    </div>
  );
}

const CX_LABEL = {
  flow: "Flow",
  blend: "Blend",
  friction: "Friction",
} as const;
const CX_EXPLAIN = {
  flow: "two parts of them work well together. It feels easy and natural, often a talent they take for granted. (△ trine, ⚹ sextile)",
  blend:
    "two planets sit in the same spot, so those two parts of them act as one. Very strong, and it can go either way. (☌ together)",
  friction:
    "two parts of them want different things. It feels like tension or a push and pull, and it is where they grow the most. (□ square, ☍ opposite)",
} as const;

/** Short labelled bullets instead of a paragraph. */
export function Points({
  points,
}: {
  points: { label: string; text: string }[];
}) {
  return (
    <ul className="glance-points">
      {points.map((pt) => (
        <li key={pt.label}>
          <b>{pt.label}</b>
          <span>{pt.text}</span>
        </li>
      ))}
    </ul>
  );
}

/** The twelve life areas: which planets sit in each, in plain words. Shared by the guide and the report. */
export function HouseList({ houses }: { houses: GuideHouse[] }) {
  return (
    <>
      <p className="sg-sub">
        Each house is one area of life. Where planets sit is where life puts its
        weight; empty houses are quieter, not missing.
      </p>
      <ul className="sg-houses">
        {houses.map((h) => (
          <li
            key={h.n}
            className={h.strong ? "strong" : h.planets.length ? "" : "quiet"}
          >
            <HouseIcon n={h.n} />
            <div>
              <strong>
                {h.name} <em>{`${SIGN_GLYPH[h.sign]} ${h.sign}`}</em>
              </strong>
              <p>
                {h.planets.length ? (
                  <span className="from-chips">
                    {h.planets.map((b) => (
                      <PlanetChip key={b} body={b} />
                    ))}
                  </span>
                ) : (
                  "No planets"
                )}
              </p>
              <small>
                {h.covers}. {h.note}
              </small>
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
