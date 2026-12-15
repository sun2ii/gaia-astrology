"use client";

import { EclipticGeoMoon, MoonPhase, SunPosition } from "astronomy-engine";
import { useEffect, useState } from "react";

const SIGNS = [
  "Aries",
  "Taurus",
  "Gemini",
  "Cancer",
  "Leo",
  "Virgo",
  "Libra",
  "Scorpio",
  "Sagittarius",
  "Capricorn",
  "Aquarius",
  "Pisces",
];
const GLYPHS = [
  "♈︎",
  "♉︎",
  "♊︎",
  "♋︎",
  "♌︎",
  "♍︎",
  "♎︎",
  "♏︎",
  "♐︎",
  "♑︎",
  "♒︎",
  "♓︎",
];

function sign(lon: number) {
  const i = Math.floor((((lon % 360) + 360) % 360) / 30);
  return { name: SIGNS[i], glyph: GLYPHS[i] };
}

function phaseName(deg: number) {
  if (deg < 10 || deg >= 350) return "New moon";
  if (deg < 80) return "Waxing crescent";
  if (deg < 100) return "First quarter";
  if (deg < 170) return "Waxing gibbous";
  if (deg < 190) return "Full moon";
  if (deg < 260) return "Waning gibbous";
  if (deg < 280) return "Last quarter";
  return "Waning crescent";
}

/**
 * The instrument strip under the hero: the real sky, read live.
 * A clock that ticks every second, the Sun's sign, the Moon's sign and phase.
 * Empty on the server (static HTML), filled in on the client.
 */
export function SkyTicker() {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    const tick = () => setNow(new Date());
    const first = setTimeout(tick, 0);
    const id = setInterval(tick, 1000);
    return () => {
      clearTimeout(first);
      clearInterval(id);
    };
  }, []);

  if (!now) return <div className="pr-ticker" aria-hidden="true" />;

  const sun = sign(SunPosition(now).elon);
  const moon = sign(EclipticGeoMoon(now).lon);
  const phase = MoonPhase(now);
  const lit = Math.round(((1 - Math.cos((phase * Math.PI) / 180)) / 2) * 100);
  const time = now.toLocaleTimeString(undefined, {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  });
  const date = now.toLocaleDateString(undefined, {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

  return (
    <div
      className="pr-ticker"
      role="status"
      aria-label={`Live sky: Sun in ${sun.name}, Moon in ${moon.name}, ${phaseName(phase).toLowerCase()}`}
    >
      <div className="pr-wrap">
        <span className="pr-ticker-live">
          <i aria-hidden="true" /> Live sky
        </span>
        <span>
          {date} · <b>{time}</b>
        </span>
        <span>
          <em aria-hidden="true">☉</em> Sun in {sun.name}{" "}
          <em aria-hidden="true">{sun.glyph}</em>
        </span>
        <span>
          <em aria-hidden="true">☽</em> Moon in {moon.name}{" "}
          <em aria-hidden="true">{moon.glyph}</em>
        </span>
        <span className="hide-sm">
          {phaseName(phase)} · {lit}% lit
        </span>
      </div>
    </div>
  );
}
