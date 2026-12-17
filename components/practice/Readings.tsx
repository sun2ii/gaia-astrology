"use client";

import { useMemo, useState } from "react";
import { getAstrologyState } from "@/lib/astrology/engine";
import { houseOf } from "@/lib/astrology/angles";
import { findTransits } from "@/lib/astrology/natal";
import { findUpcomingEvents } from "@/lib/astrology/events";
import { BODY_INFO } from "@/lib/astronomy/solarSystem";
import type { calculateChart } from "@/lib/practice/chart";
import { chineseSign } from "@/lib/practice/chineseZodiac";
import {
  aheadFor,
  comingUp,
  toneOfAspect,
  untilText,
  yearAhead,
  type Tone,
} from "@/lib/practice/comingUp";
import {
  HOUSE_WHERE,
  PLANET_ACTS,
  PLANET_NOUN,
  SIGN_HOW,
} from "@/lib/practice/glance";
import { SIGN_GLYPH } from "@/lib/practice/glyphs";
import { HOUSE_SHORT } from "@/lib/practice/sampleStory";
import { TONE_INFO, TONE_OF } from "@/lib/practice/synastryView";
import { RefLink } from "@/components/learn/RefLink";
import { MoreTabs } from "./AnswerCards";
import { Points } from "./ChartGlance";
import { HouseIcon } from "./HouseIcon";

type Ok = Extract<ReturnType<typeof calculateChart>, { ok: true }>;

/**
 * Readings for one person, by time window: today, this week, the next 30 days, the year.
 *
 *   today  → where the Moon is in their chart + the planets touching their chart right now
 *   week   → the Moon's path through their houses, day by day + the dates in the next 7 days
 *   month  → every date in the next 30 days (New/Full Moon, fast planets, turns, slow-planet hits)
 *   year   → the birthday reading headline + every slow-planet date in the next 12 months
 *
 * Same engines as the monthly letter and the follow-up, so all of it agrees.
 */
