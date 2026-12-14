"use client";

import { useMemo, useState } from "react";
import { AstrocartographyCitySearch } from "@/components/AstrocartographyCitySearch";
import { AstrocartographyLegend } from "@/components/AstrocartographyLegend";
import { AstrocartographyMap, lineKey } from "@/components/AstrocartographyMap";
import { SOLAR_SYSTEM_BODIES, type SolarSystemBodyId } from "@/lib/astronomy/solarSystem";
import { astrocartographyLines } from "@/lib/astrocartography/calculate";
import type { City } from "@/lib/astrocartography/cities";
import { ACG_DISCLAIMER, ACG_INTRO, ANGLE_LINE_MEANING, lineSentence, lineTitle } from "@/lib/astrocartography/interpret";
import { BODY_COLORS } from "@/lib/astrocartography/map";
import { ANGLE_TYPES, type AngleType, type AstrocartographyLine } from "@/lib/astrocartography/types";
import { birthDataFromForm } from "@/lib/profiles/form";
import type { BirthProfile } from "@/lib/profiles/types";

type Props = {
  profiles: BirthProfile[];
  activeId: string | null;
  onOpenBirth: () => void;
  onClose: () => void;
};

type Computed = { ok: true; lines: AstrocartographyLine[]; birth: [number, number]; label: string } | { ok: false; reason: "none" | "invalid" | "no-time" | "failed" };

function compute(p: BirthProfile | undefined): Computed {
  if (!p) return { ok: false, reason: "none" };
  const birth = birthDataFromForm(p.form);
  if (!birth) return { ok: false, reason: "invalid" };
  if (!birth.timeKnown) return { ok: false, reason: "no-time" };
  try {
    return {
      ok: true,
      lines: astrocartographyLines(birth.instant),
      birth: [birth.location.longitude, birth.location.latitude],
      label: p.form.placeLabel || "Birth place",
    };
  } catch {
    return { ok: false, reason: "failed" };
  }
}

/**
 *   profile ──► birth instant ──► 40 lines (10 bodies × 4 angles)
 *                                   │ filter (legend)
 *                                   ▼
 *                                  map ──tap──► line reading
 *                                   ▲
 *                     city search ──┘ (nearby lines)
 */
export function AstrocartographyPanel({ profiles, activeId, onOpenBirth, onClose }: Props) {
  const [whoId, setWhoId] = useState<string | null>(activeId ?? profiles[0]?.id ?? null);
  const who = profiles.find((p) => p.id === whoId) ?? profiles[0];
  const result = useMemo(() => compute(who), [who]);

  const [bodies, setBodies] = useState<Set<SolarSystemBodyId>>(() => new Set(SOLAR_SYSTEM_BODIES));
  const [angles, setAngles] = useState<Set<AngleType>>(() => new Set(ANGLE_TYPES));
  const [selected, setSelected] = useState<string | null>(null);
  const [city, setCity] = useState<City | null>(null);

  const toggle = <T,>(set: Set<T>, v: T) => {
    const next = new Set(set);
    if (next.has(v)) next.delete(v);
    else next.add(v);
    return next;
  };

  const visible = result.ok ? result.lines.filter((l) => bodies.has(l.body) && angles.has(l.angle)) : [];
  const selectedLine = visible.find((l) => lineKey(l) === selected) ?? null;

  return (
    <div className="drawer-panel birth acg">
      <div className="detail-header">
        <h2>ASTROCARTOGRAPHY{who && who.label !== "Me" ? ` · ${who.label.toUpperCase()}` : ""}</h2>
        <button type="button" onClick={onClose} aria-label="Close">
          ×
        </button>
      </div>
      <p className="detail-note">{ACG_INTRO}</p>

      {profiles.length > 1 ? (
        <div className="profile-chips" role="radiogroup" aria-label="Whose map">
          {profiles.map((p) => (
            <button
              key={p.id}
              type="button"
              role="radio"
              aria-checked={p.id === who?.id}
              className={`toggle${p.id === who?.id ? " active" : ""}`}
              onClick={() => {
                setWhoId(p.id);
                setSelected(null);
              }}
            >
              {p.label}
            </button>
          ))}
        </div>
      ) : null}

      {!result.ok ? (
        <div className="headline">
          <span className="big-label">Can&rsquo;t draw the map yet</span>
          <p>
            {result.reason === "none"
              ? "Add your birth date, time and place first."
              : result.reason === "invalid"
                ? "The saved birth data is incomplete or invalid."
                : result.reason === "no-time"
                  ? "Astrocartography needs an exact birth time. The Earth turns 15° an hour, so without the time every line could be anywhere around the globe."
                  : "Something went wrong calculating the lines for this birth data."}
          </p>
          {result.reason !== "failed" ? (
            <p>
              <button type="button" className="toggle primary" onClick={onOpenBirth}>
                {result.reason === "none" ? "Enter birth data" : "Edit birth data"} →
              </button>
            </p>
          ) : null}
        </div>
      ) : (
        <>
          <AstrocartographyMap
            lines={visible}
            selected={selectedLine ? selected : null}
            onSelect={setSelected}
            markers={[
              { at: result.birth, label: result.label, kind: "birth" },
              ...(city ? [{ at: [city.lon, city.lat] as [number, number], label: city.name, kind: "city" as const }] : []),
            ]}
          />

          {selectedLine ? (
            <div className="acg-sheet" role="region" aria-live="polite">
              <div className="acg-sheet-head">
                <strong style={{ color: BODY_COLORS[selectedLine.body] }}>{lineTitle(selectedLine.body, selectedLine.angle)}</strong>
                <button type="button" className="link-button" onClick={() => setSelected(null)} aria-label="Close line details">
                  ×
                </button>
              </div>
              <p>{lineSentence(selectedLine.body, selectedLine.angle)}</p>
              <p className="muted">{ANGLE_LINE_MEANING[selectedLine.angle].explain}</p>
            </div>
          ) : (
            <p className="muted acg-hint">Tap a line to read it. Solid: on the Midheaven or rising. Dashed: on the IC or setting.</p>
          )}

          <AstrocartographyLegend
            bodies={bodies}
            angles={angles}
            onToggleBody={(b) => setBodies((s) => toggle(s, b))}
            onToggleAngle={(a) => setAngles((s) => toggle(s, a))}
            onAllBodies={(on) => setBodies(new Set(on ? SOLAR_SYSTEM_BODIES : []))}
          />

          <AstrocartographyCitySearch lines={visible} city={city} onCity={setCity} onSelectLine={setSelected} />
        </>
      )}

      <p className="detail-note">{ACG_DISCLAIMER}</p>
    </div>
  );
}
