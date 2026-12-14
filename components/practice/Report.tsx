"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { BODY_INFO } from "@/lib/astronomy/solarSystem";
import { HOUSE_MEANING } from "@/lib/astrology/interpretations";
import { SIGN_GLYPH } from "@/lib/practice/glyphs";
import { formatZodiacPosition } from "@/lib/astrology/zodiac";
import { PRACTICE_DISCLAIMER } from "@/lib/practice/config";
import { calculateChart } from "@/lib/practice/chart";
import { buildReading } from "@/lib/practice/reading";
import { HOUSE_SHORT } from "@/lib/practice/sampleStory";
import { reportApproved, reportFingerprint, updateClient } from "@/lib/practice/studio";
import type { VaultData } from "@/lib/practice/types";
import { ChartWheel } from "./ChartWheel";
import { clientHref } from "./StudioDashboard";
import { mutate } from "./vaultStore";
import { wheelFromChart } from "./wheelProps";

/**
 * The printable report. Client-facing content only: chapter summaries the
 * practitioner wrote (or the composed interpretation), never private notes.
 * Shows DRAFT until approved; approval lapses if the content changes.
 */
export function Report({ data, id }: { data: VaultData; id: string }) {
  const client = data.clients.find((c) => c.id === id);
  const result = useMemo(() => calculateChart(client?.birth ?? null), [client?.birth]);
  const [generatedAt] = useState(() => new Date());
  const [copied, setCopied] = useState(false);
  const chapters = useMemo(() => (result.ok && client ? buildReading({ result, name: client.name, now: generatedAt }) : []), [result, client, generatedAt]);

  if (!client) return <p className="pr-note">No such client.</p>;
  if (!result.ok)
    return (
      <div className="rep">
        <p className="pr-alert">The report needs complete birth data. Missing: {result.missing.join(", ")}.</p>
        <Link href={clientHref(client.id)} className="pr-btn small">
          Back
        </Link>
      </div>
    );

  const approved = reportApproved(client);
  const lapsed = Boolean(client.reportApproval) && !approved;
  const { chart, moon } = result;
  const w = wheelFromChart(chart);
  const b = client.birth!;
  const sun = chart.planets.find((p) => p.body === "sun")!;
  const moonP = chart.planets.find((p) => p.body === "moon")!;
  const bigThree = chapters.find((c) => c.id === "big-three")!;
  const themeIds = ["balance", "relationships", "career", "transits"] as const;
  const missingSummaries = chapters.filter((c) => c.available && !client.chapterSummaries[c.id]?.trim()).length;

  /**
   * The whole report as plain text, for pasting into a chat or a document: the birth data, every
   * placement, house and aspect, then each chapter. Client-facing content only, never private notes.
   */
  const asText = () => {
    const deg = (lon: number) => `${Math.floor(((lon % 30) + 30) % 30)}°`;
    const lines: string[] = [
      `BIRTH CHART READING: ${client.name}`,
      `Born ${b.date}${b.timeKnown ? ` at ${b.time}` : " (birth time unknown)"}, ${b.placeLabel} (${b.timeZone})`,
      `${sun.zodiac.sign} Sun, ${moon.certain ? `${moonP.zodiac.sign} Moon` : `${moon.signs[0]} or ${moon.signs[1]} Moon (uncertain)`}${chart.angles ? `, ${chart.angles.ascendant.sign} rising` : ""}`,
      `Tropical zodiac${chart.houses ? ", whole-sign houses" : ", no houses (birth time unknown)"}. Generated ${generatedAt.toISOString().slice(0, 10)}.`,
      "",
      "PLANETS",
      ...chart.planets.map((p) => `- ${BODY_INFO[p.body].name}: ${p.zodiac.sign} ${deg(p.longitude)}${p.retrograde ? " retrograde" : ""}${p.house ? `, house ${p.house.number} (${HOUSE_SHORT[p.house.number]})` : ""}`),
      ...(chart.angles ? [`- Rising (Ascendant): ${chart.angles.ascendant.sign} ${deg(chart.angles.ascendant.longitude)}`, `- Midheaven: ${chart.angles.midheaven.sign} ${deg(chart.angles.midheaven.longitude)}`] : []),
    ];
    if (chart.houses) {
      lines.push("", "HOUSES");
      for (const h of chart.houses) {
        const here = chart.planets.filter((p) => p.house?.number === h.number).map((p) => BODY_INFO[p.body].name);
        lines.push(`- House ${h.number} (${HOUSE_SHORT[h.number]}): ${h.sign}${here.length ? `, holds ${here.join(", ")}` : ", empty"}`);
      }
    }
    lines.push("", "ASPECTS (tightest first)");
    for (const a of [...chart.aspects].sort((x, y) => x.orb - y.orb)) lines.push(`- ${BODY_INFO[a.bodies[0]].name} ${a.name} ${BODY_INFO[a.bodies[1]].name}, ${a.orb.toFixed(1)}° from exact`);
    for (const c of chapters.filter((ch) => ch.available)) {
      const summary = client.chapterSummaries[c.id]?.trim();
      lines.push("", c.title.toUpperCase(), c.lede, ...c.facts.map((f) => `- ${f.label}: ${f.value}`), ...(summary ? [summary] : c.interpretation));
      if (c.question) lines.push(`Question: ${c.question}`);
    }
    if (client.reportSummary?.trim()) lines.push("", "PRACTITIONER SUMMARY", client.reportSummary.trim());
    lines.push("", PRACTICE_DISCLAIMER);
    return lines.join("\n");
  };
  const copyText = async () => {
    const text = asText();
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // Older browsers, or a page that is not allowed to use the clipboard directly.
      const area = document.createElement("textarea");
      area.value = text;
      area.style.position = "fixed";
      area.style.opacity = "0";
      document.body.appendChild(area);
      area.select();
      document.execCommand("copy");
      area.remove();
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2500);
  };

  return (
    <div className="pr">
      <div className="rep-toolbar no-print">
        <div className="st-inline">
          <Link href={clientHref(client.id)} className="pr-btn small">
            ← {client.name}
          </Link>
          {approved ? (
            <span className="st-badge completed">Approved {new Date(client.reportApproval!.at).toLocaleDateString()}</span>
          ) : (
            <span className="st-badge warn">{lapsed ? "Changed since approval: review again" : "Draft: not yet reviewed"}</span>
          )}
          {missingSummaries ? <span className="pr-note">{missingSummaries} chapters use the composed text (no summary written)</span> : null}
        </div>
        <div className="st-inline">
          <label className="pr-check" title="Explicit permission from the client to share this report beyond them, e.g. as an anonymised sample">
            <input type="checkbox" checked={client.shareConsent} onChange={(e) => mutate((v) => updateClient(v, client.id, (c) => ({ ...c, shareConsent: e.target.checked })))} />
            <span>Client consented to sharing</span>
          </label>
          {approved ? (
            <button type="button" className="pr-btn small" onClick={() => mutate((v) => updateClient(v, client.id, (c) => ({ ...c, reportApproval: null })))}>
              Withdraw approval
            </button>
          ) : (
            <button
              type="button"
              className="pr-btn small"
              onClick={() => {
                if (window.confirm("Have you read the whole report and checked the birth data with the client?")) mutate((v) => updateClient(v, client.id, (c) => ({ ...c, reportApproval: { at: new Date().toISOString(), fingerprint: reportFingerprint(c) } })));
              }}
            >
              I&rsquo;ve reviewed it: approve
            </button>
          )}
          <button type="button" className="pr-btn small" onClick={copyText} title="Copies the whole report as plain text, to paste into a chat or a document">
            {copied ? "Copied ✓" : "Copy as text"}
          </button>
          <button type="button" className="pr-cta small" onClick={() => window.print()}>
            {approved ? "Print / save PDF" : "Print draft"}
          </button>
        </div>
      </div>

      {!approved ? <div className="rep-draft" aria-hidden="true">DRAFT</div> : null}

      <article className="rep">
        {/* Cover */}
        <section className="rep-page rep-cover">
          <p className="pr-eyebrow">Gaia · Personal Birth Chart Reading</p>
          <h1>{client.name}</h1>
          <ChartWheel {...w} label={`${client.name}'s birth chart`} />
          <p>
            Born {new Date(`${b.date}T00:00:00`).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })}
            {b.timeKnown ? ` at ${b.time}` : " (birth time unknown)"} · {b.placeLabel}
          </p>
          <p className="pr-note">
            {sun.zodiac.sign} Sun · {moon.certain ? `${moonP.zodiac.sign} Moon` : `${moon.signs[0]} or ${moon.signs[1]} Moon`}
            {chart.angles ? ` · ${chart.angles.ascendant.sign} Rising` : ""}
          </p>
        </section>

        {/* Big Three */}
        <section className="rep-page">
          <p className="pr-eyebrow">01</p>
          <h2>Your Big Three</h2>
          {client.chapterSummaries["big-three"]?.trim() ? <Paras text={client.chapterSummaries["big-three"]!} /> : bigThree.interpretation.map((p, i) => <p key={i}>{p}</p>)}
        </section>

        {/* Placements */}
        <section className="rep-page">
          <p className="pr-eyebrow">02</p>
          <h2>Planetary placements</h2>
          <table className="st-table">
            <thead>
              <tr>
                <th>Point</th>
                <th>Position</th>
                <th>House</th>
              </tr>
            </thead>
            <tbody>
              {chart.planets.map((p) => (
                <tr key={p.body}>
                  <td>
                    {BODY_INFO[p.body].symbol} {BODY_INFO[p.body].name}
                    {p.body === "moon" && !moon.certain ? " (uncertain)" : ""}
                  </td>
                  <td>
                    {SIGN_GLYPH[p.zodiac.sign]} {formatZodiacPosition(p.zodiac, false)}
                    {p.retrograde ? " ℞" : ""}
                  </td>
                  <td>{p.house ? p.house.number : "n/a"}</td>
                </tr>
              ))}
              {chart.angles ? (
                <>
                  <tr>
                    <td>Ascendant</td>
                    <td>{formatZodiacPosition(chart.angles.ascendant, false)}</td>
                    <td>1</td>
                  </tr>
                  <tr>
                    <td>Midheaven</td>
                    <td>{formatZodiacPosition(chart.angles.midheaven, false)}</td>
                    <td />
                  </tr>
                </>
              ) : null}
            </tbody>
          </table>
          {!b.timeKnown ? <p className="pr-note">Your birth time is unknown, so the Ascendant, Midheaven and houses are not calculated. Nothing has been estimated.</p> : null}
        </section>

        {/* Houses and aspects */}
        <section className="rep-page">
          <p className="pr-eyebrow">03</p>
          <h2>Houses and aspects</h2>
          {chart.houses ? (
            <table className="st-table">
              <tbody>
                {chart.houses.map((h) => (
                  <tr key={h.number}>
                    <td>House {h.number}</td>
                    <td>
                      {SIGN_GLYPH[h.sign]} {h.sign}
                    </td>
                    <td>{HOUSE_MEANING[h.number].theme}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p>Houses need an exact birth time.</p>
          )}
          <h3 className="pr-h3" style={{ marginTop: "1.5rem" }}>
            Major aspects
          </h3>
          <table className="st-table">
            <tbody>
              {chart.aspects.slice(0, 16).map((a) => (
                <tr key={`${a.bodies[0]}-${a.bodies[1]}`}>
                  <td>
                    {BODY_INFO[a.bodies[0]].name} {a.symbol} {BODY_INFO[a.bodies[1]].name}
                  </td>
                  <td>{a.name}</td>
                  <td>{a.orb.toFixed(1)}° orb</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        {/* Themes */}
        <section className="rep-page">
          <p className="pr-eyebrow">04</p>
          <h2>Themes we explored</h2>
          {chapters.map((ch) => {
            const tid = ch.id;
            if (!ch.available || tid === "big-three" || tid === "reflection") return null;
            const s = client.chapterSummaries[tid]?.trim();
            // Theme chapters always appear (composed text until Ben writes his own); the rest only when he wrote a summary.
            if (!s && !(themeIds as readonly string[]).includes(tid)) return null;
            return (
              <div key={tid} style={{ marginBottom: "1.5rem" }}>
                <h3 className="pr-h3">{ch.title}</h3>
                {s ? <Paras text={s} /> : ch.interpretation.map((p, i) => <p key={i}>{p}</p>)}
              </div>
            );
          })}
        </section>

        {/* Reflection */}
        <section className="rep-page">
          <p className="pr-eyebrow">05</p>
          <h2>Questions to sit with</h2>
          <ol>
            {chapters
              .filter((c) => c.available)
              .map((c) => (
                <li key={c.id} style={{ marginBottom: "0.6rem" }}>
                  <p style={{ margin: 0 }}>{c.question}</p>
                </li>
              ))}
          </ol>
        </section>

        {/* Summary */}
        <section className="rep-page">
          <p className="pr-eyebrow">06</p>
          <h2>From Ben</h2>
          {client.reportSummary.trim() ? <Paras text={client.reportSummary} /> : <p className="pr-note no-print">Write a practitioner summary in the client&rsquo;s Reading preparation section.</p>}
          <hr style={{ border: "none", borderTop: "1px solid var(--hair)", margin: "2rem 0 1rem" }} />
          <p className="pr-note">{PRACTICE_DISCLAIMER}</p>
          <p className="pr-note">{data.settings.reportFooter}</p>
          <p className="pr-note">Prepared {generatedAt.toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })}. Confidential: prepared for {client.name} only.</p>
        </section>
      </article>
    </div>
  );
}

function Paras({ text }: { text: string }) {
  return (
    <>
      {text
        .split(/\n{2,}/)
        .map((p) => p.trim())
        .filter(Boolean)
        .map((p, i) => (
          <p key={i} style={{ whiteSpace: "pre-wrap" }}>
            {p}
          </p>
        ))}
    </>
  );
}
