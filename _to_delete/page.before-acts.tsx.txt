import { existsSync } from "node:fs";
import { join } from "node:path";
import type { Metadata } from "next";
import Link from "next/link";
import { LiveSkyWheel } from "@/components/practice/LiveSkyWheel";
import {
  PracticeFooter,
  PracticeNav,
} from "@/components/practice/PracticeChrome";
import { SectionSnap } from "@/components/practice/SectionSnap";
import { SkyTicker } from "@/components/practice/SkyTicker";
import { ChartRecipe, FinalOrbit } from "@/components/practice/HomeVisuals";
import { calculateChart } from "@/lib/practice/chart";
import {
  PRACTICE,
  PRACTICE_DISCLAIMER,
  formatPrice,
} from "@/lib/practice/config";
import { CHAPTER_TITLES } from "@/lib/practice/reading";
import { SAMPLE_BIRTH, SAMPLE_NAME } from "@/lib/practice/sample";

/** The About portrait. If the file is ever removed, the section falls back to the monogram. */
const PORTRAIT = "ben-b1702.png";
const HAS_PORTRAIT = existsSync(join(process.cwd(), "public", PORTRAIT));

const ABOUT_POINTS = [
  {
    title: "Calculated, not looked up",
    body: "Ben wrote the engine that works out every chart from the real sky.",
  },
  {
    title: "Plain language",
    body: "No jargon. He explains each symbol as you go and asks good questions.",
  },
  {
    title: "Upfront",
    body: "New to reading, so the price is low. No predictions, no certification, and he tells you what is uncertain.",
  },
];

const LEAVE_WITH = [
  {
    title: "Words for what you already sense",
    body: "Most people recognise themselves in their chart. The reading gives those patterns names, so you can talk about them and decide what to do with them.",
  },
  {
    title: "A clearer view of this season",
    body: "Where the planets are now, set against where they were when you were born: a frame for what this period of your life is asking of you.",
  },
  {
    title: "Something to keep",
    body: "A written report of your chart, where each planet sat when you were born, and the themes you talked about, to return to long after the call.",
  },
];

/** The report cover shown on the page is the real one for the sample chart, calculated at build time. */
function sampleCover() {
  const result = calculateChart(SAMPLE_BIRTH);
  if (!result.ok) return null;
  const sign = (body: string) =>
    result.chart.planets.find((p) => p.body === body)!.zodiac.sign;
  const born = new Date(`${SAMPLE_BIRTH.date}T00:00:00`).toLocaleDateString(
    "en-US",
    { year: "numeric", month: "long", day: "numeric" },
  );
  return {
    born: `Born ${born} · ${SAMPLE_BIRTH.placeLabel}`,
    bigThree: `${sign("sun")} Sun · ${sign("moon")} Moon${result.chart.angles ? ` · ${result.chart.angles.ascendant.sign} Rising` : ""}`,
    contents: [
      "Your Big Three",
      "Planetary placements",
      CHAPTER_TITLES.balance,
      CHAPTER_TITLES.relationships,
      CHAPTER_TITLES.career,
      CHAPTER_TITLES.transits,
    ],
  };
}

export const metadata: Metadata = {
  title: "Birth Chart Readings",
  description:
    "A deeper understanding of yourself. A private exploration of your birth chart, personality, relationships and recurring patterns with Ben Basuni.",
  openGraph: {
    title: "Gaia Readings · A deeper understanding of yourself",
    description:
      "A private exploration of your birth chart, personality, relationships and recurring patterns.",
  },
};

const EXPLORE = [
  {
    glyph: "☉",
    title: "Who am I, deep down?",
    interest: "Identity",
    body: "The three signs that describe you most: your core self, your feelings, and how you come across.",
    ask: "Why do people read me so differently from how I feel inside?",
  },
  {
    glyph: "♀",
    title: "How do I love?",
    interest: "Relationships",
    body: "How you love, what you need to feel safe with someone, and the qualities you are drawn to in others.",
    ask: "Why do I keep choosing the same kind of person?",
  },
  {
    glyph: "♄",
    title: "What work fits me?",
    interest: "Career",
    body: "Vocation, reputation, and the areas where effort slowly turns into mastery.",
    ask: "Am I in the wrong work, or just the wrong season of it?",
  },
  {
    glyph: "☽",
    title: "What do I need to feel okay?",
    interest: "Emotional patterns",
    body: "The habits of feeling you learned early, and which ones still serve you.",
    ask: "Why does this one thing still get to me?",
  },
  {
    glyph: "♃",
    title: "What do I keep struggling with?",
    interest: "Personal growth",
    body: "Where life tends to open up, where it pushes back, and what each asks of you.",
    ask: "Where am I holding myself back?",
  },
  {
    glyph: "♇",
    title: "What is life asking of me right now?",
    interest: "Life transitions",
    body: "Where the planets are today, set against your birth chart: a frame for the season you are in.",
    ask: "Why does everything feel like it is shifting right now?",
  },
];

