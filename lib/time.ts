/**
 * Small helpers for the date/time controls and the time bar.
 *
 * The app interprets the date and time fields in the BROWSER'S time zone (for a
 * Californian on a Californian laptop that is Pacific time). When the app is
 * used for observers in other time zones this is the module to extend.
 */

export const MINUTE_MS = 60_000;
export const HOUR_MS = 60 * MINUTE_MS;
export const DAY_MS = 24 * HOUR_MS;

/**
 * One rotation of the Earth relative to the stars: 23h 56m 4.09s. Step the
 * clock by exactly this and every star comes back to the same spot in the sky.
 * A solar day (24h) is ~3m 56s longer, which is why the sky drifts ~1°/day.
 */
export const SIDEREAL_DAY_MS = 86_164_090.5;

/** Step sizes offered by the time bar. */
export const TIME_STEPS: Array<{ label: string; ms: number }> = [
  { label: "10 minutes", ms: 10 * MINUTE_MS },
  { label: "1 hour", ms: HOUR_MS },
  { label: "1 day", ms: DAY_MS },
  { label: "1 sidereal day (23h 56m)", ms: SIDEREAL_DAY_MS },
  { label: "1 week", ms: 7 * DAY_MS },
  { label: "1 month (30 days)", ms: 30 * DAY_MS },
];

/** Playback speeds: how many simulated seconds pass per real second. */
export const PLAY_SPEEDS: Array<{ label: string; factor: number }> = [
  { label: "real time", factor: 1 },
  { label: "1 min / s", factor: 60 },
  { label: "10 min / s", factor: 600 },
  { label: "30 min / s", factor: 1800 },
];

/** "2026-09-03" for an <input type="date">, in local time. */
export function toDateInputValue(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/** "21:30" for an <input type="time">, in local time. */
export function toTimeInputValue(date: Date): string {
  const h = String(date.getHours()).padStart(2, "0");
  const min = String(date.getMinutes()).padStart(2, "0");
  return `${h}:${min}`;
}

/** Combines "2026-09-03" + "21:30" (local time) into a Date. Returns null if either is invalid. */
export function fromDateAndTimeInputs(dateValue: string, timeValue: string): Date | null {
  const [y, m, d] = dateValue.split("-").map(Number);
  const [h, min] = timeValue.split(":").map(Number);
  if ([y, m, d, h, min].some((n) => !Number.isFinite(n))) return null;
  const date = new Date(y, m - 1, d, h, min, 0, 0);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function formatLongDate(date: Date): string {
  return date.toLocaleDateString(undefined, { year: "numeric", month: "long", day: "numeric" });
}

export function formatTime(date: Date): string {
  return date.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
}

export function localTimeZoneName(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone;
  } catch {
    return "local time";
  }
}

/* ---------- Time zones (for birth times) ---------- */

/**
 * A birth time is a LOCAL time at the birth place: "9:30 AM in Sacramento" and
 * "9:30 AM in New York" are different instants. To turn a local wall-clock time
 * in a named zone into a real instant we use the browser's Intl database.
 */
export const COMMON_TIME_ZONES = [
  "America/Los_Angeles",
  "America/Denver",
  "America/Phoenix",
  "America/Chicago",
  "America/New_York",
  "America/Anchorage",
  "Pacific/Honolulu",
  "America/Mexico_City",
  "America/Sao_Paulo",
  "Europe/London",
  "Europe/Paris",
  "Europe/Berlin",
  "Europe/Moscow",
  "Africa/Johannesburg",
  "Asia/Dubai",
  "Asia/Kolkata",
  "Asia/Jakarta",
  "Asia/Manila",
  "Asia/Shanghai",
  "Asia/Tokyo",
  "Australia/Sydney",
  "UTC",
] as const;

/** Approximate coordinates for each common time zone's representative city. */
export const TIME_ZONE_COORDS: Record<string, { latitude: number; longitude: number; label: string }> = {
  "America/Los_Angeles": { latitude: 34.05, longitude: -118.24, label: "Los Angeles, CA" },
  "America/Denver": { latitude: 39.74, longitude: -104.99, label: "Denver, CO" },
  "America/Phoenix": { latitude: 33.45, longitude: -112.07, label: "Phoenix, AZ" },
  "America/Chicago": { latitude: 41.88, longitude: -87.63, label: "Chicago, IL" },
  "America/New_York": { latitude: 40.71, longitude: -74.01, label: "New York, NY" },
  "America/Anchorage": { latitude: 61.22, longitude: -149.90, label: "Anchorage, AK" },
  "Pacific/Honolulu": { latitude: 21.31, longitude: -157.86, label: "Honolulu, HI" },
  "America/Mexico_City": { latitude: 19.43, longitude: -99.13, label: "Mexico City" },
  "America/Sao_Paulo": { latitude: -23.55, longitude: -46.63, label: "São Paulo" },
  "Europe/London": { latitude: 51.51, longitude: -0.13, label: "London" },
  "Europe/Paris": { latitude: 48.86, longitude: 2.35, label: "Paris" },
  "Europe/Berlin": { latitude: 52.52, longitude: 13.41, label: "Berlin" },
  "Europe/Moscow": { latitude: 55.76, longitude: 37.62, label: "Moscow" },
  "Africa/Johannesburg": { latitude: -26.20, longitude: 28.04, label: "Johannesburg" },
  "Asia/Dubai": { latitude: 25.20, longitude: 55.27, label: "Dubai" },
  "Asia/Kolkata": { latitude: 22.57, longitude: 88.36, label: "Kolkata" },
  "Asia/Jakarta": { latitude: -6.21, longitude: 106.85, label: "Jakarta" },
  "Asia/Manila": { latitude: 14.60, longitude: 120.98, label: "Manila" },
  "Asia/Shanghai": { latitude: 31.23, longitude: 121.47, label: "Shanghai" },
  "Asia/Tokyo": { latitude: 35.68, longitude: 139.69, label: "Tokyo" },
  "Australia/Sydney": { latitude: -33.87, longitude: 151.21, label: "Sydney" },
  "UTC": { latitude: 0, longitude: 0, label: "UTC" },
};

/** Offset of `zone` from UTC at `utcMs`, in minutes (east positive). */
export function timeZoneOffsetMinutes(utcMs: number, zone: string): number {
  const fmt = new Intl.DateTimeFormat("en-US", {
    timeZone: zone,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
  const parts = Object.fromEntries(fmt.formatToParts(new Date(utcMs)).map((p) => [p.type, p.value]));
  const asUtc = Date.UTC(
    Number(parts.year),
    Number(parts.month) - 1,
    Number(parts.day),
    Number(parts.hour) % 24,
    Number(parts.minute),
    Number(parts.second),
  );
  return Math.round((asUtc - utcMs) / MINUTE_MS);
}

/**
 * Local wall-clock time in `zone` -> instant. Handles DST by iterating on the
 * offset. Returns null for an invalid zone.
 */
export function zonedLocalToUtc(
  parts: { year: number; month: number; day: number; hour: number; minute: number },
  zone: string,
): Date | null {
  try {
    const guess = Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute, 0);
    let utc = guess - timeZoneOffsetMinutes(guess, zone) * MINUTE_MS;
    utc = guess - timeZoneOffsetMinutes(utc, zone) * MINUTE_MS;
    return new Date(utc);
  } catch {
    return null;
  }
}
