/**
 * WHY THEY COME BACK — the dates that give a client a reason to return.
 *
 *   comingUp()     the slow planets (Jupiter → Pluto) reaching an exact angle to the client's chart,
 *                  over the next 12 months, with every exact date (retrograde can make it hit 3 times).
 *   nextBirthday() the exact minute the Sun returns to where it was at birth (the "solar return").
 *   yearAhead()    the birthday reading: the chart for that minute, read as the year to come.
 *   followUp()     the message to send after the call.
 *
 * Method for dates: sample once a day, catch the day the angle becomes exact, then halve the gap
 * down to the minute. Nothing is looked up from a table; everything comes from the ephemeris.
 */
import {
  BODY_INFO,
  geocentricEclipticOfDate,
  longitudeDelta,
  type SolarSystemBodyId,
} from "@/lib/astronomy/solarSystem";
import { angularSeparation } from "@/lib/astrology/aspects";
import { findUpcomingEvents } from "@/lib/astrology/events";
import { SIGN_MEANING } from "@/lib/astrology/interpretations";
import {
  getNatalChart,
  type BirthData,
  type NatalChart,
} from "@/lib/astrology/natal";
import type { AspectName, ZodiacSign } from "@/lib/astrology/types";
import {
  ANIMAL_MEANING,
  animalMatch,
  chineseSign,
  lunarNewYear,
  type ChineseSign,
} from "./chineseZodiac";
import { HOUSE_SHORT, PART } from "./sampleStory";

const DAY = 86_400_000;

export type Point = SolarSystemBodyId | "ascendant" | "midheaven";
type Slow = "jupiter" | "saturn" | "uranus" | "neptune" | "pluto";
const SLOW: Slow[] = ["jupiter", "saturn", "uranus", "neptune", "pluto"];
const POINTS: Point[] = [
  "sun",
  "moon",
  "ascendant",
  "midheaven",
  "mercury",
  "venus",
  "mars",
];
const ASPECTS: { name: AspectName; angle: number }[] = [
  { name: "conjunction", angle: 0 },
  { name: "opposition", angle: 180 },
  { name: "square", angle: 90 },
  { name: "trine", angle: 120 },
];

/** What each slow planet brings, in one word and in plain words. */
export const SLOW_THEME: Record<
  Slow,
  { word: string; brings: string; ask: string }
> = {
  jupiter: {
    word: "Growth",
    brings: "growth, luck and a door opening",
    ask: "What would you say yes to if it came this month?",
  },
  saturn: {
    word: "Pressure",
    brings: "pressure to get serious and build something that lasts",
    ask: "What in your life needs a firmer structure right now?",
  },
  uranus: {
    word: "Change",
    brings: "sudden change and a wish to break free",
    ask: "What do you want to break free from?",
  },
  neptune: {
    word: "Fog",
    brings: "uncertainty, longing and letting go",
    ask: "What are you ready to stop holding on to?",
  },
  pluto: {
    word: "Rebuild",
    brings: "slow, deep rebuilding",
    ask: "What is ending so that something truer can start?",
  },
};

const VERB: Record<AspectName, string> = {
  conjunction: "sits on",
  opposition: "faces",
  square: "presses on",
  trine: "supports",
  sextile: "opens a door for",
};

const pointNoun = (p: Point) =>
  p === "ascendant"
    ? "way of meeting the world"
    : p === "midheaven"
      ? "public life and career"
      : PART[p].noun;
/** Short everyday names for list titles: no astrology words. */
const SHORT: Record<Point, string> = {
  sun: "core self",
  moon: "heart",
  mercury: "mind",
  venus: "love life",
  mars: "drive",
  jupiter: "growth",
  saturn: "discipline",
  uranus: "freedom",
  neptune: "dreams",
  pluto: "depths",
  ascendant: "first impression",
  midheaven: "career",
};

function lon(b: SolarSystemBodyId, t: number) {
  return geocentricEclipticOfDate(BODY_INFO[b].engine, new Date(t)).longitude;
}

function pointLon(chart: NatalChart, p: Point): number | null {
  if (p === "ascendant") return chart.angles?.ascendant.longitude ?? null;
  if (p === "midheaven") return chart.angles?.midheaven.longitude ?? null;
  return chart.planets.find((x) => x.body === p)?.longitude ?? null;
}

