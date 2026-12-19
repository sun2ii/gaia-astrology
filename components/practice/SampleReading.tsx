"use client";

import Link from "next/link";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { BODY_INFO, type SolarSystemBodyId } from "@/lib/astronomy/solarSystem";
import { getAstrologyState } from "@/lib/astrology/engine";
import { houseOf } from "@/lib/astrology/angles";
import { findTransits } from "@/lib/astrology/natal";
import { SIGN_MEANING } from "@/lib/astrology/interpretations";
import { ZODIAC_SIGNS, type ZodiacSign } from "@/lib/astrology/types";
import { calculateChart } from "@/lib/practice/chart";
import { SIGN_GLYPH } from "@/lib/practice/glyphs";
import { buildReading, type Highlight } from "@/lib/practice/reading";
import { SAMPLE_BIRTH, SAMPLE_NAME } from "@/lib/practice/sample";
import type { BirthRecord } from "@/lib/practice/types";
import {
  AREA,
  buildStory,
  HOUSE_SHORT,
  PART,
  type StoryRow,
} from "@/lib/practice/sampleStory";
import { ChartWheel } from "./ChartWheel";
import { HouseIcon } from "./HouseIcon";
import { useNow } from "./useNow";
import { wheelFromChart } from "./wheelProps";

/**
 * The public sample reading: one screen, three columns.
 *
 *   LEGEND (always visible)  |  CHART  |  THE STEP
 *
 * One vocabulary: planets, signs, houses, aspects. One hover rule: point at a planet, a sign
 * or a house anywhere (legend, chart, or a row of the step) and the same three things happen:
 * it lights on the chart, its legend rows light, and the box under the chart says what it is.
 * One switch for time: the birth chart (fixed for life) or today's sky (always moving).
 * A plain planet is a birth planet; a planet in a dashed ring is where that planet is today.
 * The steps are composed in lib/practice/sampleStory.ts from the calculated chart.
 */

type View = "birth" | "today";
const VIEW_LABEL: Record<View, string> = {
  birth: "Birth chart",
  today: "Today's sky",
};
const longDate = (d: Date, timeZone?: string) =>
  d.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone,
  });

/** The one thing currently pointed at. */
type Hot = {
  planets?: SolarSystemBodyId[];
  /** Two planets: today's first one touching the birth second one. */
  transit?: boolean;
  sign?: ZodiacSign;
  house?: number;
  /** A whole layer of the chart (used by the four rows of step one, and the rising sign). */
  layer?: "planets" | "signs" | "houses" | "lines" | "asc";
};

const PLANETS = Object.keys(PART) as SolarSystemBodyId[];
const ASPECT_WORD = {
  conjunction: "sits with",
  sextile: "works easily with",
  trine: "flows with",
  square: "pulls against",
  opposition: "sits opposite",
} as const;
const ASPECT_COLOUR = {
  conjunction: "gold",
  sextile: "blue",
  trine: "blue",
  square: "red",
  opposition: "red",
} as const;

/** Every planet name or symbol in a piece of text, in that planet's colour (the one it has on the chart). */
const PLANET_WORDS: Record<string, SolarSystemBodyId> = {};
for (const id of PLANETS) {
  PLANET_WORDS[BODY_INFO[id].name] = id;
  PLANET_WORDS[BODY_INFO[id].symbol] = id;
}
const PLANET_RE = new RegExp(
  `(${Object.keys(PLANET_WORDS)
    .map((w) => (/^[A-Za-z]+$/.test(w) ? `\\b${w}\\b` : w))
    .join("|")})`,
  "g",
);
function colorize(text: string) {
  return text.split(PLANET_RE).map((part, i) =>
    PLANET_WORDS[part] ? (
      <span key={i} className={`pt p-${PLANET_WORDS[part]}`}>
        {part}
      </span>
    ) : (
      part
    ),
  );
}

function hotFromRow(row: StoryRow, transit: boolean): Hot | null {
  if (row.house) return { house: row.house };
  if (transit && row.body && row.body2)
    return { planets: [row.body, row.body2], transit: true };
  if (row.body)
    return { planets: row.body2 ? [row.body, row.body2] : [row.body] };
  if (row.focus) return { layer: row.focus };
  return null;
}

