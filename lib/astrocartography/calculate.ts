/**
 * Astrocartography: for one instant (a birth), WHERE ON EARTH was each body
 * on one of the four angles of the local sky?
 *
 * Primitive: the hour angle H of a body at a place.
 *
 *   H = LST − RA = (GAST + λ) − RA          (degrees; λ = longitude east)
 *
 * Everything follows from fixing H (or the altitude it implies) and solving
 * for the place:
 *
 *   MC  (culminating)    H = 0          →  λ = RA − GAST            (a meridian)
 *   IC  (anti-culminating) H = 180      →  λ = RA − GAST + 180      (a meridian)
 *   ASC (rising)  altitude 0, H = −H0   →  λ = RA − GAST − H0
 *   DSC (setting) altitude 0, H = +H0   →  λ = RA − GAST + H0
 *
 *   where altitude 0 means  sinφ·sinδ + cosφ·cosδ·cosH = 0
 *   ⇔  tanφ = −cos H0 / tan δ
 *
 * We sweep H0 over [0°, 180°] and get (λ, φ) pairs directly. That
 * parameterisation spaces points evenly in longitude, including near the
 * polar turning points where ASC and DSC meet (on the MC meridian in one
 * hemisphere, the IC meridian in the other). Sampling by latitude instead
 * would leave gaps exactly there.
 *
 * This uses the body's real right ascension and declination, so the Moon and
 * Pluto (which stray far from the ecliptic) are placed correctly; a formula
 * that assumes the body sits on the ecliptic would not be.
 *
 * Conventions (match the common astrocartography tools): geocentric
 * apparent positions of date, geometric horizon (no refraction, no parallax).
 */
import { EquatorFromVector, GeoVector, RotateVector, Rotation_EQJ_EQD } from "astronomy-engine";
import { BODY_INFO, SOLAR_SYSTEM_BODIES, type SolarSystemBodyId } from "@/lib/astronomy/solarSystem";
import { localSiderealTimeDeg } from "@/lib/astrology/angles";
import type { AngleType, AstrocartographyLine, BodyEquatorial, LonLat } from "./types";

const DEG = Math.PI / 180;

/** Longitude wrapped into [−180, 180). */
export function wrapLongitude(lon: number): number {
  return ((((lon + 180) % 360) + 360) % 360) - 180;
}

/** Greenwich apparent sidereal time, degrees [0, 360). */
export function gastDeg(instant: Date): number {
  return localSiderealTimeDeg(instant, 0);
}

/** Geocentric apparent RA/Dec on the true equator of date. */
export function bodyEquatorialOfDate(body: SolarSystemBodyId, instant: Date): BodyEquatorial {
  const j2000 = GeoVector(BODY_INFO[body].engine, instant, true);
  const ofDate = RotateVector(Rotation_EQJ_EQD(instant), j2000);
  const eq = EquatorFromVector(ofDate);
  return { body, ra: eq.ra * 15, dec: eq.dec };
}

/** Longitude (east) where a body of right ascension `ra` culminates. */
export function mcLongitude(ra: number, gast: number): number {
  return wrapLongitude(ra - gast);
}

/** Splits a polyline wherever consecutive points jump across the ±180° seam. */
export function splitAtAntimeridian(points: LonLat[]): LonLat[][] {
  const out: LonLat[][] = [];
  let cur: LonLat[] = [];
  for (const p of points) {
    const prev = cur[cur.length - 1];
    if (prev && Math.abs(p[0] - prev[0]) > 180) {
      if (cur.length > 1) out.push(cur);
      cur = [];
    }
    cur.push(p);
  }
  if (cur.length > 1) out.push(cur);
  return out;
}

/** Meridian line, pole to pole, at a fixed longitude. */
function meridian(lon: number, step = 2): LonLat[][] {
  const pts: LonLat[] = [];
  for (let lat = -90; lat <= 90; lat += step) pts.push([lon, lat]);
  return [pts];
}

/**
 * Horizon line (ASC or DSC) for a body at (ra, dec).
 * `sign` = −1 for rising (ASC), +1 for setting (DSC).
 */
function horizonLine(ra: number, dec: number, gast: number, sign: -1 | 1, step = 0.25): LonLat[][] {
  const base = ra - gast;
  const tanDec = Math.tan(dec * DEG);
  const pts: LonLat[] = [];
  if (Math.abs(tanDec) < 1e-9) {
    // On the celestial equator: rises/sets 90° of hour angle from the meridian everywhere.
    return meridian(wrapLongitude(base + sign * 90));
  }
  for (let h0 = 0; h0 <= 180 + 1e-9; h0 += step) {
    const lat = Math.atan(-Math.cos(h0 * DEG) / tanDec) / DEG;
    pts.push([wrapLongitude(base + sign * h0), lat]);
  }
  return splitAtAntimeridian(pts);
}

export function linesForBody(eq: BodyEquatorial, gast: number): AstrocartographyLine[] {
  const mc = mcLongitude(eq.ra, gast);
  const lines: Record<AngleType, LonLat[][]> = {
    MC: meridian(mc),
    IC: meridian(wrapLongitude(mc + 180)),
    ASC: horizonLine(eq.ra, eq.dec, gast, -1),
    DSC: horizonLine(eq.ra, eq.dec, gast, 1),
  };
  return (Object.keys(lines) as AngleType[]).map((angle) => ({ body: eq.body, angle, segments: lines[angle] }));
}

/** All four lines for every body, at the given instant. */
export function astrocartographyLines(
  instant: Date,
  bodies: readonly SolarSystemBodyId[] = SOLAR_SYSTEM_BODIES,
): AstrocartographyLine[] {
  const gast = gastDeg(instant);
  return bodies.flatMap((b) => linesForBody(bodyEquatorialOfDate(b, instant), gast));
}
