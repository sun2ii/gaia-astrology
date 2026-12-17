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
import type { ZodiacSign } from "@/lib/astrology/types";
import { placementSlug } from "@/lib/learn/compose";
import {
  POINT_ORDER,
  isBody,
  pointName,
  pointSignLine,
  pointSymbol,
  signHouseLine,
  signTeaching,
} from "@/lib/learn/deep";
import { ELEMENT_NOTE, MODE_NOTE, SIGNS, SIGN_ORDER } from "@/lib/learn/signs";
import { ELEMENT_INFO } from "@/lib/practice/glance";
import { SIGN_GLYPH } from "@/lib/practice/glyphs";
import { HOUSE_SHORT } from "@/lib/practice/sampleStory";

export function generateStaticParams() {
  return SIGN_ORDER.map((s) => ({ sign: s.toLowerCase() }));
}

const nameOf = (slug: string) =>
  (slug[0].toUpperCase() + slug.slice(1)) as ZodiacSign;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ sign: string }>;
}) {
  const name = nameOf((await params).sign);
  return SIGNS[name]
    ? {
        title: name,
        description: `${name}: what the sign means with every planet, on every house, and how to read it.`,
      }
    : {};
}

const signLink = (s: ZodiacSign) => (
  <Link href={`/learn/signs/${s.toLowerCase()}`}>
    {SIGN_GLYPH[s]} {s}
  </Link>
);

export default async function SignPage({
  params,
}: {
  params: Promise<{ sign: string }>;
}) {
  const name = nameOf((await params).sign);
  const e = SIGNS[name];
  if (!e) notFound();
  const t = signTeaching(name);
  const idx = SIGN_ORDER.indexOf(name);
  const color = ELEMENT_INFO[e.element].color;
  const sameElement = SIGN_ORDER.filter(
    (s) => s !== name && SIGNS[s].element === e.element,
  );
  const sameMode = SIGN_ORDER.filter(
    (s) => s !== name && SIGNS[s].mode === e.mode,
  );
  const before = SIGN_ORDER[(idx + 11) % 12];
  const after = SIGN_ORDER[(idx + 1) % 12];
  const rulerId = POINT_ORDER.find(
    (p) =>
      isBody(p) && e.ruler.toLowerCase().startsWith(pointName(p).toLowerCase()),
  );

  return (
    <LearnShell wide crumbs={[{ label: "Signs" }, { label: name }]}>
      <DeepHead
        eyebrow={`Sign ${idx + 1} of 12 · ${e.element} · ${e.mode}`}
        glyph={SIGN_GLYPH[name]}
        title={name}
        lead={e.essence}
        color={color}
      />
      <SiblingStrip
        items={SIGN_ORDER.map((s) => ({
          href: `/learn/signs/${s.toLowerCase()}`,
          glyph: SIGN_GLYPH[s],
          label: s,
          on: s === name,
        }))}
      />

      <section className="dp-overview">
        <FactChips
          facts={[
            ["Sun dates", e.dates],
            ["Image", e.image],
            [
              "Element",
              <span key="el" style={{ color }}>
                {e.element}
              </span>,
            ],
            ["Mode", e.mode],
            [
              "Ruled by",
              rulerId ? (
                <Link key="r" href={`/learn/planets/${rulerId}`}>
                  {e.ruler}
                </Link>
              ) : (
                e.ruler
              ),
            ],
            ["Opposite", signLink(e.opposite)],
          ]}
        />
        <Points
          points={[
            { label: "How it works", text: t.principle },
            { label: "At its best", text: e.strengths },
            { label: "Watch for", text: e.challenges },
            { label: "Keywords", text: e.keywords.join(" · ") },
          ]}
        />
      </section>

      <MoreTabs
        tabs={[
          {
            id: "points",
            label: "With each planet",
            content: (
              <LineRows
                rows={POINT_ORDER.map((p) => ({
                  key: p,
                  mark: pointSymbol(p),
                  color: isBody(p) ? `var(--p-${p})` : "var(--gold)",
                  title:
                    p === "ascendant"
                      ? `${name} rising`
                      : p === "midheaven"
                        ? `${name} Midheaven`
                        : `${pointName(p)} in ${name}`,
                  href: isBody(p)
                    ? `/learn/placements/${placementSlug(p, name)}`
                    : `/learn/planets/${p}`,
                  text: pointSignLine(p, name),
                }))}
              />
            ),
          },
          {
            id: "houses",
            label: "On each house",
            content: (
              <LineRows
                rows={Array.from({ length: 12 }, (_, i) => i + 1).map((n) => ({
                  key: String(n),
                  mark: <HouseIcon n={n} />,
                  color: "#b9a6ff",
                  title: `On house ${n} · ${HOUSE_SHORT[n]}`,
                  href: `/learn/houses/${n}`,
                  text: signHouseLine(name, n),
                }))}
              />
            ),
          },
          {
            id: "big3",
            label: "Sun · Moon · Rising",
            content: (
              <LineRows
                rows={[
                  {
                    key: "sun",
                    mark: "☉",
                    color: "var(--p-sun)",
                    title: `Sun in ${name}`,
                    text: e.asSun,
                  },
                  {
                    key: "moon",
                    mark: "☽",
                    color: "var(--p-moon)",
                    title: `Moon in ${name}`,
                    text: e.asMoon,
                  },
                  {
                    key: "asc",
                    mark: "AC",
                    color: "var(--gold)",
                    title: `${name} rising`,
                    text: e.asRising,
                  },
                ]}
              />
            ),
          },
          {
            id: "life",
            label: "Love and work",
            content: (
              <LineRows
                rows={[
                  {
                    key: "love",
                    mark: "♡",
                    color: "var(--p-venus)",
                    title: "In love",
                    text: `${name} is ${e.inLove}.`,
                  },
                  {
                    key: "work",
                    mark: "⌂",
                    color: "var(--p-saturn)",
                    title: "At work",
                    text: `${name} is ${e.atWork}.`,
                  },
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
                  items={[t.clientLanguage]}
                />
                <BulletBlock title="Clichés to avoid" items={t.stereotypes} />
                <BulletBlock title="Questions to ask" items={t.questions} />
              </div>
            ),
          },
          {
            id: "family",
            label: "Its family",
            content: (
              <div className="dp-blocks">
                <div className="dp-block">
                  <h3>Same element · {e.element}</h3>
                  <p className="dp-links">
                    {sameElement.map((s) => (
                      <span key={s}>{signLink(s)}</span>
                    ))}
                  </p>
                  <p>{ELEMENT_NOTE[e.element]}</p>
                </div>
                <div className="dp-block">
                  <h3>Same mode · {e.mode}</h3>
                  <p className="dp-links">
                    {sameMode.map((s) => (
                      <span key={s}>{signLink(s)}</span>
                    ))}
                  </p>
                  <p>{MODE_NOTE[e.mode]}</p>
                </div>
                <div className="dp-block">
                  <h3>Opposite and neighbours</h3>
                  <p className="dp-links">
                    <span>Opposite: {signLink(e.opposite)}</span>
                    <span>Before: {signLink(before)}</span>
                    <span>After: {signLink(after)}</span>
                  </p>
                  <p>
                    The {name} of a chart is a 30° slice of the seasons, not the
                    star pattern of the same name.{" "}
                    <Link href="/learn/concepts/precession">
                      Why they differ
                    </Link>
                    .
                  </p>
                </div>
              </div>
            ),
          },
        ]}
      />
    </LearnShell>
  );
}
