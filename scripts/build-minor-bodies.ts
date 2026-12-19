/**
 * Builds data/minor_bodies.json: heliocentric state vectors for the minor
 * bodies astrology uses but the astronomy-engine ephemeris does not carry
 * (Chiron, Ceres, Pallas, Juno and Vesta), sampled every 100 days from 1900 to 2100.
 *
 *   JPL Horizons (numerically integrated orbits) ──► state every 100 days ──► JSON
 *
 * The app then carries a body from the nearest sample to the wanted instant
 * along a plain two-body (Kepler) orbit. At most 50 days from a sample the
 * planets' pull changes the position by far less than an arcminute, so the
 * table stays small and no orbit integration happens in the browser.
 *
 * Source: NASA/JPL Horizons API, https://ssd.jpl.nasa.gov/api/horizons.api
 * Frame: ICRF / J2000 equatorial, heliocentric, AU and AU/day, times in TDB.
 *
 * Run: npm run data:minor-bodies
 */
import { writeFileSync } from "node:fs";
import { join } from "node:path";

const BODIES = [
  { id: "chiron", name: "2060 Chiron", command: "2060;" },
  { id: "ceres", name: "1 Ceres", command: "1;" },
  { id: "pallas", name: "2 Pallas", command: "2;" },
  { id: "juno", name: "3 Juno", command: "3;" },
  { id: "vesta", name: "4 Vesta", command: "4;" },
] as const;

const START = "1899-12-01";
const STOP = "2100-03-01";
const STEP_DAYS = 100;

async function fetchStates(command: string): Promise<number[][]> {
  const params = new URLSearchParams({
    format: "text",
    COMMAND: `'${command}'`,
    OBJ_DATA: "NO",
    MAKE_EPHEM: "YES",
    EPHEM_TYPE: "VECTORS",
    CENTER: "'500@10'",
    REF_PLANE: "FRAME",
    START_TIME: `'${START}'`,
    STOP_TIME: `'${STOP}'`,
    STEP_SIZE: `'${STEP_DAYS}d'`,
    VEC_TABLE: "2",
    CSV_FORMAT: "YES",
    OUT_UNITS: "AU-D",
  });
  const res = await fetch(`https://ssd.jpl.nasa.gov/api/horizons.api?${params}`);
  if (!res.ok) throw new Error(`Horizons ${res.status} for ${command}`);
  const text = await res.text();
  const start = text.indexOf("$$SOE");
  const end = text.indexOf("$$EOE");
  if (start < 0 || end < 0) throw new Error(`No ephemeris in the Horizons reply for ${command}:\n${text.slice(0, 2000)}`);
  return text
    .slice(start + 5, end)
    .trim()
    .split("\n")
    .map((line) => {
      const c = line.split(",").map((x) => x.trim());
      // JDTDB, calendar date, X, Y, Z, VX, VY, VZ
      // 1e-11 AU is about 1.5 m: far below what a chart needs, and it keeps the file small.
      return [Number(c[0]), ...c.slice(2, 5).map((x) => Number(Number(x).toFixed(11))), ...c.slice(5, 8).map((x) => Number(Number(x).toFixed(13)))];
    });
}

async function main() {
  const bodies: Record<string, { name: string; states: number[][] }> = {};
  for (const b of BODIES) {
    const states = await fetchStates(b.command);
    if (states.some((s) => s.length !== 7 || s.some((n) => !Number.isFinite(n)))) throw new Error(`Bad rows for ${b.id}`);
    bodies[b.id] = { name: b.name, states };
    console.log(`${b.id}: ${states.length} states, JD ${states[0][0]} to ${states[states.length - 1][0]}`);
  }
  const out = {
    source: "NASA/JPL Horizons API (https://ssd.jpl.nasa.gov/api/horizons.api)",
    frame: "heliocentric, ICRF/J2000 equatorial, AU and AU/day, epochs in JD TDB",
    columns: ["jd", "x", "y", "z", "vx", "vy", "vz"],
    stepDays: STEP_DAYS,
    bodies,
  };
  const path = join(process.cwd(), "data", "minor_bodies.json");
  writeFileSync(path, JSON.stringify(out));
  console.log(`wrote ${path}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