export function Readings({ result }: { result: Ok }) {
  const [now] = useState(() => new Date());
  // Flow / blend / friction filter, shared by all four tabs (null = everything).
  const [tone, setTone] = useState<Tone | null>(null);
  const keep = (t?: Tone) => tone === null || t === tone;
  const chart = result.chart;
  const loc = result.birth.location;
  const certain = result.moon.certain;

  const today = useMemo(() => {
    const sky = getAstrologyState(loc, now);
    const moon = sky.planets.find((p) => p.body === "moon")!;
    const house = chart.houses
      ? houseOf(moon.longitude, chart.houses).number
      : null;
    const touching = findTransits(sky, chart)
      .filter(
        (t) =>
          (certain || t.natal !== "moon") &&
          t.orb <= (t.transiting === "moon" ? 4 : 2) &&
          // Outer planet to slow planet: shared by everyone born near them, not personal.
          !(OUTER.includes(t.transiting) && SLOWISH.includes(t.natal)),
      )
      .slice(0, 6);
    const dayStart = new Date(now);
    dayStart.setHours(0, 0, 0, 0);
    const events = findUpcomingEvents(dayStart, 1, chart).filter(
      (e) => e.kind !== "transit",
    );
    return { moonSign: moon.zodiac.sign, house, touching, events };
  }, [chart, loc, now, certain]);

  const week = useMemo(() => {
    const read = aheadFor(chart, now, 7, certain, "week");
    const days = Array.from({ length: 7 }, (_, i) => {
      const d = new Date(now);
      d.setDate(d.getDate() + i);
      if (i > 0) d.setHours(12, 0, 0, 0);
      const moon = getAstrologyState(loc, d).planets.find(
        (p) => p.body === "moon",
      )!;
      return {
        d,
        sign: moon.zodiac.sign,
        house: chart.houses
          ? houseOf(moon.longitude, chart.houses).number
          : null,
      };
    });
    return { read, days };
  }, [chart, loc, now, certain]);

  const month = useMemo(
    () => aheadFor(chart, now, 30, certain, "month"),
    [chart, now, certain],
  );
  const year = useMemo(
    () => ({
      dates: comingUp(chart, now, 365, certain),
      ahead: yearAhead(
        result.birth,
        chart,
        now,
        chineseSign(result.birth.instant),
      ),
    }),
    [chart, now, certain, result.birth],
  );

  const day = (d: Date) =>
    d.toLocaleDateString("en-US", {
      weekday: "short",
      month: "short",
      day: "numeric",
    });

  return (
    <div className="rd">
      <div className="rd-filter">
        <p className="cx-key">
          <button
            type="button"
            className={`cx-tone all${tone === null ? " on" : ""}`}
            onClick={() => setTone(null)}
          >
            All
          </button>
          {(["flow", "blend", "friction"] as Tone[]).map((t) => (
            <button
              key={t}
              type="button"
              className={`cx-tone ${t}${tone === t ? " on" : ""}`}
              onClick={() => setTone(tone === t ? null : t)}
            >
              <i /> {TONE_NAME[t]}
            </button>
          ))}
        </p>
        <small>
          {tone
            ? TONE_HINT[tone]
            : "Showing everything. Pick one to see only the easy, the blended or the hard dates."}
        </small>
      </div>
      <MoreTabs
        tabs={[
          {
            id: "today",
            label: "Today",
            content: (
              <div className="rd-pane">
                <p className="rd-head">
                  {now.toLocaleDateString("en-US", {
                    weekday: "long",
                    month: "long",
                    day: "numeric",
                  })}
                </p>
                <Points
                  points={[
                    {
                      label: "Moon today",
                      text: `in ${today.moonSign}${today.house ? `, crossing their house ${today.house} · ${HOUSE_SHORT[today.house]}` : ""} → feelings run ${SIGN_HOW[today.moonSign]}${today.house ? `, focused on ${HOUSE_WHERE[today.house].replace(/^(in|at) /, "")}` : ""}`,
                    },
                    {
                      label: "Touching their chart",
                      text: today.touching.length
                        ? `${today.touching.length} planet${today.touching.length > 1 ? "s" : ""} right now`
                        : "nothing close today: a quiet day for their chart",
                    },
                  ]}
                />
                {today.touching.filter((t) => keep(toneOfAspect(t.name)))
                  .length ? (
                  <ul className="rd-list">
                    {today.touching
                      .filter((t) => keep(toneOfAspect(t.name)))
                      .map((t) => {
                        const kind = TONE_OF[t.name] ?? "blend";
                        return (
                          <li
                            key={`${t.transiting}-${t.natal}`}
                            style={
                              {
                                "--tc": TONE_INFO[kind].color,
                              } as React.CSSProperties
                            }
                          >
                            <span className="rd-glyphs">
                              <b style={{ color: `var(--p-${t.transiting})` }}>
                                {BODY_INFO[t.transiting].symbol}
                              </b>
                              <em>{t.symbol}</em>
                              <b style={{ color: `var(--p-${t.natal})` }}>
                                {BODY_INFO[t.natal].symbol}
                              </b>
                            </span>
                            <span className="rd-title">
                              Today&rsquo;s{" "}
                              <RefLink planet={t.transiting}>
                                {BODY_INFO[t.transiting].name}
                              </RefLink>{" "}
                              {VERB[t.name] ?? t.name} their{" "}
                              <RefLink planet={t.natal}>
                                {BODY_INFO[t.natal].name}
                              </RefLink>
                            </span>
                            <span className="rd-text">
                              <b className="rd-tag">{TONE_NAME[kind]}</b>
                              <ul className="rd-points">
                                <li>
                                  <b>Brings</b>{" "}
                                  {BRINGS[t.transiting] ?? "focus"}
                                </li>
                                <li>
                                  <b>Effect</b> {BODY_INFO[t.transiting].name}{" "}
                                  {PLANET_ACTS[t.transiting][kind]} their{" "}
                                  {PLANET_NOUN[t.natal]}
                                </li>
                                <li>
                                  <b>Timing</b>{" "}
                                  {timing(t.transiting, t.applying)}
                                </li>
                              </ul>
                            </span>
                          </li>
                        );
                      })}
                  </ul>
                ) : null}
                {today.events.length ? (
                  <Timeline
                    items={(tone ? [] : today.events).map((e) => ({
                      at: e.date,
                      glyph: "✦",
                      color: "var(--gold)",
                      title: e.title,
                      text: e.note,
                    }))}
                    day={day}
                  />
                ) : null}
              </div>
            ),
          },
          {
            id: "week",
            label: "This week",
            content: (
              <div className="rd-pane">
                <p className="rd-head">{week.read.oneLine}</p>
                {chart.houses ? (
                  <div
                    className="rd-moonweek"
                    aria-label="Where the Moon is in their chart each day"
                  >
                    {week.days.map((x) => (
                      <div key={x.d.toISOString()}>
                        <small>
                          {x.d.toLocaleDateString("en-US", {
                            weekday: "short",
                          })}
                        </small>
                        <b>{SIGN_GLYPH[x.sign]}</b>
                        {x.house ? (
                          <RefLink house={x.house}>
                            <HouseIcon n={x.house} /> {HOUSE_SHORT[x.house]}
                          </RefLink>
                        ) : null}
                      </div>
                    ))}
                  </div>
                ) : null}
                <p className="rd-sub">
                  The Moon moves through about three houses a week: the area of
                  life their feelings lean on that day.
                </p>
                <Timeline
                  items={week.read.items.filter((i) => keep(i.tone))}
                  day={day}
                  empty="No exact dates this week."
                />
                <Points
                  points={[{ label: "Try this", text: week.read.tryThis }]}
                />
              </div>
            ),
          },
          {
            id: "month",
            label: "This month",
            content: (
              <div className="rd-pane">
                <p className="rd-head">{month.oneLine}</p>
                <p className="rd-sub">The next 30 days, from today.</p>
                <Timeline
                  items={month.items.filter((i) => keep(i.tone))}
                  day={day}
                  empty="No exact dates in the next 30 days."
                />
                <Points points={[{ label: "Try this", text: month.tryThis }]} />
              </div>
            ),
          },
          {
            id: "year",
            label: "This year",
            content: (
              <div className="rd-pane">
                <p className="rd-head">{year.ahead.headline}</p>
                <Points
                  points={[
                    {
                      label: "Birthday",
                      text: `${day(year.ahead.birthday)} (${untilText(year.ahead.birthday, now)}) · turning ${year.ahead.age}`,
                    },
                    ...year.ahead.lines.map((l) => ({
                      label: l.label,
                      text: l.text,
                    })),
                  ]}
                />
                <h4 className="rd-h">The big dates, next 12 months</h4>
                <Timeline
                  items={year.dates
                    .filter((d) => keep(toneOfAspect(d.aspect)))
                    .flatMap((d) =>
                      d.hits.map((h) => ({
                        at: h,
                        glyph: BODY_INFO[d.body].symbol,
                        color: `var(--p-${d.body})`,
                        title: d.title,
                        text: d.text,
                      })),
                    )}
                  day={day}
                  empty="No slow-planet dates in the next 12 months."
                />
              </div>
            ),
          },
        ]}
      />
    </div>
  );
}

