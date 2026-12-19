/**
 * The angles of a chart — Ascendant and Midheaven — and the twelve houses.
 *
 * Plain-English version
 * ---------------------
 * The ecliptic (the planets' road) crosses your horizon in two places at any
 * moment. The point where it is RISING in the east is the **Ascendant**; the
 * sign that point falls in is your "rising sign". The point where the ecliptic
 * crosses your north–south line (the meridian) is the **Midheaven** — the
 * culminating point of the zodiac. Both depend on WHERE you are and the exact MINUTE, which is why
 * a birth chart needs a birth time and place while a Sun sign only needs a date.
 *
 * Houses divide the sky into 12 "areas of life" starting from the Ascendant.
 * There are many schemes. The default is **Placidus** (what most Western chart
 * software draws): house 1 starts at the Ascendant, house 10 at the Midheaven, and
 * the houses are unequal, with edges that fall inside signs. **Whole-sign houses**
 * (the oldest and simplest: the sign containing the Ascendant is house 1, the next
 * sign house 2, and so on) are also built, and are the fallback near the poles.
 *
 * Maths: standard spherical astronomy (Meeus, "Astronomical Algorithms" ch. 12
 * and the classic Ascendant formula). Local sidereal time and the obliquity of
 * the ecliptic come from astronomy-engine.
 */
import { MakeTime, SiderealTime, e_tilt } from "astronomy-engine";
import type { Observer } from "@/lib/astronomy/types";
import type { ZodiacPosition, ZodiacSign } from "./types";
import { ZODIAC_SIGNS } from "./types";
import { getConventions } from "./conventions";
import { normalizeLongitude, zodiacPosition } from "./zodiac";

const DEG = Math.PI / 180;

export type ChartAngles = {
  /** Ecliptic longitude of the eastern horizon point (degrees) and its sign. */
  ascendant: ZodiacPosition;
  /** Ecliptic longitude of the point on the meridian (degrees) and its sign. */
  midheaven: ZodiacPosition;
  /** Right ascension of the Midheaven, degrees — the local sidereal time as an angle. */
  ramc: number;
  /** True obliquity of the ecliptic used, degrees. */
  obliquity: number;
};

/** Local sidereal time as an angle (RAMC), degrees [0, 360). */
export function localSiderealTimeDeg(date: Date, longitudeEast: number): number {
  const gastHours = SiderealTime(date);
  return normalizeLongitude(gastHours * 15 + longitudeEast);
}

/** True obliquity of the ecliptic at the instant, degrees. */
export function obliquityDeg(date: Date): number {
  return e_tilt(MakeTime(date)).tobl;
}

export function getChartAngles(observer: Observer, date: Date): ChartAngles {
  return anglesFromSiderealTime(localSiderealTimeDeg(date, observer.longitude), obliquityDeg(date), observer.latitude);
}

/** The angles from the raw inputs: local sidereal time (RAMC), obliquity and latitude, all in degrees. */
export function anglesFromSiderealTime(ramc: number, eps: number, latitude: number): ChartAngles {
  const R = ramc * DEG;
  const E = eps * DEG;
  const phi = latitude * DEG;

  // Midheaven: where the ecliptic crosses the meridian.
  const mc = Math.atan2(Math.sin(R), Math.cos(R) * Math.cos(E)) / DEG;

  // Ascendant: where the ecliptic crosses the eastern horizon.
  const asc = Math.atan2(Math.cos(R), -(Math.sin(R) * Math.cos(E) + Math.tan(phi) * Math.sin(E))) / DEG;

  return {
    ascendant: zodiacPosition(asc),
    midheaven: zodiacPosition(mc),
    ramc,
    obliquity: eps,
  };
}

export type HouseSystem = "placidus" | "whole-sign";

export const HOUSE_SYSTEM_LABEL: Record<HouseSystem, string> = {
  placidus: "Placidus",
  "whole-sign": "whole-sign",
};

export type House = {
  /** 1–12. */
  number: number;
  /**
   * The sign on the cusp: the sign the house BEGINS in. In whole-sign houses the
   * house is that entire sign; in Placidus the house starts part-way through it
   * and usually runs on into the next sign.
   */
  sign: ZodiacSign;
  /** Ecliptic longitude where the house begins. */
  cuspLongitude: number;
};

/** Whole-sign houses: house 1 is the whole sign that contains the Ascendant. */
export function wholeSignHouses(ascendant: ZodiacPosition): House[] {
  const start = ZODIAC_SIGNS.indexOf(ascendant.sign);
  return Array.from({ length: 12 }, (_, i) => {
    const signIndex = (start + i) % 12;
    return { number: i + 1, sign: ZODIAC_SIGNS[signIndex], cuspLongitude: signIndex * 30 };
  });
}

