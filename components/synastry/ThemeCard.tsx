"use client";

import type { ThemeSummary } from "@/lib/astrology/synastry";
import { THEME_INFO, themeBalance } from "@/lib/astrology/synastryInterpretations";
import { SynastryAspectList } from "./SynastryAspectList";

/** One theme: closed shows icon + title + count; open shows the reading and its aspects. */
export function ThemeCard({
  summary,
  labelA,
  labelB,
  open,
  onToggle,
}: {
  summary: ThemeSummary;
  labelA: string;
  labelB: string;
  open: boolean;
  onToggle: () => void;
}) {
  const info = THEME_INFO[summary.theme];
  const n = summary.aspects.length;
  return (
    <div className={`theme-card${open ? " open" : ""}${n === 0 ? " empty" : ""}`}>
      <button type="button" className="theme-head" onClick={onToggle} aria-expanded={open}>
        <span className="theme-icon" aria-hidden="true">
          {info.icon}
        </span>
        <span className="theme-title">{info.title}</span>
        <span className="theme-count">{n === 0 ? "none" : `${n} aspect${n === 1 ? "" : "s"}`}</span>
      </button>
      {open ? (
        <div className="theme-body">
          <p className="muted">{info.intro}</p>
          {n === 0 ? <p>{info.empty}</p> : <p>{themeBalance(summary)}</p>}
          {n > 0 ? <SynastryAspectList aspects={summary.aspects} labelA={labelA} labelB={labelB} /> : null}
        </div>
      ) : null}
    </div>
  );
}
