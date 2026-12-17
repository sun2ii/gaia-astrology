/**
 * LEARN · DEEP PAGES — one page for each sign, each house and each of the twelve chart points.
 *
 *   12 signs   × 12 points  → "Mars in Gemini"   (how a part of you behaves)
 *   12 points  × 12 houses  → "Mars in house 2"  (where that part of you shows up)
 *   12 signs   × 12 houses  → "Gemini on house 2" (how you handle that area of life)
 *
 * Every line is built from the same three short tables the studio uses (PLANET_WHAT, SIGN_HOW,
 * HOUSE_WHERE), so the reference and the readings always say the same thing.
 * Tradition and interpretation, not prediction.
 */
import type { SolarSystemBodyId } from "@/lib/astronomy/solarSystem";
import type { ZodiacSign } from "@/lib/astrology/types";
import { HOUSE_MEANING } from "@/lib/astrology/interpretations";
import { PLANETS, PLANET_ORDER } from "@/lib/learn/planets";
import { SIGNS, SIGN_ORDER } from "@/lib/learn/signs";
import {
  HOUSE_WHERE,
  PLANET_WHAT,
  SIGN_HOW,
  STANDS_FOR,
} from "@/lib/practice/glance";
import { HOUSE_SHORT } from "@/lib/practice/sampleStory";
import {
  HOUSE_TEACHING,
  POINT_TEACHING,
  SIGN_TEACHING,
  type PointId,
} from "@/lib/practice/teaching";

export type { PointId };

/** The ten planets plus the two angles that need a birth time: twelve chart points. */
export const POINT_ORDER: PointId[] = [
  ...PLANET_ORDER,
  "ascendant",
  "midheaven",
];

export const isBody = (id: PointId): id is SolarSystemBodyId =>
  id !== "ascendant" && id !== "midheaven";

export function pointName(id: PointId): string {
  return id === "ascendant"
    ? "Rising sign"
    : id === "midheaven"
      ? "Midheaven"
      : PLANETS[id].name;
}

export function pointSymbol(id: PointId): string {
  return id === "ascendant"
    ? "AC"
    : id === "midheaven"
      ? "MC"
      : PLANETS[id].symbol;
}

export function pointStands(id: PointId): string {
  if (id === "ascendant") return "how you come across at first";
  if (id === "midheaven") return "what you aim to be known for";
  return STANDS_FOR[id];
}

/** "Your drive works" / "You come across" … the start of every point sentence. */
function pointWhat(id: PointId): string {
  if (id === "ascendant") return "You come across";
  if (id === "midheaven") return "Your public path runs";
  return PLANET_WHAT[id];
}

const area = (n: number) => HOUSE_WHERE[n].replace(/^(in|at) /, "");

/** Mars in Gemini → "Your drive works through ideas, words and several things at once." */
export function pointSignLine(id: PointId, sign: ZodiacSign): string {
  return `${pointWhat(id).replace(/,$/, "")} ${SIGN_HOW[sign]}.`;
}

/** Mars in house 2 → "Your drive works in money, what you own and what you feel you're worth." */
export function pointHouseLine(id: SolarSystemBodyId, n: number): string {
  return `${PLANET_WHAT[id].replace(/,$/, "")} ${HOUSE_WHERE[n]}.`;
}

/** Gemini on house 2 → "You handle money, what you own … through ideas, words and several things at once." */
export function signHouseLine(sign: ZodiacSign, n: number): string {
  return `You handle ${area(n)} ${SIGN_HOW[sign]}.`;
}

export type PointPage = {
  id: PointId;
  name: string;
  symbol: string;
  stands: string;
  scope: string;
  lead: string;
  facts: [string, string][];
  best: string;
  inChart: string;
  inTransit: string | null;
  astronomy: string;
  cycle: string;
  retrograde: string | null;
  keywords: string[];
  communicate: string[];
  questions: string[];
  mistakes: string[];
};

