"use client";

import { useState } from "react";
import { BODY_INFO } from "@/lib/astronomy/solarSystem";
import type { GuideAnswer } from "@/lib/practice/sessionGuide";

/**
 * The answers, every one the same card: a plain question, a plain answer, and one plain "why"
 * that names where in the chart it comes from. The coloured symbols match the chart at a glance.
 */
export function AnswerCards({ answers }: { answers: GuideAnswer[] }) {
  return (
    <ol className="ac">
      {answers.map((a, i) => (
        <li key={a.q} className="ac-card">
          <p className="ac-q">
            <span>{String(i + 1).padStart(2, "0")}</span>
            {a.q}
          </p>
          <p className="ac-a">{a.a}</p>
          <p className="ac-why">
            {a.bodies.length ? (
              <span className="ac-glyphs">
                {a.bodies.map((b) => (
                  <a
                    key={b}
                    href={`#gp-${b}`}
                    title={`See ${BODY_INFO[b].name} in the chart at a glance`}
                    style={{
                      color: `var(--p-${b})`,
                      borderColor: `var(--p-${b})`,
                    }}
                  >
                    {BODY_INFO[b].symbol}
                  </a>
                ))}
              </span>
            ) : null}
            <span>
              <em>Why:</em> {a.why}
            </span>
          </p>
        </li>
      ))}
    </ol>
  );
}

/**
 * Everything that is not one of the answers lives behind tabs instead of below them.
 * Every pane is in the page, so printing shows all of them in order.
 */
export function MoreTabs({
  tabs,
}: {
  tabs: { id: string; label: string; content: React.ReactNode }[];
}) {
  const [on, setOn] = useState(tabs[0]?.id);
  return (
    <div className="mt">
      <nav className="kt-tabs mt-tabs no-print" role="tablist">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={on === t.id}
            className={on === t.id ? "on" : ""}
            onClick={() => setOn(t.id)}
          >
            {t.label}
          </button>
        ))}
      </nav>
      {tabs.map((t) => (
        <section
          key={t.id}
          className={`mt-pane${on === t.id ? " on" : ""}`}
          role="tabpanel"
        >
          <h3 className="mt-print-title">{t.label}</h3>
          {t.content}
        </section>
      ))}
    </div>
  );
}
