/**
 * The session guide: what the practitioner needs in front of them at the start of a call.
 *
 *   chart ──► answers (who is this person) ──► the fight (what they wrestle with)
 *         ──► the season (what today's sky is touching) ──► questions to ask
 *
 * Everything is composed from the calculated chart with the phrase tables below, so it is there
 * the moment the birth data is saved, with no AI call. The wording is traditional keyword
 * language in plain English: a starting point for a conversation, not a verdict.
 */
import { BODY_INFO, type SolarSystemBodyId } from "@/lib/astronomy/solarSystem";
import { HOUSE_SYSTEM_LABEL, houseSpanLabel } from "@/lib/astrology/angles";
import { findTransits, type NatalChart } from "@/lib/astrology/natal";
import { getConventions } from "@/lib/astrology/conventions";
import { POINT_INFO } from "@/lib/astrology/points";
import { DIGNITY_LABEL, dignitiesOf, dignityOf, houseRulers, interceptedSigns } from "@/lib/astrology/rulership";
import type {
  AspectName,
  AstrologyState,
  ZodiacSign,
} from "@/lib/astrology/types";
import { HOUSE_SHORT, PART } from "./sampleStory";
import {
  ANIMAL_MEANING,
  chineseSign,
  ELEMENT_MEANING,
  type ChineseSign,
} from "./chineseZodiac";
import { placesFor, type PlaceTheme } from "./places";
import type { AstrocartographyLine } from "@/lib/astrocartography/types";

type BySign = Record<ZodiacSign, string>;

/** Sun: what the person is here to do. Reads after "To ...". */
const FORCE: BySign = {
  Aries: "start things and go first",
  Taurus: "build something solid that lasts",
  Gemini: "connect ideas and people",
  Cancer: "protect and care for what is theirs",
  Leo: "create, and be seen for it",
  Virgo: "make things work better",
  Libra: "bring people into balance",
  Scorpio: "go deep and change what they touch",
  Sagittarius: "explore and find meaning",
  Capricorn: "build something lasting and earn respect for it",
  Aquarius: "think differently and improve things for the group",
  Pisces: "feel deeply and imagine what could be",
};

/** Moon: what the person needs to feel settled. */
const NEED: BySign = {
  Aries: "action and independence",
  Taurus: "comfort, stability and things staying put",
  Gemini: "conversation and something new to think about",
  Cancer: "a safe home and people to look after",
  Leo: "warmth, attention and being appreciated",
  Virgo: "order, a routine and being useful",
  Libra: "harmony and someone to share things with",
  Scorpio: "emotional depth and complete trust",
  Sagittarius: "freedom and room to roam",
  Capricorn: "control, achievement and being respected",
  Aquarius: "space, friendship and freedom to be different",
  Pisces: "quiet, gentleness and being understood without explaining",
};

/** Rising sign: the first impression. Reads after "comes across as ...". */
const FACE: BySign = {
  Aries: "direct, energetic and fast",
  Taurus: "calm, steady and unhurried",
  Gemini: "curious, talkative and quick",
  Cancer: "warm but guarded",
  Leo: "confident and hard to miss",
  Virgo: "precise, helpful and a little reserved",
  Libra: "charming and agreeable",
  Scorpio: "intense and hard to read",
  Sagittarius: "open, funny and blunt",
  Capricorn: "serious, capable and composed",
  Aquarius: "friendly but detached",
  Pisces: "soft, dreamy and hard to pin down",
};

/** Venus: how the person loves. Reads after "Loves ...". */
const LOVE: BySign = {
  Aries: "all in, fast and direct",
  Taurus: "slowly and loyally, through touch and comfort",
  Gemini: "through talk, play and variety",
  Cancer: "by caring, feeding and protecting",
  Leo: "generously and loudly, wanting to be adored back",
  Virgo: "through small practical acts of help",
  Libra: "through partnership, romance and fairness",
  Scorpio: "all or nothing, with total intensity",
  Sagittarius: "freely, with adventure and honesty",
  Capricorn: "seriously, slowly and for the long term",
  Aquarius: "as friends first, with plenty of space",
  Pisces: "selflessly and romantically, sometimes without limits",
};

