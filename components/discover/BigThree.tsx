"use client";

/**
 * The Big Three, one at a time. Each card keeps three layers apart:
 *   the astronomy (what was calculated), the tradition (what the sign symbolises),
 *   and the visitor's own answer (does it fit?). "Doesn't feel like me" is as welcome as "resonates".
 */
import { useState } from "react";
import {
  POINT_INTRO,
  type BigCard,
  type BigPoint,
} from "@/lib/discover/bigThree";
import { SIGN_GLYPH } from "@/lib/practice/glyphs";

export type Resonance = "yes" | "some" | "no" | "more";

export const RESONANCE: { id: Resonance; label: string }[] = [
  { id: "yes", label: "This resonates with me" },
  { id: "some", label: "Some of this resonates" },
  { id: "no", label: "This doesn't feel like me" },
  { id: "more", label: "I want to explore this further" },
];

const REPLY: Record<Resonance, string> = {
  yes: "Noted. A reading can go further into where this shows up for you.",
  some: "That's common. Which part fits and which doesn't is often the most interesting thing to talk about.",
  no: "That's useful to know. A chart is one lens among many, and you are the authority on your own life. It may also be worth checking your birth time.",
  more: "We can go into this properly in a reading, with the rest of your chart around it.",
};

export function BigThree({
  cards,
  answers,
  onAnswer,
}: {
  cards: BigCard[];
  answers: Partial<Record<BigPoint, Resonance>>;
  onAnswer: (point: BigPoint, r: Resonance) => void;
}) {
  const [shown, setShown] = useState(1);
  return (
    <div className="bt">
      {cards.slice(0, shown).map((c, i) => {
        const intro = POINT_INTRO[c.point];
        const next = cards[i + 1];
        const answer = answers[c.point];
        return (
          <article key={c.point} className={`bt-card bt-${c.certainty}`}>
            <header className="bt-head">
              <span className="bt-glyph" aria-hidden="true">
                {intro.glyph}
              </span>
              <div>
                <p className="pr-eyebrow">{intro.name}</p>
                <h3 className="bt-title">{intro.title}</h3>
              </div>
              {c.signs.length ? (
                <p className="bt-sign">
                  {c.signs.map((s, k) => (
                    <span key={s.sign}>
                      {k ? <i> or </i> : null}
                      <b aria-hidden="true">{SIGN_GLYPH[s.sign]}</b> {s.sign}
                    </span>
                  ))}
                </p>
              ) : (
                <p className="bt-sign bt-none">Needs a birth time</p>
              )}
            </header>

            <p className="bt-layer">
              <span>Astronomy</span>
              {intro.astronomy}
            </p>
            {c.note ? <p className="bt-note">{c.note}</p> : null}

            {c.signs.map((s) => (
              <div className="bt-body" key={s.sign}>
                {c.signs.length > 1 ? (
                  <p className="bt-if">If {s.sign}:</p>
                ) : null}
                <p className="bt-layer">
                  <span>Tradition</span>
                  {s.tradition}
                </p>
                <div className="bt-plain">
                  {s.plain.map((line) => (
                    <p key={line}>{line}</p>
                  ))}
                </div>
                <div className="bt-two">
                  <div>
                    <p className="bt-k">Possible strengths</p>
                    <ul>
                      {s.strengths.map((x) => (
                        <li key={x}>{x}</li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <p className="bt-k">Possible tensions</p>
                    <ul>
                      {s.tensions.map((x) => (
                        <li key={x}>{x}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            ))}

            <p className="bt-question">
              <span>A question for you</span>
              {c.question}
            </p>

            {c.signs.length ? (
              <div
                className="bt-res"
                role="group"
                aria-label="Does this fit you?"
              >
                {RESONANCE.map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    className={answer === r.id ? "on" : ""}
                    aria-pressed={answer === r.id}
                    onClick={() => onAnswer(c.point, r.id)}
                  >
                    {r.label}
                  </button>
                ))}
              </div>
            ) : null}
            {answer ? <p className="bt-reply">{REPLY[answer]}</p> : null}

            {next && i === shown - 1 ? (
              <button
                type="button"
                className="pr-cta bt-next"
                onClick={() => setShown((n) => n + 1)}
              >
                Meet your {POINT_INTRO[next.point].name.replace("The ", "")} →
              </button>
            ) : null}
          </article>
        );
      })}
    </div>
  );
}
