import type { Metadata } from "next";

/** The studio is private: never indexed, never followed. Access is by the encrypted vault, not by this route. */
export const metadata: Metadata = {
  title: "Studio",
  robots: { index: false, follow: false, nocache: true, googleBot: { index: false, follow: false } },
  referrer: "no-referrer",
};

export default function StudioLayout({ children }: { children: React.ReactNode }) {
  return children;
}
