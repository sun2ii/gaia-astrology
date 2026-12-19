/**
 * THE CHART AT A GLANCE — the one page everything else in a report or guide points back to.
 *
 *   ten planets ──► each sits in a sign ──► each sign is one of four elements
 *                                     └──► counting the elements shows what a person runs on
 *
 * Every later section names the planet it comes from, in the same symbol and colour, so the
 * reader can always find it on this page.
 */
import { houseSpanLabel } from "@/lib/astrology/angles";
import type { SolarSystemBodyId } from "@/lib/astronomy/solarSystem";
import type { NatalChart } from "@/lib/astrology/natal";
import { ZODIAC_SIGNS, type ZodiacSign } from "@/lib/astrology/types";
import { SIGNS } from "@/lib/learn/signs";
import { SIGN_MEANING } from "@/lib/astrology/interpretations";
import { HOUSE_SHORT } from "./sampleStory";

export type Element = "Fire" | "Earth" | "Air" | "Water";
export const ELEMENTS: Element[] = ["Fire", "Earth", "Air", "Water"];

export const ELEMENT_INFO: Record<
  Element,
  { color: string; runsOn: string; short: string }
> = {
  Fire: {
    color: "#ff8a6a",
    runsOn: "action, courage and enthusiasm",
    short: "action",
  },
  Earth: {
    color: "#9ad17f",
    runsOn: "the practical: building, keeping, finishing",
    short: "the practical",
  },
  Air: {
    color: "#f4f1ea",
    runsOn: "ideas, words and connection",
    short: "ideas",
  },
  Water: {
    color: "#6fb8ff",
    runsOn: "feeling and intuition",
    short: "feeling",
  },
};

/** What each planet stands for, in plain words. */
export const STANDS_FOR: Record<SolarSystemBodyId, string> = {
  sun: "who you are at the core",
  moon: "what you need to feel okay",
  mercury: "how you think and talk",
  venus: "how you love, and what you value",
  mars: "how you go after what you want",
  jupiter: "where you grow and get lucky",
  saturn: "where you have to work hardest",
  uranus: "where you break the rules",
  neptune: "where you dream and let go",
  pluto: "where you go deep and transform",
};

/**
 * THE PLACEMENT SENTENCE — how any planet in any sign in any house is read.
 *
 *   planet = WHAT part of you      (Mars: your drive)
 *   sign   = HOW it behaves         (Gemini: through ideas, words, several things at once)
 *   house  = WHERE in life it acts  (2nd: money, what you own, what you're worth)
 *
 *   → "Your drive works through ideas, words and several things at once, and it plays out in
 *      money, what you own and what you feel you're worth."
 */