const FAQ = [
  {
    q: "Do I need my exact birth time?",
    a: "It helps a great deal. Your rising sign (the sign coming up over the horizon when you were born) and your houses (the twelve areas of life a planet can show up in) both depend on the time to within a few minutes. If you don't know it, you can still book: the signs of the Sun and the planets are reliable from the date alone, and Ben will be clear about which parts of the chart are uncertain rather than guess them.",
  },
  {
    q: "Is astrology scientific?",
    a: "No, and Ben doesn't mind if you think it's nonsense. The positions of the planets in your chart are real astronomy, calculated precisely. What they mean is a tradition thousands of years old. A reading is for self-knowledge, which everyone wants. It is not a prediction or a diagnosis.",
  },
  {
    q: "Is this therapy or professional advice?",
    a: "No. A reading is not medical, psychological, financial or legal advice. If you are going through something serious, please also speak to a qualified professional.",
  },
  {
    q: "How does booking and payment work?",
    a: `You send a request with your birth details and availability. Ben replies within ${PRACTICE.replyWithin} by email to propose a time. Your booking is confirmed only after you agree a time and your GCash payment is received and checked by hand. Nothing is charged automatically.`,
  },
  {
    q: "What happens in the session?",
    a: "A private video call. Ben shares his screen and walks you through your chart chapter by chapter: the sky at your birth, your three main signs (Sun, Moon and rising), your planets, relationships, work and what the current sky is touching. Each chapter ends with a question for you, because the useful part of a reading is the conversation.",
  },
  {
    q: "What do I receive afterwards?",
    a: "A personalised digital report (PDF) with your chart, the sign each planet was in, and the themes you discussed. Ben reviews every report before sending it.",
  },
  {
    q: "What happens to my birth details?",
    a: "They are used only to prepare your reading. They are stored encrypted on Ben's own device, never published, and deleted on request. Your report is never shared beyond you without your explicit permission.",
  },
  {
    q: "What is a founding-client reading?",
    a: `${PRACTICE.founding.summary} The reading itself is the same as a paid one.`,
  },
];

