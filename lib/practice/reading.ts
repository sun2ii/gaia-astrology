/**
 * The guided reading: ten chapters composed from a calculated chart.
 *
 * Every chapter separates three layers, and the UI labels them:
 *   facts           ASTRONOMY: calculated from the birth moment (degrees, signs, houses, orbs)
 *   explain         TRADITION: what the symbols mean in Western astrology, in plain English
 *   interpretation  INTERPRETATION: one reading of those symbols for this person, to be discussed
 *
 * Nothing here invents a placement: when the birth time is unknown, chapters
 * that need it say so instead of guessing.
 */
import { houseSpanLabel } from "@/lib/astrology/angles";
import { BODY_INFO, type SolarSystemBodyId } from "@/lib/astronomy/solarSystem";
import { getAstrologyState } from "@/lib/astrology/engine";
import {
  ASPECT_MEANING,
  BODY_MEANING,
  HOUSE_MEANING,
  SIGN_MEANING,
} from "@/lib/astrology/interpretations";
import { findTransits, type NatalChart } from "@/lib/astrology/natal";
import { ZODIAC_SIGNS, type ZodiacSign } from "@/lib/astrology/types";
import { SIGN_GLYPH } from "./glyphs";
import { formatZodiacPosition } from "@/lib/astrology/zodiac";
import { SIGNS } from "@/lib/learn/signs";
import { moonPhase, type ChartResult } from "./chart";
import type { ChapterId } from "./types";

export type Highlight = {
  bodies?: SolarSystemBodyId[];
  angles?: Array<"asc" | "mc">;
  houses?: number[];
  aspects?: Array<[SolarSystemBodyId, SolarSystemBodyId]>;
};

export type Chapter = {
  id: ChapterId;
  number: string;
  title: string;
  /** One line under the title. */
  lede: string;
  facts: Array<{ label: string; value: string }>;
  explain: string[];
  interpretation: string[];
  question: string;
  highlight: Highlight;
  /** False when the chapter needs data we do not have (e.g. houses without a birth time). */
  available: boolean;
  unavailableReason?: string;
};

export const CHAPTER_ORDER: ChapterId[] = [
  "sky",
  "big-three",
  "planets",
  "houses",
  "aspects",
  "balance",
  "relationships",
  "career",
  "transits",
  "reflection",
];

/** The 30-minute path: about four minutes a chapter. */
export const SHORT_PATH: ChapterId[] = [
  "sky",
  "big-three",
  "balance",
  "relationships",
  "career",
  "transits",
  "reflection",
];

export const CHAPTER_TITLES: Record<ChapterId, string> = {
  sky: "The Sky at Your Birth",
  "big-three": "The Big Three",
  planets: "Your Planets",
  houses: "Your Houses",
  aspects: "Your Aspects",
  balance: "Strengths and Tensions",
  relationships: "Relationships",
  career: "Career and Purpose",
  transits: "Current Transits",
  reflection: "Personal Reflection",
};

const name = (b: SolarSystemBodyId) => BODY_INFO[b].name;
const the = (b: SolarSystemBodyId) =>
  b === "sun" || b === "moon" ? `the ${name(b)}` : name(b);
const The = (b: SolarSystemBodyId) =>
  b === "sun" || b === "moon" ? `The ${name(b)}` : name(b);
const signAt = (i: number) => ZODIAC_SIGNS[((i % 12) + 12) % 12];
const opposite = (s: ZodiacSign) => signAt(ZODIAC_SIGNS.indexOf(s) + 6);

function pos(chart: NatalChart, b: SolarSystemBodyId) {
  return chart.planets.find((p) => p.body === b)!;
}

function placementFact(chart: NatalChart, b: SolarSystemBodyId) {
  const p = pos(chart, b);
  return {
    label: `${BODY_INFO[b].symbol} ${name(b)}`,
    value: `${SIGN_GLYPH[p.zodiac.sign]} ${formatZodiacPosition(p.zodiac, false)}${p.house ? ` · house ${p.house.number}` : ""}${p.retrograde ? " · retrograde" : ""}`,
  };
}

function lower(s: string) {
  return s.charAt(0).toLowerCase() + s.slice(1);
}

