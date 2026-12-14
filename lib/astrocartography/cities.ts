/**
 * Cities and distances.
 *
 *   searchCities(query)          prefix match first, then substring; accent-insensitive
 *   haversineKm(a, b)            great-circle distance on a 6371 km sphere
 *   distanceToLineKm(p, line)    min distance from p to the line, sampled ≤ 0.5° apart
 *   nearestLines(p, lines, max)  every line within max km, closest first
 */
import citiesJson from "@/data/cities.json";
import type { AstrocartographyLine, LonLat } from "./types";

/** `tz` is the IANA time zone at the city's coordinates, so picking a birthplace can fill the zone too. */
export type City = { name: string; country: string; lat: number; lon: number; tz?: string };

export const CITIES = citiesJson as City[];

const EARTH_RADIUS_KM = 6371;
const DEG = Math.PI / 180;

const fold = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase();

export function searchCities(query: string, limit = 8, cities: City[] = CITIES): City[] {
  const q = fold(query.trim());
  if (!q) return [];
  const prefix: City[] = [];
  const inner: City[] = [];
  for (const c of cities) {
    const n = fold(c.name);
    if (n.startsWith(q)) prefix.push(c);
    else if (n.includes(q) || fold(c.country).startsWith(q)) inner.push(c);
  }
  return [...prefix, ...inner].slice(0, limit);
}

/** Great-circle distance between two [lon, lat] points, km. */
export function haversineKm(a: LonLat, b: LonLat): number {
  const φ1 = a[1] * DEG;
  const φ2 = b[1] * DEG;
  const dφ = φ2 - φ1;
  const dλ = (b[0] - a[0]) * DEG;
  const h = Math.sin(dφ / 2) ** 2 + Math.cos(φ1) * Math.cos(φ2) * Math.sin(dλ / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.min(1, Math.sqrt(h)));
}

const MAX_STEP_DEG = 0.5;

/** Minimum distance from p to any point of the line, densified so the error is ≲ 30 km. */
export function distanceToLineKm(p: LonLat, line: AstrocartographyLine): number {
  let best = Infinity;
  for (const seg of line.segments) {
    for (let i = 0; i < seg.length; i++) {
      const q = seg[i];
      best = Math.min(best, haversineKm(p, q));
      const next = seg[i + 1];
      if (!next) continue;
      const span = Math.max(Math.abs(next[0] - q[0]), Math.abs(next[1] - q[1]));
      const n = Math.ceil(span / MAX_STEP_DEG);
      for (let k = 1; k < n; k++) {
        const t = k / n;
        best = Math.min(best, haversineKm(p, [q[0] + (next[0] - q[0]) * t, q[1] + (next[1] - q[1]) * t]));
      }
    }
  }
  return best;
}

export type NearbyLine = { line: AstrocartographyLine; km: number };

export function nearestLines(p: LonLat, lines: AstrocartographyLine[], maxKm: number): NearbyLine[] {
  return lines
    .map((line) => ({ line, km: distanceToLineKm(p, line) }))
    .filter((x) => x.km <= maxKm)
    .sort((a, b) => a.km - b.km);
}