export default function Home() {
  const o = PRACTICE.offering;
  const cover = sampleCover();
  return (
    <div className="pr pr-public pr-home" data-snap="y">
      <SectionSnap />
      <PracticeNav />
      <main>
        {/* Hero */}
        <section data-section className="pr-hero">
          <div className="pr-wrap">
            <div>
              <p className="pr-eyebrow">Gaia · Birth chart readings</p>
              <h1 className="pr-display">
                A deeper understanding of <em>yourself.</em>
              </h1>
              <p className="pr-lede">
                A private, one-to-one reading of your birth chart. You leave
                knowing yourself better, knowing what the sky is doing in your
                life right now, and with a written report to keep.
              </p>
              <div className="pr-actions">
                <Link href="/readings/book" className="pr-cta">
                  Book a Reading
                </Link>
                <Link href="/readings/sample" className="pr-btn">
                  Explore a Sample Reading
                </Link>
              </div>
              <p className="pr-note" style={{ marginTop: "1.25rem" }}>
                {o.durationMinutes}-minute private consultation · personalised
                report · {formatPrice(o.price)}
              </p>
            </div>
            <LiveSkyWheel />
          </div>
          <SkyTicker />
        </section>

        {/* What a birth chart is */}
        <section data-section className="pr-section" id="chart">
          <div className="pr-wrap pr-chart">
            <div className="pr-chart-head">
              <p className="pr-eyebrow">What a birth chart is</p>
              <h2 className="pr-h2">
                A map of the sky at the minute you <em>arrived.</em>
              </h2>
              <p className="pr-lede">
                Three layers, one after the other. The first is measured, the
                second is old, the third is yours.
              </p>
            </div>
            <ChartRecipe />
          </div>
        </section>

        {/* What you can explore */}
        <section data-section className="pr-section">
          <div className="pr-wrap">
            <p className="pr-eyebrow">What you get answers to</p>
            <h2 className="pr-h2">
              Six questions a reading <em>answers.</em>
            </h2>
            <p className="pr-lede" style={{ marginTop: "0.6rem" }}>
              Start with one of these, or bring your own. Also:{" "}
              <Link href="/readings/book?interest=Compatibility">
                compatibility
              </Link>
              ,{" "}
              <Link href="/readings/book?interest=Places%20to%20live%20or%20travel">
                places to live
              </Link>{" "}
              and{" "}
              <Link href="/readings/book?interest=Chinese%20zodiac">
                Chinese zodiac
              </Link>
              .
            </p>
            <div className="pr-grid-3 pr-explore">
              {EXPLORE.map((e, i) => (
                <Link
                  key={e.title}
                  href={`/readings/book?interest=${encodeURIComponent(e.interest)}`}
                  className="pr-explore-card"
                  style={{ "--i": i } as React.CSSProperties}
                  aria-label={`${e.title}: book a reading about this`}
                >
                  <div className="pr-explore-head">
                    <span className="pr-explore-glyph" aria-hidden="true">
                      {e.glyph}
                    </span>
                    <h3 className="pr-h3">{e.title}</h3>
                  </div>
                  <p>{e.body}</p>
                  <p className="pr-explore-ask">&ldquo;{e.ask}&rdquo;</p>
                  <span className="pr-explore-go" aria-hidden="true">
                    Ask this →
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* How it works */}
        <section data-section className="pr-section" id="how">
          <div className="pr-wrap">
            <p className="pr-eyebrow">How the experience works</p>
            <h2 className="pr-h2">
              Four steps, all of them <em>personal.</em>
            </h2>
            <ol className="pr-steps">
              <li>
                <strong>Request</strong>
                <span>
                  Share your birth date, time and place, your availability, and
                  what you would like to explore.
                </span>
              </li>
              <li>
                <strong>Confirm</strong>
                <span>
                  Ben replies within {PRACTICE.replyWithin} to agree a time. You
                  pay by GCash; he confirms once it has arrived.
                </span>
              </li>
              <li>
                <strong>Meet</strong>
                <span>
                  A {o.durationMinutes}-minute video call. Your chart on screen,
                  explored chapter by chapter, with room for your questions.
                </span>
              </li>
              <li>
                <strong>Keep</strong>
                <span>
                  A personalised report of your chart and the themes you
                  discussed, reviewed by Ben before it is sent.
                </span>
              </li>
            </ol>
          </div>
        </section>

        {/* What you leave with */}
        <section data-section className="pr-section" id="leave-with">
          <div className="pr-wrap pr-grid-2">
            <div>
              <p className="pr-eyebrow">What you leave with</p>
              <h2 className="pr-h2">
                A conversation that <em>stays with you.</em>
              </h2>
              <ul className="pr-outcomes">
                {LEAVE_WITH.map((l) => (
                  <li key={l.title}>
                    <strong>{l.title}</strong>
                    <span>{l.body}</span>
                  </li>
                ))}
              </ul>
            </div>
            {cover ? (
              <figure className="pr-report">
                <div className="pr-report-page">
                  <p className="pr-report-eyebrow">
                    Gaia · Personal Birth Chart Reading
                  </p>
                  <p className="pr-report-name">{SAMPLE_NAME}</p>
                  <p className="pr-report-born">{cover.born}</p>
                  <p className="pr-report-three">{cover.bigThree}</p>
                  <ol className="pr-report-contents">
                    {cover.contents.map((c, i) => (
                      <li key={c}>
                        <span>{String(i + 1).padStart(2, "0")}</span>
                        {c}
                      </li>
                    ))}
                  </ol>
                </div>
                <figcaption className="pr-note">
                  The cover and contents of a real report, shown for the sample
                  chart.{" "}
                  <Link href="/readings/sample">See the sample reading</Link>
                </figcaption>
              </figure>
            ) : null}
          </div>
        </section>

        {/* About */}
        <section data-section className="pr-section" id="about">
          <div className="pr-wrap pr-about">
            {HAS_PORTRAIT ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                className="pr-portrait"
                src={`/${PORTRAIT}`}
                alt={PRACTICE.founder}
              />
            ) : (
              <div className="pr-monogram" aria-hidden="true">
                B
              </div>
            )}
            <div>
              <p className="pr-eyebrow">About {PRACTICE.founder}</p>
              <h2 className="pr-h2">
                Backed by data, read by a systems&#8209;thinking <em>Aquarius mind.</em>
              </h2>
              <p className="pr-lede">
                An engineer who studied philosophy. Every chart is calculated
                from the real sky.
              </p>
              <ul className="pr-points">
                {ABOUT_POINTS.map((p) => (
                  <li key={p.title}>
                    <strong>{p.title}</strong>
                    <span>{p.body}</span>
                  </li>
                ))}
              </ul>
              <div className="pr-actions" style={{ marginTop: "1.75rem" }}>
                <Link href="/readings/book" className="pr-cta">
                  Book a Reading with Ben
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* Pricing */}
        <section data-section className="pr-section" id="pricing">
          <div className="pr-wrap">
            <p className="pr-eyebrow">Pricing</p>
            <h2 className="pr-h2">
              Once, or <em>every month.</em>
            </h2>
            <div className="pr-price pr-price-3">
              <div className="pr-card">
                <h3 className="pr-h3">Your first reading</h3>
                <p className="pr-amount">
                  {formatPrice(o.price)}
                  <small>once · {o.durationMinutes} minutes</small>
                </p>
                <ul className="pr-list">
                  {o.includes.map((i) => (
                    <li key={i}>{i}</li>
                  ))}
                </ul>
                <div className="pr-actions">
                  <Link href="/readings/book" className="pr-btn">
                    Book a reading
                  </Link>
                </div>
              </div>
              <div className="pr-card featured pr-card-member">
                <p className="pr-card-flag">
                  First {PRACTICE.membership.foundingSlots} members
                </p>
                <h3 className="pr-h3">{PRACTICE.membership.name}</h3>
                <p className="pr-amount">
                  {formatPrice(PRACTICE.membership.foundingPrice)}
                  <small>
                    a month · then {formatPrice(PRACTICE.membership.price)}
                  </small>
                </p>
                <ul className="pr-list">
                  {PRACTICE.membership.includes.map((i) => (
                    <li key={i}>{i}</li>
                  ))}
                </ul>
                <div className="pr-actions">
                  <Link href="/readings/book?kind=monthly" className="pr-cta">
                    Become a member
                  </Link>
                </div>
              </div>
              <div className="pr-card">
                <h3 className="pr-h3">Founding reading</h3>
                <p className="pr-amount">
                  Free<small>by application</small>
                </p>
                <ul className="pr-list">
                  <li>
                    {PRACTICE.founding.slots} free readings while Ben builds his
                    practice
                  </li>
                  <li>The same as a paid first reading</li>
                  <li>In return: your honest feedback</li>
                </ul>
                <div className="pr-actions">
                  <Link href="/readings/book?kind=founding" className="pr-btn">
                    Apply
                  </Link>
                </div>
              </div>
            </div>
            <div className="pr-returns">
              <p className="pr-returns-head">
                Or come back one reading at a time{" "}
                <span>
                  {o.durationMinutes} minutes · {formatPrice(o.price)} each
                </span>
              </p>
              <ul>
                {o.returns.map((r) => (
                  <li key={r.name}>
                    <Link
                      href={`/readings/book?interest=${encodeURIComponent(r.interest)}`}
                    >
                      <span className="pr-returns-glyph" aria-hidden="true">
                        {r.glyph}
                      </span>
                      <strong>{r.name}</strong>
                      <small>{r.line}</small>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section data-section className="pr-section" id="faq">
          <div className="pr-wrap pr-faq-wrap">
            <div className="pr-faq-side">
              <p className="pr-eyebrow">Questions</p>
              <h2 className="pr-h2">
                Before you <em>book.</em>
              </h2>
              <div className="pr-faq-card">
                <p className="pr-faq-card-title">Still unsure?</p>
                <p>Ask Ben directly. He answers every message himself.</p>
                {PRACTICE.contactEmail ? (
                  <a
                    className="pr-faq-mail"
                    href={`mailto:${PRACTICE.contactEmail}`}
                  >
                    {PRACTICE.contactEmail}
                  </a>
                ) : null}
                <Link href="/readings/book" className="pr-cta small">
                  Book a reading
                </Link>
              </div>
              <p className="pr-faq-disclaimer">{PRACTICE_DISCLAIMER}</p>
            </div>
            <div className="pr-faq">
              {FAQ.map((f, i) => (
                <details key={f.q} name="faq" open={i === 0}>
                  <summary>
                    <span className="pr-faq-n">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    {f.q}
                  </summary>
                  <p>{f.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* Final CTA */}
        <section data-section className="pr-section pr-final">
          <FinalOrbit />
          <div className="pr-wrap">
            <p className="pr-eyebrow">
              Everyone wants to know themselves better
            </p>
            <h2 className="pr-h2">
              Start with your <em>chart.</em>
            </h2>
            <div className="pr-actions">
              <Link href="/readings/book" className="pr-cta">
                Book a Reading
              </Link>
              <Link href="/readings/sample" className="pr-btn">
                Explore a Sample Reading
              </Link>
            </div>
          </div>
        </section>
      </main>
      <PracticeFooter />
    </div>
  );
}
