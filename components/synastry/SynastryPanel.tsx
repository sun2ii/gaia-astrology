"use client";

import { useMemo, useState } from "react";
import { Term } from "@/components/Term";
import type { Observer } from "@/lib/astronomy/types";
import { getNatalChart, type NatalChart } from "@/lib/astrology/natal";
import { categorizeSynastryThemes, findSynastryAspects, isGenerational } from "@/lib/astrology/synastry";
import { GENERATIONAL_NOTE, SYNASTRY_DISCLAIMER, SYNASTRY_INTRO } from "@/lib/astrology/synastryInterpretations";
import { birthDataFromForm } from "@/lib/profiles/form";
import type { BirthForm, BirthProfile } from "@/lib/profiles/types";
import { ProfileSelector } from "./ProfileSelector";
import { SynastryAspectList } from "./SynastryAspectList";
import { ThemeCard } from "./ThemeCard";

type Props = {
  profiles: BirthProfile[];
  activeId: string | null;
  onAddProfile: (label: string, form: BirthForm) => string;
  currentObserver: Observer;
  onClose: () => void;
};

function chartFor(p: BirthProfile | undefined): NatalChart | null {
  const birth = p ? birthDataFromForm(p.form) : null;
  if (!birth) return null;
  try {
    return getNatalChart(birth);
  } catch {
    return null;
  }
}

/**
 *   select two people ──► compare ──► themes (closed)  ──tap──► reading + aspects
 *                                     └─ all aspects (closed) ──tap──► full list
 */
export function SynastryPanel({ profiles, activeId, onAddProfile, currentObserver, onClose }: Props) {
  const [aId, setAId] = useState<string | null>(() => activeId ?? profiles[0]?.id ?? null);
  const [bId, setBId] = useState<string | null>(() => profiles.find((p) => p.id !== (activeId ?? profiles[0]?.id))?.id ?? null);
  const [stage, setStage] = useState<"select" | "results">(() => (aId && bId ? "results" : "select"));
  const [openTheme, setOpenTheme] = useState<string | null>(null);
  const [showAll, setShowAll] = useState(false);

  const a = profiles.find((p) => p.id === aId);
  const b = profiles.find((p) => p.id === bId);
  const chartA = useMemo(() => chartFor(a), [a]);
  const chartB = useMemo(() => chartFor(b), [b]);
  const aspects = useMemo(() => (chartA && chartB ? findSynastryAspects(chartA.planets, chartB.planets) : []), [chartA, chartB]);
  const themes = useMemo(() => categorizeSynastryThemes(aspects), [aspects]);
  const generational = aspects.filter(isGenerational).length;
  const ready = Boolean(a && b && a.id !== b.id && chartA && chartB);

  const pick = (side: "a" | "b", id: string) => (side === "a" ? setAId(id) : setBId(id));

  return (
    <div className="drawer-panel birth synastry">
      <div className="detail-header">
        <h2>SYNASTRY</h2>
        <button type="button" onClick={onClose} aria-label="Close">
          ×
        </button>
      </div>
      <p className="detail-note">{SYNASTRY_INTRO}</p>

      {stage === "select" || !ready ? (
        <>
          <ProfileSelector profiles={profiles} aId={aId} bId={bId} onPick={pick} onAdd={onAddProfile} currentObserver={currentObserver} />
          <div className="deeper">
            <button type="button" className="toggle primary" disabled={!ready} onClick={() => setStage("results")}>
              Compare →
            </button>
            {!ready ? <span className="muted">Choose two different people with complete birth data.</span> : null}
          </div>
        </>
      ) : (
        <>
          <p className="detail-designation">
            <strong>{a!.label}</strong> × <strong>{b!.label}</strong> · {aspects.length} cross-<Term k="aspect">aspects</Term> ·{" "}
            <button type="button" className="link-button" onClick={() => setStage("select")}>
              change people
            </button>
          </p>
          {!a!.form.timeKnown || !b!.form.timeKnown ? (
            <p className="detail-note">
              One birth time is unknown, so noon was used. The Moon moves about 13° a day, so Moon contacts for that person are
              approximate.
            </p>
          ) : null}

          <h3>Themes</h3>
          <div className="theme-list">
            {themes.map((t) => (
              <ThemeCard
                key={t.theme}
                summary={t}
                labelA={a!.label}
                labelB={b!.label}
                open={openTheme === t.theme}
                onToggle={() => setOpenTheme((o) => (o === t.theme ? null : t.theme))}
              />
            ))}
          </div>
          {generational > 0 ? (
            <p className="detail-note">
              {generational} generational contact{generational === 1 ? "" : "s"} not counted. {GENERATIONAL_NOTE}
            </p>
          ) : null}

          <h3>
            <button type="button" className="link-button" onClick={() => setShowAll((s) => !s)} aria-expanded={showAll}>
              {showAll ? "Hide" : "Show"} all {aspects.length} aspects
            </button>
          </h3>
          {showAll ? <SynastryAspectList aspects={aspects} labelA={a!.label} labelB={b!.label} /> : null}
        </>
      )}

      <p className="detail-note">{SYNASTRY_DISCLAIMER}</p>
    </div>
  );
}