/** Sign on the career house: the kind of work that suits. */
const WORK: BySign = {
  Aries: "work where they lead, compete or start things",
  Taurus: "steady work that builds something you can touch",
  Gemini: "work with variety, words and people to bounce off",
  Cancer: "work that looks after people",
  Leo: "work that puts them out in front",
  Virgo: "detailed work that fixes and improves",
  Libra: "work with people, design or negotiation",
  Scorpio: "work that goes deep: research, crisis, other people's problems",
  Sagittarius: "work that teaches, travels or sells a big idea",
  Capricorn: "structured work with a ladder to climb",
  Aquarius: "unconventional work with technology, groups or causes",
  Pisces: "creative, healing or behind-the-scenes work",
};

const PLACE: Record<number, string> = {
  1: "how they present themselves",
  2: "money and what they own",
  3: "talking and learning",
  4: "home and family",
  5: "play and romance",
  6: "daily work and health",
  7: "close relationships",
  8: "intimacy and big changes",
  9: "beliefs and travel",
  10: "career and reputation",
  11: "friends and community",
  12: "their inner life",
};

/** What a slow planet brings when it passes over a point in the chart. */
const TRANSIT_THEME: Partial<Record<SolarSystemBodyId, string>> = {
  jupiter: "growth and opportunity",
  saturn: "pressure to get serious and build structure",
  uranus: "sudden change and restlessness",
  neptune: "uncertainty, longing and letting go",
  pluto: "slow, deep rebuilding",
};
const TRANSIT_VERB: Record<AspectName, string> = {
  conjunction: "is sitting on",
  opposition: "is opposite",
  square: "is pressing on",
  trine: "is supporting",
  sextile: "is opening a door for",
};

const OUTER: SolarSystemBodyId[] = ["uranus", "neptune", "pluto"];
const isTension = (n: AspectName) => n === "square" || n === "opposition";
const isFlow = (n: AspectName) => n === "trine" || n === "sextile";
const cap = (s: string) => s[0].toUpperCase() + s.slice(1);
const nm = (b: SolarSystemBodyId) => BODY_INFO[b].name;

/**
 * One answer card. q is a question a person would actually ask; a is the plain answer;
 * why is one plain sentence naming where in the chart it comes from; bodies are the planets
 * behind it (drawn as coloured symbols); from is the short technical source, kept for copied text.
 */
export type GuideAnswer = {
  q: string;
  a: string;
  why: string;
  bodies: SolarSystemBodyId[];
  from: string;
};
export type GuideQuestion = { q: string; from: string; listen: string };
export type GuideHouse = {
  n: number;
  name: string;
  sign: ZodiacSign;
  planets: SolarSystemBodyId[];
  covers: string;
  note: string;
  strong: boolean;
};
export type Guide = {
  oneLine: string;
  /** All twelve houses, in order. Empty when the birth time is unknown. */
  houses: GuideHouse[];
  chinese: ChineseSign & {
    known: string;
    gift: string;
    watch: string;
    elementMeans: string;
  };
  /** Cities on the lines that matter. Null when the birth time is unknown (the lines need it). */
  places: { lines: AstrocartographyLine[]; themes: PlaceTheme[] } | null;
  answers: GuideAnswer[];
  fight: { title: string; lines: string[]; from: string } | null;
  season: { lines: { text: string; from: string }[]; ask: string };
  questions: GuideQuestion[];
  caveats: string[];
};

/**
 * voice "they" is the practitioner's guide ("their force"); voice "you" is the same content
 * addressed to the client, for the report they take home ("your force").
 */
