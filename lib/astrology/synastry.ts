/**
 * Synastry: aspects BETWEEN two birth charts.
 *
 *   natal aspects   pairs (i, j) within ONE chart, i < j     → 45 pairs
 *   transits        today's planet × natal planet            → 100 pairs
 *   synastry        chart A planet × chart B planet          → 100 pairs
 *
 * Same separation, same aspect table, same orb test as findAspects() and
 * findTransits(). Only the pairing rule changes. A Sun–Sun pair is legal here
 * (two different people), which is why this is not just findAspects() on the
 * concatenated list.
 *
 * Theme assignment is a pure function of (body pair, aspect kind), applied in
 * a fixed priority order, so every aspect lands in exactly one theme.
 */
import type { SolarSystemBodyId } from "@/lib/astronomy/solarSystem";
import { MAJOR_ASPECTS, angularSeparation } from "./aspects";
import type { AspectDefinition, AspectName, PlanetPlacement } from "./types";

export type SynastryAspect = {
  name: AspectName;
  symbol: string;
  /** Planet from chart A. */
  a: SolarSystemBodyId;
  /** Planet from chart B. */
  b: SolarSystemBodyId;
  angle: number;
  separation: number;
  orb: number;
  /**
   * Both charts are frozen, so nothing is literally moving. By convention the
   * aspect is "applying" if, carrying each planet forward at its birth speed,
   * the separation would close toward exact.
   */
  applying: boolean;
};

export type SynastryTheme = "attraction" | "emotional" | "communication" | "growth" | "challenge";

export const SYNASTRY_THEMES: SynastryTheme[] = ["attraction", "emotional", "communication", "growth", "challenge"];

export type ThemeSummary = {
  theme: SynastryTheme;
  aspects: SynastryAspect[];
  /** Trines, sextiles: ease. */
  flowing: number;
  /** Squares, oppositions: friction. */
  tense: number;
  /** Conjunctions: fusion, colour depends on the planets. */
  fused: number;
};

/**
 * Every planet in A against every planet in B. At most one aspect per pair
 * (the tightest). Sorted tightest orb first.
 */
export function findSynastryAspects(
  planetsA: PlanetPlacement[],
  planetsB: PlanetPlacement[],
  table: AspectDefinition[] = MAJOR_ASPECTS,
): SynastryAspect[] {
  const out: SynastryAspect[] = [];
  for (const pa of planetsA) {
    for (const pb of planetsB) {
      const separation = angularSeparation(pa.longitude, pb.longitude);
      let best: SynastryAspect | null = null;
      for (const def of table) {
        const orb = Math.abs(separation - def.angle);
        if (orb > def.orb) continue;
        if (best && orb >= best.orb) continue;
        const future = angularSeparation(pa.longitude + pa.speed * 0.01, pb.longitude + pb.speed * 0.01);
        best = {
          name: def.name,
          symbol: def.symbol,
          a: pa.body,
          b: pb.body,
          angle: def.angle,
          separation,
          orb,
          applying: Math.abs(future - def.angle) < orb,
        };
      }
      if (best) out.push(best);
    }
  }
  return out.sort((x, y) => x.orb - y.orb);
}

/** Planets slow enough that two people born a few years apart share their positions. */
const SLOW: SolarSystemBodyId[] = ["saturn", "uranus", "neptune", "pluto"];

/**
 * Slow planet to slow planet (e.g. Uranus conjunct Uranus). Everyone born
 * around the same time shares these, so they say little about a particular
 * pair of people. They stay in the full aspect list but not in the themes.
 */
export function isGenerational(x: Pick<SynastryAspect, "a" | "b">): boolean {
  return SLOW.includes(x.a) && SLOW.includes(x.b);
}

const HARD: AspectName[] = ["square", "opposition"];
const SOFT: AspectName[] = ["trine", "sextile"];
const HEAVY: SolarSystemBodyId[] = ["saturn", "uranus", "neptune", "pluto"];
const DESIRE: SolarSystemBodyId[] = ["venus", "mars"];
const SPARK: SolarSystemBodyId[] = ["sun", "venus", "mars", "pluto"];

/**
 * One theme per aspect. First matching rule wins:
 *
 *   1. hard aspect touching Saturn/Uranus/Neptune/Pluto  → challenge
 *   2. Venus or Mars meeting Sun/Venus/Mars/Pluto        → attraction
 *   3. touches the Moon                                  → emotional
 *   4. touches Mercury                                   → communication
 *   5. anything else (Jupiter, Saturn soft, Sun–Sun …)   → growth
 *
 * Generational pairs (see isGenerational) are filtered out before this runs.
 */
export function themeOf(x: Pick<SynastryAspect, "a" | "b" | "name">): SynastryTheme {
  const has = (set: SolarSystemBodyId[]) => set.includes(x.a) || set.includes(x.b);
  if (HARD.includes(x.name) && has(HEAVY)) return "challenge";
  if ((DESIRE.includes(x.a) && SPARK.includes(x.b)) || (DESIRE.includes(x.b) && SPARK.includes(x.a))) return "attraction";
  if (has(["moon"])) return "emotional";
  if (has(["mercury"])) return "communication";
  return "growth";
}

/**
 * Groups personal (non-generational) aspects by theme, in SYNASTRY_THEMES
 * order. Themes with no aspects are kept (count 0).
 */
export function categorizeSynastryThemes(aspects: SynastryAspect[]): ThemeSummary[] {
  const personal = aspects.filter((x) => !isGenerational(x));
  return SYNASTRY_THEMES.map((theme) => {
    const list = personal.filter((x) => themeOf(x) === theme);
    return {
      theme,
      aspects: list,
      flowing: list.filter((x) => SOFT.includes(x.name)).length,
      tense: list.filter((x) => HARD.includes(x.name)).length,
      fused: list.filter((x) => x.name === "conjunction").length,
    };
  });
}
