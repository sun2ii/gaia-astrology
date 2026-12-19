import { describe, expect, it } from "vitest";
import { minorBodyEclipticOfDate } from "@/lib/astronomy/minorBodies";
import { getNatalChart } from "@/lib/astrology/natal";
import { getChartPoints, trueNodeLongitude } from "@/lib/astrology/points";

const sep = (a: number, b: number) => Math.abs(((a - b + 540) % 360) - 180);

// Geocentric apparent ecliptic longitude/latitude of date from JPL Horizons (observer table, quantity 31).
const HORIZONS: [utc: string, chiron: [number, number], pallas: [number, number]][] = [
  ["1931-07-19T06:00:00Z", [52.7944943, -2.4184029], [172.9950036, 12.0076948]],
  ["1962-11-03T21:30:00Z", [336.2322197, 5.4346887], [109.1578277, -46.2639301]],
  ["1990-03-05T17:30:00Z", [100.6364845, -7.0176863], [23.2679323, -20.9333751]],
  ["2008-02-29T12:00:00Z", [317.6184766, 6.2646581], [358.7003455, -6.0902171]],
  ["2026-12-18T00:00:00Z", [26.4435043, 0.072153], [4.3483156, -24.7286503]],
  ["2071-05-10T09:00:00Z", [10.3628778, 2.4864564], [317.4239211, 32.09089]],
];

// True lunar node from Swiss Ephemeris (swe.calc_ut, TRUE_NODE).
const TRUE_NODE: [utc: string, longitude: number][] = [
  ["1931-07-19T06:00:00Z", 8.1035],
  ["1962-11-03T21:30:00Z", 123.3536],
  ["1990-03-05T17:30:00Z", 316.229],
  ["2008-02-29T12:00:00Z", 327.6361],
  ["2026-12-18T00:00:00Z", 322.2343],
  ["2071-05-10T09:00:00Z", 186.4673],
];

describe("chart points", () => {
  it("places Chiron and Pallas within an arcminute of JPL Horizons across 140 years", () => {
    for (const [utc, chiron, pallas] of HORIZONS) {
      const c = minorBodyEclipticOfDate("chiron", new Date(utc))!;
      const p = minorBodyEclipticOfDate("pallas", new Date(utc))!;
      expect(sep(c.longitude, chiron[0])).toBeLessThan(1 / 60);
      expect(Math.abs(c.latitude - chiron[1])).toBeLessThan(1 / 60);
      expect(sep(p.longitude, pallas[0])).toBeLessThan(1 / 60);
      expect(Math.abs(p.latitude - pallas[1])).toBeLessThan(1 / 60);
    }
  });

  it("places the true North Node within two arcminutes of Swiss Ephemeris", () => {
    for (const [utc, longitude] of TRUE_NODE) expect(sep(trueNodeLongitude(new Date(utc)), longitude)).toBeLessThan(2 / 60);
  });

  it("returns no minor bodies outside the 1900 to 2100 table, but still the node", () => {
    expect(minorBodyEclipticOfDate("chiron", new Date("1850-01-01T00:00:00Z"))).toBeNull();
    expect(getChartPoints(new Date("1850-01-01T00:00:00Z")).map((p) => p.id)).toEqual(["north-node", "south-node", "lilith"]);
  });

  it("adds the points to a birth chart, with houses only when the time is known", () => {
    const birth = { instant: new Date("1990-03-05T17:30:00Z"), location: { latitude: 38.58, longitude: -121.49 }, timeKnown: true };
    const chart = getNatalChart(birth);
    expect(chart.points.map((p) => p.id)).toEqual(["north-node", "south-node", "lilith", "chiron", "ceres", "pallas", "juno", "vesta"]);
    expect(chart.points.find((p) => p.id === "chiron")!.zodiac.sign).toBe("Cancer");
    for (const p of chart.points) expect(p.house?.number).toBeGreaterThanOrEqual(1);
    for (const p of getNatalChart({ ...birth, timeKnown: false }).points) expect(p.house).toBeUndefined();
  });
});

