/**
 * THE BIG THREE — Sun, Moon and Rising, introduced gently to someone meeting their chart for the first time.
 *
 * Three layers stay visibly separate on every card:
 *   Astronomy  → where the body actually was (calculated)
 *   Astrology  → what the tradition says the sign means (symbolic, labelled as such)
 *   Reflection → a question only the visitor can answer
 *
 * Language is conditional throughout ("you may find…"): the chart offers a reading, never a verdict.
 */
import { getNatalChart, type NatalChart } from "@/lib/astrology/natal";
import { SIGN_MEANING } from "@/lib/astrology/interpretations";
import type { ZodiacSign } from "@/lib/astrology/types";
import { SIGN_HOW } from "@/lib/practice/glance";
import { POINT_TEACHING, SIGN_TEACHING } from "@/lib/practice/teaching";
import { instantOf, type BirthMoment } from "./birthMoment";

export type BigPoint = "sun" | "moon" | "rising";

export const POINT_INTRO: Record<
  BigPoint,
  { name: string; glyph: string; title: string; astronomy: string }
> = {
  sun: {
    name: "The Sun",
    glyph: "☉",
    title: "Your sense of identity.",
    astronomy:
      "The Sun moves about one sign a month, so it depends on your birth date.",
  },
  moon: {
    name: "The Moon",
    glyph: "☽",
    title: "Your emotional world.",
    astronomy:
      "The Moon moves fast, about one sign every two and a half days, so it can change sign on the day you were born.",
  },
  rising: {
    name: "The Rising sign",
    glyph: "↑",
    title: "How you approach the world.",
    astronomy:
      "The sign coming up over the eastern horizon at the minute you were born. It changes about every two hours, so it needs your birth time.",
  },
};

const LEAD: Record<BigPoint, string> = {
  sun: "You may find your sense of self grows",
  moon: "You may find you take care of your feelings",
  rising: "You may find you meet new people and places",
};

/** Possible strengths and tensions: offered as possibilities, never as a description of the person. */
export const SIGN_LIGHT: Record<
  ZodiacSign,
  { strengths: [string, string]; tensions: [string, string] }
> = {
  Aries: {
    strengths: ["Courage to go first", "Honest, quick energy"],
    tensions: ["Impatience when things stall", "Acting before listening"],
  },
  Taurus: {
    strengths: [
      "Steadiness others can lean on",
      "A real feel for quality and comfort",
    ],
    tensions: [
      "Resisting change even when it's needed",
      "Digging in when pushed",
    ],
  },
  Gemini: {
    strengths: [
      "Curiosity and quick connections",
      "Making ideas easy to talk about",
    ],
    tensions: [
      "Scattered attention",
      "Talking around a feeling instead of through it",
    ],
  },
  Cancer: {
    strengths: [
      "Deep care for your people",
      "A strong memory for what matters",
    ],
    tensions: ["Taking things personally", "Retreating into a shell when hurt"],
  },
  Leo: {
    strengths: ["Warmth and generosity", "The courage to be seen"],
    tensions: [
      "Needing appreciation to feel okay",
      "Pride getting in the way of asking for help",
    ],
  },
  Virgo: {
    strengths: ["Care in the details", "A wish to be genuinely useful"],
    tensions: ["Self-criticism", "Worrying about getting it wrong"],
  },
  Libra: {
    strengths: ["Fairness and grace with people", "Seeing both sides"],
    tensions: ["Difficulty choosing", "Keeping the peace at your own expense"],
  },
  Scorpio: {
    strengths: ["Loyalty and depth", "Staying with hard truths"],
    tensions: [
      "Holding on too tightly",
      "Guardedness that keeps people at a distance",
    ],
  },
  Sagittarius: {
    strengths: ["Optimism and a big view", "Honesty that frees things up"],
    tensions: ["Restlessness", "Bluntness that lands harder than meant"],
  },
  Capricorn: {
    strengths: ["Patience and responsibility", "Building things that last"],
    tensions: [
      "Carrying too much alone",
      "Being hard on yourself about progress",
    ],
  },
  Aquarius: {
    strengths: ["Original thinking", "Caring about the group and what's fair"],
    tensions: [
      "Seeming distant while feeling a lot",
      "Holding to an idea past its use",
    ],
  },
  Pisces: {
    strengths: ["Imagination and compassion", "Sensing what others feel"],
    tensions: ["Blurred boundaries", "Drifting away from what feels harsh"],
  },
};

export type SignReading = {
  sign: ZodiacSign;
  /** "Water · Mutable · compassionate, dreamy, intuitive" — the tradition, labelled. */
  tradition: string;
  plain: string[];
  strengths: string[];
  tensions: string[];
};

