/**
 * Equirectangular projection for the astrocartography map.
 *
 *   x = longitude,  y = −latitude,  viewBox "-180 -90 360 180"
 *
 * The projection is the identity on degrees, so every coordinate in the app
 * (lines, cities, birth place) drops onto the SVG without conversion.
 *
 * Land rings that cross the ±180° seam are unwrapped (made continuous), drawn
 * three times (shifted −360, 0, +360) and clipped to the map. A ring that
 * wraps the whole globe (Antarctica) is closed along the pole.
 */
import earthJson from "@/data/earth.json";
import type { SolarSystemBodyId } from "@/lib/astronomy/solarSystem";
import type { LonLat } from "./types";

type Ring = number[][];
const RINGS = (earthJson as { rings: Ring[] }).rings;

export const MAP_VIEWBOX = "-180 -90 360 180";

const pt = (lon: number, lat: number) => `${lon.toFixed(2)},${(-lat).toFixed(2)}`;

export function polylinePoints(seg: LonLat[]): string {
  return seg.map(([lon, lat]) => pt(lon, lat)).join(" ");
}

function unwrap(ring: Ring): { pts: LonLat[]; crosses: boolean } {
  const pts: LonLat[] = [[ring[0][0], ring[0][1]]];
  let crosses = false;
  for (let i = 1; i < ring.length; i++) {
    let d = ring[i][0] - ring[i - 1][0];
    if (d > 180) {
      d -= 360;
      crosses = true;
    } else if (d < -180) {
      d += 360;
      crosses = true;
    }
    pts.push([pts[i - 1][0] + d, ring[i][1]]);
  }
  const net = pts[pts.length - 1][0] - pts[0][0];
  if (Math.abs(net) > 180) {
    // Wraps the globe: close along the nearer pole.
    const meanLat = pts.reduce((s, p) => s + p[1], 0) / pts.length;
    const pole = meanLat < 0 ? -90 : 90;
    pts.push([pts[pts.length - 1][0], pole], [pts[0][0], pole]);
  }
  return { pts, crosses };
}

function ringPath(pts: LonLat[], shift = 0): string {
  return `M${pts.map(([lon, lat]) => pt(lon + shift, lat)).join("L")}Z`;
}

let cachedLand: string | null = null;

/** One SVG path `d` for all land. Computed once. */
export function landPath(): string {
  if (cachedLand) return cachedLand;
  const parts: string[] = [];
  for (const ring of RINGS) {
    const { pts, crosses } = unwrap(ring);
    if (!crosses) {
      parts.push(ringPath(pts));
      continue;
    }
    for (const shift of [-360, 0, 360]) parts.push(ringPath(pts, shift));
  }
  cachedLand = parts.join("");
  return cachedLand;
}

/** One distinct colour per body, readable on the dark theme. */
export const BODY_COLORS: Record<SolarSystemBodyId, string> = {
  sun: "#ffc83d",
  moon: "#d6dcea",
  mercury: "#4fd1c5",
  venus: "#ff8fb1",
  mars: "#ff5a4f",
  jupiter: "#ffa24c",
  saturn: "#c9a66b",
  uranus: "#5ec8ff",
  neptune: "#6f8cff",
  pluto: "#b583ff",
};

/**
 * Where a line's label sits. MC labels along the top, IC along the bottom,
 * ASC/DSC where the line crosses a chosen latitude. `slot` (0…4, from the
 * body's index) staggers labels so neighbouring lines do not print on top of
 * each other.
 */
export function labelAnchor(segments: LonLat[][], angle: "MC" | "IC" | "ASC" | "DSC", slot = 0): LonLat | null {
  const all = segments.flat();
  if (all.length === 0) return null;
  const s = slot % 5;
  if (angle === "MC") return [all[0][0], 84 - s * 5];
  if (angle === "IC") return [all[0][0], -84 + s * 5];
  const target = (angle === "ASC" ? 1 : -1) * (s * 7 - 14);
  return all.reduce((best, p) => (Math.abs(p[1] - target) < Math.abs(best[1] - target) ? p : best), all[0]);
}
