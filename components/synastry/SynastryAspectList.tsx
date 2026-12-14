"use client";

import { useState } from "react";
import { BODY_INFO } from "@/lib/astronomy/solarSystem";
import { isGenerational, type SynastryAspect } from "@/lib/astrology/synastry";
import { possessive, synastryAspectSentence } from "@/lib/astrology/synastryInterpretations";

/** Every cross-aspect, tightest orb first. Tap a row for its sentence. */
export function SynastryAspectList({ aspects, labelA, labelB }: { aspects: SynastryAspect[]; labelA: string; labelB: string }) {
  const [open, setOpen] = useState<string | null>(null);
  if (aspects.length === 0) return <p className="detail-note">No aspects within orb.</p>;
  return (
    <ul className="member-list">
      {aspects.map((x) => {
        const key = `${x.a}-${x.name}-${x.b}`;
        return (
          <li key={key}>
            <button type="button" className={`member-row${open === key ? " open" : ""}`} onClick={() => setOpen((o) => (o === key ? null : key))}>
              <span>
                {BODY_INFO[x.a].symbol} {x.symbol} {BODY_INFO[x.b].symbol}{" "}
                <small>
                  {possessive(labelA, true)} {BODY_INFO[x.a].name} {x.name} {possessive(labelB)} {BODY_INFO[x.b].name}
                  {isGenerational(x) ? " · generational" : ""}
                </small>
              </span>
              <span className="member-where">
                {x.orb.toFixed(1)}° · {x.applying ? "applying" : "separating"}
              </span>
            </button>
            {open === key ? (
              <div className="explain">
                <p>{synastryAspectSentence(x, labelA, labelB)}</p>
              </div>
            ) : null}
          </li>
        );
      })}
    </ul>
  );
}
