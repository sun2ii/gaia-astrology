/**
 * Astrocartography for the studio: which real cities sit on the lines that matter.
 *
 *   birth instant ──► the planet lines across the globe (rising / setting / overhead / underfoot)
 *                 ──► group the lines by what they are traditionally read for (love, work, luck, home)
 *                 ──► the closest cities from the city list to each group, one per country
 *
 * Lines depend on the exact birth time (the Earth turns 1° every 4 minutes), so this is only
 * offered when the time is known. Possibilities for reflection, not instructions to move.
 */
import type { SolarSystemBodyId } from "@/lib/astronomy/solarSystem";
import { astrocartographyLines } from "@/lib/astrocartography/calculate";
import {
  CITIES,
  distanceToLineKm,
  type City,
} from "@/lib/astrocartography/cities";
import type {
  AngleType,
  AstrocartographyLine,
  LonLat,
} from "@/lib/astrocartography/types";

type Want = { body: SolarSystemBodyId; angles: AngleType[] };

export const PLACE_THEMES: {
  id: string;
  title: string;
  why: string;
  wants: Want[];
}[] = [
  {
    id: "love",
    title: "Love and close people",
    why: "Venus or the Moon setting or rising there",
    wants: [
      { body: "venus", angles: ["DSC", "ASC"] },
      { body: "moon", angles: ["DSC"] },
    ],
  },
  {
    id: "work",
    title: "Work and being seen",
    why: "the Sun, Jupiter or Venus overhead there",
    wants: [
      { body: "sun", angles: ["MC"] },
      { body: "jupiter", angles: ["MC"] },
      { body: "venus", angles: ["MC"] },
    ],
  },
  {
    id: "growth",
    title: "Luck and growth",
    why: "Jupiter on any angle there",
    wants: [{ body: "jupiter", angles: ["ASC", "DSC", "MC", "IC"] }],
  },
  {
    id: "home",
    title: "Home and rest",
    why: "the Moon or Venus underfoot there",
    wants: [
      { body: "moon", angles: ["IC"] },
      { body: "venus", angles: ["IC"] },
    ],
  },
  {
    id: "hard",
    title: "Places that ask more of you",
    why: "Saturn or Pluto rising, setting or overhead there",
    wants: [
      { body: "saturn", angles: ["ASC", "DSC", "MC"] },
      { body: "pluto", angles: ["ASC", "DSC", "MC"] },
    ],
  },
];

/** Closer than this, a line is usually said to be felt. A convention, not a measurement. */
const NEAR_KM = 500;

export type PlaceHit = { city: City; km: number; line: AstrocartographyLine };
export type PlaceTheme = {
  id: string;
  title: string;
  why: string;
  hits: PlaceHit[];
  lines: AstrocartographyLine[];
};

export function placesFor(
  instant: Date,
  perTheme = 4,
): { lines: AstrocartographyLine[]; themes: PlaceTheme[] } {
  const lines = astrocartographyLines(instant);
  const themes = PLACE_THEMES.map((t) => {
    const mine = lines.filter((l) =>
      t.wants.some((w) => w.body === l.body && w.angles.includes(l.angle)),
    );
    const scored: PlaceHit[] = [];
    for (const city of CITIES) {
      if (city.lat < -60) continue; // research stations, not places to live
      let best: PlaceHit | null = null;
      for (const line of mine) {
        const km = distanceToLineKm([city.lon, city.lat], line);
        if (km <= NEAR_KM && (!best || km < best.km)) best = { city, km, line };
      }
      if (best) scored.push(best);
    }
    scored.sort((a, b) => a.km - b.km);
    const seen = new Set<string>();
    const hits = scored
      .filter((h) =>
        seen.has(h.city.country) ? false : (seen.add(h.city.country), true),
      )
      .slice(0, perTheme);
    return { ...t, hits, lines: mine };
  });
  return { lines, themes };
}

/** The lines closest to one place (e.g. where someone lives now), within the felt distance. */
export function linesNear(
  p: LonLat,
  lines: AstrocartographyLine[],
  maxKm = NEAR_KM,
) {
  return lines
    .map((line) => ({ line, km: distanceToLineKm(p, line) }))
    .filter((x) => x.km <= maxKm)
    .sort((a, b) => a.km - b.km);
}

/** The closest cities to one line (one per country), for hovering a line on the map. */
export function citiesNearLine(
  line: AstrocartographyLine,
  max = 6,
  maxKm = NEAR_KM,
): { city: City; km: number }[] {
  const out: { city: City; km: number }[] = [];
  for (const city of CITIES) {
    if (city.lat < -60) continue;
    const km = distanceToLineKm([city.lon, city.lat], line);
    if (km <= maxKm) out.push({ city, km });
  }
  out.sort((a, b) => a.km - b.km);
  const seen = new Set<string>();
  return out
    .filter((h) =>
      seen.has(h.city.country) ? false : (seen.add(h.city.country), true),
    )
    .slice(0, max);
}

/** Which place theme(s) a line belongs to ("Places that ask more of you"). */
export function themesOfLine(
  line: Pick<AstrocartographyLine, "body" | "angle">,
): string[] {
  return PLACE_THEMES.filter((t) =>
    t.wants.some((w) => w.body === line.body && w.angles.includes(line.angle)),
  ).map((t) => t.title);
}