/**
 * Placidus houses: the sky is divided by TIME, not by the zodiac.
 *
 * Every point of the ecliptic rises, climbs to the meridian and sets. The time
 * it spends above the horizon on the way up is its semi-diurnal arc (SDA); the
 * time below, from the lower meridian to rising, is its semi-nocturnal arc.
 * Placidus cuts each of those arcs in three:
 *
 *   cusp 10 = Midheaven       (on the meridian)
 *   cusp 11 = the degree 1/3 of its SDA short of the meridian
 *   cusp 12 = the degree 2/3 of its SDA short of the meridian
 *   cusp  1 = Ascendant       (a full SDA short: just rising)
 *   cusp  2 = the degree 2/3 of its semi-nocturnal arc past the lower meridian
 *   cusp  3 = the degree 1/3 of its semi-nocturnal arc past the lower meridian
 *   cusps 4–9 are the opposite points.
 *
 * The arc depends on the degree's declination, which depends on the degree
 * itself, so each intermediate cusp is found by iteration. Houses come out
 * unequal, and their edges fall inside signs rather than on sign boundaries.
 *
 * Returns null where the system is undefined: beyond the polar circles some
 * degrees never rise or set, so they have no arc to divide.
 */
export function placidusHouses(angles: ChartAngles, latitude: number): House[] | null {
  const E = angles.obliquity * DEG;
  const phi = latitude * DEG;
  if (Math.abs(latitude) >= 90 - angles.obliquity) return null;

  /** Ecliptic longitude of the degree whose right ascension is `ra` (degrees). */
  const lonOfRa = (ra: number) => Math.atan2(Math.sin(ra * DEG), Math.cos(ra * DEG) * Math.cos(E)) / DEG;
  /** Semi-diurnal arc (degrees) of the ecliptic degree at longitude `lon`. */
  const sda = (lon: number) => {
    const dec = Math.asin(Math.sin(E) * Math.sin(lon * DEG));
    return Math.acos(-Math.tan(phi) * Math.tan(dec)) / DEG;
  };
  /** Solve RA = raOf(SDA at that RA) by fixed-point iteration. */
  const solve = (raOf: (arc: number) => number): number => {
    let ra = raOf(90);
    for (let i = 0; i < 100; i++) {
      const next = raOf(sda(lonOfRa(ra)));
      const done = Math.abs(next - ra) < 1e-9;
      ra = next;
      if (done) break;
    }
    return normalizeLongitude(lonOfRa(ra));
  };

  const { ramc } = angles;
  const c11 = solve((arc) => ramc + arc / 3);
  const c12 = solve((arc) => ramc + (2 * arc) / 3);
  const c2 = solve((arc) => ramc + 180 - (2 * (180 - arc)) / 3);
  const c3 = solve((arc) => ramc + 180 - (180 - arc) / 3);
  const asc = angles.ascendant.longitude;
  const mc = angles.midheaven.longitude;
  const opp = (lon: number) => normalizeLongitude(lon + 180);

  const cusps = [asc, c2, c3, opp(mc), opp(c11), opp(c12), opp(asc), opp(c2), opp(c3), mc, c11, c12];
  if (cusps.some((c) => !Number.isFinite(c))) return null;
  // The twelve cusps must run once round the zodiac in order.
  const total = cusps.reduce((sum, c, i) => sum + normalizeLongitude(cusps[(i + 1) % 12] - c), 0);
  if (Math.abs(total - 360) > 1e-6) return null;

  return cusps.map((cuspLongitude, i) => ({ number: i + 1, sign: zodiacPosition(cuspLongitude).sign, cuspLongitude }));
}

/**
 * The houses for a chart in the requested system, and the system actually used:
 * Placidus falls back to whole-sign where it is undefined (polar latitudes).
 */
export function getHouses(
  angles: ChartAngles,
  latitude: number,
  system: HouseSystem = getConventions().houseSystem,
): { system: HouseSystem; houses: House[] } {
  if (system === "placidus") {
    const houses = placidusHouses(angles, latitude);
    if (houses) return { system, houses };
  }
  return { system: "whole-sign", houses: wholeSignHouses(angles.ascendant) };
}

/** How many degrees of the zodiac house `i` (0-based) covers. */
export function houseSpan(houses: House[], i: number): number {
  return normalizeLongitude(houses[(i + 1) % houses.length].cuspLongitude - houses[i].cuspLongitude);
}

/** Which house a longitude falls in: the one whose cusp it has most recently passed. */
export function houseOf(longitude: number, houses: House[]): House {
  for (let i = 0; i < houses.length; i++) {
    if (normalizeLongitude(longitude - houses[i].cuspLongitude) < houseSpan(houses, i)) return houses[i];
  }
  return houses[0];
}

/**
 * Where a house runs, in words: "Gemini 22° to Cancer 17°". A house is a stretch
 * of the zodiac, so in Placidus it usually crosses a sign boundary; a planet in
 * the house keeps its OWN sign, which may be the second one. In whole-sign
 * houses the stretch is exactly one sign, so only that sign is named.
 */
export function houseSpanLabel(houses: House[], number: number): string {
  const i = houses.findIndex((h) => h.number === number);
  if (i < 0) return "";
  const start = zodiacPosition(houses[i].cuspLongitude);
  const end = zodiacPosition(houses[(i + 1) % houses.length].cuspLongitude);
  if (start.degree < 1e-9 && end.degree < 1e-9 && Math.abs(houseSpan(houses, i) - 30) < 1e-9) return start.sign;
  return `${start.sign} ${Math.floor(start.degree)}° to ${end.sign} ${Math.floor(end.degree)}°`;
}