/** A function of time that changes sign exactly when the angle is exact. */
function gap(b: SolarSystemBodyId, target: number, angle: number, t: number) {
  const l = lon(b, t);
  if (angle === 0) return longitudeDelta(target, l);
  if (angle === 180) return longitudeDelta(target + 180, l);
  return angularSeparation(l, target) - angle;
}

function bisect(a: number, b: number, test: (t: number) => boolean) {
  let lo = a;
  let hi = b;
  while (hi - lo > 60_000) {
    const mid = (lo + hi) / 2;
    if (test(mid)) hi = mid;
    else lo = mid;
  }
  return hi;
}

export type ComingDate = {
  key: string;
  body: Slow;
  point: Point;
  aspect: AspectName;
  /** Every exact hit inside the window (1, or 3 when the planet turns back and forth). */
  hits: Date[];
  /** The headline, in the client's voice ("your heart"). */
  text: string;
  /** Short label for lists: "Saturn presses on your heart". */
  title: string;
  word: string;
  ask: string;
  tone: "easy" | "hard" | "strong";
};

/** The slow planets' exact angles to this chart from `from`, for `days` days. Pass moonCertain=false to skip the Moon. */
export function comingUp(
  chart: NatalChart,
  from: Date,
  days = 365,
  moonCertain = true,
): ComingDate[] {
  const start = from.getTime();
  const end = start + days * DAY;
  const found = new Map<string, ComingDate>();
  const targets = POINTS.filter((p) => moonCertain || p !== "moon")
    .map((p) => ({ p, l: pointLon(chart, p) }))
    .filter((x): x is { p: Point; l: number } => x.l !== null);

  for (const b of SLOW) {
    // One longitude per day per planet, shared by every point and angle (the expensive part).
    const times: number[] = [];
    const lons: number[] = [];
    for (let t = start; t <= end; t += DAY) {
      times.push(t);
      lons.push(lon(b, t));
    }
    const gapAt = (l: number, target: number, angle: number) =>
      angle === 0
        ? longitudeDelta(target, l)
        : angle === 180
          ? longitudeDelta(target + 180, l)
          : angularSeparation(l, target) - angle;
    for (const { p, l } of targets) {
      for (const a of ASPECTS) {
        let prev = gapAt(lons[0], l, a.angle);
        for (let i = 1; i < times.length; i++) {
          const cur = gapAt(lons[i], l, a.angle);
          if (
            Math.sign(prev) !== Math.sign(cur) &&
            Math.abs(prev) < 10 &&
            Math.abs(cur) < 10
          ) {
            const when = bisect(
              times[i - 1],
              times[i],
              (x) => Math.sign(gap(b, l, a.angle, x)) === Math.sign(cur),
            );
            const key = `${b}-${a.name}-${p}`;
            const item = found.get(key);
            if (item) item.hits.push(new Date(when));
            else {
              const th = SLOW_THEME[b];
              found.set(key, {
                key,
                body: b,
                point: p,
                aspect: a.name,
                hits: [new Date(when)],
                title: `${BODY_INFO[b].name} ${VERB[a.name]} your ${SHORT[p]}`,
                text: `${BODY_INFO[b].name} ${VERB[a.name]} your ${pointNoun(p)}: ${th.brings}.`,
                word: th.word,
                ask: th.ask,
                tone:
                  a.name === "trine"
                    ? "easy"
                    : a.name === "conjunction"
                      ? "strong"
                      : "hard",
              });
            }
          }
          prev = cur;
        }
      }
    }
  }
  return [...found.values()].sort(
    (x, y) => x.hits[0].getTime() - y.hits[0].getTime(),
  );
}

/** The next exact solar return (the Sun back on its birth degree) on or after `from`. */
export function nextBirthday(chart: NatalChart, from: Date): Date {
  const natalSun = chart.planets.find((p) => p.body === "sun")!.longitude;
  const sunGap = (t: number) => longitudeDelta(natalSun, lon("sun", t));
  // The Sun moves about 0.9856° a day: jump close, then walk day by day to the crossing.
  const ahead = (((natalSun - lon("sun", from.getTime())) % 360) + 360) % 360;
  let t = from.getTime() + Math.max(0, ahead / 0.9856 - 3) * DAY;
  let prev = sunGap(t);
  for (let i = 0; i < 10; i++) {
    const next = t + DAY;
    const cur = sunGap(next);
    if (prev < 0 && cur >= 0)
      return new Date(bisect(t, next, (x) => sunGap(x) >= 0));
    prev = cur;
    t = next;
  }
  return new Date(t);
}

