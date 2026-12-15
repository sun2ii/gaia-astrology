/**
 * THE FREE CHART — the first taste, for a stranger who is not ready to book.
 *
 * Birthday in, three answers out (their force, what they need, how they love), plus their
 * Chinese zodiac animal. Everything else the reading answers is listed but locked: that list is
 * the reason to book. A birth time and place are optional; without them the rising sign and
 * houses are left out, and a Moon that changed sign that day is shown as "one of two".
 */
import type { City } from "@/lib/astrocartography/cities";
import { getAstrologyState } from "@/lib/astrology/engine";
import { calculateChart } from "./chart";
import { ANIMAL_MEANING, chineseSign } from "./chineseZodiac";
import { buildGuide } from "./sessionGuide";
import type { BirthRecord } from "./types";

const MANILA: City = {
  name: "Manila",
  country: "Philippines",
  lat: 14.5995,
  lon: 120.9842,
  tz: "Asia/Manila",
};

export type FreeChart = {
  first: string;
  big: { sun: string; moon: string; rising: string | null };
  answers: { q: string; a: string; from: string; why: string }[];
  chinese: { animal: string; element: string; known: string };
  /** The questions a full reading answers that the free chart does not. */
  locked: string[];
  /** Plain text of what they saw, sent with the lead so Ben knows. */
  saw: string;
};

export function freeChart({
  name,
  date,
  time,
  place,
  now = new Date(),
}: {
  name: string;
  date: string;
  time?: string;
  place?: City | null;
  now?: Date;
}): FreeChart | null {
  const where = place ?? MANILA;
  const timeKnown = Boolean(time && place);
  const birth: BirthRecord = {
    date,
    time: timeKnown ? time! : "12:00",
    timeKnown,
    timeZone: where.tz ?? "Asia/Manila",
    latitude: String(where.lat),
    longitude: String(where.lon),
    placeLabel: `${where.name}, ${where.country}`,
    verified: false,
  };
  const r = calculateChart(birth);
  if (!r.ok) return null;
  const first = name.trim().split(/\s+/)[0] || "you";
  const today = getAstrologyState(r.birth.location, now);
  const g = buildGuide({
    chart: r.chart,
    today,
    name: first,
    moonCertain: r.moon.certain,
    moonSigns: r.moon.certain ? undefined : (r.moon.signs as [string, string]),
    voice: "you",
  });
  const pick = (re: RegExp) => g.answers.find((a) => re.test(a.q));
  const answers = [pick(/deep down/i), pick(/need/i), pick(/love/i)]
    .filter((a): a is NonNullable<typeof a> => Boolean(a))
    .map((a) => ({ q: a.q, a: a.a, from: a.from, why: a.why }));
  const sun = r.chart.planets.find((p) => p.body === "sun")!.zodiac.sign;
  const moon = r.moon.certain
    ? r.moon.sign
    : `${r.moon.signs[0]} or ${r.moon.signs[1]}`;
  const rising = r.chart.angles?.ascendant.sign ?? null;
  const c = chineseSign(r.birth.instant);

  const locked = [
    ...(rising
      ? ["How do people see you at first?"]
      : ["Your rising sign: how people see you (needs your birth time)"]),
    "What work fits you?",
    "What do you keep struggling with?",
    "What is life asking of you right now?",
    "Your twelve houses: where your life is weighted",
    "Your places on Earth, and your Chinese zodiac in depth",
  ];
  const saw = [
    `${sun} Sun · ${moon} Moon${rising ? ` · ${rising} rising` : ""} · ${c.element} ${c.animal}`,
    ...answers.map((a) => `${a.q} ${a.a}`),
  ].join("\n");

  return {
    first,
    big: { sun, moon, rising },
    answers,
    chinese: {
      animal: c.animal,
      element: c.element,
      known: ANIMAL_MEANING[c.animal].known,
    },
    locked,
    saw,
  };
}
