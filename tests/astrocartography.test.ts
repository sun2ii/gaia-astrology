import { Body, Horizon, Observer as EngineObserver, SearchAltitude, SearchHourAngle } from "astronomy-engine";
import { describe, expect, it } from "vitest";
import {
  astrocartographyLines,
  bodyEquatorialOfDate,
  gastDeg,
  linesForBody,
  splitAtAntimeridian,
  wrapLongitude,
} from "@/lib/astrocartography/calculate";
import { distanceToLineKm, haversineKm, nearestLines, searchCities } from "@/lib/astrocartography/cities";
import type { AstrocartographyLine } from "@/lib/astrocartography/types";
import { SOLAR_SYSTEM_BODIES } from "@/lib/astronomy/solarSystem";
import { birthDataFromForm } from "@/lib/profiles/form";

/** Alt/az of a body (given its RA/Dec of date) seen from (lat, lon) at the instant. Geocentric, no refraction. */
function altAz(ra: number, dec: number, lat: number, lon: number, date: Date) {
  return Horizon(date, new EngineObserver(lat, lon, 0), ra / 15, dec, undefined);
}

const line = (lines: AstrocartographyLine[], body: string, angle: string) => lines.find((l) => l.body === body && l.angle === angle)!;

describe("astrocartography lines", () => {
  const instants = [new Date("1990-03-05T17:30:00Z"), new Date("2026-09-04T04:30:00Z"), new Date("1969-07-20T20:17:00Z")];

  it("MC line: the body is on the meridian (due south or north, at its highest)", () => {
    for (const date of instants) {
      const gast = gastDeg(date);
      for (const body of SOLAR_SYSTEM_BODIES) {
        const eq = bodyEquatorialOfDate(body, date);
        const mc = line(linesForBody(eq, gast), body, "MC");
        for (const lat of [-40, 0, 35, 60]) {
          const lon = mc.segments[0][0][0];
          const h = altAz(eq.ra, eq.dec, lat, lon, date);
          // Upper culmination: altitude = 90 − |lat − dec|.
          expect(h.altitude).toBeCloseTo(90 - Math.abs(lat - eq.dec), 3);
        }
      }
    }
  });

  it("IC line: the body is at its lowest point", () => {
    const date = instants[0];
    const gast = gastDeg(date);
    for (const body of SOLAR_SYSTEM_BODIES) {
      const eq = bodyEquatorialOfDate(body, date);
      const ic = line(linesForBody(eq, gast), body, "IC");
      const lon = ic.segments[0][0][0];
      const h = altAz(eq.ra, eq.dec, 20, lon, date);
      expect(h.altitude).toBeCloseTo(-(90 - Math.abs(20 + eq.dec)), 3);
    }
  });

  it("ASC line: altitude 0 in the east; DSC line: altitude 0 in the west", () => {
    for (const date of instants) {
      const gast = gastDeg(date);
      for (const body of SOLAR_SYSTEM_BODIES) {
        const eq = bodyEquatorialOfDate(body, date);
        const lines = linesForBody(eq, gast);
        for (const [angle, east] of [["ASC", true], ["DSC", false]] as const) {
          const pts = line(lines, body, angle).segments.flat();
          expect(pts.length).toBeGreaterThan(100);
          for (const [lon, lat] of pts.filter((_, i) => i % 37 === 0)) {
            if (Math.abs(lat) > 85) continue; // azimuth is ill-defined at the pole
            const h = altAz(eq.ra, eq.dec, lat, lon, date);
            expect(Math.abs(h.altitude)).toBeLessThan(1e-3);
            // Exactly at the turning points the body grazes the horizon due N/S; skip those.
            if (Math.abs(Math.abs(lat) - (90 - Math.abs(eq.dec))) < 0.5) continue;
            if (east) expect(h.azimuth).toBeLessThan(180);
            else expect(h.azimuth).toBeGreaterThan(180);
          }
        }
      }
    }
  });

  it("agrees with an independent event search: Sun's MC line passes through a place at its local noon", () => {
    const place = { lat: 38.58, lon: -121.49 }; // Sacramento
    const noon = SearchHourAngle(Body.Sun, new EngineObserver(place.lat, place.lon, 0), 0, new Date("1990-03-05T00:00:00Z")).time.date;
    const lines = astrocartographyLines(noon, ["sun"]);
    const mcLon = line(lines, "sun", "MC").segments[0][0][0];
    // SearchHourAngle uses topocentric coordinates; solar parallax is ~9″, so agreement is far below 0.01°.
    expect(Math.abs(wrapLongitude(mcLon - place.lon))).toBeLessThan(0.01);
  });

  it("agrees with an independent event search: Sun's ASC line passes through a place at sunrise (geometric)", () => {
    const place = { lat: 51.5, lon: -0.1 };
    const t = SearchAltitude(Body.Sun, new EngineObserver(place.lat, place.lon, 0), +1, new Date("2000-06-20T00:00:00Z"), 1, 0)!.date;
    const asc = line(astrocartographyLines(t, ["sun"]), "sun", "ASC");
    expect(distanceToLineKm([place.lon, place.lat], asc)).toBeLessThan(5);
    const dsc = line(astrocartographyLines(t, ["sun"]), "sun", "DSC");
    expect(distanceToLineKm([place.lon, place.lat], dsc)).toBeGreaterThan(1000);
  });

  it("historical DST: local birth time is converted with the offset in force then", () => {
    // 4 July 1975, 14:00 in New York was EDT (UTC−4) → 18:00 UTC.
    const birth = birthDataFromForm({
      date: "1975-07-04",
      time: "14:00",
      timeKnown: true,
      timeZone: "America/New_York",
      latitude: "40.71",
      longitude: "-74.01",
      placeLabel: "",
    })!;
    expect(birth.instant.toISOString()).toBe("1975-07-04T18:00:00.000Z");
    // 15 January 1974, 14:00 in New York: emergency DST began 6 Jan 1974, so EDT (UTC−4), not EST.
    const winter = birthDataFromForm({
      date: "1974-01-15",
      time: "14:00",
      timeKnown: true,
      timeZone: "America/New_York",
      latitude: "40.71",
      longitude: "-74.01",
      placeLabel: "",
    })!;
    expect(winter.instant.toISOString()).toBe("1974-01-15T18:00:00.000Z");
    // A one-hour error would move every MC line by 15°; check the line moves with the instant.
    const a = line(astrocartographyLines(birth.instant, ["sun"]), "sun", "MC").segments[0][0][0];
    const b = line(astrocartographyLines(new Date(birth.instant.getTime() + 3600_000), ["sun"]), "sun", "MC").segments[0][0][0];
    expect(Math.abs(wrapLongitude(a - b) - 15)).toBeLessThan(0.1);
  });

  it("every segment stays within the map and never jumps across the seam", () => {
    for (const l of astrocartographyLines(instants[1])) {
      for (const seg of l.segments) {
        for (let i = 0; i < seg.length; i++) {
          const [lon, lat] = seg[i];
          expect(lon).toBeGreaterThanOrEqual(-180);
          expect(lon).toBeLessThan(180);
          expect(Math.abs(lat)).toBeLessThanOrEqual(90);
          if (i > 0) expect(Math.abs(lon - seg[i - 1][0])).toBeLessThan(180);
        }
      }
    }
  });

  it("splits a polyline at the antimeridian", () => {
    const parts = splitAtAntimeridian([
      [170, 0],
      [179, 1],
      [-179, 2],
      [-170, 3],
    ]);
    expect(parts).toHaveLength(2);
  });
});

describe("cities", () => {
  it("finds cities by prefix, ignoring accents and case", () => {
    expect(searchCities("bogota")[0].name).toBe("Bogotá");
    expect(searchCities("SAN FR")[0].name).toBe("San Francisco");
  });

  it("haversine: London to Paris ≈ 344 km", () => {
    expect(haversineKm([-0.13, 51.51], [2.35, 48.86])).toBeGreaterThan(335);
    expect(haversineKm([-0.13, 51.51], [2.35, 48.86])).toBeLessThan(350);
  });

  it("nearestLines returns only lines within range, closest first", () => {
    const lines = astrocartographyLines(new Date("1990-03-05T17:30:00Z"));
    const near = nearestLines([-0.13, 51.51], lines, 1500);
    for (let i = 1; i < near.length; i++) expect(near[i].km).toBeGreaterThanOrEqual(near[i - 1].km);
    for (const n of near) expect(n.km).toBeLessThanOrEqual(1500);
  });
});