/** "in 3 days", "today", "in 2 months". */
export function untilText(d: Date, now: Date): string {
  const days = Math.round((d.getTime() - now.getTime()) / DAY);
  if (days <= 0)
    return days === 0 ? "today" : `${-days} day${days === -1 ? "" : "s"} ago`;
  if (days === 1) return "tomorrow";
  if (days < 45) return `in ${days} days`;
  return `in ${Math.round(days / 30.4)} months`;
}

export type YearAhead = {
  birthday: Date;
  age: number;
  /** "The year of …": the one-line headline. */
  headline: string;
  lines: { label: string; text: string }[];
  dates: ComingDate[];
  lunar: {
    year: number;
    animal: string;
    element: string;
    match: string;
    starts: string;
  };
  questions: string[];
  caveat: string | null;
};

const HOUSE_YEAR: Record<number, string> = {
  1: "you: your body, your look, a fresh start",
  2: "money, earning and what you value",
  3: "learning, writing, conversations and short trips",
  4: "home and family",
  5: "play, love, creativity and joy",
  6: "work routines and health",
  7: "partnership: one person matters a lot this year",
  8: "intimacy, shared money and deep change",
  9: "travel, study and the big questions",
  10: "career and being seen",
  11: "friends, groups and hopes",
  12: "rest, retreat and the inner life",
};

/**
 * The birthday reading. The chart is cast for the minute of the solar return at the birth place
 * (one common convention), and read as the year ahead: the Moon gives the year's feeling, the
 * rising sign its style, and the house the Sun lands in shows where the year happens.
 */
export function yearAhead(
  birth: BirthData,
  natal: NatalChart,
  now: Date,
  client: ChineseSign,
): YearAhead {
  const birthday = nextBirthday(natal, now);
  const sr = getNatalChart({ ...birth, instant: birthday });
  const at = (b: SolarSystemBodyId) => sr.planets.find((p) => p.body === b)!;
  const moonSign = at("moon").zodiac.sign as ZodiacSign;
  const sunHouse = at("sun").house?.number;
  const age = birthday.getUTCFullYear() - birth.instant.getUTCFullYear();

  const lines: YearAhead["lines"] = [
    {
      label: "The year's mood",
      text: `The Moon is in ${moonSign}: a year that feels ${SIGN_MEANING[moonSign].keywords.split(", ").slice(0, 2).join(" and ")}. ${cap(SIGN_MEANING[moonSign].style)}.`,
    },
  ];
  if (sr.angles && sunHouse) {
    lines.push({
      label: "Where it happens",
      text: `The Sun lands in the ${HOUSE_SHORT[sunHouse]} house: this year centres on ${HOUSE_YEAR[sunHouse]}.`,
    });
    lines.push({
      label: "The year's style",
      text: `${sr.angles.ascendant.sign} rising for the year: it asks you to be ${SIGN_MEANING[sr.angles.ascendant.sign].keywords.split(", ").slice(0, 2).join(" and ")}.`,
    });
  }

  const dates = comingUp(natal, birthday, 365).slice(0, 5);
  const big = dates[0];
  const headline = big
    ? `A year of ${SLOW_THEME[big.body].word.toLowerCase()}, felt in your ${pointNoun(big.point)}.`
    : sunHouse
      ? `A year centred on ${HOUSE_YEAR[sunHouse].split(":")[0]}.`
      : `A ${SIGN_MEANING[moonSign].keywords.split(", ")[0]} year.`;

  // The Lunar year that this birthday year runs into.
  const midYear = new Date(birthday.getTime() + 182 * DAY);
  const ly = chineseSign(midYear);
  const m = animalMatch(client.animal, ly.animal);
  const lunar = {
    year: ly.year,
    animal: ly.animal,
    element: ly.element,
    starts: new Date(`${lunarNewYear(ly.year)}T00:00:00Z`).toLocaleDateString(
      "en-US",
      { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" },
    ),
    match:
      ly.animal === client.animal
        ? `Your own animal's year: traditionally a year to go carefully and look after yourself.`
        : m.tone === "easy"
          ? `A friendly year for a ${client.animal}: ${ANIMAL_MEANING[ly.animal].gift} comes easier.`
          : m.tone === "friction"
            ? `The ${ly.animal} sits opposite your ${client.animal}: a year that asks for patience.`
            : `A neutral year for a ${client.animal}.`,
  };

  const questions = [
    big ? big.ask : "What do you want this year to be about?",
    sunHouse
      ? `What do you want from ${HOUSE_YEAR[sunHouse].split(":")[0]} this year?`
      : "Where in your life do you most want things to change this year?",
    "What did last year teach you that you want to keep?",
  ];

  return {
    birthday,
    age,
    headline,
    lines,
    dates,
    lunar,
    questions,
    caveat: birth.timeKnown
      ? null
      : "No birth time: the year's style and where it happens need it, so this reading uses the Moon and the dates only.",
  };
}

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

const fmt = (d: Date) =>
  d.toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
  });

