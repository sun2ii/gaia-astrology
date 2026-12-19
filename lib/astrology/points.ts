/**
 * Chart points that are not one of the ten planets.
 *
 *   planets   Sun … Pluto                      lib/astronomy/solarSystem.ts (ephemeris)
 *   points    North Node, South Node, Lilith   geometry of the Moon's orbit (this file)
 *             Chiron, Ceres, Pallas, Juno,     minor bodies, lib/astronomy/minorBodies.ts
 *             Vesta
 *   angles    Ascendant, Midheaven             lib/astrology/angles.ts (need the birth time and place)
 *
 * A point is placed exactly like a planet: one ecliptic longitude, turned into
 * a sign and degree. Points are kept out of the planet list on purpose, so the
 * planet aspect, element and interpretation tables stay about the ten planets.
 */
import { GeoMoonState, MakeTime, RotateState, Rotation_EQJ_ECT, e_tilt } from "astronomy-engine";
import { MINOR_BODIES, minorBodyEclipticOfDate, type MinorBodyId } from "@/lib/astronomy/minorBodies";
import { longitudeDelta, type SolarSystemBodyId } from "@/lib/astronomy/solarSystem";
import { MAJOR_ASPECTS, angularSeparation } from "./aspects";
import { getConventions } from "./conventions";
import type { AspectDefinition, AspectName, PlanetPlacement, ZodiacPosition } from "./types";
import { normalizeLongitude, zodiacPosition } from "./zodiac";

export const CHART_POINTS = ["north-node", "south-node", "lilith", "chiron", "ceres", "pallas", "juno", "vesta"] as const;
export type ChartPointId = (typeof CHART_POINTS)[number];

export const POINT_INFO: Record<ChartPointId, { name: string; symbol: string; kind: string; meaning: string }> = {
  "north-node": {
    name: "North Node",
    symbol: "☊",
    kind: "lunar node",
    meaning: "the direction of growth: what you are learning to move toward",
  },
  "south-node": {
    name: "South Node",
    symbol: "☋",
    kind: "lunar node (always opposite the North Node)",
    meaning: "familiar ground: what already comes easily, and can be leaned on too much",
  },
  lilith: {
    name: "Lilith",
    symbol: "⚸",
    kind: "Black Moon Lilith: the mean apogee of the Moon's orbit",
    meaning: "the untamed part: what you will not bend or apologise for",
  },
  chiron: {
    name: "Chiron",
    symbol: "⚷",
    kind: "centaur (minor planet between Saturn and Uranus)",
    meaning: "the tender spot, and the understanding that comes from tending it",
  },
  ceres: {
    name: "Ceres",
    symbol: "⚳",
    kind: "dwarf planet in the asteroid belt",
    meaning: "how you nurture, and what you need to feel looked after",
  },
  pallas: {
    name: "Pallas",
    symbol: "⚴",
    kind: "asteroid (Pallas Athena)",
    meaning: "strategy and pattern-seeing: how you solve problems",
  },
  juno: {
    name: "Juno",
    symbol: "⚵",
    kind: "asteroid",
    meaning: "commitment: what you need from a lasting partnership",
  },
  vesta: {
    name: "Vesta",
    symbol: "⚶",
    kind: "asteroid",
    meaning: "devotion: what you keep the flame lit for",
  },
};

export type PointPlacement = {
  id: ChartPointId;
  name: string;
  symbol: string;
  /** Geocentric ecliptic longitude of date, degrees [0, 360). */
  longitude: number;
  zodiac: ZodiacPosition;
  /** Degrees per day; negative = retrograde (the usual state of the nodes). */
  speed: number;
  retrograde: boolean;
};

const HOUR_MS = 60 * 60 * 1000;
const RAD = Math.PI / 180;
/** Mean inclination of the Moon's orbit to the ecliptic, degrees. */
const MOON_INCLINATION = 5.1453964;

/** Julian centuries (TT) from J2000, and the nutation in longitude (degrees) that turns a mean longitude into one of date. */
function meanFrame(date: Date): { T: number; nutation: number } {
  const time = MakeTime(date);
  return { T: time.tt / 36525, nutation: e_tilt(time).dpsi / 3600 };
}

/** Mean longitude of the Moon's ascending node, mean equinox of date (Meeus ch. 47), degrees, not normalised. */
function meanNodeRaw(T: number): number {
  return 125.0445479 - 1934.1362891 * T + 0.0020754 * T * T + (T * T * T) / 467441 - (T * T * T * T) / 60616000;
}

/**
 * The Moon's MEAN North Node: the node of the Moon's averaged orbit, which
 * slides steadily backwards (about 19.3° a year) without the true node's wobble.
 */
export function meanNodeLongitude(date: Date): number {
  const { T, nutation } = meanFrame(date);
  return normalizeLongitude(meanNodeRaw(T) + nutation);
}

/**
 * The Moon's TRUE (osculating) North Node: the direction where the plane of the
 * Moon's orbit at this instant cuts the ecliptic, on the northbound side. The
 * orbit plane is the one containing the Moon's position and velocity, so the
 * node lies along (ecliptic pole) × (position × velocity).
 */
export function trueNodeLongitude(date: Date): number {
  const time = MakeTime(date);
  const s = RotateState(Rotation_EQJ_ECT(time), GeoMoonState(time));
  const hx = s.y * s.vz - s.z * s.vy;
  const hy = s.z * s.vx - s.x * s.vz;
  return normalizeLongitude((Math.atan2(hx, -hy) * 180) / Math.PI);
}

