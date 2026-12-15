"use client";

import { useMemo, useState } from "react";
import type { SolarSystemBodyId } from "@/lib/astronomy/solarSystem";
import { getAstrologyState } from "@/lib/astrology/engine";
import { ChartWheel } from "./ChartWheel";
import { PlanetCard } from "./PlanetCard";
import { useNow } from "./useNow";
import { wheelFromState } from "./wheelProps";

const MANILA = { latitude: 14.6, longitude: 120.98 };

/**
 * The landing-page visual: today's real sky on a chart wheel, recalculated
 * every minute by the same engine the readings use. Tap a planet to read it.
 */
export function LiveSkyWheel() {
  const now = useNow();
  const [selected, setSelected] = useState<SolarSystemBodyId | null>(null);
  // Until the first tap, the Sun pulses gently to show the wheel can be touched.
  const [touched, setTouched] = useState(false);

  const state = useMemo(
    () => (now ? getAstrologyState(MANILA, now) : null),
    [now],
  );
  // Hovering previews a planet; tapping pins it so it stays after the pointer leaves.
  const [hovered, setHovered] = useState<SolarSystemBodyId | null>(null);
  const shown = hovered ?? selected;
  const sel =
    shown && state ? state.planets.find((p) => p.body === shown) : null;

  if (!state || !now)
    return (
      <div
        className="pr-hero-visual"
        aria-hidden="true"
        style={{ aspectRatio: "1" }}
      />
    );
  const w = wheelFromState(state);

  return (
    <div className={`pr-hero-visual${touched ? " touched" : ""}`}>
      <ChartWheel
        {...w}
        hideDegrees
        highlight={
          shown
            ? {
                bodies: [shown],
                aspects: state.aspects
                  .filter((a) => a.bodies.includes(shown))
                  .map((a) => a.bodies),
              }
            : undefined
        }
        onSelectBody={(id) => {
          setTouched(true);
          setSelected((s) => (s === id ? null : id));
        }}
        onHoverBody={(id) => {
          if (id) setTouched(true);
          setHovered(id);
        }}
        selected={selected}
        label="The sky right now, calculated live"
      />
      <p className="pr-hero-caption">
        <strong>The sky right now</strong>, calculated live ·{" "}
        {now.toLocaleString(undefined, {
          dateStyle: "medium",
          timeStyle: "short",
        })}
      </p>
      {/* Only there while a planet is hovered or tapped: a card that floats over the wheel. */}
      <div className={`pr-sky-readout${sel ? " on" : ""}`} aria-live="polite">
        {sel ? (
          <div key={sel.body} className="pr-sky-readout-in">
            <PlanetCard
              body={sel.body}
              sign={sel.zodiac.sign}
              retrograde={sel.retrograde}
            />
          </div>
        ) : null}
      </div>
    </div>
  );
}