export type BigCard = {
  point: BigPoint;
  /** One sign when known; two or more when the time can't settle it; none when it needs a birth time. */
  signs: SignReading[];
  certainty: "known" | "likely" | "unknown";
  note: string | null;
  question: string;
};

function readSign(point: BigPoint, sign: ZodiacSign): SignReading {
  const m = SIGN_MEANING[sign];
  const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
  return {
    sign,
    tradition: `${cap(m.element)} · ${cap(m.mode)} · ${m.keywords}`,
    plain: [
      `${LEAD[point]} ${SIGN_HOW[sign]}.`,
      SIGN_TEACHING[sign].clientLanguage,
    ],
    strengths: SIGN_LIGHT[sign].strengths,
    tensions: SIGN_LIGHT[sign].tensions,
  };
}

const signOf = (c: NatalChart, body: "sun" | "moon") =>
  c.planets.find((p) => p.body === body)!.zodiac.sign;

export type Discovery = {
  chart: NatalChart;
  cards: BigCard[];
  /** False when the time is unknown: no rising, no houses, no precise horizon. */
  timeKnown: boolean;
};

/** Everything the free birth-chart experience shows, from what the visitor told us. */
export function discover(m: BirthMoment): Discovery | null {
  const instant = instantOf(m);
  if (!instant) return null;
  const location = { latitude: m.city.lat, longitude: m.city.lon };
  const timeKnown = m.time.kind !== "unknown";
  const chart = getNatalChart({
    instant,
    location,
    timeKnown,
    placeLabel: m.city.name,
  });
  const at = (ms: number, known = true) =>
    getNatalChart({ instant: new Date(ms), location, timeKnown: known });

  // Sun: one sign unless the birth fell on the day the Sun changed sign and the time is unknown.
  const sunSigns = new Set<ZodiacSign>([signOf(chart, "sun")]);
  const moonSigns = new Set<ZodiacSign>([signOf(chart, "moon")]);
  const risingSigns = new Set<ZodiacSign>();
  let window: [number, number] | null = null;
  if (m.time.kind === "unknown") {
    const noon = +instant;
    window = [noon - 12 * 3600e3, noon + 12 * 3600e3 - 60e3];
  } else if (m.time.kind === "approximate") {
    window = [
      +instant - m.time.plusMinus * 60e3,
      +instant + m.time.plusMinus * 60e3,
    ];
  }
  if (window) {
    for (let t = window[0]; t <= window[1]; t += 15 * 60e3) {
      const c = at(t, m.time.kind !== "unknown");
      sunSigns.add(signOf(c, "sun"));
      moonSigns.add(signOf(c, "moon"));
      if (c.angles) risingSigns.add(c.angles.ascendant.sign);
    }
    const end = at(window[1], m.time.kind !== "unknown");
    sunSigns.add(signOf(end, "sun"));
    moonSigns.add(signOf(end, "moon"));
    if (end.angles) risingSigns.add(end.angles.ascendant.sign);
  }
  if (chart.angles) risingSigns.add(chart.angles.ascendant.sign);
  // Put the best-guess sign first.
  const ordered = (set: Set<ZodiacSign>, first?: ZodiacSign) =>
    first ? [first, ...[...set].filter((s) => s !== first)] : [...set];

  const why =
    m.time.kind === "unknown"
      ? "without a birth time"
      : "within the time window you gave";
  const card = (
    point: BigPoint,
    signs: ZodiacSign[],
    question: string,
  ): BigCard => ({
    point,
    signs: signs.map((s) => readSign(point, s)),
    certainty:
      signs.length === 0 ? "unknown" : signs.length === 1 ? "known" : "likely",
    note:
      signs.length === 0
        ? "Your rising sign needs a birth time. If you find yours later (a birth certificate, a parent's memory), come back and it will appear."
        : signs.length > 1
          ? `This changed sign ${why}, so it could be either. The first is our best guess.`
          : null,
    question,
  });

  const sun = signOf(chart, "sun");
  const moon = signOf(chart, "moon");
  return {
    chart,
    timeKnown,
    cards: [
      card("sun", ordered(sunSigns, sun), POINT_TEACHING.sun.questions[0]),
      card("moon", ordered(moonSigns, moon), POINT_TEACHING.moon.questions[2]),
      card(
        "rising",
        m.time.kind === "unknown"
          ? []
          : ordered(risingSigns, chart.angles?.ascendant.sign),
        POINT_TEACHING.ascendant.questions[2],
      ),
    ],
  };
}
