/**
 * THE BIRTH MOMENT — turning what a visitor tells us into an instant we can calculate honestly.
 *
 *   date (YYYY-MM-DD) + place (city with an IANA zone) + time answer
 *     exact        → one instant
 *     approximate  → a best guess and a window (± minutes): planets from the guess, rising checked across the window
 *     unknown      → noon is used for the slow planets only; rising and houses are not shown
 *
 * Historical time zones come from the IANA database through Intl (Manila in 1944, London in 1971…),
 * so the offset is the one that applied on that day, not today's.
 */
import type { City } from "@/lib/astrocartography/cities";
import { timeZoneOffsetMinutes, zonedLocalToUtc } from "@/lib/time";

export type TimeAnswer =
  | { kind: "exact"; time: string }
  | { kind: "approximate"; time: string; plusMinus: number }
  | { kind: "unknown" };

export const EARLIEST_YEAR = 1900;

/** "" when fine; otherwise a short reason, in plain words. */
export function checkBirthDate(value: string, today = new Date()): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!m) return "Please enter the full date, with a four-digit year.";
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const probe = new Date(Date.UTC(y, mo - 1, d));
  if (
    probe.getUTCFullYear() !== y ||
    probe.getUTCMonth() !== mo - 1 ||
    probe.getUTCDate() !== d
  )
    return "That date doesn't exist. Check the day and month.";
  if (y < EARLIEST_YEAR)
    return `Gaia's time-zone history starts at ${EARLIEST_YEAR}. Please check the year.`;
  const todayKey = today.toISOString().slice(0, 10);
  if (value > todayKey) return "That date is in the future.";
  return "";
}

export function checkTime(value: string): string {
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(value)
    ? ""
    : "Please enter a time, like 09:30.";
}

/**
 * Daylight saving can make a clock time skip (spring forward) or happen twice (fall back).
 * Returns a plain note for the visitor, or null when the time is ordinary.
 */
export function clockNote(
  date: string,
  time: string,
  zone: string,
): { kind: "skipped" | "twice"; note: string } | null {
  const [y, mo, d] = date.split("-").map(Number);
  const [h, mi] = time.split(":").map(Number);
  const utc = zonedLocalToUtc(
    { year: y, month: mo, day: d, hour: h, minute: mi },
    zone,
  );
  if (!utc) return null;
  const wall = Date.UTC(y, mo - 1, d, h, mi);
  const back = +utc + timeZoneOffsetMinutes(+utc, zone) * 60_000;
  if (back !== wall)
    return {
      kind: "skipped",
      note: "The clocks skipped this hour that day (daylight saving began). We've used the moment just after the change.",
    };
  for (const shift of [-60, 60]) {
    const other = +utc + shift * 60_000;
    if (other + timeZoneOffsetMinutes(other, zone) * 60_000 === wall)
      return {
        kind: "twice",
        note: "This clock time happened twice that night, because the clocks went back. We've used the first one. If you know it was the second, mention it when you book.",
      };
  }
  return null;
}

export type BirthMoment = {
  name: string;
  date: string;
  city: City;
  time: TimeAnswer;
};

/** The instant used for the planets: the exact time, the best guess, or local noon. */
export function instantOf(m: BirthMoment): Date | null {
  if (!m.city.tz) return null;
  const [y, mo, d] = m.date.split("-").map(Number);
  const [h, mi] = (m.time.kind === "unknown" ? "12:00" : m.time.time)
    .split(":")
    .map(Number);
  return zonedLocalToUtc(
    { year: y, month: mo, day: d, hour: h, minute: mi },
    m.city.tz,
  );
}

/** "March 14, 1991" in the visitor's words, never shifted by their own time zone. */
export function dateLabel(date: string): string {
  const [y, mo, d] = date.split("-").map(Number);
  return new Date(Date.UTC(y, mo - 1, d)).toLocaleDateString("en-US", {
    timeZone: "UTC",
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

export function timeLabel(t: TimeAnswer): string | null {
  if (t.kind === "unknown") return null;
  const [h, mi] = t.time.split(":").map(Number);
  const clock = `${((h + 11) % 12) + 1}:${String(mi).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
  if (t.kind === "exact") return clock;
  const span =
    t.plusMinus >= 180
      ? "a few hours either way"
      : t.plusMinus >= 60
        ? "within an hour"
        : "within half an hour";
  return `About ${clock} (${span})`;
}