export function pointPage(id: PointId): PointPage {
  const t = POINT_TEACHING[id];
  if (isBody(id)) {
    const e = PLANETS[id];
    const scope = {
      personal:
        "Personal: it changes sign quickly, so its sign is genuinely yours.",
      social:
        "Social: about a year or more per sign, shared with people born around the same time.",
      generational:
        "Generational: many years per sign, so its house is the personal part.",
    }[e.scope];
    const rules = SIGN_ORDER.filter((s) =>
      SIGNS[s].ruler.toLowerCase().includes(e.name.toLowerCase()),
    );
    return {
      id,
      name: e.name,
      symbol: e.symbol,
      stands: STANDS_FOR[id],
      scope,
      lead: e.represents,
      facts: [
        ["Stands for", STANDS_FOR[id]],
        ["Kind", e.scope],
        [
          "Rules",
          rules.length
            ? rules.join(" and ")
            : "no sign (modern planets share rulership)",
        ],
        ["Keywords", e.keywords.join(", ")],
      ],
      best: t.fn,
      inChart: e.inBirthChart,
      inTransit: e.inTransit,
      astronomy: e.astronomy,
      cycle: e.cycle,
      retrograde: e.retrograde,
      keywords: e.keywords,
      communicate: t.communicate,
      questions: t.questions,
      mistakes: t.mistakes,
    };
  }
  const asc = id === "ascendant";
  return {
    id,
    name: pointName(id),
    symbol: pointSymbol(id),
    stands: pointStands(id),
    scope:
      "Needs the exact birth time: it moves through all twelve signs in about a day.",
    lead: asc
      ? "The sign rising over the eastern horizon at the moment of birth. It is the doorway into the chart: how you meet the world, how you start things, and how people first read you."
      : "The point of the zodiac at the top of the sky at the moment of birth. It is read as direction: what you want to be recognised for and the public role that suits you.",
    facts: [
      ["Stands for", pointStands(id)],
      ["Kind", "an angle of the chart, not a planet"],
      [
        "House",
        asc
          ? "always the start of house 1"
          : "usually in house 9, 10 or 11 (whole-sign houses)",
      ],
      ["Needs", "an accurate birth time"],
    ],
    best: t.fn,
    inChart: asc
      ? "Read it as the style you lead with. It also decides which planet rules the whole chart: the ruler of the rising sign."
      : "Read it as the tone of the work you want to be seen doing, whatever the job title. A question to explore rather than an answer.",
    inTransit: null,
    astronomy: t.astronomy,
    cycle: "All twelve signs in about 24 hours: roughly two hours per sign.",
    retrograde: null,
    keywords: asc
      ? ["first impression", "approach", "body", "beginnings"]
      : ["direction", "reputation", "calling", "public role"],
    communicate: t.communicate,
    questions: t.questions,
    mistakes: t.mistakes,
  };
}

export type HousePage = {
  n: number;
  name: string;
  theme: string;
  where: string;
  lead: string;
  kind: string;
  naturalSign: ZodiacSign;
  naturalRuler: string;
  opposite: number;
  derivation: string;
  questions: string[];
};

const KIND = (n: number) =>
  [1, 4, 7, 10].includes(n)
    ? "A corner house: on one of the chart's four angles, so it is visible and active."
    : [2, 5, 8, 11].includes(n)
      ? "A holding house: it builds on the corner before it and keeps what was started."
      : "A learning house: it adjusts, prepares and passes things on to the next corner.";

export function housePage(n: number): HousePage {
  const naturalSign = SIGN_ORDER[n - 1];
  return {
    n,
    name: HOUSE_SHORT[n],
    theme: HOUSE_MEANING[n].theme,
    where: area(n),
    lead: `House ${n} is the part of life about ${HOUSE_MEANING[n].theme}: ${HOUSE_MEANING[n].explain}. Planets here put weight on this area; the sign on it describes how it is handled.`,
    kind: KIND(n),
    naturalSign,
    naturalRuler: SIGNS[naturalSign].ruler,
    opposite: ((n + 5) % 12) + 1,
    derivation: HOUSE_TEACHING[n].derivation,
    questions: HOUSE_TEACHING[n].questions,
  };
}

export function signTeaching(sign: ZodiacSign) {
  return SIGN_TEACHING[sign];
}

export { SIGN_HOW, HOUSE_WHERE };
