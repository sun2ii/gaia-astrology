"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { calculateChart } from "@/lib/practice/chart";
import { buildReading, shortPath } from "@/lib/practice/reading";
import type { VaultData } from "@/lib/practice/types";
import { openNotesChannel, type NotesMessage, type PresenterState } from "./notesChannel";
import { ChapterDots, ReadingView } from "./ReadingView";
import { clientHref } from "./StudioDashboard";
import { useNow } from "./useNow";
import { wheelFromChart } from "./wheelProps";

/**
 * Guided presentation for screen sharing. Client-facing by construction:
 * this component never renders privateNotes or chapterNotes. They are only
 * sent to the separate notes window (see notesChannel.ts).
 */
export function Presentation({ data, id }: { data: VaultData; id: string }) {
  const client = data.clients.find((c) => c.id === id);
  const result = useMemo(() => calculateChart(client?.birth ?? null), [client?.birth]);
  const startedAt = useRef(0);
  const now = useNow();
  const [short, setShort] = useState(false);
  const [index, setIndex] = useState(0);
  const [isFull, setIsFull] = useState(false);
  const channel = useRef<BroadcastChannel | null>(null);
  const latest = useRef<PresenterState | null>(null);

  const all = useMemo(() => (result.ok && client && now ? buildReading({ result, name: client.name, now }) : []), [result, client, now]);
  const chapters = useMemo(() => (short ? shortPath(all) : all), [all, short]);
  const chapter = chapters[Math.min(index, chapters.length - 1)];

  const go = useCallback((i: number) => setIndex(Math.max(0, Math.min(chapters.length - 1, i))), [chapters.length]);

  // Notes window sync: the notes travel only over the channel, never into this window's DOM.
  useEffect(() => {
    const ch = openNotesChannel();
    channel.current = ch;
    if (!ch) return;
    ch.onmessage = (e: MessageEvent<NotesMessage>) => {
      if (e.data.type === "hello" && latest.current) ch.postMessage(latest.current);
      if (e.data.type === "go") go(e.data.index);
    };
    return () => {
      ch.postMessage({ type: "ended" } satisfies NotesMessage);
      ch.close();
      channel.current = null;
    };
  }, [go]);

  useEffect(() => {
    if (!client || !chapter) return;
    if (!startedAt.current) startedAt.current = Date.now();
    const state: PresenterState = {
      type: "state",
      clientName: client.name,
      index,
      total: chapters.length,
      chapterId: chapter.id,
      title: chapter.title,
      nextTitle: chapters[index + 1]?.title ?? null,
      question: chapter.question,
      notes: client.chapterNotes[chapter.id] ?? "",
      privateNotes: client.privateNotes,
      startedAt: startedAt.current,
      short,
    };
    latest.current = state;
    channel.current?.postMessage(state);
  }, [client, chapter, chapters, index, short]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.closest("input, textarea, select")) return;
      if (e.key === "ArrowRight" || e.key === "PageDown" || e.key === " ") {
        e.preventDefault();
        go(index + 1);
      } else if (e.key === "ArrowLeft" || e.key === "PageUp") {
        e.preventDefault();
        go(index - 1);
      } else if (e.key === "f") {
        toggleFull();
      }
    };
    const onFs = () => setIsFull(Boolean(document.fullscreenElement));
    window.addEventListener("keydown", onKey);
    document.addEventListener("fullscreenchange", onFs);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("fullscreenchange", onFs);
    };
  }, [go, index]);

  if (!client) return <Problem text={`There is no client ${id}.`} />;
  if (!result.ok) return <Problem text={`${client.name}'s birth data is incomplete (missing: ${result.missing.join(", ")}). Nothing is presented until it is complete.`} back={clientHref(client.id)} />;
  if (!chapter) return null;

  const wheel = wheelFromChart(result.chart);

  return (
    <div className="pres">
      <div className="pres-top">
        <span className="pr-brand">Gaia</span>
        <span>
          {client.name} · chapter {index + 1} of {chapters.length}
        </span>
        <span className="st-inline no-print">
          <button type="button" className="pr-btn small" onClick={() => {
              setIndex(0);
              setShort((s) => !s);
            }} title="Switch between the full reading and the 30-minute path">
            {short ? "30-min path" : "Full reading"}
          </button>
          <button type="button" className="pr-btn small" onClick={() => window.open("/studio/notes", "gaia-notes", "width=520,height=760")} title="Open your private notes in a separate window. Share only this window, not your whole screen.">
            Notes window
          </button>
          <button type="button" className="pr-btn small" onClick={toggleFull}>
            {isFull ? "Exit fullscreen" : "Fullscreen"}
          </button>
          <Link href={clientHref(client.id)} className="pr-btn small">
            Close
          </Link>
        </span>
      </div>

      <ReadingView chapter={chapter} wheel={wheel} />

      <div className="pres-bottom">
        <button type="button" className="pr-btn small" onClick={() => go(index - 1)} disabled={index === 0}>
          ← Previous
        </button>
        <ChapterDots chapters={chapters} index={index} onGo={go} all={all} />
        <button type="button" className="pr-btn small" onClick={() => go(index + 1)} disabled={index === chapters.length - 1}>
          Next →
        </button>
      </div>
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
        <Link href={back} className="pr-btn small" style={{ marginTop: "1rem" }}>
          Back
        </Link>
      </div>
    </div>
  );
}
