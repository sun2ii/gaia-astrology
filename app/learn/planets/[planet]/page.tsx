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
import { placementSlug } from "@/lib/learn/compose";
import {
  POINT_ORDER,
  isBody,
  pointHouseLine,
  pointName,
  pointPage,
  pointSignLine,
  pointSymbol,
  type PointId,
} from "@/lib/learn/deep";
import { SIGN_ORDER } from "@/lib/learn/signs";
import { ELEMENT_INFO, elementOf } from "@/lib/practice/glance";
import { SIGN_GLYPH } from "@/lib/practice/glyphs";
import { HOUSE_SHORT } from "@/lib/practice/sampleStory";

export function generateStaticParams() {
  return POINT_ORDER.map((p) => ({ planet: p }));
}

const valid = (s: string): s is PointId =>
  (POINT_ORDER as string[]).includes(s);

export async function generateMetadata({
  params,
}: {
  params: Promise<{ planet: string }>;
}) {
  const { planet } = await params;
  return valid(planet)
    ? {
        title: pointName(planet),
        description: `${pointName(planet)}: what it means in every sign and every house, the astronomy, and how to read it.`,
      }
    : {};
}

export default async function PointPage({
  params,
}: {
  params: Promise<{ planet: string }>;
}) {
  const { planet } = await params;
  if (!valid(planet)) notFound();
  const p = pointPage(planet);
  const idx = POINT_ORDER.indexOf(planet);
  const body = isBody(planet);
  const color = body ? `var(--p-${planet})` : "var(--gold)";

  return (
    <LearnShell
      wide
      crumbs={[{ label: body ? "Planets" : "Points" }, { label: p.name }]}
    >
      <DeepHead
        eyebrow={`Chart point ${idx + 1} of 12 · ${body ? "planet" : "angle"}`}
        glyph={p.symbol}
        title={p.name}
        lead={p.lead}
        color={color}
      />
      <SiblingStrip
        items={POINT_ORDER.map((x) => ({
          href: `/learn/planets/${x}`,
          glyph: pointSymbol(x),
          label: pointName(x),
          on: x === planet,
        }))}
      />

      <section className="dp-overview">
        <FactChips facts={p.facts} />
        <Points
          points={[
            { label: "Its job", text: p.best },
            { label: "In a chart", text: p.inChart },
            { label: "How personal", text: p.scope },
          ]}
        />
      </section>

      <MoreTabs
        tabs={[
          {
            id: "signs",
            label: "In each sign",
            content: (
              <LineRows
                rows={SIGN_ORDER.map((s) => ({
                  key: s,
                  mark: SIGN_GLYPH[s],
                  color: ELEMENT_INFO[elementOf(s)].color,
                  title: body
                    ? `${p.name} in ${s}`
                    : `${s} ${planet === "ascendant" ? "rising" : "Midheaven"}`,
                  href: body
                    ? `/learn/placements/${placementSlug(planet, s)}`
                    : `/learn/signs/${s.toLowerCase()}`,
                  text: pointSignLine(planet, s),
                }))}
              />
            ),
          },
          ...(body
            ? [
                {
                  id: "houses",
                  label: "In each house",
                  content: (
                    <LineRows
                      rows={Array.from({ length: 12 }, (_, i) => i + 1).map(
                        (n) => ({
                          key: String(n),
                          mark: <HouseIcon n={n} />,
                          color: "#b9a6ff",
                          title: `In house ${n} · ${HOUSE_SHORT[n]}`,
                          href: `/learn/houses/${n}`,
                          text: pointHouseLine(planet, n),
                        }),
                      )}
                    />
                  ),
                },
              ]
            : []),
          {
            id: "sky",
            label: "The astronomy",
            content: (
              <Points
                points={[
                  { label: "What it is", text: p.astronomy },
                  { label: "Its cycle", text: p.cycle },
                  ...(p.retrograde
                    ? [{ label: "Retrograde", text: p.retrograde }]
                    : []),
                  ...(p.inTransit
                    ? [{ label: "As a transit", text: p.inTransit }]
                    : []),
                ]}
              />
            ),
          },
          {
            id: "read",
            label: "Reading it",
            content: (
              <div className="dp-blocks">
                <BulletBlock
                  title="Say it like this"
                  items={p.communicate.map((c) =>
                    c.replaceAll("{sign}", "[sign]"),
                  )}
                />
                <BulletBlock title="Questions to ask" items={p.questions} />
                <BulletBlock title="Mistakes to avoid" items={p.mistakes} />
              </div>
            ),
          },
        ]}
      />
      {body && p.retrograde ? (
        <p className="pr-note">
          <Link href="/learn/concepts/retrograde">
            What retrograde is, physically →
          </Link>
        </p>
      ) : null}
    </LearnShell>
  );
}
