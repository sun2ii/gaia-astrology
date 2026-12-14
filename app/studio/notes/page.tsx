import type { Metadata } from "next";
import { NotesWindow } from "@/components/practice/NotesWindow";

export const metadata: Metadata = { title: "Presenter notes" };

/** Not vault-gated: it holds nothing itself, only what an open, unlocked presentation window sends it. */
export default function NotesPage() {
  return <NotesWindow />;
}