export function buildGuide({
  chart,
  today,
  name,
  moonCertain = true,
  moonSigns,
  voice = "they",
}: {
  chart: NatalChart;
  today: AstrologyState;
  name: string;
  moonCertain?: boolean;
  moonSigns?: [string, string];
  verified?: boolean;
  voice?: "they" | "you";
}): Guide {
  const first = name.trim().split(/\s+/)[0] || "They";
  const at = (b: SolarSystemBodyId) => chart.planets.find((p) => p.body === b)!;
  const where = (b: SolarSystemBodyId) =>
    `${nm(b)} in ${at(b).zodiac.sign}${at(b).house ? `, ${HOUSE_SHORT[at(b).house!.number]} house` : ""}`;
  const sun = at("sun");
  const moon = at("moon");
  const venus = at("venus");
  const rising = chart.angles?.ascendant.sign;
  const career = chart.houses?.find((h) => h.number === 10);
  const inHouse = (n: number) =>
    chart.planets.filter((p) => p.house?.number === n).map((p) => p.body);

  /* ---- answers: plain questions, one plain "why" each ---- */
  const area = (n: number) => `their ${HOUSE_SHORT[n].toLowerCase()} area`;
  const why = (bd: SolarSystemBodyId) =>
    `Their ${nm(bd)} is in ${at(bd).zodiac.sign}${at(bd).house ? `, in ${area(at(bd).house!.number)}` : ""}.`;
  const shows = (bd: SolarSystemBodyId) =>
    at(bd).house ? `, mostly through ${PLACE[at(bd).house!.number]}` : "";
  const answers: GuideAnswer[] = [
    {
      q: "Who are they, deep down?",
      a: `Someone who wants to ${FORCE[sun.zodiac.sign]}${shows("sun")}.`,
      why: why("sun"),
      bodies: ["sun"],
      from: where("sun"),
    },
    {
      q: "What do they need to feel okay?",
      a: moonCertain
        ? `${cap(NEED[moon.zodiac.sign])}${moon.house ? `, especially in ${PLACE[moon.house.number]}` : ""}.`
        : `Either ${NEED[(moonSigns?.[0] ?? moon.zodiac.sign) as ZodiacSign]}, or ${NEED[(moonSigns?.[1] ?? moon.zodiac.sign) as ZodiacSign]}. Ask which one sounds right.`,
      why: moonCertain
        ? why("moon")
        : `Their Moon changed sign on the day they were born: ${moonSigns?.join(" or ") ?? moon.zodiac.sign}.`,
      bodies: ["moon"],
      from: moonCertain
        ? where("moon")
        : `Moon in ${moonSigns?.join(" or ") ?? moon.zodiac.sign} (uncertain)`,
    },
  ];
  if (rising)
    answers.push({
      q: "How do people see them at first?",
      a: `As ${FACE[rising]}.${rising !== sun.zodiac.sign ? ` Underneath, they are a ${sun.zodiac.sign}, which takes longer to see.` : ""}`,
      why: `Their rising sign is ${rising}: the sign coming up over the horizon when they were born.`,
      bodies: [],
      from: `${rising} rising`,
    });
  answers.push({
    q: "How do they love?",
    a: `${cap(LOVE[venus.zodiac.sign])}${shows("venus")}.`,
    why: why("venus"),
    bodies: ["venus"],
    from: where("venus"),
  });
  if (career) {
    const here = inHouse(10);
    answers.push({
      q: "What work fits them?",
      a: `${cap(WORK[career.sign])}.`,
      why: `${career.sign} sits on their career area${here.length ? `, and their ${here.map(nm).join(" and ")} ${here.length > 1 ? "are" : "is"} there too` : ""}.`,
      bodies: here,
      from: `${career.sign} on the Career house${here.length ? `, holding ${here.map(nm).join(", ")}` : ""}`,
    });
  }

  /* ---- the fight, and the way through ---- */
  const tensions = [...chart.aspects]
    .filter(
      (a) =>
        isTension(a.name) &&
        !(OUTER.includes(a.bodies[0]) && OUTER.includes(a.bodies[1])),
    )
    .sort((x, y) => x.orb - y.orb);
  const main = tensions[0];
  let fight: Guide["fight"] = null;
  if (main) {
    const [a, b] = main.bodies;
    const flowsWith = (p: SolarSystemBodyId, q: SolarSystemBodyId) =>
      chart.aspects.find(
        (x) => isFlow(x.name) && x.bodies.includes(p) && x.bodies.includes(q),
      );
    const bridge = chart.planets
      .map((p) => p.body)
      .filter((p) => p !== a && p !== b)
      .map((p) => ({ p, x: flowsWith(p, a), y: flowsWith(p, b) }))
      .filter((c) => c.x && c.y)
      .sort((c, d) => c.x!.orb + c.y!.orb - (d.x!.orb + d.y!.orb))[0];
    const second = tensions.find(
      (t) =>
        t !== main &&
        t.bodies.some((x) =>
          ["sun", "moon", "mercury", "venus", "mars"].includes(x),
        ),
    );
    const easy = [...chart.aspects]
      .filter(
        (x) =>
          isFlow(x.name) &&
          !(OUTER.includes(x.bodies[0]) && OUTER.includes(x.bodies[1])),
      )
      .sort((x, y) => x.orb - y.orb)[0];
    fight = {
      title: `${cap(PART[a].noun)} against ${PART[b].noun}`,
      from: `${nm(a)} ${main.name} ${nm(b)}, ${main.orb.toFixed(1)}° from exact`,
      lines: [
        `The fight: ${first}'s ${PART[a].noun} (${where(a)}) pulls against their ${PART[b].noun} (${where(b)}). It is the tightest red aspect in the chart.`,
        bridge
          ? `The way through: their ${PART[bridge.p].noun}. ${nm(bridge.p)} gets along with both sides, so that is the move that settles it.`
          : "The way through: no planet links the two sides, so this one is worked on directly, by naming it out loud.",
        ...(second
          ? [
              `A second, smaller fight: ${PART[second.bodies[0]].noun} against ${PART[second.bodies[1]].noun} (${nm(second.bodies[0])} ${second.name} ${nm(second.bodies[1])}).`,
            ]
          : []),
        ...(easy
          ? [
              `What comes easily: their ${PART[easy.bodies[0]].noun} and ${PART[easy.bodies[1]].noun} work together without effort (${nm(easy.bodies[0])} ${easy.name} ${nm(easy.bodies[1])}).`,
            ]
          : []),
      ],
    };
  }

  /* ---- the season: slow planets against the chart ---- */
  const transits = findTransits(today, chart)
    .filter(
      (t) => TRANSIT_THEME[t.transiting] && (moonCertain || t.natal !== "moon"),
    )
    .sort((x, y) => x.orb - y.orb)
    .slice(0, 3);
  const season: Guide["season"] = {
    lines: transits.map((t) => ({
      text: `Today's ${nm(t.transiting)} ${TRANSIT_VERB[t.name]} their ${PART[t.natal].noun}: ${TRANSIT_THEME[t.transiting]}. ${t.applying ? "Still building." : "Already easing."}`,
      from: `${nm(t.transiting)} ${t.name} ${nm(t.natal)}, ${t.orb.toFixed(1)}° from exact`,
    })),
    ask: transits.length
      ? `This period is asking for ${TRANSIT_THEME[transits[0].transiting]} around their ${PART[transits[0].natal].noun}.`
      : "No slow planet is touching this chart closely today. A quieter stretch: a good time to look at the long-running themes above.",
  };

  if (main) {
    const [x, y] = main.bodies;
    const flows = (p: SolarSystemBodyId, q: SolarSystemBodyId) =>
      chart.aspects.some(
        (k) => isFlow(k.name) && k.bodies.includes(p) && k.bodies.includes(q),
      );
    const helper = chart.planets
      .map((p) => p.body)
      .find((p) => p !== x && p !== y && flows(p, x) && flows(p, y));
    answers.push({
      q: "What do they keep struggling with?",
      a: `Their ${PART[x].noun} pulls against their ${PART[y].noun}. ${helper ? `What helps: leaning on their ${PART[helper].noun}.` : "What helps: noticing it and naming it out loud when it happens."}`,
      why: `Their ${nm(x)} and ${nm(y)} are at odds in their chart.`,
      // Once each: the helper can be one of the pair.
      bodies: [...new Set(helper ? [x, y, helper] : [x, y])],
      from: `${nm(x)} ${main.name} ${nm(y)}`,
    });
  }
  answers.push(
    transits.length
      ? {
          q: "What is life asking of them right now?",
          a: `${cap(TRANSIT_THEME[transits[0].transiting]!)}, around their ${PART[transits[0].natal].noun}. ${transits[0].applying ? "It is still building." : "It is already easing."}`,
          why: `Right now ${nm(transits[0].transiting)} ${TRANSIT_VERB[transits[0].name]} their ${nm(transits[0].natal)}.`,
          // Saturn transiting natal Saturn names one planet, not two.
          bodies: [...new Set([transits[0].transiting, transits[0].natal])],
          from: `${nm(transits[0].transiting)} ${transits[0].name} ${nm(transits[0].natal)} (today)`,
        }
      : {
          q: "What is life asking of them right now?",
          a: "A quieter stretch: a good time to settle into who they already are.",
          why: "No slow-moving planet is close to their chart right now.",
          bodies: [],
          from: "No close slow-planet contact today",
        },
  );

  /* ---- questions to ask, each tied to a placement ---- */
  const questions: GuideQuestion[] = [
    {
      q: "When do you feel most like yourself?",
      from: where("sun"),
      listen: sun.house
        ? `Whether it involves ${PLACE[sun.house.number]}. If it doesn't, ask where that part of life stands.`
        : `Whether it sounds like wanting to ${FORCE[sun.zodiac.sign]}.`,
    },
    {
      q: "What do you need at the end of a hard day?",
      from: moonCertain ? where("moon") : "Moon (sign uncertain)",
      listen: moonCertain
        ? `${cap(NEED[moon.zodiac.sign])}. Notice whether they are getting it.`
        : "Their answer tells you which of the two Moon signs fits.",
    },
  ];
  if (rising && rising !== sun.zodiac.sign)
    questions.push({
      q: `People seem to meet you as ${FACE[rising]}. What do they miss about you?`,
      from: `${rising} rising over a ${sun.zodiac.sign} Sun`,
      listen: `The gap between the surface and the wish to ${FORCE[sun.zodiac.sign]}.`,
    });
  else
    questions.push({
      q: "How do you show someone you care?",
      from: where("venus"),
      listen: `${cap(LOVE[venus.zodiac.sign])}. Ask whether the people close to them read it that way.`,
    });
  if (main)
    questions.push({
      q: `Where in your life do your ${PART[main.bodies[0]].noun} and your ${PART[main.bodies[1]].noun} pull against each other?`,
      from: `${nm(main.bodies[0])} ${main.name} ${nm(main.bodies[1])}`,
      listen: "Which side usually wins, and what that costs them.",
    });
  if (career)
    questions.push({
      q: "If money were not a factor, what would you still want to be known for?",
      from: `${career.sign} on the Career house`,
      listen: `Whether it resembles ${WORK[career.sign]}.`,
    });
  else
    questions.push({
      q: "What kind of work makes you lose track of time?",
      from: where("mars"),
      listen: `Where their drive (Mars in ${at("mars").zodiac.sign}) wants to go when nobody is steering it.`,
    });
  questions.push(
    transits.length
      ? {
          q: `What has been shifting for you lately around your ${PART[transits[0].natal].noun}?`,
          from: `Today's ${nm(transits[0].transiting)} on their ${nm(transits[0].natal)}`,
          listen: `Signs of ${TRANSIT_THEME[transits[0].transiting]}. ${transits[0].applying ? "It is still building, so it may only be starting." : "It has peaked, so they may already be through the worst."}`,
        }
      : {
          q: "What is asking for your attention right now?",
          from: "No close slow-planet contact today",
          listen: "Whatever they name, tie it back to the fight above.",
        },
  );

  /* ---- Chinese zodiac and places ---- */
  const cz = chineseSign(chart.birth.instant);
  const chinese = {
    ...cz,
    ...ANIMAL_MEANING[cz.animal],
    elementMeans: ELEMENT_MEANING[cz.element],
  };
  questions.push({
    q: ANIMAL_MEANING[cz.animal].ask,
    from: `Chinese zodiac: ${cz.element} ${cz.animal}`,
    listen: `The ${cz.animal}'s gift, ${ANIMAL_MEANING[cz.animal].gift}, and whether ${ANIMAL_MEANING[cz.animal].watch} gets in the way.`,
  });
  const places = chart.angles ? placesFor(chart.birth.instant) : null;

  /* ---- the twelve houses: where their life is weighted ---- */
  const WEIGHT: Partial<Record<SolarSystemBodyId, number>> = {
    sun: 3,
    moon: 3,
    mercury: 2,
    venus: 2,
    mars: 2,
  };
  const weightOf = (n: number) =>
    inHouse(n).reduce((sum, b) => sum + (WEIGHT[b] ?? 1), 0);
  const top = chart.houses
    ? Math.max(...chart.houses.map((h) => weightOf(h.number)))
    : 0;
  // An empty house is read through its ruler: the planet ruling the sign it begins in.
  const rulerList = chart.houses ? houseRulers(chart.houses, chart.planets) : [];
  const rulerNote = (n: number) => {
    const r = rulerList.find((x) => x.house === n);
    if (!r || !r.rulerHouse) return "";
    return r.inOwnHouse
      ? `; its ruler ${nm(r.ruler)} is here in ${r.rulerSign}`
      : `; its ruler ${nm(r.ruler)} is in ${r.rulerSign}, in ${HOUSE_SHORT[r.rulerHouse].toLowerCase()} (house ${r.rulerHouse})`;
  };
  const houses: GuideHouse[] = (chart.houses ?? []).map((h) => {
    const here = inHouse(h.number);
    return {
      n: h.number,
      name: HOUSE_SHORT[h.number],
      sign: h.sign,
      planets: here,
      covers: cap(PLACE[h.number]),
      note: here.length
        ? `Their ${here.map((b) => PART[b].noun).join(" and ")} ${here.length > 1 ? "show" : "shows"} up here.`
        : `Quiet. Handled in a ${h.sign} way${rulerNote(h.number)}.`,
      strong: here.length > 0 && weightOf(h.number) === top,
    };
  });

  const caveats = [
    ...(!rising
      ? [
          "Birth time unknown: no rising sign and no houses, so the answers that depend on them are left out.",
        ]
      : []),
    ...(!moonCertain
      ? [
          "The Moon changed sign on the birth date, so the Moon sign is uncertain.",
        ]
      : []),
  ];

  if (voice === "you") {
    const toYou = (t: string) =>
      t
        .split(`${first}'s `)
        .join("your ")
        .replace(/\bthemselves\b/g, "yourself")
        .replace(/\btheirs\b/g, "yours")
        .replace(/\btheir\b/g, "your")
        .replace(/\bTheir\b/g, "Your")
        .replace(/\bthem\b/g, "you")
        .replace(/\bthey\b/g, "you")
        .replace(/\bThey\b/g, "You");
    return {
      oneLine: toYou(
        `You are here to ${FORCE[sun.zodiac.sign]}${moonCertain ? `, you need ${NEED[moon.zodiac.sign]}` : ""}${rising ? `, and you come across as ${FACE[rising]}` : ""}.`,
      ),
      answers: answers.map((a) => ({
        ...a,
        q: toYou(a.q),
        a: toYou(a.a),
        why: toYou(a.why),
      })),
      houses: houses.map((h) => ({
        ...h,
        covers: toYou(h.covers),
        note: toYou(h.note),
      })),
      chinese,
      places,
      fight: fight
        ? { ...fight, title: toYou(fight.title), lines: fight.lines.map(toYou) }
        : null,
      season: {
        ask: toYou(season.ask),
        lines: season.lines.map((l) => ({ ...l, text: toYou(l.text) })),
      },
      questions,
      caveats: caveats.filter((c) => !c.includes("verified")),
    };
  }

  return {
    oneLine: `${first} is here to ${FORCE[sun.zodiac.sign]}${moonCertain ? `, needs ${NEED[moon.zodiac.sign]}` : ""}${rising ? `, and comes across as ${FACE[rising]}` : ""}.`,
    answers,
    houses,
    chinese,
    places,
    fight,
    season,
    questions,
    caveats,
  };
}

