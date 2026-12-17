"use client";

import { useState } from "react";
import { BODY_INFO, type SolarSystemBodyId } from "@/lib/astronomy/solarSystem";
import type { GuideAnswer } from "@/lib/practice/sessionGuide";

/**
 * The answers, every one the same card: a plain question, a plain answer, and one plain "why"
 * that names where in the chart it comes from. The coloured symbols match the chart at a glance.
 */
export function AnswerCards({
  answers,
  onPickBody,
}: {
  answers: GuideAnswer[];
  /** When given, a planet symbol opens that planet instead of scrolling to it. */
  onPickBody?: (b: SolarSystemBodyId) => void;
}) {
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
                {[...new Set(a.bodies)].map((b) => (
                  <a
                    key={b}
                    href={`#gp-${b}`}
                    onClick={
                      onPickBody
                        ? (e) => {
                            e.preventDefault();
                            onPickBody(b);
                          }
                        : undefined
                    }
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
  active,
  onChange,
}: {
  tabs: { id: string; label: string; content: React.ReactNode }[];
  /** Optional: control the open tab from outside (e.g. a click on the wheel opens Planets). */
  active?: string;
  onChange?: (id: string) => void;
}) {
  const [own, setOwn] = useState(tabs[0]?.id);
  const on = active ?? own;
  const setOn = (id: string) => (onChange ? onChange(id) : setOwn(id));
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
