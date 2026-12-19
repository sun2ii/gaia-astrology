/**
 * Rulership and dignity: the grammar that links signs, planets and houses.
 *
 *   sign ──ruled by──► planet            every sign has a planet that "runs" it
 *   house ──begins in──► sign ──► ruler  so every house has a ruler, and that
 *                                        ruler sits somewhere else in the chart
 *   chart ruler = the ruler of the rising sign
 *
 *   dignity = how well a planet is placed by sign:
 *     domicile   in the sign it rules          (strong, at home)
 *     exalted    in its sign of exaltation     (strong, honoured)
 *     detriment  opposite its own sign         (works against the grain)
 *     fall       opposite its exaltation       (weakened)
 *
 * Two traditions rule three signs differently. Traditional rulers use only the
 * seven visible planets; modern rulers give Scorpio, Aquarius and Pisces to
 * Pluto, Uranus and Neptune. Both are always available; the chart conventions
 * choose which one is primary.
 */
import type { SolarSystemBodyId } from "@/lib/astronomy/solarSystem";
import { getConventions } from "./conventions";
import type { House } from "./angles";
import type { PlanetPlacement, ZodiacSign } from "./types";
import { ZODIAC_SIGNS } from "./types";

export const TRADITIONAL_RULER: Record<ZodiacSign, SolarSystemBodyId> = {
  Aries: "mars",
  Taurus: "venus",
  Gemini: "mercury",
  Cancer: "moon",
  Leo: "sun",
  Virgo: "mercury",
  Libra: "venus",
  Scorpio: "mars",
  Sagittarius: "jupiter",
  Capricorn: "saturn",
  Aquarius: "saturn",
  Pisces: "jupiter",
};

/** Only the three signs where the modern ruler differs from the traditional one. */
export const MODERN_RULER: Partial<Record<ZodiacSign, SolarSystemBodyId>> = {
  Scorpio: "pluto",
  Aquarius: "uranus",
  Pisces: "neptune",
};

/** Signs of exaltation of the seven traditional planets. The outer planets have none that is agreed on. */
export const EXALTATION: Partial<Record<SolarSystemBodyId, ZodiacSign>> = {
  sun: "Aries",
  moon: "Taurus",
  mercury: "Virgo",
  venus: "Pisces",
  mars: "Capricorn",
  jupiter: "Cancer",
  saturn: "Libra",
};

export type Rulers = {
  /** The ruler used for reading, under the chosen convention. */
  primary: SolarSystemBodyId;
  /** The other tradition's ruler, when the two differ. */
  other?: SolarSystemBodyId;
  traditional: SolarSystemBodyId;
  modern?: SolarSystemBodyId;
};

export function rulersOf(sign: ZodiacSign, convention: "modern" | "traditional" = getConventions().rulers): Rulers {
  const traditional = TRADITIONAL_RULER[sign];
  const modern = MODERN_RULER[sign];
  if (!modern) return { primary: traditional, traditional };
  return convention === "modern"
    ? { primary: modern, other: traditional, traditional, modern }
    : { primary: traditional, other: modern, traditional, modern };
}

const opposite = (sign: ZodiacSign): ZodiacSign => ZODIAC_SIGNS[(ZODIAC_SIGNS.indexOf(sign) + 6) % 12];

export type Dignity = "domicile" | "exalted" | "detriment" | "fall";

export const DIGNITY_LABEL: Record<Dignity, { word: string; plain: string }> = {
  domicile: { word: "Domicile", plain: "in the sign it rules: at home, works easily" },
  exalted: { word: "Exalted", plain: "in its sign of exaltation: honoured, at its best" },
  detriment: { word: "Detriment", plain: "opposite the sign it rules: has to work against the grain" },
  fall: { word: "Fall", plain: "opposite its exaltation: quieter, has to earn its place" },
};

/**
 * The dignity of a planet in a sign, or null when it has none (peregrine).
 * A planet is in domicile in any sign it rules in either tradition, so Mars is
 * at home in Scorpio and so is Pluto.
 */
export function dignityOf(body: SolarSystemBodyId, sign: ZodiacSign): Dignity | null {
  return dignitiesOf(body, sign)[0] ?? null;
}

/**
 * Every dignity a planet holds in a sign, rulership first. Usually none or one,
 * but Mercury holds two at once: domicile and exalted in Virgo, detriment and
 * fall in Pisces.
 */
export function dignitiesOf(body: SolarSystemBodyId, sign: ZodiacSign): Dignity[] {
  const rules = (s: ZodiacSign) => TRADITIONAL_RULER[s] === body || MODERN_RULER[s] === body;
  const exalt = EXALTATION[body];
  const out: Dignity[] = [];
  if (rules(sign)) out.push("domicile");
  if (exalt === sign) out.push("exalted");
  if (rules(opposite(sign))) out.push("detriment");
  if (exalt && opposite(exalt) === sign) out.push("fall");
  return out;
}

export type Interception = {
  /** A sign with no house cusp in it: it lies wholly inside one house. */
  sign: ZodiacSign;
  /** The house that swallows it. */
  house: number;
};

/**
 * Intercepted signs. In unequal house systems a wide house can contain a whole
 * sign that no cusp touches; the sign is then "intercepted", and somewhere else
 * one sign sits on two cusps in a row. Interceptions always come in opposite
 * pairs. Whole-sign houses never have any.
 */
export function interceptedSigns(houses: House[]): Interception[] {
  const onCusp = new Set(houses.map((h) => h.sign));
  return ZODIAC_SIGNS.filter((s) => !onCusp.has(s)).map((sign) => {
    const start = ZODIAC_SIGNS.indexOf(sign) * 30;
    let house = houses[0].number;
    for (let i = 0; i < houses.length; i++) {
      const span = (houses[(i + 1) % houses.length].cuspLongitude - houses[i].cuspLongitude + 360) % 360;
      if ((start - houses[i].cuspLongitude + 360) % 360 < span) house = houses[i].number;
    }
    return { sign, house };
  });
}

export type HouseRuler = {
  house: number;
  /** The sign the house begins in. */
  sign: ZodiacSign;
  rulers: Rulers;
  /** Where the primary ruler sits. */
  ruler: SolarSystemBodyId;
  rulerSign: ZodiacSign;
  rulerHouse: number | null;
  /** True when the ruler is in the house it rules. */
  inOwnHouse: boolean;
};

type Placed = PlanetPlacement & { house?: House };

/** For each house: the sign it begins in, the planet that rules that sign, and where that planet is. */
export function houseRulers(houses: House[], planets: Placed[], convention: "modern" | "traditional" = getConventions().rulers): HouseRuler[] {
  return houses.map((h) => {
    const rulers = rulersOf(h.sign, convention);
    const p = planets.find((x) => x.body === rulers.primary)!;
    const rulerHouse = p.house?.number ?? null;
    return {
      house: h.number,
      sign: h.sign,
      rulers,
      ruler: rulers.primary,
      rulerSign: p.zodiac.sign,
      rulerHouse,
      inOwnHouse: rulerHouse === h.number,
    };
  });
}

/** The chart ruler: the planet ruling the rising sign. It is house 1's ruler. */
export function chartRuler(houses: House[], planets: Placed[], convention?: "modern" | "traditional"): HouseRuler {
  return houseRulers(houses, planets, convention)[0];
}
