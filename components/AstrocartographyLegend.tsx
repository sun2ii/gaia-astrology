"use client";

import { useState } from "react";
import { BODY_INFO, SOLAR_SYSTEM_BODIES, type SolarSystemBodyId } from "@/lib/astronomy/solarSystem";
import { ANGLE_LINE_MEANING } from "@/lib/astrocartography/interpret";
import { BODY_COLORS } from "@/lib/astrocartography/map";
import { ANGLE_TYPES, type AngleType } from "@/lib/astrocartography/types";

type Props = {
  bodies: Set<SolarSystemBodyId>;
  angles: Set<AngleType>;
  onToggleBody: (b: SolarSystemBodyId) => void;
  onToggleAngle: (a: AngleType) => void;
  onAllBodies: (on: boolean) => void;
};

/** Colour key + visibility switches. Collapsible so the map stays in view on phones. */
export function AstrocartographyLegend({ bodies, angles, onToggleBody, onToggleAngle, onAllBodies }: Props) {
  // Open on wide screens; collapsed on phones so the map and line details stay in view. Read once, then the user decides.
  const [startOpen] = useState(() => typeof window === "undefined" || window.matchMedia("(min-width: 769px)").matches);
  return (
    <details className="acg-legend" open={startOpen}>
      <summary>Legend and filters</summary>
      <div className="acg-legend-grid" role="group" aria-label="Planets">
        {SOLAR_SYSTEM_BODIES.map((b) => (
          <button
            key={b}
            type="button"
            role="switch"
            aria-checked={bodies.has(b)}
            className={`acg-chip${bodies.has(b) ? " on" : ""}`}
            onClick={() => onToggleBody(b)}
            style={{ ["--chip" as string]: BODY_COLORS[b] }}
          >
            <span className="acg-swatch" aria-hidden="true" />
            {BODY_INFO[b].symbol} {BODY_INFO[b].name}
          </button>
        ))}
      </div>
      <div className="acg-legend-row">
        <button type="button" className="link-button" onClick={() => onAllBodies(true)}>
          all
        </button>{" "}
        ·{" "}
        <button type="button" className="link-button" onClick={() => onAllBodies(false)}>
          none
        </button>
      </div>
      <div className="acg-legend-grid angles" role="group" aria-label="Angles">
        {ANGLE_TYPES.map((a) => (
          <button key={a} type="button" role="switch" aria-checked={angles.has(a)} className={`acg-chip${angles.has(a) ? " on" : ""}`} onClick={() => onToggleAngle(a)}>
            <svg width="22" height="6" aria-hidden="true">
              <line x1="0" y1="3" x2="22" y2="3" stroke="currentColor" strokeWidth="2" strokeDasharray={a === "IC" || a === "DSC" ? "4 3" : undefined} />
            </svg>
            {ANGLE_LINE_MEANING[a].name}
          </button>
        ))}
      </div>
    </details>
  );
}