function Row({
  row,
  onHot,
  transit,
}: {
  row: StoryRow;
  onHot: (hot: Hot | null) => void;
  transit: boolean;
}) {
  const hot = hotFromRow(row, transit);
  const hover = hot
    ? { onMouseEnter: () => onHot(hot), onMouseLeave: () => onHot(null) }
    : {};
  return (
    <li
      className={`ss-row${row.body ? ` p-${row.body}` : ""}${row.tone ? ` tone-${row.tone}` : ""}${row.house ? " area" : ""}${hot ? " hoverable" : ""}`}
      {...hover}
    >
      <span
        className={`ss-mark${row.mark.length > 2 ? " small" : ""}`}
        aria-hidden="true"
      >
        {row.house ? (
          <HouseIcon n={row.house} />
        ) : row.focus === "houses" && row.mark !== "○" ? (
          <HouseIcon n={4} />
        ) : (
          colorize(row.mark)
        )}
      </span>
      <div>
        <p className="ss-head">
          <strong>{row.label}</strong>
          {row.tag ? <span>{colorize(row.tag)}</span> : null}
        </p>
        <p className="ss-text">{row.text}</p>
      </div>
    </li>
  );
}

/**
 * Used twice: on the public sample page (Ben's own chart, the defaults) and in the studio's
 * screen-share view, where `birth` and `name` are a client's and `end` replaces the booking button.
 */
