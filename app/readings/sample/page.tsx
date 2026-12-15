import type { Metadata } from "next";
import Link from "next/link";
import { PracticeNav } from "@/components/practice/PracticeChrome";
import { SampleReading } from "@/components/practice/SampleReading";
import { PRACTICE_DISCLAIMER } from "@/lib/practice/config";

export const metadata: Metadata = {
  title: "Sample Reading",
  description: "Walk through an example birth chart reading, chapter by chapter, the way a Gaia session unfolds.",
};

/** The whole page is one screen: the legend, the chart and the step. Nothing scrolls on a desktop. */
export default function SamplePage() {
  return (
    <div className="pr pr-public sr-only">
      <PracticeNav />
      <main className="sr-main">
        <div className="pr-wrap">
          <SampleReading
            about={
              <details className="sr-about">
                <summary>About this sample</summary>
                <div>
                  <p>
                    In a real session Ben shares this view on screen, moves chapter by chapter, and spends most of the time on the question at
                    the end of each one.
                  </p>
                  <p>
                    Ben was born at 9:00 am in Jakarta. That makes his rising sign (the sign coming up over the eastern horizon at birth)
                    Taurus, and his Moon is in Aquarius. If you don&rsquo;t know your own birth time, you can still book: the parts of the chart
                    that depend on it are left out, never guessed.
                  </p>
                  <p className="pr-note">{PRACTICE_DISCLAIMER}</p>
                  <p className="pr-note">
                    <Link href="/readings/privacy">Privacy and consent</Link>
                  </p>
                </div>
              </details>
            }
          />
        </div>
      </main>
    </div>
  );
}
