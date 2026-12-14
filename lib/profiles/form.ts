/**
 * BirthForm (strings as typed) → BirthData (a UTC instant + coordinates).
 * Pure: no React, no storage. Lives here so the engine, the panels and the
 * tests share one conversion.
 */
import type { BirthData } from "@/lib/astrology/natal";
import type { Observer } from "@/lib/astronomy/types";
import { localTimeZoneName, zonedLocalToUtc } from "@/lib/time";
import type { BirthForm } from "./types";

export function emptyBirthForm(observer: Observer): BirthForm {
  return {
    date: "",
    time: "12:00",
    timeKnown: true,
    timeZone: localTimeZoneName(),
    latitude: String(observer.latitude),
    longitude: String(observer.longitude),
    placeLabel: "",
  };
}

/** Turns the form into BirthData, or null if incomplete/invalid. */
export function birthDataFromForm(form: BirthForm): BirthData | null {
  const [y, m, d] = form.date.split("-").map(Number);
  const [h, min] = (form.timeKnown ? form.time : "12:00").split(":").map(Number);
  if ([y, m, d, h, min].some((n) => !Number.isFinite(n))) return null;
  const instant = zonedLocalToUtc({ year: y, month: m, day: d, hour: h, minute: min }, form.timeZone);
  const latitude = Number(form.latitude);
  const longitude = Number(form.longitude);
  if (!instant || !Number.isFinite(latitude) || !Number.isFinite(longitude)) return null;
  if (latitude < -90 || latitude > 90 || longitude < -180 || longitude > 180) return null;
  return { instant, location: { latitude, longitude }, timeKnown: form.timeKnown, placeLabel: form.placeLabel || undefined };
}