/** The chart as plain facts: placements, houses and aspects only. No birth date, time or place. */
export function chartFacts(chart: NatalChart): string[] {
  const deg = (lon: number) => `${Math.floor(((lon % 30) + 30) % 30)}°`;
  const out = [
    "PLANETS",
    ...chart.planets.map(
      (p) =>
        `- ${nm(p.body)}: ${p.zodiac.sign} ${deg(p.longitude)}${p.retrograde ? " retrograde" : ""}${p.house ? `, house ${p.house.number} (${HOUSE_SHORT[p.house.number]})` : ""}`,
    ),
  ];
  out.push(
    ...chart.points.map(
      (p) =>
        `- ${p.name}: ${p.zodiac.sign} ${deg(p.longitude)}${p.house ? `, house ${p.house.number} (${HOUSE_SHORT[p.house.number]})` : ""}`,
    ),
  );
  if (chart.angles)
    out.push(
      `- Rising: ${chart.angles.ascendant.sign} ${deg(chart.angles.ascendant.longitude)}`,
      `- Midheaven: ${chart.angles.midheaven.sign} ${deg(chart.angles.midheaven.longitude)}`,
    );
  if (chart.houses)
    out.push(
      "",
      `HOUSES (${HOUSE_SYSTEM_LABEL[chart.houseSystem]}; each house is listed with the stretch of the zodiac it covers)`,
      ...chart.houses.map(
        (h) =>
          `- House ${h.number} (${HOUSE_SHORT[h.number]}): ${houseSpanLabel(chart.houses!, h.number)}`,
      ),
    );
  if (chart.houses) {
    const rulers = houseRulers(chart.houses, chart.planets);
    const at = (r: (typeof rulers)[number]) =>
      `${nm(r.ruler)} in ${r.rulerSign}${r.rulerHouse ? `, house ${r.rulerHouse}` : ""}`;
    out.push(
      "",
      `CHART RULER: ${at(rulers[0])} (rules ${rulers[0].sign}, the rising sign)`,
      "",
      `HOUSE RULERS (${getConventions().rulers} rulers)`,
      ...rulers.map(
        (r) =>
          `- House ${r.house} (${HOUSE_SHORT[r.house]}) begins in ${r.sign}: ruler ${at(r)}${r.rulers.other ? ` (${r.rulers.primary === r.rulers.modern ? "traditional" : "modern"} ruler ${nm(r.rulers.other)})` : ""}`,
      ),
    );
  }
  const intercepted = chart.houses ? interceptedSigns(chart.houses) : [];
  if (intercepted.length)
    out.push(
      "",
      `INTERCEPTED SIGNS: ${intercepted.map((x) => `${x.sign} inside house ${x.house}`).join(", ")}`,
    );
  const dignified = chart.planets.filter((p) => dignityOf(p.body, p.zodiac.sign));
  if (dignified.length)
    out.push(
      "",
      "DIGNITIES",
      ...dignified.map(
        (p) =>
          `- ${nm(p.body)} in ${p.zodiac.sign}: ${dignitiesOf(p.body, p.zodiac.sign)
            .map((d) => DIGNITY_LABEL[d].word.toLowerCase())
            .join(" and ")}`,
      ),
    );
  if (chart.angleAspects.length)
    out.push(
      "",
      "PLANETS ON THE ANGLES (tightest first)",
      ...chart.angleAspects.map(
        (a) =>
          `- ${nm(a.body)} ${a.name} ${a.point === "ascendant" ? "Ascendant" : "Midheaven"}, ${a.orb.toFixed(1)}° from exact`,
      ),
    );
  if (chart.pointAspects.length)
    out.push(
      "",
      "ASPECTS TO THE POINTS (tightest first)",
      ...chart.pointAspects.map(
        (a) =>
          `- ${POINT_INFO[a.point].name} ${a.name} ${nm(a.body)}, ${a.orb.toFixed(1)}° from exact`,
      ),
    );
  out.push(
    "",
    "ASPECTS (tightest first)",
    ...[...chart.aspects]
      .sort((x, y) => x.orb - y.orb)
      .map(
        (a) =>
          `- ${nm(a.bodies[0])} ${a.name} ${nm(a.bodies[1])}, ${a.orb.toFixed(1)}° from exact`,
      ),
  );
  return out;
}

