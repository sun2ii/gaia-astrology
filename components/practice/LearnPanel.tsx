"use client";

import { useMemo } from "react";
import type { NatalChart } from "@/lib/astrology/natal";
import {
  LAYER_LABEL,
  composeLearnPanel,
  type Layer,
} from "@/lib/practice/learn";
import type { PointId } from "@/lib/practice/teaching";

export function LayerTag({ layer }: { layer: Layer }) {
  return <span className={`layer-tag ${layer}`}>{LAYER_LABEL[layer]}</span>;
}

export function LayerLegend() {
  return (
    <div className="lp-legend" aria-label="What each label means">
      <LayerTag layer="astronomy" />
      <LayerTag layer="tradition" />
      <LayerTag layer="interpretation" />
      <LayerTag layer="practice" />
    </div>
  );
}

/** Learn Mode for one placement: derivation from first principles, layer by layer. */
export function LearnPanel({
  chart,
  point,
}: {
  chart: NatalChart;
  point: PointId;
}) {
  const panel = useMemo(() => composeLearnPanel(chart, point), [chart, point]);
  if (!panel)
    return (
      <div className="lp pr-note">
        This point needs an exact birth time; it is not calculated, so there is
        nothing to learn from yet.
      </div>
    );
  return (
    <div className="lp">
      {panel.sections.map((s) => (
        <section key={s.key} className="lp-section">
          <h4>
            {s.heading} <LayerTag layer={s.layer} />
          </h4>
          {s.paragraphs?.map((p, i) => (
            <p key={i}>{p}</p>
          ))}
          {s.items ? (
            <ul>
              {s.items.map((it, i) => (
                <li key={i}>{it}</li>
              ))}
            </ul>
          ) : null}
        </section>
      ))}
    </div>
  );
}