export function swapVoice(s: string, voice: "you" | "they") {
  return voice === "you"
    ? s
    : s
        .replace(/\bYour\b/g, "Their")
        .replace(/\byou're\b/g, "they're")
        .replace(/\byou are\b/g, "they are")
        .replace(/\byour\b/g, "their")
        .replace(/^You\b/, "They")
        .replace(/\byou\b/g, "they");
}

export const PLANET_WHAT: Record<SolarSystemBodyId, string> = {
  sun: "Your core self shows up",
  moon: "Your need to feel okay is met",
  mercury: "Your mind works",
  venus: "You love, and choose what you value,",
  mars: "Your drive works",
  jupiter: "You grow and get lucky",
  saturn: "Your hardest lessons come",
  uranus: "You break the rules",
  neptune: "You dream",
  pluto: "You transform",
};

export const SIGN_HOW: Record<ZodiacSign, string> = {
  Aries: "boldly and first, by jumping straight in",
  Taurus: "slowly and steadily, by building something solid",
  Gemini: "through ideas, words and several things at once",
  Cancer: "protectively, by caring for and looking after",
  Leo: "warmly and openly, by creating and being seen",
  Virgo: "carefully, by fixing, improving and being useful",
  Libra: "through fairness, beauty and partnership",
  Scorpio: "intensely and all-in, below the surface",
  Sagittarius: "freely, by exploring, learning and believing",
  Capricorn: "seriously, by working hard toward a goal",
  Aquarius: "independently, by doing it differently and for the group",
  Pisces: "gently, through feeling, imagination and letting go",
};

/** Where in life each house acts, as the end of the sentence ("…and it plays out ___"). */
export const HOUSE_WHERE: Record<number, string> = {
  1: "in how you come across and how you start things",
  2: "in money, what you own and what you feel you're worth",
  3: "in how you talk, learn and get around, and with siblings and neighbours",
  4: "at home, with family and in your private life",
  5: "in fun, romance, creating and children",
  6: "in daily work, routines and health",
  7: "in partnerships: love, business and close one-on-ones",
  8: "in shared money, intimacy and deep change",
  9: "in travel, big ideas, beliefs and study",
  10: "in career, reputation and public life",
  11: "in friends, groups and hopes for the future",
  12: "behind the scenes: rest, the inner life and what stays hidden",
};

/** "money, what they own and what they feel they're worth": where a house acts, in the right voice. */
export function houseWhere(n: number, voice: "you" | "they" = "you"): string {
  return swapVoice(HOUSE_WHERE[n].replace(/^(in|at) /, ""), voice);
}

export function placementSentence(
  body: SolarSystemBodyId,
  sign: ZodiacSign,
  house: number | null,
  voice: "you" | "they" = "you",
): string {
  const base = `${PLANET_WHAT[body]} ${SIGN_HOW[sign]}`;
  const out = house
    ? `${base}, and it plays out ${HOUSE_WHERE[house]}.`
    : `${base}. (The house needs a birth time.)`;
  return swapVoice(out, voice);
}

/** What part of a person each planet is, as a short noun (for joining: "your mind and love life"). */
export const PLANET_NOUN: Record<SolarSystemBodyId, string> = {
  sun: "core self",
  moon: "emotional needs",
  mercury: "mind",
  venus: "love life",
  mars: "drive",
  jupiter: "luck and growth",
  saturn: "hardest lessons",
  uranus: "need for freedom",
  neptune: "dreams",
  pluto: "deepest power",
};

/** The five fast, personal planets: shown first. The slower five are shared by people born close together. */
export const PERSONAL: SolarSystemBodyId[] = [
  "sun",
  "moon",
  "mercury",
  "venus",
  "mars",
];

const joinAnd = (xs: string[]) =>
  xs.length < 2
    ? (xs[0] ?? "")
    : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`;

export type Weight = {
  /** "House 12 · Inner life" or "Aries". */
  label: string;
  house: number | null;
  sign: ZodiacSign | null;
  bodies: SolarSystemBodyId[];
  sentence: string;
  points: { label: string; text: string }[];
};

/**
 * WHERE LIFE IS WEIGHTED: any house holding two or more planets (or, without a birth time, any sign).
 * Several planets in one place = several parts of a person pointing at the same area of life.
 */
export function weighted(
  planets: {
    body: SolarSystemBodyId;
    sign: ZodiacSign;
    house: number | null;
  }[],
  voice: "you" | "they" = "you",
): Weight[] {
  const byHouse = planets.every((p) => p.house !== null);
  const groups = new Map<string, SolarSystemBodyId[]>();
  for (const p of planets) {
    const k = byHouse ? String(p.house) : p.sign;
    groups.set(k, [...(groups.get(k) ?? []), p.body]);
  }
  const out: Weight[] = [];
  for (const [k, bodies] of groups) {
    if (bodies.length < 2) continue;
    const parts = joinAnd(bodies.map((b) => PLANET_NOUN[b]));
    const many = bodies.length === 2 ? "both" : "all";
    if (byHouse) {
      const h = Number(k);
      const area = HOUSE_WHERE[h].replace(/^(in|at) /, "");
      out.push({
        label: `House ${h} · ${HOUSE_SHORT[h]}`,
        house: h,
        sign: null,
        bodies,
        sentence: swapVoice(
          `Your ${parts} ${many} sit here, so ${area} is a big theme in your life.`,
          voice,
        ),
        points: [
          { label: "Here", text: swapVoice(`your ${parts}`, voice) },
          { label: "So", text: `${area} is a big theme` },
        ],
      });
    } else {
      const sign = k as ZodiacSign;
      out.push({
        label: sign,
        house: null,
        sign,
        bodies,
        sentence: swapVoice(
          `Your ${parts} ${many} work the same way: ${SIGN_HOW[sign]}.`,
          voice,
        ),
        points: [
          { label: "Here", text: swapVoice(`your ${parts}`, voice) },
          { label: "Style", text: SIGN_HOW[sign] },
        ],
      });
    }
  }
  return out.sort((a, b) => b.bodies.length - a.bodies.length);
}

export const elementOf = (sign: ZodiacSign): Element => SIGNS[sign].element;

export type GlancePlanet = {
  body: SolarSystemBodyId;
  sign: ZodiacSign;
  element: Element;
  house: number | null;
  houseName: string | null;
  stands: string;
  /** How the sign makes it behave, in three plain words. */
  how: string;
  /** HOW, as a phrase ("through ideas, words and several things at once"). */
  howLong: string;
  /** WHERE, as a phrase ("money, what you own and what you feel you're worth"), or null without a birth time. */
  where: string | null;
  /** The whole reading: what → how → where in one sentence. */
  sentence: string;
};
export type Glance = {
  planets: GlancePlanet[];
  elements: { element: Element; count: number; bodies: SolarSystemBodyId[] }[];
  /** Strongest element(s) and lightest, in one plain sentence. */
  summary: string;
  /** The same read as short labelled bullets, for the screen. */
  elementPoints: Point[];
  rising: { sign: ZodiacSign; element: Element } | null;
  moonNote: string | null;
  /** Houses (or signs) holding two or more planets. */
  weights: Weight[];
  /** The twelve houses of THIS chart: the sign on each and the planets in it (null without a birth time). */
  houses:
    | {
        n: number;
        name: string;
        sign: ZodiacSign;
        /** The stretch of the zodiac the house covers, e.g. "Gemini 22° to Cancer 17°". */
        span: string;
        /** Where the house ends (the next house's cusp). */
        end: { sign: ZodiacSign; degree: number };
        /** Whole degrees into `sign` where the house begins. */
        startDegree: number;
        /** True when the house is exactly one sign (whole-sign houses). */
        oneSign: boolean;
        bodies: SolarSystemBodyId[];
      }[]
    | null;
  /** How many of the 12 houses hold at least one planet, and which. */
  occupied: number[] | null;
  /** One plain sentence about the houses. */
  houseSummary: string | null;
  housePoints: Point[] | null;
};

/** One bullet: a short bold label, then plain text. */
export type Point = { label: string; text: string };

export function chartGlance(
  chart: NatalChart,
  opts: { voice?: "you" | "they"; moonSigns?: [string, string] | null } = {},
): Glance {
  const voice = opts.voice ?? "you";
  const planets: GlancePlanet[] = chart.planets.map((p) => ({
    body: p.body,
    sign: p.zodiac.sign,
    element: elementOf(p.zodiac.sign),
    house: p.house?.number ?? null,
    houseName: p.house ? HOUSE_SHORT[p.house.number] : null,
    stands: swapVoice(STANDS_FOR[p.body], voice),
    how: SIGN_MEANING[p.zodiac.sign].keywords
      .split(", ")
      .slice(0, 3)
      .join(", "),
    howLong: SIGN_HOW[p.zodiac.sign],
    where: p.house
      ? swapVoice(HOUSE_WHERE[p.house.number].replace(/^(in|at) /, ""), voice)
      : null,
    sentence: placementSentence(
      p.body,
      p.zodiac.sign,
      p.house?.number ?? null,
      voice,
    ),
  }));
  const elements = ELEMENTS.map((element) => {
    const bodies = planets
      .filter((p) => p.element === element)
      .map((p) => p.body);
    return { element, count: bodies.length, bodies };
  });
  const sorted = [...elements].sort((a, b) => b.count - a.count);
  const max = sorted[0].count;
  const min = sorted[sorted.length - 1].count;
  const top = sorted.filter((e) => e.count === max).map((e) => e.element);
  const low = sorted.filter((e) => e.count === min).map((e) => e.element);
  const join = (xs: string[]) =>
    xs.length === 1
      ? xs[0]
      : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`;
  const subject = voice === "you" ? "You run" : "They run";
  let summary =
    top.length === 1
      ? `${subject} mostly on ${ELEMENT_INFO[top[0]].runsOn} (${top[0]}, ${max} planets).`
      : top.length === 4
        ? `${subject} on all four elements evenly: a balanced chart.`
        : `${subject} on ${join(top.map((t) => ELEMENT_INFO[t].short))} in equal measure (${join(top)}, ${max} each).`;
  if (top.length < 4) {
    summary +=
      min === 0
        ? ` No ${join(low)}: ${join(low.map((l) => ELEMENT_INFO[l].short))} ${low.length > 1 ? "are" : "is"} something ${voice === "you" ? "you have" : "they have"} to borrow from other people.`
        : ` Lightest in ${join(low)} (${min}): ${join(low.map((l) => ELEMENT_INFO[l].short))} ${low.length > 1 ? "come" : "comes"} less naturally.`;
  }
  const asc = chart.angles?.ascendant.sign ?? null;
  const they = voice === "you" ? "you" : "they";
  const each = (n: number) => (n > 1 ? " each" : "");
  const elementPoints: Point[] =
    top.length === 4
      ? [{ label: "Balanced", text: `all four elements evenly (${max} each)` }]
      : [
          {
            label: "Strongest",
            text: `${join(top)} · ${max}${each(top.length)} → ${join(top.map((t) => ELEMENT_INFO[t].runsOn))}`,
          },
          min === 0
            ? {
                label: "Missing",
                text: `${join(low)} → ${join(low.map((l) => ELEMENT_INFO[l].short))}: something ${they} borrow from other people`,
              }
            : {
                label: "Lightest",
                text: `${join(low)} · ${min}${each(low.length)} → ${join(low.map((l) => ELEMENT_INFO[l].short))} ${low.length > 1 ? "come" : "comes"} less naturally`,
              },
        ];
  if (asc)
    elementPoints.push({
      label: "Rising",
      text: `${asc} (${elementOf(asc)}) → how ${they} come across at first · not counted above`,
    });
  if (opts.moonSigns)
    elementPoints.push({
      label: "Moon",
      text: `changed sign that day (${opts.moonSigns[0]} or ${opts.moonSigns[1]}) · counted as ${planets.find((p) => p.body === "moon")!.sign}`,
    });
  const houses = chart.houses
    ? chart.houses.map((h) => ({
        n: h.number,
        name: HOUSE_SHORT[h.number],
        sign: h.sign,
        span: houseSpanLabel(chart.houses!, h.number),
        end: (() => {
          const next = chart.houses![h.number % 12].cuspLongitude;
          return {
            sign: ZODIAC_SIGNS[Math.floor(next / 30) % 12],
            degree: Math.floor(next % 30),
          };
        })(),
        startDegree: Math.floor(h.cuspLongitude % 30),
        oneSign: !houseSpanLabel(chart.houses!, h.number).includes(" to "),
        bodies: planets.filter((p) => p.house === h.number).map((p) => p.body),
      }))
    : null;
  const occupied = houses
    ? houses.filter((h) => h.bodies.length).map((h) => h.n)
    : null;
  let houseSummary: string | null = null;
  let housePoints: Point[] | null = null;
  if (houses && occupied) {
    const busy = houses.filter((h) => h.bodies.length >= 2);
    housePoints = [
      { label: "In use", text: `${occupied.length} of 12 houses hold planets` },
      ...(busy.length
        ? [
            {
              label: busy.length === 1 ? "Key house" : "Key houses",
              text: `${busy.map((h) => `${h.n} ${h.name}`).join(" · ")} → 2+ planets each, where life pulls hardest`,
            },
          ]
        : []),
      { label: "Empty", text: "quieter areas, not missing ones" },
    ];
    houseSummary = swapVoice(
      `Your planets sit in ${occupied.length} of the 12 houses.${busy.length ? ` The key ${busy.length === 1 ? "house is" : "houses are"} ${join(busy.map((h) => `${h.n} (${h.name})`))}: two or more planets each.` : ""} Empty houses are quieter areas, not missing ones.`,
      voice,
    );
  }
  return {
    planets,
    elements,
    houses,
    occupied,
    houseSummary,
    housePoints,
    elementPoints,
    weights: weighted(planets, voice),
    summary,
    rising: asc ? { sign: asc, element: elementOf(asc) } : null,
    moonNote: opts.moonSigns
      ? `The Moon changed sign that day: ${opts.moonSigns[0]} or ${opts.moonSigns[1]}. Counted here as ${planets.find((p) => p.body === "moon")!.sign}.`
      : null,
  };
}