/** The message to send after the call: thanks, what they heard, three things to sit with, and the next date to watch. */
export function followUp({
  first,
  answers,
  questions,
  next,
  birthday,
  price,
  referral,
}: {
  first: string;
  answers: { q: string; a: string }[];
  questions: string[];
  next: ComingDate | null;
  birthday: Date;
  price: string;
  /** The client's referral link and the friend's price, for the P.S. */
  referral?: { link: string; price: string };
}): string {
  const you = (s: string) =>
    s
      .replace(/\btheir\b/g, "your")
      .replace(/\bthey\b/g, "you")
      .replace(/\bthem\b/g, "you");
  return [
    `Hi ${first},`,
    "",
    "Thank you for today. It was a real pleasure to look at your chart with you.",
    "",
    "What we found:",
    ...answers
      .slice(0, 3)
      .map((a) => `- ${you(a.q).replace(/\?$/, "")}: ${a.a}`),
    "",
    "Three things to sit with this week:",
    ...questions.slice(0, 3).map((q, i) => `${i + 1}. ${q}`),
    "",
    ...(next
      ? [`A date to watch, around ${fmt(next.hits[0])}: ${next.text}`, ""]
      : []),
    `Your birthday chart turns over on ${fmt(birthday)}. If you'd like a year-ahead reading around then, just reply to this email (${price}, 30 minutes).`,
    "",
    "Your written report is attached.",
    "",
    "Warmly,",
    "Ben",
    ...(referral
      ? [
          "",
          `P.S. If you know someone who'd enjoy this, here is your link for them: ${referral.link} (their first reading is ${referral.price}).`,
        ]
      : []),
  ].join("\n");
}

/* ---------------- The monthly plan: the month-ahead letter ---------------- */

export type Tone = "flow" | "blend" | "friction";
export type MonthItem = {
  at: Date;
  glyph: string;
  color: string;
  title: string;
  text: string;
  /** For planet-to-chart dates: the kind of angle. New/Full Moons, turns and ingresses have none. */
  tone?: Tone;
};

/** Trine and sextile flow, a conjunction blends, a square or opposition is friction. */
export function toneOfAspect(a: AspectName): Tone {
  return a === "trine" || a === "sextile"
    ? "flow"
    : a === "conjunction"
      ? "blend"
      : "friction";
}
export type MonthAhead = {
  label: string;
  start: Date;
  end: Date;
  items: MonthItem[];
  oneLine: string;
  tryThis: string;
};

const FAST_WORD: Record<AspectName, string> = {
  conjunction: "meets",
  sextile: "gently helps",
  square: "pushes on",
  trine: "flows with",
  opposition: "faces",
};

const FAST_BRINGS: Partial<Record<SolarSystemBodyId, string>> = {
  sun: "a few days of attention and energy",
  mercury: "conversations, messages and thinking about this",
  venus: "warmth, pleasure and connection",
  mars: "energy, drive, and maybe some friction",
  jupiter: "growth and a door opening",
  saturn: "a reality check and a push to commit",
};

/**
 * Everything worth knowing in one calendar month, in plain words: the New and Full Moon,
 * the faster planets touching the chart, planets turning backwards or forwards, and any slow-planet date.
 * Uses the same engine as the live sky (findUpcomingEvents), filtered to what a member would care about.
 */
export function monthAhead(
  chart: NatalChart,
  monthStart: Date,
  moonCertain = true,
): MonthAhead {
  const start = new Date(monthStart.getFullYear(), monthStart.getMonth(), 1);
  const end = new Date(monthStart.getFullYear(), monthStart.getMonth() + 1, 1);
  const days = Math.round((end.getTime() - start.getTime()) / DAY);
  return aheadFor(chart, start, days, moonCertain, "month");
}

