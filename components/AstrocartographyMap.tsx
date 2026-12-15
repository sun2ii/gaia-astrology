"use client";

import { useMemo } from "react";
import { BODY_INFO, SOLAR_SYSTEM_BODIES } from "@/lib/astronomy/solarSystem";
import {
  BODY_COLORS,
  MAP_VIEWBOX,
  labelAnchor,
  landPath,
  polylinePoints,
} from "@/lib/astrocartography/map";
import type {
  AstrocartographyLine,
  LonLat,
} from "@/lib/astrocartography/types";

export const lineKey = (l: Pick<AstrocartographyLine, "body" | "angle">) =>
  `${l.body}-${l.angle}`;

type Marker = { at: LonLat; label: string; kind: "birth" | "city" | "hit" };

type Props = {
  lines: AstrocartographyLine[];
  selected: string | null;
  onSelect: (key: string | null) => void;
  markers?: Marker[];
  /** Called with a line key while the pointer is on that line, and null when it leaves. */
  onHover?: (key: string | null) => void;
};

const GRATICULE_LON = [-150, -120, -90, -60, -30, 0, 30, 60, 90, 120, 150];
const GRATICULE_LAT = [-60, -30, 0, 30, 60];

/** Equirectangular world map: land, graticule, planetary lines, markers. */
export function AstrocartographyMap({
  lines,
  selected,
  onSelect,
  markers = [],
  onHover,
}: Props) {
  const land = useMemo(() => landPath(), []);
  return (
    <div className="acg-map">
      <svg
        viewBox={MAP_VIEWBOX}
        preserveAspectRatio="xMidYMid meet"
        role="img"
        aria-label="World map with planetary lines"
        onClick={() => onSelect(null)}
      >
        <defs>
          <clipPath id="acg-clip">
            <rect x={-180} y={-90} width={360} height={180} />
          </clipPath>
        </defs>
        <g clipPath="url(#acg-clip)">
          <rect
            className="acg-ocean"
            x={-180}
            y={-90}
            width={360}
            height={180}
          />
          <g className="acg-graticule">
            {GRATICULE_LON.map((lon) => (
              <line key={`lo${lon}`} x1={lon} x2={lon} y1={-90} y2={90} />
            ))}
            {GRATICULE_LAT.map((lat) => (
              <line
                key={`la${lat}`}
                x1={-180}
                x2={180}
                y1={-lat}
                y2={-lat}
                className={lat === 0 ? "equator" : undefined}
              />
            ))}
          </g>
          <path className="acg-land" d={land} />

          {lines.map((l) => {
            const key = lineKey(l);
            const isSel = selected === key;
            const dim = selected !== null && !isSel;
            const dashed = l.angle === "IC" || l.angle === "DSC";
            const anchor = labelAnchor(
              l.segments,
              l.angle,
              SOLAR_SYSTEM_BODIES.indexOf(l.body),
            );
            return (
              <g
                key={key}
                className={`acg-line${isSel ? " selected" : ""}${dim ? " dim" : ""}`}
                style={{ color: BODY_COLORS[l.body] }}
                onClick={(e) => {
                  e.stopPropagation();
                  onSelect(isSel ? null : key);
                }}
                onMouseEnter={() => onHover?.(key)}
                onMouseLeave={() => onHover?.(null)}
                role="button"
                tabIndex={0}
                aria-label={`${BODY_INFO[l.body].name} ${l.angle} line`}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    onSelect(isSel ? null : key);
                  }
                }}
              >
                {l.segments.map((seg, i) => (
                  <g key={i}>
                    <polyline
                      className="acg-hit"
                      points={polylinePoints(seg)}
                    />
                    <polyline
                      className="acg-stroke"
                      points={polylinePoints(seg)}
                      strokeDasharray={dashed ? "3 2" : undefined}
                    />
                  </g>
                ))}
                {anchor ? (
                  <text className="acg-label" x={anchor[0]} y={-anchor[1]}>
                    {BODY_INFO[l.body].symbol}
                    <tspan className="acg-label-angle">{l.angle}</tspan>
                  </text>
                ) : null}
              </g>
            );
          })}

          {markers.map((m) => (
            <g
              key={`${m.kind}-${m.label}`}
              className={`acg-marker ${m.kind}`}
              transform={`translate(${m.at[0]} ${-m.at[1]})`}
            >
              <circle
                r={m.kind === "birth" ? 2.2 : m.kind === "hit" ? 1.6 : 1.8}
              />
              <text x={3} y={1}>
                {m.label}
              </text>
            </g>
          ))}
        </g>
      </svg>
    </div>
  );
}
