/**
 * Chart conventions: the choices astrologers disagree about, in one place.
 *
 *   house system   Placidus | whole-sign
 *   node           true (osculating) | mean
 *   rulers         modern (Pluto, Uranus, Neptune rule Scorpio, Aquarius, Pisces) | traditional
 *   orbs           how close an aspect must be to count
 *   wheel points   which extra points are drawn on the wheel
 *
 * Every calculation reads the current conventions, so one setting changes the
 * whole app. The studio applies the practitioner's saved choices when the vault
 * opens; public pages always use the defaults.
 */
import type { HouseSystem } from "./angles";
import type { ChartPointId } from "./points";

export type ChartConventions = {
  houseSystem: HouseSystem;
  node: "true" | "mean";
  rulers: "modern" | "traditional";
  orbs: {
    /** Conjunction, opposition, square, trine between planets. */
    major: number;
    /** Sextile between planets. */
    sextile: number;
    /** Any aspect to a point or to an angle. */
    points: number;
  };
  wheelPoints: ChartPointId[];
};

export const DEFAULT_CONVENTIONS: ChartConventions = {
  houseSystem: "placidus",
  node: "true",
  rulers: "modern",
  orbs: { major: 8, sextile: 6, points: 4 },
  wheelPoints: ["north-node", "south-node", "lilith", "chiron", "ceres", "pallas", "juno", "vesta"],
};

let current: ChartConventions = DEFAULT_CONVENTIONS;

export function getConventions(): ChartConventions {
  return current;
}

/** Merge saved choices over the defaults. Bad or missing values fall back to the default. */
export function resolveConventions(saved?: Partial<ChartConventions> | null): ChartConventions {
  const d = DEFAULT_CONVENTIONS;
  const orb = (v: unknown, fallback: number) => (typeof v === "number" && v >= 0.5 && v <= 15 ? v : fallback);
  return {
    houseSystem: saved?.houseSystem === "whole-sign" ? "whole-sign" : d.houseSystem,
    node: saved?.node === "mean" ? "mean" : d.node,
    rulers: saved?.rulers === "traditional" ? "traditional" : d.rulers,
    orbs: {
      major: orb(saved?.orbs?.major, d.orbs.major),
      sextile: orb(saved?.orbs?.sextile, d.orbs.sextile),
      points: orb(saved?.orbs?.points, d.orbs.points),
    },
    wheelPoints: Array.isArray(saved?.wheelPoints) ? saved.wheelPoints.filter((p) => d.wheelPoints.includes(p)) : d.wheelPoints,
  };
}

export function setConventions(saved?: Partial<ChartConventions> | null): void {
  current = resolveConventions(saved);
}
