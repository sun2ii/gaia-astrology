import { PracticeNav } from "@/components/practice/PracticeChrome";
import { LearnAtlas } from "@/components/practice/LearnAtlas";
import { buildAtlas } from "@/lib/learn/atlas";

export const metadata = {
  title: "Learn",
  description:
    "The astrology reference: planets, signs, houses, aspects, elements, the Chinese zodiac and the words, one at a time.",
};

/** The reference. Tabs for each kind of thing; one item in focus at a time. */
export default function LearnIndex() {
  const tabs = buildAtlas();
  return (
    <div className="pr pr-public pr-learn">
      <PracticeNav />
      <main className="pr-wrap la-wrap">
        <header className="la-top">
          <p className="pr-eyebrow">Learn · The reference</p>
          <h1 className="pr-h2">
            One thing <em>at a time.</em>
          </h1>
        </header>
        <LearnAtlas tabs={tabs} />
      </main>
    </div>
  );
}
