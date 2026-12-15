/**
 * Learn Mode: composes a teaching panel for one placement ("Moon in Virgo in
 * house 6") from four tables, so every panel has the same shape and nothing is
 * said that the source tables do not support.
 *
 *   POINT  = WHAT   a psychological function        (POINT_TEACHING, PLANETS)
 *   SIGN   = HOW    element + mode (+ ruler) → style (SIGN_TEACHING, SIGNS)
 *   HOUSE  = WHERE  life area from horizon/meridian  (HOUSE_TEACHING, HOUSE_MEANING)
 *   ASPECT = WITH   dialogue with another function   (ASPECT_TEACHING)
 *
 *   interpretation ≈ WHAT, expressed HOW, mostly WHERE, in dialogue WITH
 *
 * Each section is tagged with the layer it belongs to, so the panel always
 * shows what is measured, what is tradition, and what is judgement.
 */
import { BODY_INFO, type SolarSystemBodyId } from "@/lib/astronomy/solarSystem";
import { houseOf } from "@/lib/astrology/angles";
import { HOUSE_MEANING, SIGN_MEANING } from "@/lib/astrology/interpretations";
import type { NatalChart } from "@/lib/astrology/natal";
import type { AspectName, ZodiacSign } from "@/lib/astrology/types";
import { formatZodiacPosition } from "@/lib/astrology/zodiac";
import { PLANETS } from "@/lib/learn/planets";
import { ELEMENT_NOTE, MODE_NOTE, SIGNS } from "@/lib/learn/signs";
import {
  ASPECT_TEACHING,
  HOUSE_TEACHING,
  POINT_TEACHING,
  SIGN_TEACHING,
  type PointId,
} from "./teaching";

export type Layer = "astronomy" | "tradition" | "interpretation" | "practice";

export const LAYER_LABEL: Record<Layer, string> = {
  astronomy: "Calculated",
  tradition: "Traditional symbolism",
  interpretation: "Interpretation",
  practice: "Practice",
};

export type LearnSection = {
  key: string;
  heading: string;
  layer: Layer;
  paragraphs?: string[];
  items?: string[];
};

export type LearnPanel = {
  point: PointId;
  sign: ZodiacSign;
  house: number | null;
  title: string;
  position: string;
  sections: LearnSection[];
};

const POINT_NAME: Record<PointId, string> = {
  ...(Object.fromEntries(
    Object.entries(BODY_INFO).map(([k, v]) => [k, v.name]),
  ) as Record<SolarSystemBodyId, string>),
  ascendant: "Ascendant",
  midheaven: "Midheaven",
};

const ANGLE_REPRESENTS: Record<"ascendant" | "midheaven", string> = {
  ascendant:
    "The Ascendant is the degree of the zodiac rising on the eastern horizon at the minute of birth. Traditionally it describes your approach to life, your body and manner, and the first impression you make. It also sets the first house, so the whole house structure hangs from it.",
  midheaven:
    "The Midheaven is the degree of the zodiac culminating on the meridian (due south from the northern hemisphere) at birth. Traditionally it describes public life, vocation, reputation and the direction you are seen to be heading.",
};

const UNIVERSAL_MISTAKES = [
  "Reading one placement in isolation: a placement is one sentence of a paragraph; check it against the Sun, Moon, Ascendant and the aspects before saying anything strong.",
  'Speaking in certainties ("you are", "you will"): offer it as a possibility and let the client confirm, adjust or reject it.',
  "Blurring the layers: the degree is a measurement, the meaning is tradition, and your synthesis is your judgement. Say which one you are giving.",
];

function the(p: PointId) {
  return p === "sun" || p === "moon"
    ? `the ${POINT_NAME[p]}`
    : p === "ascendant" || p === "midheaven"
      ? `the ${POINT_NAME[p]}`
      : POINT_NAME[p];
}

function cap(s: string) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

function pointPosition(chart: NatalChart, point: PointId) {
  if (point === "ascendant" || point === "midheaven") {
    const a = chart.angles?.[point];
    if (!a) return null;
    const house =
      point === "ascendant"
        ? 1
        : chart.houses
          ? houseOf(a.longitude, chart.houses).number
          : null;
    return {
      zodiac: a,
      house,
      retrograde: false,
      speed: null as number | null,
    };
  }
  const p = chart.planets.find((x) => x.body === point);
  if (!p) return null;
  return {
    zodiac: p.zodiac,
    house: p.house?.number ?? null,
    retrograde: p.retrograde,
    speed: p.speed,
  };
}