import { houseSpanLabel, wholeSignHouses } from "@/lib/astrology/angles";
import { zodiacPosition } from "@/lib/astrology/zodiac";
import { degreeRows } from "@/lib/practice/degrees";

describe("degree rows", () => {
  const birth = { instant: new Date("1990-03-05T17:30:00Z"), location: { latitude: 38.58, longitude: -121.49 }, timeKnown: true };

  it("lists ten planets, three points and two angles, each with sign, degree and house", () => {
    const chart = getNatalChart(birth);
    const rows = degreeRows(chart);
    expect(rows.map((r) => r.key)).toEqual([
      ...["sun", "moon", "mercury", "venus", "mars", "jupiter", "saturn", "uranus", "neptune", "pluto"],
      ...["north-node", "south-node", "lilith", "chiron", "ceres", "pallas", "juno", "vesta"],
      ...["ascendant", "midheaven", "descendant", "ic"],
    ]);
    for (const r of rows) {
      expect(r.degree).toMatch(/^\d{1,2}°\d{2}′$/);
      expect(r.position).toBe(`${r.sign} ${r.degree}`);
      expect(r.house).toBeGreaterThanOrEqual(1);
    }
    // In Placidus the four angles open houses 1, 10, 7 and 4.
    const houseOfRow = (k: string) => rows.find((r) => r.key === k)!.house;
    expect([houseOfRow("ascendant"), houseOfRow("midheaven"), houseOfRow("descendant"), houseOfRow("ic")]).toEqual([1, 10, 7, 4]);
    // Dignity is given for planets only: this chart has the Moon in Cancer (domicile) and Mars in Capricorn (exalted).
    expect(rows.find((r) => r.key === "moon")!.dignity).toBe("domicile");
    expect(rows.find((r) => r.key === "mars")!.dignity).toBe("exalted");
    expect(rows.find((r) => r.key === "chiron")!.dignity).toBeNull();
  });

  it("drops the angles and the houses when the birth time is unknown", () => {
    const rows = degreeRows(getNatalChart({ ...birth, timeKnown: false }));
    expect(rows).toHaveLength(18);
    for (const r of rows) expect(r.house).toBeUndefined();
  });

  it("names the stretch of the zodiac a house covers", () => {
    const chart = getNatalChart(birth);
    expect(houseSpanLabel(chart.houses!, 1)).toMatch(/^\w+ \d+° to \w+ \d+°$/);
    expect(houseSpanLabel(wholeSignHouses(zodiacPosition(165)), 1)).toBe("Virgo");
  });
});

import { findAngleAspects, findPointAspects, meanLilithLongitude, meanNodeLongitude, pointAspects, type PointPlacement } from "@/lib/astrology/points";
import type { PlanetPlacement } from "@/lib/astrology/types";

describe("aspects to points", () => {
  const point = (longitude: number) => ({ id: "chiron", longitude, speed: 0.05 }) as PointPlacement;
  const planet = (body: string, longitude: number) => ({ body, longitude, speed: 1 }) as PlanetPlacement;

  it("finds the five major aspects inside the tighter point orbs, and nothing outside them", () => {
    const found = findPointAspects([point(100)], [planet("sun", 102), planet("moon", 193), planet("mars", 106), planet("venus", 164.5)]);
    expect(found.map((a) => [a.body, a.name])).toEqual([
      ["sun", "conjunction"],
      ["moon", "square"],
    ]);
    expect(found[0].orb).toBeCloseTo(2, 9);
    // The Sun is ahead of Chiron and faster, so it is pulling away.
    expect(found[0].applying).toBe(false);
    expect(pointAspects().every((a) => a.orb === 4)).toBe(true);
  });

  it("is part of every birth chart, sorted tightest first, and never changes the planet aspects", () => {
    const chart = getNatalChart({ instant: new Date("1990-03-05T17:30:00Z"), location: { latitude: 38.58, longitude: -121.49 }, timeKnown: true });
    const orbs = chart.pointAspects.map((a) => a.orb);
    expect(orbs).toEqual([...orbs].sort((x, y) => x - y));
    for (const a of chart.pointAspects) expect(a.orb).toBeLessThanOrEqual(4);
    for (const a of chart.aspects) expect(a.bodies.every((b) => chart.planets.some((p) => p.body === b))).toBe(true);
  });
});

