/**
 * Minor bodies the astronomy-engine ephemeris does not carry: Chiron, Ceres, Pallas, Juno and Vesta.
 *
 *   data/minor_bodies.json   heliocentric state (position + velocity) every 100 days,
 *                            from JPL Horizons' integrated orbits, 1900 to 2100
 *        │  nearest sample (at most 50 days away)
 *        ▼
 *   two-body Kepler orbit ──► heliocentric position at the wanted instant
 *        │  minus the Earth, light-time and aberration corrected
 *        ▼
 *   geocentric apparent ecliptic longitude of date   (same convention as the planets)
 *
 * Over 50 days the planets' pull moves these bodies by far less than an
 * arcminute as seen from Earth, so the short Kepler hop is accurate enough for
 * a chart (tests compare against JPL Horizons). Outside the table's span the
 * position is not known and null is returned.
 */
import { Body, Ecliptic, HelioVector, MakeTime, Vector } from "astronomy-engine";
import minorBodiesJson from "@/data/minor_bodies.json";

export const MINOR_BODIES = ["chiron", "ceres", "pallas", "juno", "vesta"] as const;
export type MinorBodyId = (typeof MINOR_BODIES)[number];

type State = [jd: number, x: number, y: number, z: number, vx: number, vy: number, vz: number];
const TABLE = (minorBodiesJson as unknown as { bodies: Record<MinorBodyId, { states: State[] }> }).bodies;

/** Gaussian gravitational constant squared: the Sun's GM in AU³/day². */
const GM_SUN = 0.0002959122082855911;
/** Speed of light, AU/day. */
const C_AUDAY = 173.1446326846693;
const JD_J2000 = 2451545.0;

/** Carry a heliocentric state along its Kepler ellipse by `dt` days; returns the new position (AU). */
export function keplerPosition(state: State, dt: number): [number, number, number] {
  const [, x, y, z, vx, vy, vz] = state;
  const r0 = Math.hypot(x, y, z);
  const v2 = vx * vx + vy * vy + vz * vz;
  const a = 1 / (2 / r0 - v2 / GM_SUN);
  const n = Math.sqrt(GM_SUN / (a * a * a));
  const sigma = (x * vx + y * vy + z * vz) / Math.sqrt(GM_SUN * a);
  const k = 1 - r0 / a;
  // Kepler's equation in the change of eccentric anomaly, dE.
  let dE = n * dt;
  for (let i = 0; i < 50; i++) {
    const f = dE - k * Math.sin(dE) + sigma * (1 - Math.cos(dE)) - n * dt;
    const fp = 1 - k * Math.cos(dE) + sigma * Math.sin(dE);
    const step = f / fp;
    dE -= step;
    if (Math.abs(step) < 1e-14) break;
  }
  const f = 1 - (a / r0) * (1 - Math.cos(dE));
  const g = dt + (Math.sin(dE) - dE) / n;
  return [f * x + g * vx, f * y + g * vy, f * z + g * vz];
}

/** Heliocentric J2000 equatorial position (AU) at a TDB Julian date, or null outside the table. */
function heliocentric(id: MinorBodyId, jd: number): [number, number, number] | null {
  const states = TABLE[id].states;
  const first = states[0][0];
  const step = states[1][0] - first;
  const i = Math.round((jd - first) / step);
  if (i < 0 || i >= states.length) return null;
  return keplerPosition(states[i], jd - states[i][0]);
}

/** Geocentric apparent ecliptic longitude/latitude of date, degrees. Null outside 1900–2100. */
export function minorBodyEclipticOfDate(id: MinorBodyId, date: Date): { longitude: number; latitude: number } | null {
  const time = MakeTime(date);
  let lightTime = 0;
  let geo: [number, number, number] | null = null;
  // Light-time iteration. Backdating the Earth as well as the body also accounts for
  // aberration, the same way astronomy-engine does for the planets.
  for (let i = 0; i < 4; i++) {
    const tt = time.tt - lightTime;
    const body = heliocentric(id, JD_J2000 + tt);
    if (!body) return null;
    const earth = HelioVector(Body.Earth, time.AddDays(-lightTime));
    geo = [body[0] - earth.x, body[1] - earth.y, body[2] - earth.z];
    lightTime = Math.hypot(...geo) / C_AUDAY;
  }
  const ecl = Ecliptic(new Vector(geo![0], geo![1], geo![2], time));
  return { longitude: ((ecl.elon % 360) + 360) % 360, latitude: ecl.elat };
}
