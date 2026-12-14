import type { Metadata } from "next";
import { Suspense } from "react";
import { BookingForm } from "@/components/practice/BookingForm";
import { PracticeFooter, PracticeNav } from "@/components/practice/PracticeChrome";
import { PRACTICE } from "@/lib/practice/config";

export const metadata: Metadata = {
  title: "Book a Reading",
  description: "Request a private birth chart reading with Ben Basuni.",
  robots: { index: true, follow: true },
};

export default function BookPage() {
  return (
    <div className="pr pr-public">
      <PracticeNav cta={false} />
      <main className="pr-section" style={{ paddingTop: "3rem" }}>
        <div className="pr-wrap">
          <p className="pr-eyebrow">Book a reading</p>
          <h1 className="pr-display" style={{ fontSize: "clamp(2.2rem, 5vw, 3.4rem)" }}>
            Tell Ben about the sky you were born under.
          </h1>
          <p className="pr-lede">
            This is a request, not an automatic booking. Ben reads every one himself and replies within {PRACTICE.replyWithin} to agree a
            time.
          </p>
          <div style={{ marginTop: "3rem" }}>
            <Suspense fallback={<p className="pr-note">Loading the form…</p>}>
              <BookingForm />
            </Suspense>
          </div>
        </div>
      </main>
      <PracticeFooter />
    </div>
  );
}
