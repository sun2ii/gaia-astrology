/**
 * The public sample, told as a short story instead of a full ten-chapter reading.
 *
 * A real session goes deep; a first-time visitor needs the opposite: one idea per screen, in
 * an order that builds. So the sample teaches the four things a chart is made of (parts of
 * you, their style, where in life, how they get along), then "right now", then a recap.
 * Every line is composed from the same calculated chart and the same keyword tables the
 * reading engine uses; only the sentences are shorter. Nothing here is hand-written about
 * one person, so it stays true if the sample chart changes.
 */
import { houseRulers } from "@/lib/astrology/rulership";
import { BODY_INFO, type SolarSystemBodyId } from "@/lib/astronomy/solarSystem";
import { SIGN_MEANING } from "@/lib/astrology/interpretations";
import type { NatalChart } from "@/lib/astrology/natal";
import type { AspectName, ZodiacSign } from "@/lib/astrology/types";
import { SIGN_GLYPH } from "./glyphs";
import type { Chapter, Highlight } from "./reading";

/** One plain word for what each planet is "the part of you" for. */
export const PART: Record<SolarSystemBodyId, { label: string; noun: string }> =
  {
    sun: { label: "Core self", noun: "core self" },
    moon: { label: "Heart", noun: "heart" },
    mercury: { label: "Mind", noun: "mind" },
    venus: { label: "Love", noun: "way of loving" },
    mars: { label: "Drive", noun: "drive" },
    jupiter: { label: "Growth", noun: "sense of growth" },
    saturn: { label: "Discipline", noun: "discipline" },
    uranus: { label: "Change", noun: "taste for change" },
    neptune: { label: "Imagination", noun: "imagination" },
    pluto: { label: "Deep change", noun: "appetite for deep change" },
  };

/** Everyday names for the twelve life areas (houses). */
export const AREA: Record<number, string> = {
  1: "You and how you come across",
  2: "Money and what you own",
  3: "Talking and learning",
  4: "Home and family",
  5: "Play and romance",
  6: "Daily work and health",
  7: "Close relationships",
  8: "Intimacy and big changes",
  9: "Beliefs and travel",
  10: "Career and reputation",
  11: "Friends and community",
  12: "Your inner life",
};

/** The four things a chart is made of. The site uses exactly these four words everywhere. */
export type Concept = "planets" | "signs" | "houses" | "aspects";

/** Short house names, for the legend. */
export const HOUSE_SHORT: Record<number, string> = {
  1: "Self",
  2: "Money",
  3: "Learning",
  4: "Home",
  5: "Play",
  6: "Routine",
  7: "Partners",
  8: "Intimacy",
  9: "Beliefs",
  10: "Career",
  11: "Friends",
  12: "Inner life",
};

export type StoryRow = {
  /** Big mark on the left: a planet symbol, a number, or two symbols. */
  mark: string;
  /** Planet whose colour the row takes, if it is about one planet. */
  body?: SolarSystemBodyId;
  /** Second planet, for a row about a pair. */
  body2?: SolarSystemBodyId;
  label: string;
  /** Small line beside the label, e.g. "Sun in ♓︎ Pisces". */
  tag?: string;
  chips?: string[];
  element?: "fire" | "earth" | "air" | "water";
  /** For connections: flow (blue), tension (red) or fused (gold). */
  tone?: "flow" | "tension" | "fused";
  text: string;
  /** Legend part of the chart this row lights up on hover. */
  focus?: "signs" | "planets" | "houses" | "lines" | "asc";
  /** Life area this row is about; hovering the row lights that slice of the chart. */
  house?: number;
};

export type StoryStep = {
  id: string;
  /** Short name for the chapter buttons. */
  short: string;
  /** The question this screen answers. */
  title: string;
  /** The one idea this screen teaches. */
  idea: string;
  rows: StoryRow[];
  /** The screen in one line. */
  takeaway: string;
  /** The question Ben would ask at this point in a real session. */
  ask: string;
  concepts: Concept[];
  highlight: Highlight;
};

