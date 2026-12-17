/**
 * SYNASTRY, MADE PRESENTABLE. Everything the compare screen shows, computed in one place.
 *
 *   person A chart ─┐
 *                   ├─► contacts   A planet × B planet at a set angle → flow / friction / blend
 *   person B chart ─┤
 *                   ├─► overlays   where each person's planets land in the OTHER person's houses
 *                   └─► elements   what each brings (Fire, Earth, Air, Water side by side)
 *
 * Language rule (same as the rest of Gaia): possibilities, never predictions. No scores.
 */
import { BODY_INFO, type SolarSystemBodyId } from "@/lib/astronomy/solarSystem";
import { houseOf } from "@/lib/astrology/angles";
import type { NatalChart } from "@/lib/astrology/natal";
import {
  findSynastryAspects,
  isGenerational,
  themeOf,
  type SynastryAspect,
  type SynastryTheme,
} from "@/lib/astrology/synastry";
import type { AspectName } from "@/lib/astrology/types";
import {
  ELEMENTS,
  PERSONAL,
  PLANET_NOUN,
  chartGlance,
  type Element,
} from "./glance";
import { HOUSE_SHORT } from "./sampleStory";

export type Tone = "flow" | "friction" | "blend";

export const TONE_OF: Record<AspectName, Tone> = {
  conjunction: "blend",
  trine: "flow",
  sextile: "flow",
  square: "friction",
  opposition: "friction",
} as Record<AspectName, Tone>;

export const TONE_INFO: Record<
  Tone,
  { label: string; color: string; about: string }
> = {
  flow: { label: "Flow", color: "#7fd8a8", about: "comes easily between you" },
  blend: {
    label: "Blend",
    color: "#e9cb8e",
    about: "merges into one shared thing",
  },
  friction: {
    label: "Friction",
    color: "#ff7f7f",
    about: "rubs, pushes and teaches",
  },
};

/** What the angle does between two people, as the end of a sentence. */
export const ANGLE_PHRASE: Record<string, string> = {
  conjunction: "blend into one",
  trine: "flow easily together",
  sextile: "help each other when you make the effort",
  square: "rub and push each other",
  opposition: "pull in opposite directions, and attract",
};

export const ANGLE_WORD: Record<string, string> = {
  conjunction: "together with",
  trine: "flows with",
  sextile: "supports",
  square: "clashes with",
  opposition: "opposite",
};

export type Contact = {
  a: SolarSystemBodyId;
  b: SolarSystemBodyId;
  name: AspectName;
  symbol: string;
  orb: number;
  tone: Tone;
  theme: SynastryTheme;
  /** "Ben's drive and Ana's love life flow easily together." */
  sentence: string;
};

export type Overlay = {
  body: SolarSystemBodyId;
  house: number;
  houseName: string;
};

export type PersonSide = {
  name: string;
  sun: string;
  moon: string;
  rising: string | null;
  elements: { element: Element; count: number }[];
};

export type SynastryView = {
  A: PersonSide;
  B: PersonSide;
  /** Personal contacts (no slow-planet-to-slow-planet pairs), tightest first. */
  contacts: Contact[];
  tones: Record<Tone, number>;
  /** B's personal planets in A's houses, and A's in B's (null without a birth time). */
  bInA: Overlay[] | null;
  aInB: Overlay[] | null;
  /** "Ben brings Fire (3 to 1). Ana brings Water (4 to 2)." */
  elementLine: string;
  elementPoints: { label: string; text: string }[];
};

const pos = (s: string) => (/s$/i.test(s) ? `${s}'` : `${s}'s`);

function side(name: string, chart: NatalChart): PersonSide {
  const g = chartGlance(chart);
  const sign = (b: SolarSystemBodyId) =>
    chart.planets.find((p) => p.body === b)!.zodiac.sign;
  return {
    name,
    sun: sign("sun"),
    moon: sign("moon"),
    rising: chart.angles?.ascendant.sign ?? null,
    elements: g.elements.map((e) => ({ element: e.element, count: e.count })),
  };
}

function overlays(from: NatalChart, onto: NatalChart): Overlay[] | null {
  if (!onto.houses) return null;
  return PERSONAL.map((body) => {
    const p = from.planets.find((x) => x.body === body)!;
    const h = houseOf(p.longitude, onto.houses!).number;
    return { body, house: h, houseName: HOUSE_SHORT[h] };
  });
}

export function contactSentence(
  x: Pick<SynastryAspect, "a" | "b" | "name">,
  A: string,
  B: string,
): string {
  return `${pos(A)} ${PLANET_NOUN[x.a]} and ${pos(B)} ${PLANET_NOUN[x.b]} ${ANGLE_PHRASE[x.name] ?? "meet"}.`;
}

export function synastryView(
  nameA: string,
  a: NatalChart,
  nameB: string,
  b: NatalChart,
): SynastryView {
  const contacts: Contact[] = findSynastryAspects(a.planets, b.planets)
    .filter((x) => !isGenerational(x))
    .map((x) => ({
      a: x.a,
      b: x.b,
      name: x.name,
      symbol: x.symbol,
      orb: x.orb,
      tone: TONE_OF[x.name] ?? "blend",
      theme: themeOf(x),
      sentence: contactSentence(x, nameA, nameB),
    }));
  // "Strongest" favours the personal planets: a slow planet in the pair counts as 1.5° wider.
  const weight = (c: Contact) =>
    c.orb + [c.a, c.b].filter((x) => !PERSONAL.includes(x)).length * 1.5;
  contacts.sort((x, y) => weight(x) - weight(y));
  const tones = { flow: 0, blend: 0, friction: 0 } as Record<Tone, number>;
  for (const c of contacts) tones[c.tone]++;
  const A = side(nameA, a);
  const B = side(nameB, b);
  const brings: string[] = [];
  const elementPoints: { label: string; text: string }[] = [];
  for (const el of ELEMENTS) {
    const ca = A.elements.find((e) => e.element === el)!.count;
    const cb = B.elements.find((e) => e.element === el)!.count;
    if (ca - cb >= 2) {
      brings.push(`${nameA} brings ${el} (${ca} to ${cb})`);
      elementPoints.push({
        label: `${nameA} brings`,
        text: `${el} · ${ca} to ${cb}`,
      });
    }
    if (cb - ca >= 2) {
      brings.push(`${nameB} brings ${el} (${cb} to ${ca})`);
      elementPoints.push({
        label: `${nameB} brings`,
        text: `${el} · ${cb} to ${ca}`,
      });
    }
  }
  const elementLine = brings.length
    ? `${brings.join(". ")}. What one has more of, the other can lean on.`
    : "Your elements are close: you run on much the same things, which feels familiar.";
  elementPoints.push(
    brings.length
      ? { label: "So", text: "what one has more of, the other can lean on" }
      : {
          label: "Close match",
          text: "you run on much the same things, which feels familiar",
        },
  );
  return {
    elementPoints,
    A,
    B,
    contacts,
    tones,
    bInA: overlays(b, a),
    aInB: overlays(a, b),
    elementLine,
  };
}

export const planetName = (b: SolarSystemBodyId) => BODY_INFO[b].name;