export function guideAsText(g: Guide, name: string): string {
  return [
    `SESSION GUIDE: ${name}`,
    g.oneLine,
    ...g.caveats.map((c) => `Note: ${c}`),
    "",
    "ANSWERS",
    ...g.answers.map((a) => `- ${a.q} ${a.a} (${a.from})`),
    ...(g.houses.length
      ? [
          "",
          "HOUSES",
          ...g.houses.map(
            (h) =>
              `- ${h.name} (house ${h.n}, ${h.sign}): ${h.covers}. ${h.note}`,
          ),
        ]
      : []),
    "",
    `CHINESE ZODIAC: ${g.chinese.element} ${g.chinese.animal} (${g.chinese.polarity})${g.chinese.closeCall ? " (born within a day of Lunar New Year: check)" : ""}`,
    `- Known for: ${g.chinese.known}. Gift: ${g.chinese.gift}. Watch for: ${g.chinese.watch}. ${g.chinese.element}: ${g.chinese.elementMeans}.`,
    ...(g.places
      ? [
          "",
          "PLACES (astrocartography)",
          ...g.places.themes.map(
            (t) =>
              `- ${t.title}: ${t.hits.length ? t.hits.map((h) => h.city.name).join(", ") : "none of the listed cities"} (${t.why})`,
          ),
        ]
      : []),
    ...(g.fight
      ? [
          "",
          `THE FIGHT: ${g.fight.title} (${g.fight.from})`,
          ...g.fight.lines.map((l) => `- ${l}`),
        ]
      : []),
    "",
    "THIS SEASON",
    ...g.season.lines.map((l) => `- ${l.text} (${l.from})`),
    g.season.ask,
    "",
    "QUESTIONS TO ASK",
    ...g.questions.map(
      (q, i) =>
        `${i + 1}. ${q.q}\n   From: ${q.from}\n   Listen for: ${q.listen}`,
    ),
  ].join("\n");
}