const cap = (s: string) => s[0].toUpperCase() + s.slice(1);
const kw = (sign: ZodiacSign, n = 3) =>
  SIGN_MEANING[sign].keywords.split(", ").slice(0, n);
const list = (xs: string[]) =>
  xs.length < 2
    ? xs.join("")
    : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`;
const TONE: Record<AspectName, "flow" | "tension" | "fused"> = {
  trine: "flow",
  sextile: "flow",
  square: "tension",
  opposition: "tension",
  conjunction: "fused",
};

export function buildStory(
  chart: NatalChart,
  chapters: Chapter[],
  name: string,
): StoryStep[] {
  const at = (b: SolarSystemBodyId) => chart.planets.find((p) => p.body === b)!;
  const signOf = (b: SolarSystemBodyId) => at(b).zodiac.sign;
  const chapter = (id: string) => chapters.find((c) => c.id === id);
  const rising = chart.angles?.ascendant.sign;
  // The sample describes the person whose chart it is, by name, so the voice never switches.
  const whose = `${name}'s`;

  // When two planets on one screen share a sign, the second row says so instead of repeating the first.
  const planetRow = (
    b: SolarSystemBodyId,
    i: number,
    all: SolarSystemBodyId[],
  ): StoryRow => {
    const s = signOf(b);
    const twin = all.slice(0, i).find((o) => signOf(o) === s);
    return {
      mark: BODY_INFO[b].symbol,
      body: b,
      label: BODY_INFO[b].name,
      tag: `${PART[b].label.toLowerCase()} · ${SIGN_GLYPH[s]} ${s}`,
      chips: kw(s),
      element: SIGN_MEANING[s].element,
      text: twin
        ? `Same sign as the ${PART[twin].noun}, so the two work the same way.`
        : `${whose} ${PART[b].noun} ${SIGN_MEANING[s].style}.`,
    };
  };

  /* 1 — the map */
  const map: StoryStep = {
    id: "map",
    short: "How to read it",
    title: "How do we know? The chart has four parts.",
    idea: "It is a picture of the sky at the minute you were born, made of four things. They are listed in the legend on the left.",
    rows: [
      {
        mark: "☉",
        label: "Planets",
        text: "The parts of a person: mind, heart, drive.",
        focus: "planets",
      },
      {
        mark: "♈︎",
        label: "Signs",
        text: "The style each part has: bold, gentle, careful.",
        focus: "signs",
      },
      {
        mark: "1–12",
        label: "Houses",
        text: "Where in life it shows up: love, work, home.",
        focus: "houses",
      },
      {
        mark: "╱",
        label: "Aspects",
        text: "Which parts get along, and which pull apart.",
        focus: "lines",
      },
    ],
    takeaway: "Every sentence in a reading is a planet, in a sign, in a house.",
    ask: "What made you curious enough to look at your chart?",
    concepts: ["planets", "signs", "houses", "aspects"],
    highlight: {},
  };

  /* 2 — the three that matter most */
  const three: StoryStep = {
    id: "core",
    short: "The core",
    title: `Who is ${name} at the core?`,
    idea: "Three points matter more than everything else: the Sun, the Moon, and the sign that was rising.",
    rows: [
      ...(["sun", "moon"] as SolarSystemBodyId[]).map(planetRow),
      ...(rising
        ? [
            {
              mark: "ASC",
              focus: "asc",
              label: "Rising sign",
              tag: `first impression · ${SIGN_GLYPH[rising]} ${rising}`,
              chips: kw(rising),
              element: SIGN_MEANING[rising].element,
              text: `People first meet someone who ${SIGN_MEANING[rising].style}.`,
            } satisfies StoryRow,
          ]
        : []),
    ],
    takeaway: rising
      ? `${cap(kw(signOf("sun"), 1)[0])} inside, ${kw(rising, 1)[0]} on the surface.`
      : `${cap(kw(signOf("sun"), 1)[0])} at the core.`,
    ask:
      chapter("big-three")?.question ?? "Which of these feels most like you?",
    concepts: ["planets", "signs"],
    highlight: { bodies: ["sun", "moon"], angles: ["asc"] },
  };

  /* 3 — everyday style */
  const everyday: SolarSystemBodyId[] = ["mercury", "venus", "mars"];
  const style: StoryStep = {
    id: "everyday",
    short: "Everyday style",
    title: `How does ${name} think, love and go after things?`,
    idea: "Three faster planets describe everyday style. Same recipe as before: a planet, in a sign.",
    rows: everyday.map(planetRow),
    takeaway: everyday
      .map((b) => `${PART[b].label}: ${kw(signOf(b), 1)[0]}`)
      .join(" · "),
    ask:
      chapter("planets")?.question ??
      "Where do your head and your actions disagree?",
    concepts: ["planets", "signs"],
    highlight: { bodies: everyday },
  };

  /* 4 — where in life */
  const inHouse = (n: number) =>
    chart.planets.filter((p) => p.house?.number === n).map((p) => p.body);
  // How much of the chart sits in each house. The Sun and Moon count most, then the three
  // personal planets, then the rest. Houses are ranked by that weight, strongest first.
  const WEIGHT: Partial<Record<SolarSystemBodyId, number>> = {
    sun: 3,
    moon: 3,
    mercury: 2,
    venus: 2,
    mars: 2,
  };
  const ranked = chart.houses
    ? chart.houses
        .map((h) => ({
          n: h.number,
          weight: inHouse(h.number).reduce(
            (sum, b) => sum + (WEIGHT[b] ?? 1),
            0,
          ),
        }))
        .sort((a, b) => b.weight - a.weight || a.n - b.n)
    : [];
  const areaNumbers = ranked
    .filter((h) => h.weight > 0)
    .slice(0, 3)
    .map((h) => h.n);
  const quiet = ranked
    .filter((h) => h.weight === 0)
    .map((h) => h.n)
    .sort((a, b) => a - b);
  const RANK = ["strongest", "strong", "next"];
  // An empty house is read through its ruler: the planet that rules the sign it begins in.
  const rulerOf = chart.houses ? houseRulers(chart.houses, chart.planets) : [];
  const emptyHouseLine = (n: number, sign: ZodiacSign) => {
    const r = rulerOf.find((x) => x.house === n);
    const style = `No planet sits here, so read it through ${sign}, the sign it begins in: ${list(kw(sign, 2))}.`;
    if (!r || !r.rulerHouse) return style;
    return `${style} ${sign} is ruled by ${BODY_INFO[r.ruler].name}, which sits in ${r.rulerSign}${r.inOwnHouse ? " in this same house" : ` in the ${HOUSE_SHORT[r.rulerHouse].toLowerCase()} house, so this area is steered from there`}.`;
  };
  const areaRow = (n: number): StoryRow => {
    const bodies = inHouse(n);
    const sign = chart.houses!.find((h) => h.number === n)!.sign;
    return {
      mark: String(n),
      house: n,
      label: HOUSE_SHORT[n],
      tag: `${RANK[areaNumbers.indexOf(n)] ? `${RANK[areaNumbers.indexOf(n)]} · ` : ""}${bodies.length ? bodies.map((b) => `${BODY_INFO[b].symbol} ${BODY_INFO[b].name}`).join(", ") : `no planets, ${sign}`}`,
      text: bodies.length
        ? `${whose} ${list(bodies.map((b) => PART[b].noun))} ${bodies.length > 1 ? "show" : "shows"} up most in ${AREA[n].toLowerCase()}.`
        : emptyHouseLine(n, sign),
    };
  };
  const areas: StoryStep = {
    id: "areas",
    short: "Houses",
    title: `Where is the weight of ${name}'s chart?`,
    idea: "Everyone has all ten planets and all twelve houses. What differs from person to person is which houses the planets landed in.",
    rows: [
      ...areaNumbers.map(areaRow),
      ...(quiet.length
        ? [
            {
              mark: "○",
              focus: "houses",
              label: "Quiet houses",
              tag: "no planets",
              text: `${list(quiet.map((n) => HOUSE_SHORT[n]))}.`,
            } satisfies StoryRow,
          ]
        : []),
    ],
    takeaway: areaNumbers.length
      ? "Planets show where the energy is. Empty houses are the quiet rooms."
      : "Houses need an exact birth time, so this part is left out rather than guessed.",
    ask:
      chapter("houses")?.question ??
      "Which area of your life has needed the most attention lately?",
    concepts: ["planets", "houses"],
    highlight: { houses: areaNumbers, bodies: areaNumbers.flatMap(inHouse) },
  };

  /* 5 — how the parts get along */
  const personal: SolarSystemBodyId[] = [
    "sun",
    "moon",
    "mercury",
    "venus",
    "mars",
    "jupiter",
    "saturn",
  ];
  const candidates = chart.aspects
    .filter((a) => a.bodies.every((b) => personal.includes(b)))
    .sort((a, b) => a.orb - b.orb);
  const picked = [
    candidates.find((a) => TONE[a.name] === "flow"),
    candidates.find((a) => TONE[a.name] === "tension"),
    candidates.find((a) => TONE[a.name] === "fused"),
  ].filter((a): a is NonNullable<typeof a> => Boolean(a));
  const lines: StoryStep = {
    id: "lines",
    short: "Aspects",
    title: `Which parts of ${name} get along?`,
    idea: "An aspect is a line joining two planets that sit at a meaningful angle. Blue aspects flow. Red aspects pull.",
    rows: picked.map((a) => {
      const [x, y] = a.bodies;
      const tone = TONE[a.name];
      return {
        mark: `${BODY_INFO[x].symbol} ${BODY_INFO[y].symbol}`,
        body: x,
        body2: y,
        label: `${BODY_INFO[x].name} + ${BODY_INFO[y].name}`,
        tag:
          tone === "flow"
            ? "blue · flow"
            : tone === "tension"
              ? "red · pull"
              : "gold · fused",
        tone,
        text:
          tone === "flow"
            ? `${whose} ${PART[x].noun} and ${PART[y].noun} help each other without trying.`
            : tone === "tension"
              ? `${whose} ${PART[x].noun} and ${PART[y].noun} pull against each other.`
              : `${whose} ${PART[x].noun} and ${PART[y].noun} act as one.`,
      };
    }),
    takeaway:
      "Blue aspects come easily. Red aspects are where the effort goes.",
    ask:
      chapter("aspects")?.question ??
      "Which two parts of you pull in different directions?",
    concepts: ["aspects"],
    highlight: {
      aspects: picked.map((a) => a.bodies),
      bodies: [...new Set(picked.flatMap((a) => a.bodies))],
    },
  };

  /* 6 — right now (today's sky against the chart; composed by the reading engine) */
  const byName = Object.fromEntries(
    (Object.keys(BODY_INFO) as SolarSystemBodyId[]).map((b) => [
      BODY_INFO[b].name,
      b,
    ]),
  );
  const transits = (chapter("transits")?.facts ?? [])
    .map((f) =>
      f.value.match(/^(?:The )?(\w+) today (\w+) your (?:the )?(\w+)/i),
    )
    .filter((m): m is RegExpMatchArray =>
      Boolean(m && byName[m[1]] && byName[m[3]] && m[2] in TONE),
    )
    .slice(0, 2)
    .map((m) => ({
      moving: byName[m[1]],
      natal: byName[m[3]],
      tone: TONE[m[2] as AspectName],
    }));
  const now: StoryStep = {
    id: "now",
    short: "Right now",
    title: "What is today's sky doing to this chart?",
    idea: `The planets kept moving after ${name} was born. When one lines up with a point in the chart, that part gets stirred.`,
    rows: transits.length
      ? transits.map((t) => ({
          mark: `${BODY_INFO[t.moving].symbol} ${BODY_INFO[t.natal].symbol}`,
          body: t.moving,
          body2: t.natal,
          label: `Today's ${BODY_INFO[t.moving].name} → ${BODY_INFO[t.natal].name}`,
          tag:
            t.tone === "flow"
              ? "supporting"
              : t.tone === "tension"
                ? "pressing"
                : "sitting right on it",
          tone: t.tone,
          text:
            t.tone === "flow"
              ? `Today it is giving ${whose} ${PART[t.natal].noun} a lift.`
              : t.tone === "tension"
                ? `Today it is pressing on ${whose} ${PART[t.natal].noun}.`
                : `Today it sits right on ${whose} ${PART[t.natal].noun}.`,
        }))
      : [
          {
            mark: "☾",
            label: "A quiet sky",
            text: "No slow planet is touching this chart today.",
          },
        ],
    takeaway:
      "Horoscopes are written from this, but a reading does it for one person.",
    ask:
      chapter("transits")?.question ??
      "What is asking for your attention right now?",
    concepts: ["planets", "aspects"],
    highlight: { bodies: [...new Set(transits.map((t) => t.natal))] },
  };

  /* 1 — the answers. People come for these; the rest of the sample is how we know. */
  const sunSign = signOf("sun");
  const moonSign = signOf("moon");
  const sunHouse = at("sun").house?.number;
  const career = chart.houses?.find((h) => h.number === 10);
  const careerBodies = career ? inHouse(10) : [];
  const fight = [...chart.aspects]
    .sort((a, b) => a.orb - b.orb)
    .find((a) => TONE[a.name] === "tension");
  const answers: StoryStep = {
    id: "answers",
    short: "The answers",
    title: `${name} in four answers`,
    idea: `Four questions everyone asks about themselves, answered from ${whose} chart. Point at an answer to see where it comes from.`,
    rows: [
      {
        mark: BODY_INFO.sun.symbol,
        body: "sun",
        label: `Who is ${name}, deep down?`,
        tag: `Sun · ${sunSign}${sunHouse ? ` · ${HOUSE_SHORT[sunHouse]}` : ""}`,
        text: `Someone ${list(kw(sunSign, 2))}${sunHouse ? `, who lives it through ${AREA[sunHouse].toLowerCase()}` : ""}.`,
      },
      {
        mark: BODY_INFO.moon.symbol,
        body: "moon",
        label: `What does ${name} need to feel okay?`,
        tag: `Moon · ${moonSign}`,
        text:
          moonSign === sunSign
            ? "The same thing, turned inward."
            : `Room to be ${list(kw(moonSign, 2))}.`,
      },
      ...(career
        ? [
            {
              mark: "10",
              house: 10,
              label: `What work fits ${name}?`,
              tag: `Career · ${career.sign}${careerBodies.length ? ` · ${careerBodies.map((b) => BODY_INFO[b].name).join(", ")}` : ""}`,
              text: `Work that is ${list(kw(career.sign, 2))}. It ${SIGN_MEANING[career.sign].style}.`,
            } satisfies StoryRow,
          ]
        : []),
      ...(fight
        ? [
            {
              mark: `${BODY_INFO[fight.bodies[0]].symbol} ${BODY_INFO[fight.bodies[1]].symbol}`,
              body: fight.bodies[0],
              body2: fight.bodies[1],
              tone: "tension",
              label: `What does ${name} keep struggling with?`,
              tag: `${BODY_INFO[fight.bodies[0]].name} against ${BODY_INFO[fight.bodies[1]].name} · red`,
              text: `${whose} ${PART[fight.bodies[0]].noun} and ${PART[fight.bodies[1]].noun} pull in opposite directions.`,
            } satisfies StoryRow,
          ]
        : []),
    ],
    takeaway: "The answers are the point. The chart is how we know.",
    ask: "Which of these would you most want answered about you?",
    concepts: [],
    highlight: {},
  };

  return [
    answers,
    map,
    three,
    style,
    ...(areaNumbers.length ? [areas] : []),
    ...(picked.length ? [lines] : []),
    now,
  ];
}