/**
 * Black Moon Lilith, the MEAN lunar apogee: the far point of the Moon's averaged
 * orbit. The apogee lies in the Moon's tilted orbit plane, so its position is
 * measured along that plane from the node and then projected onto the ecliptic
 * (the same convention Swiss Ephemeris uses).
 */
export function meanLilithLongitude(date: Date): number {
  const { T, nutation } = meanFrame(date);
  const perigee = 83.3532465 + 4069.0137287 * T - 0.01032 * T * T - (T * T * T) / 80053 + (T * T * T * T) / 18999000;
  const node = meanNodeRaw(T);
  const u = (perigee + 180 - node) * RAD;
  const along = Math.atan2(Math.sin(u) * Math.cos(MOON_INCLINATION * RAD), Math.cos(u)) / RAD;
  return normalizeLongitude(node + along + nutation);
}

const isMinorBody = (id: ChartPointId): id is MinorBodyId => (MINOR_BODIES as readonly string[]).includes(id);

function longitudeOf(id: ChartPointId, date: Date, node: "true" | "mean"): number | null {
  if (id === "north-node") return node === "mean" ? meanNodeLongitude(date) : trueNodeLongitude(date);
  if (id === "south-node") return normalizeLongitude((node === "mean" ? meanNodeLongitude(date) : trueNodeLongitude(date)) + 180);
  if (id === "lilith") return meanLilithLongitude(date);
  if (isMinorBody(id)) return minorBodyEclipticOfDate(id, date)?.longitude ?? null;
  return null;
}

/** Every point that can be calculated for this instant (minor bodies only between 1900 and 2100). */
export function getChartPoints(date: Date, node: "true" | "mean" = getConventions().node): PointPlacement[] {
  const out: PointPlacement[] = [];
  for (const id of CHART_POINTS) {
    const longitude = longitudeOf(id, date, node);
    const later = longitudeOf(id, new Date(date.getTime() + HOUR_MS), node);
    if (longitude === null || later === null) continue;
    const speed = longitudeDelta(longitude, later) * 24;
    out.push({
      id,
      name: POINT_INFO[id].name,
      symbol: POINT_INFO[id].symbol,
      longitude,
      zodiac: zodiacPosition(longitude),
      speed,
      retrograde: speed < 0,
    });
  }
  return out;
}

/** Points whose backwards motion is their normal state, so it is not flagged as retrograde. */
export const ALWAYS_BACKWARDS: ChartPointId[] = ["north-node", "south-node"];

/**
 * Aspects to a point or an angle use the same five angles as the planets but a
 * tighter orb: they are quieter voices, so they only count when close.
 */
export function pointAspects(): AspectDefinition[] {
  return MAJOR_ASPECTS.map((a) => ({ ...a, orb: getConventions().orbs.points }));
}

export type AngleId = "ascendant" | "midheaven";

export type Contact<T extends string> = {
  name: AspectName;
  symbol: string;
  /** The point or angle being touched. */
  point: T;
  /** The planet touching it. */
  body: SolarSystemBodyId;
  /** Exact angle of this aspect type (0, 60, 90, 120, 180). */
  angle: number;
  separation: number;
  /** |separation − angle|, degrees. Smaller = tighter. */
  orb: number;
  applying: boolean;
};
export type PointAspect = Contact<ChartPointId>;
export type AngleAspect = Contact<AngleId>;

/** Every target-to-planet pair within orb, tightest first. Targets are not compared with each other. */
function findContacts<T extends string>(
  targets: { id: T; longitude: number; speed: number }[],
  planets: PlanetPlacement[],
  table: AspectDefinition[],
): Contact<T>[] {
  const found: Contact<T>[] = [];
  for (const target of targets) {
    for (const planet of planets) {
      const separation = angularSeparation(target.longitude, planet.longitude);
      let best: Contact<T> | null = null;
      for (const def of table) {
        const orb = Math.abs(separation - def.angle);
        if (orb > def.orb) continue;
        if (best && orb >= best.orb) continue;
        const step = 0.01; // days
        const future = angularSeparation(target.longitude + target.speed * step, planet.longitude + planet.speed * step);
        best = {
          name: def.name,
          symbol: def.symbol,
          point: target.id,
          body: planet.body,
          angle: def.angle,
          separation,
          orb,
          applying: Math.abs(future - def.angle) < orb,
        };
      }
      if (best) found.push(best);
    }
  }
  return found.sort((x, y) => x.orb - y.orb);
}

/**
 * Point-to-planet aspects. The South Node is left out: it is exactly opposite
 * the North Node, so every one of its aspects is already listed there.
 */
export function findPointAspects(points: PointPlacement[], planets: PlanetPlacement[], table: AspectDefinition[] = pointAspects()): PointAspect[] {
  return findContacts(
    points.filter((p) => p.id !== "south-node"),
    planets,
    table,
  );
}

/**
 * Planet-to-angle aspects. Only the Ascendant and Midheaven are listed: a
 * conjunction to the Descendant or IC appears as an opposition to them.
 */
export function findAngleAspects(
  angles: { ascendant: ZodiacPosition; midheaven: ZodiacPosition },
  planets: PlanetPlacement[],
  table: AspectDefinition[] = pointAspects(),
): AngleAspect[] {
  return findContacts<AngleId>(
    [
      { id: "ascendant", longitude: angles.ascendant.longitude, speed: 0 },
      { id: "midheaven", longitude: angles.midheaven.longitude, speed: 0 },
    ],
    planets,
    table,
  );
}