const NAMES: Record<string, SolarSystemBodyId> = {
  Sun: "sun",
  Moon: "moon",
  Mercury: "mercury",
  Venus: "venus",
  Mars: "mars",
  Jupiter: "jupiter",
  Saturn: "saturn",
  Uranus: "uranus",
  Neptune: "neptune",
  Pluto: "pluto",
};

/** The planets a piece of text is built from ("Sun in Pisces, Friends house" → ["sun"]), in order, once each. */
export function planetsIn(text: string): SolarSystemBodyId[] {
  const out: SolarSystemBodyId[] = [];
  for (const m of text.matchAll(
    /\b(Sun|Moon|Mercury|Venus|Mars|Jupiter|Saturn|Uranus|Neptune|Pluto)\b/g,
  )) {
    const b = NAMES[m[1]];
    if (!out.includes(b)) out.push(b);
  }
  return out;
}

/** The lines inside one chart, read as flow / blend / friction. */
export type Connection = {
  a: SolarSystemBodyId;
  b: SolarSystemBodyId;
  name: string;
  symbol: string;
  orb: number;
  tone: "flow" | "blend" | "friction";
  /** "Sun flows with Venus" */
  title: string;
  /** Plain one-line summary (used for copy-as-text). */
  text: string;
  /** Short label for the shape: "easy", "clash"… */
  shape: string;
  /** Labelled bullets: what it joins, then how each planet acts on the other. */
  points: { k: string; v: string }[];
};

