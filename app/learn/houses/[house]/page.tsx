import Link from "next/link";
import { notFound } from "next/navigation";
import { LearnShell } from "@/components/LearnShell";
import {
  BulletBlock,
  DeepHead,
  FactChips,
  LineRows,
  SiblingStrip,
} from "@/components/learn/Deep";
import { MoreTabs } from "@/components/practice/AnswerCards";
import { Points } from "@/components/practice/ChartGlance";
import { HouseIcon } from "@/components/practice/HouseIcon";
import { PLANET_ORDER, PLANETS } from "@/lib/learn/planets";
import { housePage, pointHouseLine, signHouseLine } from "@/lib/learn/deep";
import { SIGN_ORDER } from "@/lib/learn/signs";
import { ELEMENT_INFO, elementOf } from "@/lib/practice/glance";
import { SIGN_GLYPH } from "@/lib/practice/glyphs";
import { HOUSE_SHORT } from "@/lib/practice/sampleStory";

const HOUSES = Array.from({ length: 12 }, (_, i) => i + 1);

export function generateStaticParams() {
  return HOUSES.map((n) => ({ house: String(n) }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ house: string }>;
}) {
  const n = Number((await params).house);
  return HOUSES.includes(n)
    ? {
        title: `House ${n} · ${HOUSE_SHORT[n]}`,
        description: `House ${n}: the area of life, every planet in it, and every sign on it.`,
      }
    : {};
}

export default async function HousePage({
  params,
}: {
  params: Promise<{ house: string }>;
}) {
  const n = Number((await params).house);
  if (!HOUSES.includes(n)) notFound();
  const h = housePage(n);

  return (
    <LearnShell wide crumbs={[{ label: "Houses" }, { label: `House ${n}` }]}>
      <DeepHead
        eyebrow={`House ${n} of 12 · ${h.theme}`}
        glyph={<HouseIcon n={n} />}
        title={`House ${n} · ${h.name}`}
        lead={h.lead}
        color="#b9a6ff"
      />
      <SiblingStrip
        items={HOUSES.map((x) => ({
          href: `/learn/houses/${x}`,
          glyph: <HouseIcon n={x} />,
          label: `${x} ${HOUSE_SHORT[x]}`,
          on: x === n,
        }))}
      />

      <section className="dp-overview">
        <FactChips
          facts={[
            ["Area of life", h.where],
            [
              "Natural sign",
              <Link
                key="s"
                href={`/learn/signs/${h.naturalSign.toLowerCase()}`}
              >
                {SIGN_GLYPH[h.naturalSign]} {h.naturalSign}
              </Link>,
            ],
            ["Natural ruler", h.naturalRuler],
            [
              "Opposite",
              <Link key="o" href={`/learn/houses/${h.opposite}`}>
                House {h.opposite} · {HOUSE_SHORT[h.opposite]}
              </Link>,
            ],
          ]}
        />
        <Points
          points={[
            { label: "Why it means this", text: h.derivation },
            { label: "Kind", text: h.kind },
            {
              label: "Empty?",
              text: "An empty house is a quieter area, not a missing one. Its sign still describes how it is handled.",
            },
          ]}
        />
      </section>

      <MoreTabs
        tabs={[
          {
            id: "planets",
            label: "Each planet here",
            content: (
              <LineRows
                rows={PLANET_ORDER.map((p) => ({
                  key: p,
                  mark: PLANETS[p].symbol,
                  color: `var(--p-${p})`,
                  title: `${PLANETS[p].name} in house ${n}`,
                  href: `/learn/planets/${p}`,
                  text: pointHouseLine(p, n),
                }))}
              />
            ),
          },
          {
            id: "signs",
            label: "Each sign on it",
            content: (
              <LineRows
                rows={SIGN_ORDER.map((s) => ({
                  key: s,
                  mark: SIGN_GLYPH[s],
                  color: ELEMENT_INFO[elementOf(s)].color,
                  title: `${s} on house ${n}`,
                  href: `/learn/signs/${s.toLowerCase()}`,
                  text: signHouseLine(s, n),
                }))}
              />
            ),
          },
          {
            id: "ask",
            label: "Questions to ask",
            content: (
              <div className="dp-blocks">
                <BulletBlock
                  title="About this area of life"
                  items={h.questions}
                />
              </div>
            ),
          },
        ]}
      />
    </LearnShell>
  );
}
