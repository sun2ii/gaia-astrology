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
                    Ben&rsquo;s birth time was never recorded. He knows only that his rising sign (the sign coming up over the eastern horizon
                    at birth) is Virgo, which was rising in Jakarta from 4:40 pm to 6:26 pm that day. This chart uses 5:33 pm, the middle of
                    that window, so the exact rising point and the life areas that depend on it are approximate. The Moon also crossed from
                    Aquarius into Pisces at 5:11 pm, so his Moon sign is a close call; this chart shows Pisces. If you don&rsquo;t know your
                    own birth time, your reading is handled the same way: nothing is guessed.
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
