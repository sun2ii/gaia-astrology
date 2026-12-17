"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { calculateChart } from "@/lib/practice/chart";
import type { VaultData } from "@/lib/practice/types";
import { SampleReading } from "./SampleReading";
import { clientHref } from "./StudioDashboard";

/**
 * The screen-share view: the same answers-first layout as the public sample page
 * (legend | chart | step), with this client's own chart. Client-facing by construction:
 * it renders nothing from the private notes or the session guide.
 */
export function Presentation({ data, id }: { data: VaultData; id: string }) {
  const client = data.clients.find((c) => c.id === id);
  const result = useMemo(
    () => calculateChart(client?.birth ?? null),
    [client?.birth],
  );
  const [isFull, setIsFull] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.closest("input, textarea, select")) return;
      if (e.key === "f") toggleFull();
    };
    const onFs = () => setIsFull(Boolean(document.fullscreenElement));
    window.addEventListener("keydown", onKey);
    document.addEventListener("fullscreenchange", onFs);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("fullscreenchange", onFs);
    };
  }, []);

  if (!client) return <Problem text={`There is no client ${id}.`} />;
  if (!result.ok || !client.birth)
    return (
      <Problem
        text={`${client.name}'s birth data is incomplete${!result.ok ? ` (missing: ${result.missing.join(", ")})` : ""}. Nothing is presented until it is complete.`}
        back={clientHref(client.id)}
      />
    );

  const notes: string[] = [];
  if (!client.birth.timeKnown)
    notes.push(
      "Birth time unknown, so the rising sign and the houses are left out rather than guessed.",
    );
  if (!result.moon.certain)
    notes.push(
      `The Moon changed sign on this day: it is ${result.moon.signs.join(" or ")}.`,
    );

  return (
    <div className="pr pr-public sr-only present">
      <div className="present-top no-print">
        <Link href={clientHref(client.id)} className="pr-btn small">
          ← Back to studio
        </Link>
        <span className="pr-brand">Gaia</span>
        <button
          type="button"
          className="pr-btn small"
          onClick={toggleFull}
          title="Keyboard: F"
        >
          {isFull ? "Exit fullscreen" : "Fullscreen"}
        </button>
      </div>
      <main className="sr-main">
        <div className="pr-wrap">
          <SampleReading
            birth={client.birth}
            name={client.name.trim().split(/\s+/)[0] || client.name}
            about={
              notes.length ? (
                <p className="present-note">{notes.join(" ")}</p>
              ) : undefined
            }
            end={
              <Link href={clientHref(client.id)} className="pr-cta">
                Finish
              </Link>
            }
          />
        </div>
      </main>
    </div>
  );
}

function toggleFull() {
  if (document.fullscreenElement) void document.exitFullscreen();
  else void document.documentElement.requestFullscreen?.().catch(() => {});
}

function Problem({ text, back = "/studio" }: { text: string; back?: string }) {
  return (
    <div className="pr st-gate">
      <div className="st-gate-card">
        <h1>Can&rsquo;t present yet</h1>
        <p className="pr-note">{text}</p>
        <Link
          href={back}
          className="pr-btn small"
          style={{ marginTop: "1rem" }}
        >
          Back
        </Link>
      </div>
    </div>
  );
}