export type ReadingInput = {
  result: Extract<ChartResult, { ok: true }>;
  name: string;
  now?: Date;
};

export function buildReading({
  result,
  name: clientName,
  now = new Date(),
}: ReadingInput): Chapter[] {
  const { chart, birth, moon, aboveHorizon } = result;
  const timeKnown = birth.timeKnown && Boolean(chart.angles);
  const sun = pos(chart, "sun");
  const moonP = pos(chart, "moon");
  const asc = chart.angles?.ascendant.sign;
  const mc = chart.angles?.midheaven.sign;
  const chapters: Chapter[] = [];
  const noTime =
    "This needs an exact birth time. Without it, the Ascendant and houses cannot be calculated, and we will not guess them.";

  /* 01 — The sky at your birth */
  {
    const phase = moonPhase(chart);
    const up = aboveHorizon
      ? (Object.keys(aboveHorizon) as SolarSystemBodyId[]).filter(
          (b) => aboveHorizon[b],
        )
      : [];
    const facts = [
      {
        label: "Moment",
        value: birth.instant.toUTCString().replace("GMT", "UTC"),
      },
      {
        label: "Place",
        value: `${birth.placeLabel ?? "Birthplace"} (${birth.location.latitude.toFixed(2)}°, ${birth.location.longitude.toFixed(2)}°)`,
      },
      {
        label: "Moon phase",
        value: `${phase.name} (${phase.angle.toFixed(0)}° from the Sun)`,
      },
    ];
    if (aboveHorizon) {
      facts.push({
        label: "Sun",
        value: aboveHorizon.sun
          ? "above the horizon: a day birth"
          : "below the horizon: a night birth",
      });
      facts.push({
        label: "Above the horizon",
        value: up.length ? up.map(name).join(", ") : "none of the planets",
      });
    } else {
      facts.push({
        label: "Birth time",
        value: "unknown: planets calculated for noon",
      });
    }
    chapters.push({
      id: "sky",
      number: "01",
      title: CHAPTER_TITLES.sky,
      lede: `The real sky over ${birth.placeLabel ?? "your birthplace"} at the moment ${clientName} was born.`,
      facts,
      explain: [
        "A birth chart is a map of the sky at one moment, seen from one place. Every position in it is an astronomical calculation: where the Sun, Moon and planets actually were.",
        "The circle is the ecliptic, the path the Sun appears to travel through the year, divided into twelve signs of 30°. The planets all move close to this path.",
      ],
      interpretation: [
        `You were born under a ${phase.name.toLowerCase()}. Astrologers traditionally read the Sun as conscious purpose and the Moon as feeling; their relationship at birth is one of the oldest symbols in a chart.`,
        ...(aboveHorizon
          ? [
              aboveHorizon.sun
                ? "In a day chart the Sun is traditionally the leading light: visible, outward, purposeful."
                : "In a night chart the Moon is traditionally the leading light: inward, responsive, felt.",
            ]
          : []),
      ],
      question:
        "Before we start: what do you already believe about your chart, and what made you curious enough to look?",
      highlight: {},
      available: true,
    });
  }

  /* 02 — The Big Three */
  {
    const facts = [placementFact(chart, "sun")];
    facts.push(
      moon.certain
        ? placementFact(chart, "moon")
        : {
            label: "☽ Moon",
            value: `${moon.signs[0]} or ${moon.signs[1]}: it changed sign on the birth day`,
          },
    );
    facts.push(
      chart.angles
        ? {
            label: "↑ Ascendant",
            value: `${SIGN_GLYPH[chart.angles.ascendant.sign]} ${formatZodiacPosition(chart.angles.ascendant, false)}`,
          }
        : { label: "↑ Ascendant", value: "needs an exact birth time" },
    );
    const interp = [SIGNS[sun.zodiac.sign].asSun];
    if (moon.certain) interp.push(SIGNS[moonP.zodiac.sign].asMoon);
    else
      interp.push(
        `The Moon moved from ${moon.signs[0]} into ${moon.signs[1]} during the birth day. Both are worth exploring together: which description feels closer is itself a clue to the birth time.`,
      );
    if (asc) interp.push(SIGNS[asc].asRising);
    chapters.push({
      id: "big-three",
      number: "02",
      title: CHAPTER_TITLES["big-three"],
      lede: `${sun.zodiac.sign} Sun${moon.certain ? `, ${moonP.zodiac.sign} Moon` : ""}${asc ? `, ${asc} rising` : ""}.`,
      facts,
      explain: [
        "The Sun describes the core self you grow into. The Moon describes your emotional needs and what makes you feel safe. The Ascendant, the sign rising in the east at your birth, describes your approach to life and the first impression you make.",
        "Most of what people casually say about a chart comes from these three. Each is one symbol (the planet or point) expressed through another (the sign).",
      ],
      interpretation: interp,
      question:
        "Which of these three feels most like you, and which feels least familiar?",
      highlight: { bodies: ["sun", "moon"], angles: ["asc"] },
      available: true,
    });
  }

  /* 03 — Planets */
  {
    const bodies: SolarSystemBodyId[] = [
      "mercury",
      "venus",
      "mars",
      "jupiter",
      "saturn",
    ];
    chapters.push({
      id: "planets",
      number: "03",
      title: CHAPTER_TITLES.planets,
      lede: "The personal and social planets: how you think, love, act, grow and mature.",
      facts: bodies.map((b) => placementFact(chart, b)),
      explain: [
        "Each planet is a function of the psyche: Mercury thinking and speaking, Venus attraction and values, Mars drive, Jupiter growth and meaning, Saturn structure and responsibility.",
        "The sign a planet occupies describes the style of that function. Mercury, Venus and Mars change sign every few weeks, so they are personal; Jupiter and Saturn are shared by everyone born within a year or two.",
      ],
      interpretation: bodies.map((b) => {
        const s = pos(chart, b).zodiac.sign;
        return `${The(b)} in ${s}: your ${BODY_MEANING[b].role} (${BODY_MEANING[b].short}) tends to work in ${/^[aeiou]/i.test(SIGN_MEANING[s].keywords) ? "an" : "a"} ${SIGN_MEANING[s].keywords} way; in ${s} it ${SIGN_MEANING[s].style}.`;
      }),
      question:
        "Where do you notice the gap between how you think things through and how you actually act?",
      highlight: { bodies },
      available: true,
    });
  }

  /* 04 — Houses */
  {
    const occupied = timeKnown
      ? chart
          .houses!.map((h) => ({
            h,
            bodies: chart.planets
              .filter((p) => p.house?.number === h.number)
              .map((p) => p.body),
          }))
          .filter((x) => x.bodies.length)
      : [];
    chapters.push({
      id: "houses",
      number: "04",
      title: CHAPTER_TITLES.houses,
      lede: timeKnown
        ? `${occupied.length} of the twelve houses hold planets in your chart.`
        : "Houses depend on the exact minute of birth.",
      facts: occupied.map(({ h, bodies }) => ({
        label: `House ${h.number} · ${houseSpanLabel(chart.houses!, h.number)}`,
        value: bodies
          .map((b) => BODY_INFO[b].symbol + " " + name(b))
          .join(", "),
      })),
      explain: [
        "Houses divide the sky by the horizon and the meridian at your birthplace, so they turn once a day. Planets say what, signs say how, houses say where in life.",
        chart.houseSystem === "placidus"
          ? "Gaia uses Placidus houses, the system most chart software draws: the first house begins at your Ascendant and the tenth at your Midheaven, so the houses are unequal and their edges fall inside signs. The sign named beside a house is the sign it begins in."
          : "Gaia uses whole-sign houses here, the oldest system: the sign on the eastern horizon is the first house, the next sign the second, and so on.",
      ],
      interpretation: occupied
        .slice(0, 5)
        .map(
          ({ h, bodies }) =>
            `House ${h.number}, ${HOUSE_MEANING[h.number].theme}: ${bodies.map(the).join(" and ")} ${bodies.length > 1 ? "bring" : "brings"} ${bodies.map((b) => BODY_MEANING[b].role).join(" and ")} into ${HOUSE_MEANING[h.number].explain}.`,
        ),
      question:
        "Which area of your life has needed the most of your attention these past few years?",
      highlight: { houses: occupied.map((o) => o.h.number) },
      available: timeKnown,
      unavailableReason: timeKnown ? undefined : noTime,
    });
  }

  /* 05 — Aspects */
  {
    const top = chart.aspects
      .filter(
        (a) =>
          !a.bodies.every((b) => ["uranus", "neptune", "pluto"].includes(b)),
      )
      .slice(0, 5);
    chapters.push({
      id: "aspects",
      number: "05",
      title: CHAPTER_TITLES.aspects,
      lede: `${chart.aspects.length} major aspects; the ${top.length} tightest personal ones are below.`,
      facts: top.map((a) => ({
        label: `${BODY_INFO[a.bodies[0]].symbol} ${a.symbol} ${BODY_INFO[a.bodies[1]].symbol}`,
        value: `${name(a.bodies[0])} ${a.name} ${name(a.bodies[1])} · ${a.orb.toFixed(1)}° orb`,
      })),
      explain: [
        "Aspects are angles between planets along the zodiac: 0°, 60°, 90°, 120° and 180°. They describe which parts of you work together easily and which argue.",
        "The orb is how far from exact the angle is. The tighter the orb, the more strongly it is traditionally felt.",
      ],
      interpretation: top.map(
        (a) =>
          `${The(a.bodies[0])} ${a.name} ${the(a.bodies[1])}: your ${BODY_MEANING[a.bodies[0]].role} and your ${BODY_MEANING[a.bodies[1]].role} are in ${ASPECT_MEANING[a.name].tone}. ${ASPECT_MEANING[a.name].explain.charAt(0).toUpperCase() + ASPECT_MEANING[a.name].explain.slice(1)}.`,
      ),
      question:
        "Two parts of you that pull in different directions: which pair comes to mind first?",
      highlight: {
        aspects: top.map((a) => a.bodies),
        bodies: [...new Set(top.flatMap((a) => a.bodies))],
      },
      available: true,
    });
  }

  /* 06 — Balance: elements, modes, easy and hard aspects */
  {
    const counted: SolarSystemBodyId[] = [
      "sun",
      "moon",
      "mercury",
      "venus",
      "mars",
      "jupiter",
      "saturn",
    ];
    const signs = counted
      .map((b) =>
        b === "moon" && !moon.certain ? null : pos(chart, b).zodiac.sign,
      )
      .filter(Boolean) as ZodiacSign[];
    if (asc) signs.push(asc);
    const el = { fire: 0, earth: 0, air: 0, water: 0 } as Record<
      string,
      number
    >;
    const md = { cardinal: 0, fixed: 0, mutable: 0 } as Record<string, number>;
    for (const s of signs) {
      el[SIGN_MEANING[s].element]++;
      md[SIGN_MEANING[s].mode]++;
    }
    const strongEl = Object.entries(el).sort((a, b) => b[1] - a[1])[0];
    const weakEl = Object.entries(el).sort((a, b) => a[1] - b[1])[0];
    const strongMd = Object.entries(md).sort((a, b) => b[1] - a[1])[0];
    const flowing = chart.aspects.filter(
      (a) => a.name === "trine" || a.name === "sextile",
    ).length;
    const tense = chart.aspects.filter(
      (a) => a.name === "square" || a.name === "opposition",
    ).length;
    const EL: Record<string, string> = {
      fire: "initiative, enthusiasm, warmth",
      earth: "practicality, patience, the body and material world",
      air: "ideas, perspective, conversation",
      water: "feeling, intuition, attachment",
    };
    const MD: Record<string, string> = {
      cardinal: "starting things",
      fixed: "sustaining and holding on",
      mutable: "adapting and changing course",
    };
    chapters.push({
      id: "balance",
      number: "06",
      title: CHAPTER_TITLES.balance,
      lede: `Most weight in ${strongEl[0]}, least in ${weakEl[0]}; ${flowing} flowing and ${tense} challenging aspects.`,
      facts: [
        {
          label: "Elements",
          value: `fire ${el.fire} · earth ${el.earth} · air ${el.air} · water ${el.water}`,
        },
        {
          label: "Modes",
          value: `cardinal ${md.cardinal} · fixed ${md.fixed} · mutable ${md.mutable}`,
        },
        {
          label: "Aspects",
          value: `${flowing} trines and sextiles · ${tense} squares and oppositions`,
        },
        {
          label: "Counted",
          value: `Sun to Saturn${moon.certain ? "" : " except the uncertain Moon"}${asc ? ", plus the Ascendant" : ""}`,
        },
      ],
      explain: [
        "Every sign is one element (fire, earth, air, water: a temperament) and one mode (cardinal, fixed, mutable: a way of moving). Counting them is a quick way to see the chart's overall weather.",
        "Trines and sextiles are read as ease, squares and oppositions as tension. Tension is not bad: it is usually where effort, ambition and growth come from.",
      ],
      interpretation: [
        `With ${strongEl[1]} placements in ${strongEl[0]}, ${EL[strongEl[0]]} come naturally. With ${weakEl[1]} in ${weakEl[0]}, ${EL[weakEl[0]]} may take conscious effort, or be found in other people.`,
        `The ${strongMd[0]} emphasis suggests a talent for ${MD[strongMd[0]]}.`,
        tense > flowing
          ? "More tension than ease: a chart that tends to grow through challenge and friction."
          : flowing > tense
            ? "More ease than tension: real gifts, with the classic risk of coasting on them."
            : "Ease and tension in balance.",
      ],
      question: `Does ${EL[weakEl[0]].split(",")[0]} come easily to you, or is it something you rely on others for?`,
      highlight: {},
      available: true,
    });
  }

  /* 07 — Relationships */
  {
    const venus = pos(chart, "venus");
    const mars = pos(chart, "mars");
    const dsc = asc ? opposite(asc) : null;
    const seventh = chart.houses?.find((h) => h.number === 7);
    const facts = [placementFact(chart, "venus"), placementFact(chart, "mars")];
    if (moon.certain) facts.push(placementFact(chart, "moon"));
    if (dsc)
      facts.push({
        label: "Descendant",
        value: `${SIGN_GLYPH[dsc]} ${dsc} · house 7`,
      });
    const interp = [
      `Venus in ${venus.zodiac.sign}: in love you tend to be ${SIGNS[venus.zodiac.sign].inLove}.`,
      `Mars in ${mars.zodiac.sign}: desire and pursuit look ${SIGN_MEANING[mars.zodiac.sign].keywords}.`,
    ];
    if (moon.certain)
      interp.push(
        `The Moon in ${moonP.zodiac.sign} describes what you need in order to feel emotionally safe with someone.`,
      );
    if (dsc && seventh)
      interp.push(
        `With ${dsc} on the Descendant, you may be drawn to partners who are ${SIGN_MEANING[dsc].keywords}: often qualities that balance your own ${asc} approach.`,
      );
    chapters.push({
      id: "relationships",
      number: "07",
      title: CHAPTER_TITLES.relationships,
      lede: "How you love, what you desire, what you need, and who you are drawn to.",
      facts,
      explain: [
        "Venus describes attraction, affection and values; Mars describes desire and how you go after what you want; the Moon describes emotional needs.",
        "The seventh house, opposite the Ascendant, is traditionally the house of partnership: the qualities you meet in others.",
      ],
      interpretation: interp,
      question:
        "What do you need from a close relationship that you find hard to ask for?",
      highlight: {
        bodies: moon.certain ? ["venus", "mars", "moon"] : ["venus", "mars"],
        houses: seventh ? [7] : [],
      },
      available: true,
    });
  }

  /* 08 — Career and purpose */
  {
    const saturn = pos(chart, "saturn");
    const facts = [
      placementFact(chart, "sun"),
      placementFact(chart, "saturn"),
      placementFact(chart, "jupiter"),
    ];
    if (mc)
      facts.unshift({
        label: "Midheaven",
        value: `${SIGN_GLYPH[mc]} ${formatZodiacPosition(chart.angles!.midheaven, false)}`,
      });
    const tenth = chart.houses?.find((h) => h.number === 10);
    if (tenth)
      facts.push({
        label: "House 10",
        value: `${tenth.sign}${
          chart.planets.filter((p) => p.house?.number === 10).length
            ? ` · ${chart.planets
                .filter((p) => p.house?.number === 10)
                .map((p) => name(p.body))
                .join(", ")}`
            : ""
        }`,
      });
    const interp = [
      `With the Sun in ${sun.zodiac.sign}, work feels meaningful when it lets you be ${SIGNS[sun.zodiac.sign].keywords.slice(0, 2).join(" and ")}.`,
    ];
    if (mc)
      interp.push(
        `A ${mc} Midheaven suggests a public role that is ${SIGNS[mc].atWork}.`,
      );
    interp.push(
      `Saturn in ${saturn.zodiac.sign} shows where mastery comes slowly and is earned: ${lower(SIGN_MEANING[saturn.zodiac.sign].style)}.`,
    );
    chapters.push({
      id: "career",
      number: "08",
      title: CHAPTER_TITLES.career,
      lede: "Vocation, reputation, and where effort turns into mastery.",
      facts,
      explain: [
        "The Midheaven is the highest point of the zodiac at your birth, the part culminating overhead. It is traditionally read as public life, reputation and direction.",
        "Saturn shows where you meet limits and build lasting skill; Jupiter where opportunity and meaning tend to open up.",
      ],
      interpretation: interp,
      question:
        "If money were not a factor, what kind of work would you still want to be known for?",
      highlight: {
        bodies: ["sun", "saturn", "jupiter"],
        angles: mc ? ["mc"] : [],
        houses: tenth ? [10] : [],
      },
      available: true,
    });
  }

  /* 09 — Transits */
  {
    const state = getAstrologyState(birth.location, now);
    const transits = findTransits(state, chart)
      .filter(
        (t) => t.transiting !== "moon" && (moon.certain || t.natal !== "moon"),
      )
      .slice(0, 5);
    chapters.push({
      id: "transits",
      number: "09",
      title: CHAPTER_TITLES.transits,
      lede: transits.length
        ? `${transits.length} slower planets are within 3° of a point in your chart today.`
        : "No slow-planet transits within 3° today: a quieter period.",
      facts: transits.map((t) => ({
        label: `${BODY_INFO[t.transiting].symbol} ${t.symbol} ${BODY_INFO[t.natal].symbol}`,
        value: `${name(t.transiting)} today ${t.name} your ${name(t.natal)} · ${t.orb.toFixed(1)}° · ${t.applying ? "building" : "fading"}`,
      })),
      explain: [
        "Transits compare where the planets are now with where they were at your birth. They are the raw material horoscopes are written from.",
        "Slow planets matter most: a Saturn transit can last a year, while the Moon touches every point in your chart each month.",
      ],
      interpretation: transits.map(
        (t) =>
          `${The(t.transiting)} ${t.name} your ${name(t.natal)}: current ${BODY_MEANING[t.transiting].role} themes meet your ${BODY_MEANING[t.natal].role}; ${ASPECT_MEANING[t.name].explain}.`,
      ),
      question:
        "What is asking for your attention right now, and does any of this describe it?",
      highlight: { bodies: [...new Set(transits.map((t) => t.natal))] },
      available: true,
    });
  }

  /* 10 — Reflection */
  chapters.push({
    id: "reflection",
    number: "10",
    title: CHAPTER_TITLES.reflection,
    lede: "What stayed with you?",
    facts: [],
    explain: [
      "A chart does not decide anything. It offers a vocabulary for patterns you can then notice, question and choose how to work with.",
    ],
    interpretation: [
      `The thread through this reading: a ${sun.zodiac.sign} Sun${moon.certain ? ` with a ${moonP.zodiac.sign} Moon` : ""}${asc ? ` and ${asc} rising` : ""}, seeking to be ${SIGNS[sun.zodiac.sign].keywords[0]} while needing ${moon.certain ? SIGNS[moonP.zodiac.sign].keywords[0] : "emotional security"} ground to stand on.`,
    ],
    question:
      "Of everything we talked about, what is one thing you want to pay attention to over the next month?",
    highlight: { bodies: ["sun", "moon"], angles: asc ? ["asc"] : [] },
    available: true,
  });

  return chapters;
}

/** Shortened 30-minute path, keeping the original numbering. */
export function shortPath(chapters: Chapter[]): Chapter[] {
  return chapters.filter((c) => SHORT_PATH.includes(c.id));
}