const LINE_VERB: Record<string, string> = {
  conjunction: "together with",
  sextile: "supports",
  trine: "flows with",
  square: "clashes with",
  opposition: "opposite",
};
const LINE_SHAPE: Record<string, string> = {
  conjunction: "fused",
  sextile: "helpful",
  trine: "easy",
  square: "clash",
  opposition: "tug of war",
};

/**
 * How one planet acts on another part of a person, by tone.
 * Each planet gets its own verb so no two lines read the same.
 * Read as: "<Planet> <verb> your <part>".
 */
export const PLANET_ACTS: Record<
  SolarSystemBodyId,
  Record<"flow" | "blend" | "friction", string>
> = {
  sun: {
    flow: "gives confidence to",
    blend: "puts the spotlight on",
    friction: "wants its own way over",
  },
  moon: {
    flow: "brings comfort to",
    blend: "pours feeling into",
    friction: "gets moody and defensive about",
  },
  mercury: {
    flow: "finds the words for",
    blend: "keeps thinking and talking about",
    friction: "second-guesses",
  },
  venus: {
    flow: "brings warmth and charm to",
    blend: "softens and sweetens",
    friction: "wants an easy life instead of",
  },
  mars: {
    flow: "puts energy behind",
    blend: "fires up",
    friction: "gets impatient and pushy with",
  },
  jupiter: {
    flow: "adds optimism and luck to",
    blend: "turns up the volume on",
    friction: "overdoes and overpromises with",
  },
  saturn: {
    flow: "gives patience and staying power to",
    blend: "puts weight and seriousness on",
    friction: "puts the brakes on",
  },
  uranus: {
    flow: "brings fresh ideas to",
    blend: "electrifies",
    friction: "disrupts and unsettles",
  },
  neptune: {
    flow: "adds imagination to",
    blend: "fills with longing and inspiration",
    friction: "clouds and confuses",
  },
  pluto: {
    flow: "adds quiet strength to",
    blend: "intensifies",
    friction: "pushes hard on",
  },
};
const SLOW_BODIES: SolarSystemBodyId[] = ["uranus", "neptune", "pluto"];

