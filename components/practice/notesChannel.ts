/**
 * Presenter ⇄ notes window, same device, same origin, in memory only.
 *
 *   presentation window (screen-shared, client-facing)  ──state──►  notes window (Ben's eyes only)
 *                                                        ◄──go/hello──
 *
 * The presentation window never renders notes: it only forwards them to the
 * notes window over a BroadcastChannel, which never leaves the browser.
 */
import type { ChapterId } from "@/lib/practice/types";

export const NOTES_CHANNEL = "gaia.studio.presenter";

export type PresenterState = {
  type: "state";
  clientName: string;
  index: number;
  total: number;
  chapterId: ChapterId;
  title: string;
  nextTitle: string | null;
  question: string;
  notes: string;
  privateNotes: string;
  startedAt: number;
  short: boolean;
};

export type NotesMessage = PresenterState | { type: "go"; index: number } | { type: "hello" } | { type: "ended" };

export function openNotesChannel(): BroadcastChannel | null {
  return typeof BroadcastChannel === "undefined" ? null : new BroadcastChannel(NOTES_CHANNEL);
}