// Geocentric apparent ecliptic longitude of date from JPL Horizons (observer table, quantity 31).
const HORIZONS_MORE: [utc: string, ceres: number, juno: number, vesta: number][] = [
  ["1931-07-19T06:00:00Z", 193.1985045, 64.6541852, 283.2329429],
  ["1990-03-05T17:30:00Z", 83.7845368, 234.9507751, 348.3958192],
  ["2026-12-18T00:00:00Z", 111.654555, 317.8277585, 14.0089641],
  ["2071-05-10T09:00:00Z", 356.3269715, 66.8821264, 91.7118874],
];

// Mean lunar apogee (Black Moon Lilith) and mean node from Swiss Ephemeris (MEAN_APOG, MEAN_NODE).
const SWISS_MEAN: [utc: string, lilith: number, node: number][] = [
  ["1931-07-19T06:00:00Z", 357.9418, 9.0613],
  ["1962-11-03T21:30:00Z", 191.2298, 123.7609],
  ["1990-03-05T17:30:00Z", 223.5489, 315.0871],
  ["2008-02-29T12:00:00Z", 235.4429, 327.1921],
  ["2026-12-18T00:00:00Z", 280.5168, 323.5851],
  ["2071-05-10T09:00:00Z", 286.7791, 184.9712],
];

describe("more points", () => {
  it("places Ceres, Juno and Vesta within an arcminute of JPL Horizons", () => {
    for (const [utc, ceres, juno, vesta] of HORIZONS_MORE) {
      const d = new Date(utc);
      expect(sep(minorBodyEclipticOfDate("ceres", d)!.longitude, ceres)).toBeLessThan(1 / 60);
      expect(sep(minorBodyEclipticOfDate("juno", d)!.longitude, juno)).toBeLessThan(1 / 60);
      expect(sep(minorBodyEclipticOfDate("vesta", d)!.longitude, vesta)).toBeLessThan(1 / 60);
    }
  });

  it("places mean Lilith and the mean node within an arcminute of Swiss Ephemeris", () => {
    for (const [utc, lilith, node] of SWISS_MEAN) {
      expect(sep(meanLilithLongitude(new Date(utc)), lilith)).toBeLessThan(1 / 60);
      expect(sep(meanNodeLongitude(new Date(utc)), node)).toBeLessThan(1 / 60);
    }
  });

  it("puts the South Node exactly opposite the North Node, and honours the mean-node choice", () => {
    const d = new Date("1990-03-05T17:30:00Z");
    const pts = getChartPoints(d);
    const at = (id: string) => pts.find((p) => p.id === id)!.longitude;
    expect(sep(at("south-node"), at("north-node") + 180)).toBeLessThan(1e-9);
    expect(sep(at("north-node"), trueNodeLongitude(d))).toBeLessThan(1e-9);
    const mean = getChartPoints(d, "mean");
    expect(sep(mean.find((p) => p.id === "north-node")!.longitude, meanNodeLongitude(d))).toBeLessThan(1e-9);
  });

  it("finds planets aspecting the Ascendant and Midheaven", () => {
    const pos = (longitude: number) => ({ sign: "Aries", degree: 0, longitude }) as never;
    const found = findAngleAspects({ ascendant: pos(10), midheaven: pos(280) }, [
      { body: "sun", longitude: 12, speed: 1 } as PlanetPlacement,
      { body: "saturn", longitude: 100.5, speed: 0.03 } as PlanetPlacement,
    ]);
    expect(found.map((a) => [a.body, a.name, a.point])).toEqual([
      ["saturn", "square", "ascendant"],
      ["saturn", "opposition", "midheaven"],
      ["sun", "conjunction", "ascendant"],
      ["sun", "square", "midheaven"],
    ]);
  });
});