/**
 * The same read for any window: the next 7 days, the next 30, a calendar month.
 * `word` goes into the summary line ("A week that flows…").
 */
export function aheadFor(
  chart: NatalChart,
  start: Date,
  days: number,
  moonCertain = true,
  word = "month",
): MonthAhead {
  const end = new Date(start.getTime() + days * DAY);
  const items: MonthItem[] = [];

  for (const e of findUpcomingEvents(start, days, chart)) {
    if (e.kind === "lunation") {
      items.push({
        at: e.date,
        glyph: e.phase === "new" ? "●" : "○",
        color: "var(--p-moon)",
        title: e.title,
        text:
          e.phase === "new"
            ? `A fresh start. Good for beginning something, in the style of ${e.sign}.`
            : `Things come to a head and can be let go. Feelings run high around ${e.sign} themes.`,
      });
    } else if (e.kind === "transit") {
      if (!moonCertain && e.natal === "moon") continue;
      const p = e.natal as Point;
      items.push({
        at: e.date,
        glyph: BODY_INFO[e.body].symbol,
        color: `var(--p-${e.body})`,
        title: `${BODY_INFO[e.body].name} ${FAST_WORD[e.aspect]} your ${SHORT[p]}`,
        text: `${cap(FAST_BRINGS[e.body] ?? "a moment of focus")}, around your ${pointNoun(p)}.`,
        tone: toneOfAspect(e.aspect),
      });
    } else if (
      e.kind === "station" &&
      ["mercury", "venus", "mars"].includes(e.body)
    ) {
      items.push({
        at: e.date,
        glyph: BODY_INFO[e.body].symbol,
        color: `var(--p-${e.body})`,
        title: e.title,
        text: e.toRetrograde
          ? `A slower stretch for ${PART[e.body].noun}: review, redo, don't rush.`
          : `${cap(PART[e.body].noun)} picks up speed again.`,
      });
    } else if (e.kind === "ingress" && e.body === "sun") {
      items.push({
        at: e.date,
        glyph: "☉",
        color: "var(--p-sun)",
        title: e.title,
        text: `${e.sign} season begins for everyone.`,
      });
    } else if (e.kind === "return") {
      items.push({
        at: e.date,
        glyph: "☉",
        color: "var(--p-sun)",
        title: "Your birthday chart",
        text: "The Sun is back where it was when you were born. Time for your year-ahead reading.",
      });
    }
  }
  for (const d of comingUp(chart, start, days, moonCertain)) {
    for (const h of d.hits)
      items.push({
        at: h,
        glyph: BODY_INFO[d.body].symbol,
        color: `var(--p-${d.body})`,
        title: d.title,
        text: d.text,
        tone: toneOfAspect(d.aspect),
      });
  }
  items.sort((a, b) => a.at.getTime() - b.at.getTime());

  const slow = comingUp(chart, start, days, moonCertain)[0];
  const hard = items.filter((i) =>
    /pushes on|faces|presses on|retrograde/.test(i.title),
  ).length;
  const easy = items.filter((i) =>
    /flows with|gently helps|supports/.test(i.title),
  ).length;
  const oneLine = slow
    ? `The big one this ${word}: ${slow.text}`
    : hard > easy
      ? `A ${word} with some friction in it: go steady and don't overcommit.`
      : easy > hard
        ? `A ${word} that flows: a good one to start things and reach out.`
        : `A mixed ${word}: some days push, some days flow.`;
  return {
    label: start.toLocaleDateString("en-US", {
      month: "long",
      year: "numeric",
    }),
    start,
    end,
    items,
    oneLine,
    tryThis: slow
      ? slow.ask
      : `Pick one thing you want this ${word} to be about, and notice where it shows up.`,
  };
}

export function monthAheadText(m: MonthAhead, first: string): string {
  const d = (x: Date) =>
    x.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  return [
    `Hi ${first},`,
    "",
    `Your month ahead: ${m.label}`,
    "",
    m.oneLine,
    "",
    "The dates:",
    ...m.items.map((i) => `- ${d(i.at)}: ${i.title}. ${i.text}`),
    "",
    `One thing to sit with: ${m.tryThis}`,
    "",
    "Let's talk about it on our call this month. And message me any time.",
    "",
    "Warmly,",
    "Ben",
  ].join("\n");
}
