import type { Metadata } from "next";
import { DayYouWereBorn } from "@/components/discover/DayYouWereBorn";
import {
  PracticeFooter,
  PracticeNav,
} from "@/components/practice/PracticeChrome";

export const metadata: Metadata = {
  title: "The Day You Were Born · Free Birth Chart",
  description:
    "See the real sky over your birthplace on the day you were born, then meet your Sun, Moon and Rising sign. Free, private, no sign-up: calculated in your browser.",
  alternates: { canonical: "/birth-chart" },
  openGraph: {
    title: "The Day You Were Born · Gaia",
    description:
      "The real sky over your birthplace on the day you were born, and your Big Three. Free and private.",
  },
};

export default function BirthChartPage() {
  return (
    <div className="pr pr-public">
      <PracticeNav />
      <main className="pr-section dyb-page">
        <div className="pr-wrap">
          <p className="pr-eyebrow">The Day You Were Born · Free</p>
          <h1 className="pr-display dyb-title">
            Discover the sky you <em>arrived under.</em>
          </h1>
          <p className="pr-lede">
            Four short questions, then the real sky over your birthplace.
            Calculated in your browser: no sign-up, nothing sent anywhere.
          </p>
          <DayYouWereBorn />
          <p className="dyb-foot">
            Astronomy provides the calculations. Astrology provides a symbolic
            tradition. You decide what the experience means to you.
          </p>
        </div>
      </main>
      <PracticeFooter />
    </div>
  );
}