/** A ready-made prompt for an AI chat: the ask, then the chart. First name only, no birth details. */
export function aiPrompt(
  g: Guide,
  chart: NatalChart,
  name: string,
  today: AstrologyState,
): string {
  const first = name.trim().split(/\s+/)[0] || "the client";
  const slow = today.planets
    .filter((p) => TRANSIT_THEME[p.body])
    .map(
      (p) =>
        `- ${nm(p.body)}: ${p.zodiac.sign} ${Math.floor(((p.longitude % 30) + 30) % 30)}°`,
    );
  return [
    `I am an astrologer preparing a 30-minute birth chart reading for a client called ${first}. I want the conversation to feel personal and to give them answers, not a lecture on astrology.`,
    "",
    "Using the chart below, please give me:",
    "1. Their purpose in one sentence, and the three placements it rests on.",
    "2. Eight open questions to ask them, ordered from easy to deep. For each: the placement it comes from, and what to listen for in the answer.",
    "3. The main tension in the chart, and the planet or placement that helps resolve it.",
    "4. What the current slow-planet transits are asking of them, in two sentences.",
    "5. How their Chinese zodiac sign and the astrocartography places below fit the same story, in three sentences.",
    "6. Three things NOT to say (anything predictive, medical, financial, or that could frighten them).",
    "",
    `Plain everyday language, no jargon without a five-word explanation. Western tropical zodiac, ${HOUSE_SYSTEM_LABEL[chart.houseSystem]} houses. Treat it as a symbolic tradition for reflection, not prediction.`,
    "",
    "=== CHART ===",
    ...chartFacts(chart),
    "",
    "TODAY'S SLOW PLANETS",
    ...slow,
    "",
    "=== MY NOTES SO FAR ===",
    guideAsText(g, first),
  ].join("\n");
}