export function SampleReading({
  about,
  birth = SAMPLE_BIRTH,
  name = SAMPLE_NAME,
  end,
}: {
  about?: React.ReactNode;
  birth?: BirthRecord;
  name?: string;
  end?: React.ReactNode;
}) {
  const [index, setIndex] = useState(0);
  const [hot, setHot] = useState<Hot | null>(null);
  // The switch above the chart. A choice lasts for the step it was made on.
  const [pick, setPick] = useState<{ step: string; view: View } | null>(null);
  const textRef = useRef<HTMLDivElement>(null);
  const now = useNow();
  const result = useMemo(() => calculateChart(birth), [birth]);
  // Today's sky feeds the "Right now" step, so the story is composed on the client only.
  const steps = useMemo(
    () =>
      result.ok && now
        ? buildStory(result.chart, buildReading({ result, name, now }), name)
        : null,
    [result, now, name],
  );
  const today = useMemo(
    () =>
      result.ok && now ? getAstrologyState(result.birth.location, now) : null,
    [result, now],
  );
  const count = steps?.length ?? 0;
  const go = useCallback(
    (i: number) => setIndex(Math.max(0, Math.min(count - 1, i))),
    [count],
  );

  // Left and right arrow keys turn the page.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const el = e.target as HTMLElement | null;
      if (
        el &&
        (el.tagName === "INPUT" ||
          el.tagName === "TEXTAREA" ||
          el.isContentEditable)
      )
        return;
      setIndex((i) =>
        Math.max(0, Math.min(count - 1, i + (e.key === "ArrowRight" ? 1 : -1))),
      );
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [count]);

  // The step must fit the window with nothing to scroll. On a short window the least
  // essential pieces drop out in order (data-trim="1" first) until it fits.
  const stepId = steps?.[index]?.id;
  useLayoutEffect(() => {
    const box = textRef.current;
    if (!box || !stepId) return;
    const fit = () => {
      const trims = Array.from(
        box.querySelectorAll<HTMLElement>("[data-trim]"),
      ).sort((a, b) => Number(a.dataset.trim) - Number(b.dataset.trim));
      trims.forEach((el) => (el.hidden = false));
      if (!window.matchMedia("(min-width: 1024px)").matches) return; // phones scroll the page normally
      for (const el of trims) {
        if (box.scrollHeight <= box.clientHeight + 1) break;
        el.hidden = true;
      }
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(box);
    return () => ro.disconnect();
  }, [stepId]);

  if (!result.ok || !steps || !today || !now)
    return <div className="sr" aria-busy="true" />;
  const { chart } = result;
  const step = steps[index];
  const prev = steps[index - 1];
  const next = steps[index + 1];
  // Step 6 is about today's sky, so it opens there; every other step opens on the birth chart.
  const view: View =
    pick?.step === step.id ? pick.view : step.id === "now" ? "today" : "birth";
  const whose = `${name}'s`;

  const at = (b: SolarSystemBodyId) => chart.planets.find((p) => p.body === b)!;
  const nowAt = (b: SolarSystemBodyId) =>
    today.planets.find((p) => p.body === b)!;
  const houseSign = (n: number) =>
    chart.houses?.find((h) => h.number === n)?.sign;
  /** The house a longitude falls in (houses are not signs: a sign can straddle two houses). */
  const houseAt = (lon: number) =>
    chart.houses ? houseOf(lon, chart.houses).number : undefined;
  const birthInHouse = (n: number) =>
    chart.planets.filter((p) => p.house?.number === n).map((p) => p.body);
  const todayInHouse = (n: number) =>
    today.planets.filter((p) => houseAt(p.longitude) === n).map((p) => p.body);
  const birthIn = (z?: string) =>
    z
      ? chart.planets.filter((p) => p.zodiac.sign === z).map((p) => p.body)
      : [];
  const todayIn = (z?: string) =>
    z
      ? today.planets.filter((p) => p.zodiac.sign === z).map((p) => p.body)
      : [];
  const names = (list: SolarSystemBodyId[]) =>
    list.map((x) => BODY_INFO[x].name).join(", ");
  const areaOf = (n: number) =>
    n === 1
      ? "how they come across"
      : n === 12
        ? "their inner life"
        : AREA[n].toLowerCase();
  const links = findTransits(today, chart)
    .filter((t) => t.transiting !== "moon")
    .slice(0, 5)
    .map((t) => ({ from: t.transiting, to: t.natal, name: t.name }));

  /* What the pointed-at thing is, resolved against the switch. */
  const hotSign = hot?.sign ?? (hot?.house ? houseSign(hot.house) : undefined);
  const moving = hot?.transit ? hot.planets![0] : null;
  const touched = hot?.transit ? hot.planets![1] : null;
  const single = hot?.planets && !hot.transit ? hot.planets : null;
  const singleToday = Boolean(single && view === "today");

  /* What the chart shows: the thing pointed at, or else what the step is about. */
  let highlight: Highlight =
    view === "birth"
      ? step.highlight
      : step.id === "now"
        ? {
            bodies: step.rows.flatMap((r) =>
              r.body && r.body2 ? [r.body] : [],
            ),
          }
        : {};
  if (hot?.transit) {
    highlight = { bodies: [view === "today" ? moving! : touched!] };
  } else if (single) {
    highlight = {
      bodies: single,
      aspects:
        single.length === 2 && view === "birth" ? [[single[0], single[1]]] : [],
    };
  } else if (hotSign) {
    highlight = {
      ...(hot?.house ? { houses: [hot.house] } : {}),
      bodies: hot?.house
        ? view === "today"
          ? todayInHouse(hot.house)
          : birthInHouse(hot.house)
        : view === "today"
          ? todayIn(hotSign)
          : birthIn(hotSign),
    };
  } else if (hot?.layer) {
    highlight = {};
  }

  /* Which legend rows are lit: the same thing, seen from the legend's side. */
  const litPlanets = new Set<SolarSystemBodyId>(highlight.bodies ?? []);
  const placedAt = hot?.transit
    ? [nowAt(moving!), at(touched!)]
    : single
      ? single.map((x) => (singleToday ? nowAt(x) : at(x)))
      : [];
  const placed = placedAt.map((p) => p.zodiac.sign);
  const litSigns = new Set<string>(hot?.sign ? [hot.sign] : placed);
  const litHouses = new Set<number>(
    hot?.house
      ? [hot.house]
      : hot?.planets
        ? placedAt.flatMap((p) => houseAt(p.longitude) ?? [])
        : view === "today"
          ? []
          : (step.highlight.houses ?? []),
  );
  const group = (c: "planets" | "signs" | "houses" | "aspects") =>
    step.concepts.includes(c) ? " on" : "";

  /* The box under the chart. A planet is always read the same way: planet + sign + house = one sentence. */
  let detail: { head: React.ReactNode; body: string; note?: string } = {
    head: "Point at anything",
    body: "A planet, a sign or a house: on the chart, in the legend, or in a row on the right.",
  };
  const formula = (
    b: SolarSystemBodyId,
    z: ZodiacSign,
    n?: number,
    lead?: string,
  ) => (
    <>
      {lead ? <small>{lead} </small> : null}
      {colorize(`${BODY_INFO[b].symbol} ${BODY_INFO[b].name}`)}
      <i> + </i>
      <span
        className={`el-${SIGN_MEANING[z].element}`}
      >{`${SIGN_GLYPH[z]} ${z}`}</span>
      {n ? (
        <>
          <i> + </i>
          <span className="area">
            <HouseIcon n={n} /> {HOUSE_SHORT[n]}
          </span>
        </>
      ) : null}
    </>
  );
  const style = (z: ZodiacSign) =>
    String(SIGN_MEANING[z].keywords).split(",")[0].trim();
  if (hot?.transit && moving && touched) {
    const link = links.find((l) => l.from === moving && l.to === touched);
    detail = {
      head: colorize(
        `Today's ${BODY_INFO[moving].name} → ${whose} ${BODY_INFO[touched].name}`,
      ),
      body: link
        ? `Today's ${BODY_INFO[moving].name} ${ASPECT_WORD[link.name]} ${whose} ${PART[touched].noun} (${BODY_INFO[touched].name}).`
        : `Today's ${BODY_INFO[moving].name} is lined up with ${whose} ${PART[touched].noun} (${BODY_INFO[touched].name}).`,
    };
  } else if (single?.length === 1 && singleToday) {
    const p = nowAt(single[0]);
    const n = houseAt(p.longitude);
    const link = links.find((l) => l.from === p.body);
    detail = {
      head: formula(p.body, p.zodiac.sign, n, "Today"),
      body: `Today, ${BODY_INFO[p.body].name} (${PART[p.body].label.toLowerCase()}) is in ${p.zodiac.sign}${n ? `, passing through ${whose} ${HOUSE_SHORT[n].toLowerCase()} house` : ""}.${link ? ` Right now it ${ASPECT_WORD[link.name]} their ${BODY_INFO[link.to].name}.` : ""}`,
    };
  } else if (single?.length === 1) {
    const p = at(single[0]);
    const n = p.house?.number;
    detail = {
      head: formula(p.body, p.zodiac.sign, n),
      body: `${whose} ${PART[p.body].noun} (${BODY_INFO[p.body].name}) is ${style(p.zodiac.sign)} (${p.zodiac.sign})${n ? ` and shows up in ${areaOf(n)}` : ""}.`,
      note: `Fixed at birth · ${Math.floor(p.zodiac.degree)}° of ${p.zodiac.sign}${p.retrograde ? " · moving backwards" : ""}`,
    };
  } else if (single?.length === 2) {
    const [a, b] = single;
    const asp = chart.aspects.find(
      (x) => x.bodies.includes(a) && x.bodies.includes(b),
    );
    detail = {
      head: colorize(`${BODY_INFO[a].name} + ${BODY_INFO[b].name}`),
      body: asp
        ? `An aspect: ${whose} ${PART[a].noun} (${BODY_INFO[a].name}) ${ASPECT_WORD[asp.name]} their ${PART[b].noun} (${BODY_INFO[b].name}). It shows as a ${ASPECT_COLOUR[asp.name]} line.`
        : `${BODY_INFO[a].name} and ${BODY_INFO[b].name}.`,
    };
  } else if (hotSign) {
    const birthHere = hot?.house ? birthInHouse(hot.house) : birthIn(hotSign);
    const todayHere = hot?.house ? todayInHouse(hot.house) : todayIn(hotSign);
    const who =
      view === "today"
        ? todayHere.length
          ? `Here today: ${names(todayHere)}.`
          : "No planets here today."
        : birthHere.length
          ? `Birth planets here: ${names(birthHere)}.`
          : "No birth planets here.";
    detail = hot?.house
      ? {
          head: (
            <span className="area">
              <HouseIcon n={hot.house} /> {`${HOUSE_SHORT[hot.house]} house`}
            </span>
          ),
          body: `${AREA[hot.house]}. In this chart it begins in ${hotSign}, set by the birth time and place. ${who}`,
        }
      : {
          head: (
            <span
              className={`el-${SIGN_MEANING[hotSign].element}`}
            >{`${SIGN_GLYPH[hotSign]} ${hotSign} · ${SIGN_MEANING[hotSign].element} sign`}</span>
          ),
          body: `Style: ${SIGN_MEANING[hotSign].keywords}. ${who}`,
        };
  } else if (hot?.layer === "asc") {
    detail = {
      head: "Rising sign (ASC)",
      body: `The sign coming up over the horizon at birth: ${chart.angles?.ascendant.sign ?? "unknown"}. It is the left-hand line, where the first house begins.`,
    };
  } else if (hot?.layer === "planets") {
    detail = {
      head: "Planets",
      body: "The ten coloured symbols inside the rings. Each one is a part of a person.",
    };
  } else if (hot?.layer === "signs") {
    detail = {
      head: "Signs",
      body: "The outer ring: twelve slices, each with its own style. Colour shows the element: fire, earth, air or water.",
    };
  } else if (hot?.layer === "houses") {
    detail = {
      head: "Houses",
      body: "The violet ring of twelve symbols: twelve areas of life. Brighter houses hold a planet.",
    };
  } else if (hot?.layer === "lines") {
    detail = {
      head: "Aspects",
      body: "The lines between planets. Blue: they flow. Red: they pull. Gold: they act as one.",
    };
  }

  const natalWheel = wheelFromChart(chart);
  const todayBodies = today.planets.map((p) => ({
    id: p.body,
    longitude: p.longitude,
    retrograde: p.retrograde,
    sign: p.zodiac.sign,
  }));
  const stamp =
    view === "birth"
      ? `${whose} chart · stamped ${longDate(new Date(`${birth.date}T00:00:00Z`), "UTC")}${birth.timeKnown ? ` · ${new Date(`2000-01-01T${birth.time}:00Z`).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", timeZone: "UTC" })}` : ""}`
      : `Today's sky · ${longDate(now)} · moves every day`;

  return (
    <div className="sr">
      <div className="sr-body">
        {/* ---------- Legend: always visible ---------- */}
        <aside className="lg" aria-label="Legend">
          <p className="lg-title">Legend</p>

          <section className={`lg-group${group("planets")}`}>
            <h3
              onMouseEnter={() => setHot({ layer: "planets" })}
              onMouseLeave={() => setHot(null)}
            >
              Planets <small>parts of a person</small>
            </h3>
            <ul>
              {PLANETS.map((b) => (
                <li
                  key={b}
                  className={`p-${b}${litPlanets.has(b) ? " on" : ""}`}
                  onMouseEnter={() => setHot({ planets: [b] })}
                  onMouseLeave={() => setHot(null)}
                >
                  <span className="lg-mark pt">{BODY_INFO[b].symbol}</span>
                  <strong>{BODY_INFO[b].name}</strong>
                  <em>{PART[b].label.toLowerCase()}</em>
                </li>
              ))}
            </ul>
            <p className="lg-key time">
              <span>☉ at birth</span>
              <span>
                <b className="ring">☉</b> today
              </span>
            </p>
          </section>

          <section className={`lg-group${group("signs")}`}>
            <h3
              onMouseEnter={() => setHot({ layer: "signs" })}
              onMouseLeave={() => setHot(null)}
            >
              Signs <small>the style</small>
            </h3>
            <ul className="two">
              {ZODIAC_SIGNS.map((z) => (
                <li
                  key={z}
                  className={litSigns.has(z) ? "on" : ""}
                  onMouseEnter={() => setHot({ sign: z })}
                  onMouseLeave={() => setHot(null)}
                >
                  <span className={`lg-mark el-${SIGN_MEANING[z].element}`}>
                    {SIGN_GLYPH[z]}
                  </span>
                  <strong>{z}</strong>
                </li>
              ))}
            </ul>
            <p className="lg-key">
              <span className="el-fire">● fire</span>{" "}
              <span className="el-earth">● earth</span>{" "}
              <span className="el-air">● air</span>{" "}
              <span className="el-water">● water</span>
            </p>
          </section>

          <section className={`lg-group${group("houses")}`}>
            <h3
              onMouseEnter={() => setHot({ layer: "houses" })}
              onMouseLeave={() => setHot(null)}
            >
              Houses <small>where in life</small>
            </h3>
            <ul className="two">
              {Object.entries(HOUSE_SHORT).map(([n, name]) => (
                <li
                  key={n}
                  className={litHouses.has(Number(n)) ? "on" : ""}
                  onMouseEnter={() => setHot({ house: Number(n) })}
                  onMouseLeave={() => setHot(null)}
                >
                  <span className="lg-mark area">
                    <HouseIcon n={Number(n)} />
                  </span>
                  <strong>{name}</strong>
                </li>
              ))}
            </ul>
          </section>

          <section className={`lg-group${group("aspects")}`}>
            <h3
              onMouseEnter={() => setHot({ layer: "lines" })}
              onMouseLeave={() => setHot(null)}
            >
              Aspects <small>lines between planets</small>
            </h3>
            <p className="lg-key lines">
              <span className="flow">━ flow</span>{" "}
              <span className="pull">━ pull</span>{" "}
              <span className="fuse">━ fused</span>
            </p>
          </section>
          {about}
        </aside>

        {/* ---------- Chart ---------- */}
        <figure className="sr-visual" data-focus={hot?.layer ?? undefined}>
          <div className="sr-view">
            <div
              className="sr-switch"
              role="group"
              aria-label="Which sky to show"
            >
              {(Object.keys(VIEW_LABEL) as View[]).map((v) => (
                <button
                  key={v}
                  type="button"
                  className={view === v ? "on" : ""}
                  aria-pressed={view === v}
                  onClick={() => setPick({ step: step.id, view: v })}
                >
                  {VIEW_LABEL[v]}
                </button>
              ))}
            </div>
            <p className="sr-stamp">{stamp}</p>
          </div>
          <ChartWheel
            {...natalWheel}
            bodies={view === "today" ? todayBodies : natalWheel.bodies}
            points={[]}
            aspects={view === "birth" ? natalWheel.aspects : []}
            ringed={view === "today"}
            highlight={highlight}
            focusSign={hot?.sign ?? null}
            onHoverBody={(b) => setHot(b ? { planets: [b] } : null)}
            onHoverSign={(z) => setHot(z ? { sign: z } : null)}
            onHoverHouse={(n) => setHot(n ? { house: n } : null)}
            houseIcons
            hideDegrees
            selected={single?.length === 1 ? single[0] : null}
            label={`${name}'s ${view === "today" ? "chart with today's sky" : "birth chart"}: ${step.short}`}
          />
          <figcaption className="sr-detail" aria-live="polite">
            <strong>{detail.head}</strong>
            <span>{detail.body}</span>
            {detail.note ? <em>{detail.note}</em> : null}
          </figcaption>
        </figure>

        {/* ---------- The step ---------- */}
        <div className="sr-text" ref={textRef}>
          <div key={step.id} className="sr-page">
            <p className="sr-step">
              Step {index + 1} of {count}
            </p>
            <h2 className="sr-title">{step.title}</h2>
            <ul className="ss-rows">
              {step.rows.map((r) => (
                <Row
                  key={r.label + r.mark}
                  row={r}
                  onHot={setHot}
                  transit={step.id === "now"}
                />
              ))}
            </ul>

            <p className="ss-takeaway" data-trim="1">
              <span>In one line</span>
              {step.takeaway}
            </p>
            {!end && index === 0 ? (
              <Link href="/readings/book" className="ss-book">
                Get your own four answers →
              </Link>
            ) : null}
          </div>
        </div>
      </div>

      <nav className="sr-bar" aria-label="Steps">
        <button
          type="button"
          className="pr-btn"
          onClick={() => go(index - 1)}
          disabled={!prev}
        >
          ← <span className="sr-bar-label">{prev ? prev.short : "Start"}</span>
        </button>
        <ol className="sr-dots">
          {steps.map((s, i) => (
            <li key={s.id}>
              <button
                type="button"
                className={i === index ? "on" : i < index ? "done" : ""}
                onClick={() => go(i)}
                title={s.short}
                aria-label={`Step ${i + 1}: ${s.short}`}
                aria-current={i === index ? "step" : undefined}
              />
            </li>
          ))}
        </ol>
        {next ? (
          <button
            type="button"
            className="pr-cta"
            onClick={() => go(index + 1)}
          >
            <span className="sr-bar-label">Next: {next.short}</span> →
          </button>
        ) : (
          (end ?? (
            <Link href="/readings/book" className="pr-cta">
              Book your own reading →
            </Link>
          ))
        )}
      </nav>
    </div>
  );
}