const TONE_NAME: Record<Tone, string> = {
  flow: "Flow",
  blend: "Blend",
  friction: "Friction",
};
const TONE_HINT: Record<Tone, string> = {
  flow: "Flow: a planet in today's sky is helping part of their chart. Things around it come more easily.",
  blend:
    "Blend: a planet in today's sky is sitting right on part of their chart. That part of them is loud and switched on.",
  friction:
    "Friction: a planet in today's sky is pushing on part of their chart. Expect some tension there, and a push to grow.",
};

const OUTER = ["uranus", "neptune", "pluto"];
const SLOWISH = ["jupiter", "saturn", "uranus", "neptune", "pluto"];
const VERB: Record<string, string> = {
  conjunction: "meets",
  sextile: "supports",
  square: "presses on",
  trine: "flows with",
  opposition: "faces",
};

/** What a planet touching their chart today feels like, by the kind of angle. */
/** What each planet in today's sky brings, in plain words. */
const BRINGS: Record<string, string> = {
  sun: "attention and energy",
  moon: "a passing mood",
  mercury: "thoughts, talks and messages",
  venus: "warmth, pleasure and connection",
  mars: "drive, heat and impatience",
  jupiter: "growth, luck and more of everything",
  saturn: "tests, limits and responsibility",
  uranus: "surprises and the urge to change",
  neptune: "dreams, longing and some fog",
  pluto: "deep change and intensity",
};

/** How long it lasts, and whether it is getting stronger or fading. */
function timing(sky: string, applying: boolean): string {
  const span: Record<string, string> = {
    moon: "a few hours",
    sun: "a few days",
    mercury: "a few days",
    venus: "a few days",
    mars: "about a week",
    jupiter: "a few weeks",
    saturn: "a few months",
    uranus: "most of a year",
    neptune: "most of a year",
    pluto: "most of a year",
  };
  const trend =
    sky === "moon"
      ? ""
      : applying
        ? "Getting stronger · "
        : "Starting to fade · ";
  return `${trend}lasts ${span[sky] ?? "a while"}`;
}

function Timeline({
  items,
  day,
  empty,
}: {
  items: {
    at: Date;
    glyph: string;
    color: string;
    title: string;
    text: string;
  }[];
  day: (d: Date) => string;
  empty?: string;
}) {
  if (!items.length) return empty ? <p className="pr-note">{empty}</p> : null;
  const sorted = [...items].sort((a, b) => a.at.getTime() - b.at.getTime());
  return (
    <ol className="rd-time">
      {sorted.map((i, k) => (
        <li key={`${i.at.getTime()}-${k}`}>
          <time>{day(i.at)}</time>
          <b style={{ color: i.color }}>{i.glyph}</b>
          <span>
            <strong>{i.title}</strong>
            <small>{i.text}</small>
          </span>
        </li>
      ))}
    </ol>
  );
}