/** Returns null when the point cannot be placed (an angle without a birth time). Never guesses. */
export function composeLearnPanel(
  chart: NatalChart,
  point: PointId,
): LearnPanel | null {
  const pos = pointPosition(chart, point);
  if (!pos) return null;
  const sign = pos.zodiac.sign;
  const t = POINT_TEACHING[point];
  const st = SIGN_TEACHING[sign];
  const se = SIGNS[sign];
  const sm = SIGN_MEANING[sign];
  const P = POINT_NAME[point];
  const house = pos.house;
  const title = `${P} in ${sign}`;
  const sections: LearnSection[] = [];

  sections.push({
    key: "measured",
    heading: "What was measured",
    layer: "astronomy",
    paragraphs: [
      `${cap(the(point))} was at ${formatZodiacPosition(pos.zodiac, true)} of the tropical zodiac${house ? `, in whole-sign house ${house}` : ""}${pos.retrograde ? ", moving retrograde (apparently backwards, as seen from Earth)" : ""}.`,
      t.astronomy,
    ],
  });

  sections.push({
    key: "point",
    heading: `What ${the(point)} represents`,
    layer: "tradition",
    paragraphs: [
      `Its function: ${t.fn}.`,
      point === "ascendant" || point === "midheaven"
        ? ANGLE_REPRESENTS[point]
        : PLANETS[point].represents,
    ],
  });

  sections.push({
    key: "sign",
    heading: `What ${sign} represents`,
    layer: "tradition",
    paragraphs: [
      st.principle,
      se.essence,
      `${ELEMENT_NOTE[se.element]} ${MODE_NOTE[se.mode]}`,
    ],
  });

  const houseClause = house
    ? `, mostly in the area of ${HOUSE_MEANING[house].theme}`
    : "";
  sections.push({
    key: "combine",
    heading: "How astrologers combine the symbols",
    layer: "interpretation",
    paragraphs: [
      "The method: the planet or point says WHAT (a function), the sign says HOW (a style), the house says WHERE (a life area), aspects say IN DIALOGUE WITH WHAT. Build the sentence in that order, then test it against the rest of the chart.",
      `Here: ${t.fn} (what), in ${/^[aeiou]/i.test(sm.element) ? "an" : "a"} ${sm.element}, ${sm.mode.toLowerCase()} way that ${sm.style} (how)${house ? `${houseClause} (where)` : ""}.`,
      `One reading: with ${the(point)} in ${sign}, ${t.fn} tends to be ${se.keywords.slice(0, 3).join(", ")}${house ? `, showing most in ${HOUSE_MEANING[house].explain}` : ""}. Treat this as a hypothesis to explore with the client, not a conclusion.`,
    ],
  });

  sections.push({
    key: "house",
    heading: "What the house contributes",
    layer: house ? "tradition" : "astronomy",
    paragraphs: house
      ? [
          `House ${house}: ${HOUSE_MEANING[house].theme}. It covers ${HOUSE_MEANING[house].explain}.`,
          HOUSE_TEACHING[house].derivation,
        ]
      : [
          "Houses need an exact birth time and place: they are measured from the horizon at that minute. With no reliable time, leave the house out rather than guess.",
        ],
  });

  if (point !== "ascendant" && point !== "midheaven") {
    const asps = chart.aspects
      .filter((a) => a.bodies.includes(point))
      .slice(0, 4);
    sections.push({
      key: "aspects",
      heading: "What the aspects contribute",
      layer: "interpretation",
      paragraphs: asps.length
        ? asps.map((a) => {
            const other = a.bodies[0] === point ? a.bodies[1] : a.bodies[0];
            const at = ASPECT_TEACHING[a.name as AspectName];
            return `${cap(a.name)} ${BODY_INFO[other].name} (${a.orb.toFixed(1)}° orb): ${POINT_TEACHING[other].fn} joins in. ${at.derivation} ${at.clientLanguage}`;
          })
        : [
            `No major aspects within orb: ${the(point)} works fairly independently of the other functions. Tradition reads an unaspected planet as either very pure or hard to integrate.`,
          ],
    });
  }

  sections.push({
    key: "communicate",
    heading: "How to say it to a client",
    layer: "practice",
    items: [
      ...t.communicate.map((s) => s.replace(/\{sign\}/g, sign)),
      st.clientLanguage,
    ],
  });

  sections.push({
    key: "questions",
    heading: "Questions to ask",
    layer: "practice",
    items: [
      ...t.questions.slice(0, 3),
      ...st.questions,
      ...(house ? HOUSE_TEACHING[house].questions.slice(0, 1) : []),
    ],
  });

  sections.push({
    key: "mistakes",
    heading: "Common interpretation mistakes",
    layer: "practice",
    items: [...t.mistakes, ...st.stereotypes, ...UNIVERSAL_MISTAKES],
  });

  sections.push({
    key: "derive",
    heading: "Derive it yourself",
    layer: "practice",
    items: [
      `1. Name the function in your own words: what does ${the(point)} do?`,
      `2. Name the style from first principles: ${se.element} (${se.element === "Fire" ? "act" : se.element === "Earth" ? "make real" : se.element === "Air" ? "think and relate" : "feel"}) + ${se.mode} (${se.mode === "Cardinal" ? "start" : se.mode === "Fixed" ? "sustain" : "adapt"}). Ruler: ${se.ruler}.`,
      house
        ? `3. Name the arena: house ${house}, ${HOUSE_MEANING[house].theme}.`
        : "3. No house: the birth time is unknown.",
      "4. Write one sentence joining 1 to 3, then soften it into a question.",
      "5. Check it against one aspect and the Big Three. Keep, adjust or drop it.",
    ],
  });

  return {
    point,
    sign,
    house,
    title,
    position: formatZodiacPosition(pos.zodiac, false),
    sections,
  };
}