export function connections(
  chart: NatalChart,
  voice: "you" | "they" = "you",
): Connection[] {
  const NAME: Record<string, string> = {
    sun: "Sun",
    moon: "Moon",
    mercury: "Mercury",
    venus: "Venus",
    mars: "Mars",
    jupiter: "Jupiter",
    saturn: "Saturn",
    uranus: "Uranus",
    neptune: "Neptune",
    pluto: "Pluto",
  };
  const order = { friction: 0, blend: 1, flow: 2 } as const;
  return chart.aspects
    .filter(
      (x) =>
        !(
          SLOW_BODIES.includes(x.bodies[0]) && SLOW_BODIES.includes(x.bodies[1])
        ),
    )
    .map((x) => {
      const [a, b] = x.bodies;
      const tone: Connection["tone"] =
        x.name === "trine" || x.name === "sextile"
          ? "flow"
          : x.name === "conjunction"
            ? "blend"
            : "friction";
      return {
        a,
        b,
        name: x.name,
        symbol: x.symbol,
        orb: x.orb,
        tone,
        title: `${NAME[a]} ${LINE_VERB[x.name] ?? x.name} ${NAME[b]}`,
        shape: LINE_SHAPE[x.name] ?? x.name,
        text: swapVoice(
          `${NAME[a]} ${PLANET_ACTS[a][tone]} your ${PLANET_NOUN[b]}; ${NAME[b]} ${PLANET_ACTS[b][tone]} your ${PLANET_NOUN[a]}.`,
          voice,
        ),
        points: [
          {
            k: "Joins",
            v: `your ${PLANET_NOUN[a]} and your ${PLANET_NOUN[b]}`,
          },
          { k: NAME[a], v: `${PLANET_ACTS[a][tone]} your ${PLANET_NOUN[b]}` },
          { k: NAME[b], v: `${PLANET_ACTS[b][tone]} your ${PLANET_NOUN[a]}` },
        ].map((pt) => ({ k: pt.k, v: swapVoice(pt.v, voice) })),
      };
    })
    .sort((p, q) => order[p.tone] - order[q.tone] || p.orb - q.orb);
}
