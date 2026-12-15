/**
 * From a client's BirthRecord to a calculated chart, and nothing more.
 *
 *   BirthRecord (strings) ──complete?──► BirthData ──► getNatalChart() (existing engine)
 *                              │ no
 *                              └──► { missing: [...] } — the UI asks; nothing is guessed
 *
 * Unknown birth time: noon is used for the planets, the angles and houses are
 * omitted (the engine already does this), and the Moon is checked at both
 * ends of the birth day, because it can change sign within 24 hours.
 */
import {
  getSolarSystemPositions,
  type SolarSystemBodyId,
} from "@/lib/astronomy/solarSystem";
import {
  getNatalChart,
  type BirthData,
  type NatalChart,
} from "@/lib/astrology/natal";
import type { ZodiacSign } from "@/lib/astrology/types";
import { zodiacPosition } from "@/lib/astrology/zodiac";
import { zonedLocalToUtc } from "@/lib/time";
import type { BirthRecord } from "./types";

export type ChartResult =
  | {
      ok: true;
      birth: BirthData;
      chart: NatalChart;
      moon: MoonCertainty;
      aboveHorizon: Record<SolarSystemBodyId, boolean> | null;
    }
  | { ok: false; missing: string[] };

export type MoonCertainty =
  | { certain: true; sign: ZodiacSign }
  | { certain: false; signs: [ZodiacSign, ZodiacSign] };

export function missingBirthFields(b: BirthRecord | null): string[] {
  if (!b)
    return [
      "date of birth",
      "time of birth (or 'unknown')",
      "birthplace",
      "birthplace time zone",
      "birthplace coordinates",
    ];
  const out: string[] = [];
  if (!/^\d{4}-\d{2}-\d{2}$/.test(b.date)) out.push("date of birth");
  if (b.timeKnown && !/^\d{2}:\d{2}$/.test(b.time)) out.push("time of birth");
  if (!b.placeLabel.trim()) out.push("birthplace");
  if (!b.timeZone) out.push("birthplace time zone");
  const lat = Number(b.latitude);
  const lon = Number(b.longitude);
  if (b.latitude === "" || !Number.isFinite(lat) || lat < -90 || lat > 90)
    out.push("birthplace latitude");
  if (b.longitude === "" || !Number.isFinite(lon) || lon < -180 || lon > 180)
    out.push("birthplace longitude");
  return out;
}

function isValidZone(zone: string): boolean {
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: zone });
    return true;
  } catch {
    return false;
  }
}

export function birthDataFromRecord(b: BirthRecord | null): BirthData | null {
  if (!b || missingBirthFields(b).length || !isValidZone(b.timeZone))
    return null;
  const [y, m, d] = b.date.split("-").map(Number);
  const [h, min] = (b.timeKnown ? b.time : "12:00").split(":").map(Number);
  const instant = zonedLocalToUtc(
    { year: y, month: m, day: d, hour: h, minute: min },
    b.timeZone,
  );
  if (!instant) return null;
  return {
    instant,
    location: { latitude: Number(b.latitude), longitude: Number(b.longitude) },
    timeKnown: b.timeKnown,
    placeLabel: b.placeLabel || undefined,
  };
}

function moonSignAt(b: BirthRecord, hh: number, mm: number): ZodiacSign | null {
  const [y, m, d] = b.date.split("-").map(Number);
  const t = zonedLocalToUtc(
    { year: y, month: m, day: d, hour: hh, minute: mm },
    b.timeZone,
  );
  if (!t) return null;
  const moon = getSolarSystemPositions(
    { latitude: Number(b.latitude), longitude: Number(b.longitude) },
    t,
  ).find((p) => p.id === "moon")!;
  return zodiacPosition(moon.eclipticLongitude).sign;
}

export function calculateChart(record: BirthRecord | null): ChartResult {
  const missing = missingBirthFields(record);
  const birth = birthDataFromRecord(record);
  if (!record || !birth)
    return {
      ok: false,
      missing: missing.length ? missing : ["a valid birthplace time zone"],
    };
  const chart = getNatalChart(birth);
  const moonSign = chart.planets.find((p) => p.body === "moon")!.zodiac.sign;
  let moon: MoonCertainty = { certain: true, sign: moonSign };
  if (!record.timeKnown) {
    const early = moonSignAt(record, 0, 0);
    const late = moonSignAt(record, 23, 59);
    if (early && late && early !== late)
      moon = { certain: false, signs: [early, late] };
  }
  let aboveHorizon: Record<SolarSystemBodyId, boolean> | null = null;
  if (record.timeKnown) {
    aboveHorizon = Object.fromEntries(
      getSolarSystemPositions(birth.location, birth.instant).map((p) => [
        p.id,
        p.horizontal.altitude > 0,
      ]),
    ) as Record<SolarSystemBodyId, boolean>;
  }
  return { ok: true, birth, chart, moon, aboveHorizon };
}

/** Phase of the Moon from the Sun–Moon elongation (0 = new, 180 = full). */
export function moonPhase(chart: NatalChart): { angle: number; name: string } {
  const sun = chart.planets.find((p) => p.body === "sun")!.longitude;
  const moon = chart.planets.find((p) => p.body === "moon")!.longitude;
  const angle = (((moon - sun) % 360) + 360) % 360;
  const names = [
    "New Moon",
    "Waxing crescent",
    "First quarter",
    "Waxing gibbous",
    "Full Moon",
    "Waning gibbous",
    "Last quarter",
    "Waning crescent",
  ];
  return { angle, name: names[Math.floor(((angle + 22.5) % 360) / 45)] };
}
