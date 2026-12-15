"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { getAstrologyState } from "@/lib/astrology/engine";
import { calculateChart } from "@/lib/practice/chart";
import { aiPrompt, buildGuide, guideAsText } from "@/lib/practice/sessionGuide";
import type { Client, VaultData } from "@/lib/practice/types";
import { AnswerCards, MoreTabs } from "./AnswerCards";
import { ChartGlance, HouseList } from "./ChartGlance";
import { ChineseCard, PlacesCard } from "./GuideExtras";
import { clientHref } from "./StudioDashboard";

async function copy(text: string) {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const area = document.createElement("textarea");
    area.value = text;
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();
    document.execCommand("copy");
    area.remove();
  }
}

type Ok = Extract<ReturnType<typeof calculateChart>, { ok: true }>;

/**
 * The guide itself: who this person is, where their life is weighted, what they wrestle with,
 * what this season is touching, and what to ask. Shown on the client's page and on its own
 * printable page. For the practitioner only; never sent to the client.
 */
export function SessionGuideBody({
  client,
  result,
  standalone = false,
}: {
  client: Client;
  result: Ok;
  standalone?: boolean;
}) {
  const [now] = useState(() => new Date());
  const [copied, setCopied] = useState<"guide" | "prompt" | null>(null);
  const today = useMemo(
    () => getAstrologyState(result.birth.location, now),
    [result, now],
  );
  const guide = useMemo(
    () =>
      buildGuide({
        chart: result.chart,
        today,
        name: client.name,
        moonCertain: result.moon.certain,
        moonSigns: result.moon.certain
          ? undefined
          : (result.moon.signs as [string, string]),
        verified: client.birth?.verified,
      }),
    [result, today, client.name, client.birth?.verified],
  );
  const flash = (which: "guide" | "prompt") => {
    setCopied(which);
    window.setTimeout(() => setCopied(null), 2500);
  };

  return (
    <article className={`sg sg-first${standalone ? "" : " inline"}`}>
      <header className="sg-head">
        <div>
          <p className="pr-eyebrow">Session guide · for you only</p>
          {standalone ? <h1>{client.name}</h1> : null}
          <p className="sg-line">{guide.oneLine}</p>
          {client.intake?.primaryQuestion?.trim() ? (
            <p className="sg-ask">
              <span>What&rsquo;s on their mind</span>&ldquo;
              {client.intake.primaryQuestion.trim()}&rdquo;
            </p>
          ) : null}
          {guide.caveats.map((c) => (
            <p key={c} className="pr-alert">
              {c}
            </p>
          ))}
        </div>
        <div className="sg-actions no-print">
          <button
            type="button"
            className="pr-btn small"
            onClick={() =>
              copy(guideAsText(guide, client.name)).then(() => flash("guide"))
            }
          >
            {copied === "guide" ? "Copied ✓" : "Copy guide"}
          </button>
          <button
            type="button"
            className="pr-btn small"
            title="Copies a ready-made prompt with this chart, to paste into an AI chat. First name only; no birth date, time or place."
            onClick={() =>
              copy(aiPrompt(guide, result.chart, client.name, today)).then(() =>
                flash("prompt"),
              )
            }
          >
            {copied === "prompt" ? "Copied ✓" : "Copy as AI prompt"}
          </button>
          {standalone ? (
            <button
              type="button"
              className="pr-btn small"
              onClick={() => window.print()}
            >
              Print
            </button>
          ) : (
            <Link
              className="pr-btn small"
              href={`/studio/guide?id=${client.id}`}
            >
              Print view
            </Link>
          )}
        </div>
      </header>

      <section>
        <h2>
          <span>1</span> At a glance
        </h2>
        <ChartGlance
          chart={result.chart}
          voice="they"
          moonSigns={
            result.moon.certain ? null : (result.moon.signs as [string, string])
          }
        />
      </section>

      <section>
        <h2>
          <span>2</span> More
        </h2>
        <MoreTabs
          tabs={[
            {
              id: "answers",
              label: `${guide.answers.length} answers`,
              content: <AnswerCards answers={guide.answers} />,
            },
            {
              id: "ask",
              label: "Questions to ask",
              content: (
                <ol className="sg-questions">
                  {guide.questions.map((q) => (
                    <li key={q.q}>
                      <strong>{q.q}</strong>
                      <p>
                        <em>Listen for:</em> {q.listen}
                      </p>
                    </li>
                  ))}
                </ol>
              ),
            },
            ...(guide.houses.length
              ? [
                  {
                    id: "houses",
                    label: "Life areas (houses)",
                    content: <HouseList houses={guide.houses} />,
                  },
                ]
              : []),
            {
              id: "chinese",
              label: "Chinese zodiac",
              content: <ChineseCard c={guide.chinese} />,
            },
            ...(guide.places
              ? [
                  {
                    id: "places",
                    label: "Places on Earth",
                    content: (
                      <PlacesCard
                        places={guide.places}
                        birth={{
                          lat: result.birth.location.latitude,
                          lon: result.birth.location.longitude,
                          label: client.birth?.placeLabel ?? "",
                        }}
                      />
                    ),
                  },
                ]
              : []),
          ]}
        />
      </section>

      <p className="pr-note">
        Composed from the calculated chart with traditional keyword language. A
        starting point for the conversation, not a verdict or a prediction.
      </p>
    </article>
  );
}

/** The guide on its own page, for printing. */
export function SessionGuide({ data, id }: { data: VaultData; id: string }) {
  const client = data.clients.find((c) => c.id === id);
  const result = useMemo(
    () => calculateChart(client?.birth ?? null),
    [client?.birth],
  );

  if (!client) return <p className="pr-note">No such client.</p>;
  if (!result.ok)
    return (
      <div className="rep">
        <p className="pr-alert">
          The session guide needs complete birth data. Missing:{" "}
          {result.missing.join(", ")}.
        </p>
        <Link href={clientHref(client.id)} className="pr-btn small">
          Back
        </Link>
      </div>
    );

  return (
    <div className="pr">
      <div className="rep-toolbar no-print">
        <div className="st-inline">
          <Link href={clientHref(client.id)} className="pr-btn small">
            ← {client.name}
          </Link>
          <span className="st-badge">
            For you only · not sent to the client
          </span>
        </div>
      </div>
      <SessionGuideBody client={client} result={result} standalone />
    </div>
  );
}
