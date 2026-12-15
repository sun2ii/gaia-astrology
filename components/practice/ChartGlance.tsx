"use client";

import { useEffect, useState } from "react";
import { BODY_INFO, type SolarSystemBodyId } from "@/lib/astronomy/solarSystem";
import type { NatalChart } from "@/lib/astrology/natal";
import type { ZodiacSign } from "@/lib/astrology/types";
import {
  ELEMENT_INFO,
  PERSONAL,
  chartGlance,
  elementOf,
  planetsIn,
} from "@/lib/practice/glance";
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
}: {
  chart: NatalChart;
  voice?: "you" | "they";
  moonSigns?: [string, string] | null;
  wheel?: boolean;
  /** Side-by-side use: wheel, elements and houses only, stacked in one column. */
  compact?: boolean;
}) {
  const g = chartGlance(chart, { voice, moonSigns });
  const [lit, setLit] = useState<SolarSystemBodyId[]>([]);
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
  const your = voice === "you" ? "Your" : "Their";

  return (
    <div
      className={`glance${wheel ? "" : " no-wheel"}${compact ? " compact" : ""}`}
    >
      <div className="glance-top">
        {wheel ? (
          <div className="glance-wheel">
            <ChartWheel
              {...w}
              houseIcons
              hideDegrees
              highlight={lit.length ? { bodies: lit } : undefined}
              onHoverBody={(b) => setLit(b ? [b] : [])}
              label="Birth chart"
            />
          </div>
        ) : null}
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
                        {BODY_INFO[b].symbol} <em>{BODY_INFO[b].name}</em>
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
        {g.houses ? (
          <div className="glance-houses">
            <h3>
              {your} houses <span>{g.occupied?.length} of 12 hold planets</span>
            </h3>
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
                  title={`House ${h.n}: ${h.name}, in ${h.sign}`}
                >
                  <span className="gh-n">
                    <HouseIcon n={h.n} /> {h.n}
                  </span>
                  <span className="gh-name">{h.name}</span>
                  <span className="gh-sign">
                    {SIGN_GLYPH[h.sign]} {h.sign}
                  </span>
                  <span className="gh-planets">
                    {h.bodies.map((b) => (
                      <b key={b} style={{ color: `var(--p-${b})` }}>
                        {BODY_INFO[b].symbol}
                      </b>
                    ))}
                  </span>
                </li>
              ))}
            </ol>
            {g.housePoints ? <Points points={g.housePoints} /> : null}
          </div>
        ) : null}
      </div>
      {!compact && g.weights.length ? (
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
      {compact ? null : (
        <div className={`glance-pairs${all ? " all" : ""}`}>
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
                    <strong>{BODY_INFO[p.body].name}</strong>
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
                    {SIGN_GLYPH[p.sign]} {p.sign}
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
                        <HouseIcon n={p.house} /> House {p.house} ·{" "}
                        {p.houseName}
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
          {outer.length ? (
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
