"use client";

import type { Chapter } from "@/lib/practice/reading";
import { ChartWheel } from "./ChartWheel";
import { LayerTag } from "./LearnPanel";
import type { wheelFromChart } from "./wheelProps";

type Props = {
  chapter: Chapter;
  wheel: ReturnType<typeof wheelFromChart>;
  /** "stage" fills the presentation screen; "inline" sits in a page (sample reading). */
  variant?: "stage" | "inline";
};

/**
 * One chapter of the guided reading: the chart with this chapter's points
 * lit, and the three layers (measured, tradition, interpretation) and a
 * reflective question. Client-facing: takes no notes, so it cannot show them.
 */
export function ReadingView({ chapter, wheel, variant = "stage" }: Props) {
  return (
    <div
      className={variant === "stage" ? "pres-stage" : "pr-grid-2"}
      style={variant === "inline" ? { alignItems: "center" } : undefined}
    >
      <div className="pres-visual">
        <ChartWheel
          {...wheel}
          highlight={chapter.highlight}
          label={`Chart highlighting ${chapter.title}`}
        />
      </div>
      <div className="pres-text">
        <div className="pres-num">{chapter.number}</div>
        <h2 className="pres-title">{chapter.title}</h2>
        <p className="pres-lede">{chapter.lede}</p>
        {!chapter.available ? (
          <p className="pres-unavailable">{chapter.unavailableReason}</p>
        ) : (
          <>
            {chapter.facts.length ? (
              <div className="pres-block">
                <h3>
                  <LayerTag layer="astronomy" />
                </h3>
                <dl className="pres-facts">
                  {chapter.facts.map((f) => (
                    <FactRow key={f.label} label={f.label} value={f.value} />
                  ))}
                </dl>
              </div>
            ) : null}
            {chapter.explain.length ? (
              <div className="pres-block">
                <h3>
                  <LayerTag layer="tradition" />
                </h3>
                {chapter.explain.map((p, i) => (
                  <p key={i}>{p}</p>
                ))}
              </div>
            ) : null}
            {chapter.interpretation.length ? (
              <div className="pres-block">
                <h3>
                  <LayerTag layer="interpretation" />
                </h3>
                {chapter.interpretation.map((p, i) => (
                  <p key={i}>{p}</p>
                ))}
              </div>
            ) : null}
          </>
        )}
        <p className="pres-question">{chapter.question}</p>
      </div>
    </div>
  );
}

function FactRow({ label, value }: { label: string; value: string }) {
  return (
    <>
      <dt>{label}</dt>
      <dd>{value}</dd>
    </>
  );
}

export function ChapterDots({
  chapters,
  index,
  onGo,
  all,
}: {
  chapters: Chapter[];
  index: number;
  onGo: (i: number) => void;
  all?: Chapter[];
}) {
  return (
    <nav className="pres-dots" aria-label="Chapters">
      {chapters.map((c, i) => (
        <button
          key={c.id}
          type="button"
          className={`${i === index ? "on" : ""}${c.available ? "" : " off"}`}
          onClick={() => onGo(i)}
          title={c.title}
          aria-current={i === index ? "step" : undefined}
        >
          {all ? all.indexOf(c) + 1 : i + 1}
        </button>
      ))}
    </nav>
  );
}
