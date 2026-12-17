"use client";

import { useEffect, useRef, useState } from "react";
import {
  openNotesChannel,
  type NotesMessage,
  type PresenterState,
} from "./notesChannel";

/**
 * The practitioner's private view during a reading. Holds nothing of its own:
 * it shows what the open presentation window sends, and forgets it when that
 * window closes. Never share this window.
 */
export function NotesWindow() {
  const [state, setState] = useState<PresenterState | null>(null);
  const [ended, setEnded] = useState(false);
  const [now, setNow] = useState(0);
  const ch = useRef<BroadcastChannel | null>(null);

  useEffect(() => {
    const c = openNotesChannel();
    ch.current = c;
    if (!c) return;
    c.onmessage = (e: MessageEvent<NotesMessage>) => {
      if (e.data.type === "state") {
        setState(e.data);
        setEnded(false);
      }
      if (e.data.type === "ended") {
        setState(null);
        setEnded(true);
      }
    };
    c.postMessage({ type: "hello" } satisfies NotesMessage);
    const t = window.setInterval(() => setNow(Date.now()), 1000);
    return () => {
      window.clearInterval(t);
      c.close();
    };
  }, []);

  const go = (i: number) =>
    ch.current?.postMessage({ type: "go", index: i } satisfies NotesMessage);

  if (!state) {
    return (
      <div className="pr notes-win">
        <p className="pr-eyebrow">Presenter notes · private</p>
        <h1>
          {ended
            ? "The presentation was closed."
            : "Waiting for a presentation…"}
        </h1>
        <p className="pr-note">
          Open a client&rsquo;s reading in presentation mode in another window
          of this browser. Do not share this window.
        </p>
      </div>
    );
  }

  const elapsed = Math.max(0, Math.floor((now - state.startedAt) / 1000));
  const mm = String(Math.floor(elapsed / 60)).padStart(2, "0");
  const ss = String(elapsed % 60).padStart(2, "0");

  return (
    <div className="pr notes-win">
      <p className="pr-eyebrow">
        Presenter notes · private · do not share this window
      </p>
      <div className="st-inline" style={{ justifyContent: "space-between" }}>
        <span className="pr-note">
          {state.clientName} · {state.short ? "30-minute path" : "full reading"}
        </span>
        <span className="st-badge">
          {mm}:{ss}
        </span>
      </div>
      <h1 style={{ marginTop: "0.75rem" }}>
        {state.index + 1}/{state.total} · {state.title}
      </h1>
      {state.nextTitle ? (
        <p className="pr-note">Next: {state.nextTitle}</p>
      ) : (
        <p className="pr-note">Last chapter</p>
      )}

      <div className="st-inline" style={{ margin: "1rem 0" }}>
        <button
          type="button"
          className="pr-btn small"
          onClick={() => go(state.index - 1)}
          disabled={state.index === 0}
        >
          ← Previous
        </button>
        <button
          type="button"
          className="pr-cta small"
          onClick={() => go(state.index + 1)}
          disabled={state.index >= state.total - 1}
        >
          Next →
        </button>
      </div>

      <h3 className="pr-h3">Talking points</h3>
      <div className="private">
        {state.notes || (
          <span className="pr-note">
            No notes for this chapter. Add them in the client&rsquo;s Reading
            preparation.
          </span>
        )}
      </div>

      <h3 className="pr-h3" style={{ marginTop: "1.25rem" }}>
        On screen, the question
      </h3>
      <p className="pr-body">{state.question}</p>

      {state.privateNotes ? (
        <>
          <h3 className="pr-h3" style={{ marginTop: "1.25rem" }}>
            Private client notes
          </h3>
          <div className="private">{state.privateNotes}</div>
        </>
      ) : null}
    </div>
  );
}
