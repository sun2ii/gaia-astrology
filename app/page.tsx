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
import { FinalOrbit } from "@/components/practice/HomeVisuals";
import { SITE_URL } from "@/lib/config/site";
import { calculateChart } from "@/lib/practice/chart";
import {
  PRACTICE,
  PRACTICE_DISCLAIMER,
  formatPrice,
} from "@/lib/practice/config";
import { EXTRAS, OFFERINGS } from "@/lib/practice/offerings";
import { CHAPTER_TITLES } from "@/lib/practice/reading";
import { SAMPLE_BIRTH, SAMPLE_NAME } from "@/lib/practice/sample";

/** The founder portrait. If the file is ever removed, the section falls back to the monogram. */
const PORTRAIT = "ben-founder.jpg";
const HAS_PORTRAIT = existsSync(join(process.cwd(), "public", PORTRAIT));

/** The report cover shown on the page is the real one for the sample chart (Ben's own birth, by his choice), calculated at build time. */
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
  title:
    "Gaia · A universe within you · Birth chart readings in the Philippines",
  description:
    "Discover the real sky on the day you were born, free. Then explore your Sun, Moon and Rising sign, or book a private birth chart reading with Ben Basuni.",
  alternates: { canonical: "/" },
  openGraph: {
    title: "Gaia · A universe within you",
    description:
      "Discover the sky on the day you were born. A free birth chart experience and private readings.",
    images: ["/og.png"],
  },
};

const ARRIVAL = [
  {
    n: "01",
    t: "The real sky",
    b: "The stars and planets over your birthplace, at the moment you arrived.",
  },
  {
    n: "02",
    t: "Your birth chart",
    b: "The same sky, mapped onto the twelve signs of the zodiac.",
  },
  {
    n: "03",
    t: "Your Big Three",
    b: "Your Sun, Moon and Rising sign, explained in plain words.",
  },
];

const BIG_THREE = [
  {
    glyph: "☉",
    name: "The Sun",
    title: "Your sense of identity.",
    example: "Pisces Sun",
    line: "You may find yourself imagining possibilities that other people haven't considered.",
    ask: "When do you feel most alive?",
  },
  {
    glyph: "☽",
    name: "The Moon",
    title: "Your emotional world.",
    example: "Cancer Moon",
    line: "You may find you look after your feelings by looking after the people around you.",
    ask: "What do you need at the end of a hard day?",
  },
  {
    glyph: "↑",
    name: "The Rising sign",
    title: "How you approach the world.",
    example: "Virgo Rising",
    line: "People may first meet you as calm and capable, before they see the rest.",
    ask: "What do people assume about you when they first meet you?",
  },
];

const CHAPTERS = [
  {
    n: "01",
    t: "At a glance",
    b: "Your chart, planet by planet: what each part of you is, and how it behaves.",
  },
  {
    n: "02",
    t: "Your elements",
    b: "Your balance of fire, earth, air and water.",
  },
  { n: "03", t: "Your houses", b: "Where in life each part of you shows up." },
  {
    n: "04",
    t: "Flow, blend, friction",
    b: "What comes easily, what runs together, and where you grow.",
  },
  {
    n: "05",
    t: "Your degrees",
    b: "The exact position and dignity of every planet, the nodes, Lilith, Chiron and the asteroids.",
  },
  {
    n: "06",
    t: "Your rulers",
    b: "Which planet runs each area of your life, and what sits on your angles.",
  },
  {
    n: "07",
    t: "Your questions",
    b: "Answered together, with a written summary to keep.",
  },
];

const FAQ = [
  {
    q: "Is astrology scientific?",
    a: "No, and Ben doesn't mind if you think it's nonsense. Gaia keeps three things apart. The positions of the planets are real astronomy, calculated precisely. Their meanings are a tradition thousands of years old. What any of it means to you is yours to decide. A reading is a conversation, not a prediction or a diagnosis.",
  },
  {
    q: "Do I need my exact birth time?",
    a: "It helps. Your rising sign and houses depend on the time to within a few minutes. If you don't know it, you can still explore your sky and book a reading: the Sun and most planets are reliable from the date alone, and Gaia tells you which parts are uncertain rather than guessing them.",
  },
  {
    q: "How does booking and payment work?",
    a: `You send a request with your birth details and when you're free. Ben replies within ${PRACTICE.replyWithin} by email to suggest a time. Your booking is confirmed only after you agree a time and your GCash payment has arrived and been checked by hand. Nothing is charged automatically.`,
  },
  {
    q: "What happens in the session?",
    a: "A private video call. Ben shares his screen and walks through your chart with you, chapter by chapter, with room for your questions. The useful part of a reading is the conversation.",
  },
  {
    q: "Is this therapy or professional advice?",
    a: "No. A reading is not medical, psychological, financial or legal advice. If you are going through something serious, please also speak to a qualified professional.",
  },
  {
    q: "What happens to my birth details?",
    a: "On the free birth chart page, nothing leaves your browser. For a reading, your details are used only to prepare it, stored encrypted, never published and deleted on request. Your report is never shared beyond you without your permission.",
  },
];

function jsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "ProfessionalService",
    name: "Gaia",
    slogan: "A universe within you.",
    url: SITE_URL,
    founder: { "@type": "Person", name: PRACTICE.founder },
    areaServed: "PH",
    availableLanguage: "en",
    makesOffer: OFFERINGS.filter((o) => o.bookable).map((o) => ({
      "@type": "Offer",
      name: o.name,
      price: o.price,
      priceCurrency: "PHP",
      description: o.line,
    })),
  };
}

export default function Home() {
  const cover = sampleCover();
  const chart = OFFERINGS.find((o) => o.id === "chart")!;
  return (
    <div className="pr pr-public pr-home" data-snap="y">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd()) }}
      />
      <SectionSnap />
      <PracticeNav />
      <main>
        {/* ACT I · The universe */}
        <section data-section className="pr-hero">
          <div className="pr-wrap">
            <div>
              <p className="pr-eyebrow">
                Astronomy · Astrology · Self-discovery
              </p>
              <h1 className="pr-display">
                A universe <em>within you.</em>
              </h1>
              <p className="pr-lede">
                Discover the sky on the day you were born. Explore the stories,
                questions and possibilities that make you who you are.
              </p>
              <div className="pr-actions">
                <Link href="/birth-chart" className="pr-cta">
                  Discover My Sky
                </Link>
                <Link href="/readings/book" className="pr-btn">
                  Book a Personal Reading
                </Link>
              </div>
              <p className="pr-note" style={{ marginTop: "1.25rem" }}>
                Free · no sign-up · calculated in your browser
              </p>
            </div>
            <LiveSkyWheel />
          </div>
          <SkyTicker />
        </section>

        {/* ACT II · Your arrival */}
        <section data-section className="pr-section act" id="arrival">
          <div className="pr-wrap act-grid act-grid-arrival">
            <div>
              <p className="act-n">II · Your arrival</p>
              <h2 className="pr-h2 act-oneline">
                The Day You <em>Were Born.</em>
              </h2>
              <p className="pr-lede">
                Enter your birthday and birthplace. Gaia turns the sky back to
                the moment you arrived and shows you what was overhead. Free,
                about a minute, nothing to sign up for.
              </p>
              <div className="pr-actions">
                <Link href="/birth-chart" className="pr-cta">
                  Discover My Sky
                </Link>
              </div>
            </div>
            <ol className="act-arrival">
              {ARRIVAL.map((a) => (
                <li key={a.n}>
                  <span>{a.n}</span>
                  <div>
                    <strong>{a.t}</strong>
                    <small>{a.b}</small>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* ACT III · Your identity */}
        <section data-section className="pr-section act" id="identity">
          <div className="pr-wrap act-centered">
            <p className="act-n">III · Your identity</p>
            <h2 className="pr-h2">
              Meet <em>yourself.</em>
            </h2>
            <p className="pr-lede">
              Most readings begin with three placements. Gaia introduces them
              gently, in possibilities rather than verdicts, and asks you
              whether they fit.
            </p>
            <div className="act-three">
              {BIG_THREE.map((b) => (
                <article key={b.name} className="act-three-card">
                  <span className="act-glyph" aria-hidden="true">
                    {b.glyph}
                  </span>
                  <p className="act-k">{b.name}</p>
                  <h3 className="act-three-title">{b.title}</h3>
                  <p className="act-three-ex">
                    <span>Example · {b.example}</span>
                    &ldquo;{b.line}&rdquo;
                  </p>
                  <p className="act-three-ask">{b.ask}</p>
                </article>
              ))}
            </div>
            <p className="act-creed">
              Astronomy provides the calculations.
              <br />
              Astrology provides a symbolic tradition.
              <br />
              <em>You decide what it means to you.</em>
            </p>
          </div>
        </section>

        {/* ACT IV · Connection */}
        <section data-section className="pr-section act" id="connection">
          <div className="pr-wrap">
            <p className="act-n">IV · Connection</p>
            <h2 className="pr-h2">
              Every person is a world <em>waiting to be understood.</em>
            </h2>
            <div className="act-worlds">
              <Link href="/birth-chart" className="act-world">
                <span className="act-world-n">01</span>
                <h3>Yourself</h3>
                <p>
                  Your identity, strengths, values, contradictions and what you
                  are reaching for.
                </p>
                <span className="act-world-go">Discover your sky →</span>
              </Link>
              <Link
                href="/readings/book?service=relationship"
                className="act-world"
              >
                <span className="act-world-n">02</span>
                <h3>Your relationships</h3>
                <p>
                  Two charts side by side: how you each communicate, show care
                  and handle differences. No compatibility scores, no verdicts.
                </p>
                <span className="act-world-go">
                  Book a relationship reading →
                </span>
              </Link>
              <div className="act-world act-world-soon">
                <span className="act-world-n">03</span>
                <h3>Your family</h3>
                <p>
                  Gentle, age-appropriate conversations about a child&apos;s own
                  world: favourite things, imagination and feelings, with a
                  parent alongside.
                </p>
                <span className="act-world-go">Coming soon</span>
              </div>
            </div>
          </div>
        </section>

        {/* ACT V · The reading */}
        <section data-section className="pr-section act" id="reading">
          <div className="pr-wrap act-reading">
            <div>
              <p className="act-n">V · The reading</p>
              <h2 className="pr-h2 act-oneline">
                30 minutes <em>devoted to you.</em>
              </h2>
              <p className="pr-lede">
                A private conversation about who you are, what matters to you,
                and the questions you&apos;re carrying.
              </p>
              <ol className="act-chapters">
                {CHAPTERS.map((c) => (
                  <li key={c.n}>
                    <span>{c.n}</span>
                    <strong>{c.t}</strong>
                    <small>{c.b}</small>
                  </li>
                ))}
              </ol>
              <div className="pr-actions">
                <Link href="/readings/book?service=chart" className="pr-cta">
                  Book a Personal Reading · {formatPrice(chart.price)}
                </Link>
                <Link href="/readings/sample" className="pr-btn">
                  Explore a sample reading
                </Link>
              </div>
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
              </figure>
            ) : null}
          </div>
        </section>

        {/* The founder */}
        <section data-section className="pr-section act" id="about">
          <div className="pr-wrap pr-about">
            {HAS_PORTRAIT ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                className="pr-portrait"
                src={`/${PORTRAIT}`}
                alt={`${PRACTICE.founder}, founder of Gaia`}
                loading="lazy"
                decoding="async"
              />
            ) : (
              <div className="pr-monogram" aria-hidden="true">
                B
              </div>
            )}
            <div className="act-founder">
              <p className="act-n">The founder</p>
              <h2 className="pr-h2">
                A shared pursuit of <em>understanding.</em>
              </h2>
              <blockquote className="act-quote">
                <p>
                  I built Gaia because I have always been fascinated by two
                  things:
                </p>
                <ul>
                  <li>the universe around us, and</li>
                  <li>the universe within each person.</li>
                </ul>
                <p>
                  Sometimes the most meaningful discoveries begin with someone
                  asking the right question.
                </p>
                <footer>{PRACTICE.founder}</footer>
              </blockquote>
              <ul className="act-creds">
                <li>
                  <span>Philosophy</span>
                  <strong>UC Santa Barbara</strong>
                  <small>
                    Trained to ask good questions, not to hand out easy answers.
                  </small>
                </li>
                <li>
                  <span>Engineering</span>
                  <strong>10+ years</strong>
                  <small>
                    Built the engine behind every Gaia chart, calculated from
                    the real sky.
                  </small>
                </li>
                <li>
                  <span>Astrology</span>
                  <strong>Honest by design</strong>
                  <small>
                    No predictions, no fear, and always clear about what is
                    uncertain.
                  </small>
                </li>
              </ul>
            </div>
          </div>
        </section>

        {/* Offerings */}
        <section data-section className="pr-section act" id="pricing">
          <div className="pr-wrap">
            <p className="act-n">Offerings</p>
            <h2 className="pr-h2">
              Begin free. <em>Go deeper with Ben.</em>
            </h2>
            <Link href="/birth-chart" className="act-free">
              <span>Free</span>
              Start with your sky: the real sky on the day you were born, your
              chart and your Big Three. No sign-up.
              <b>Discover My Sky →</b>
            </Link>
            <div className="act-menu">
              <ul className="act-menu-list">
                {OFFERINGS.map((o) => (
                  <li key={o.id} className={o.id === "chart" ? "featured" : ""}>
                    <div className="act-menu-name">
                      <strong>{o.name}</strong>
                      <small>{o.line}</small>
                    </div>
                    <span className="act-menu-min">{o.minutes} min</span>
                    <span className="act-menu-price">
                      {formatPrice(o.price)}
                    </span>
                    {o.bookable ? (
                      <Link
                        href={`/readings/book?service=${o.id}`}
                        className={
                          o.id === "chart" ? "pr-cta small" : "pr-btn small"
                        }
                        aria-label={`Book: ${o.name}`}
                      >
                        Book
                      </Link>
                    ) : (
                      <span className="pr-note">Soon</span>
                    )}
                  </li>
                ))}
                {EXTRAS.map((x) => (
                  <li key={x.id} className="act-menu-addon">
                    <div className="act-menu-name">
                      <strong>{x.name}</strong>
                      <small>{x.line}</small>
                    </div>
                    <span className="act-menu-min">add-on</span>
                    <span className="act-menu-price">
                      {formatPrice(x.price)}
                    </span>
                    <Link
                      href={`/readings/book?service=chart&extra=${x.id}`}
                      className="pr-btn small"
                      aria-label={`Add to a reading: ${x.name}`}
                    >
                      Add
                    </Link>
                  </li>
                ))}
              </ul>
              <div className="act-member">
                <p className="act-member-flag">
                  First {PRACTICE.membership.foundingSlots} members
                </p>
                <h3>{PRACTICE.membership.name}</h3>
                <p className="act-member-price">
                  {formatPrice(PRACTICE.membership.foundingPrice)}
                  <small>
                    a month · then {formatPrice(PRACTICE.membership.price)}
                  </small>
                </p>
                <ul>
                  {PRACTICE.membership.includes.map((i) => (
                    <li key={i}>{i}</li>
                  ))}
                </ul>
                <Link
                  href="/readings/book?kind=monthly"
                  className="pr-cta small"
                >
                  Become a member
                </Link>
              </div>
            </div>
            <p className="pr-note act-pay">
              Introductory prices. Every booking is a request: it is confirmed
              once Ben agrees a time with you and your GCash payment has been
              checked.
            </p>
          </div>
        </section>

        {/* FAQ */}
        <section data-section className="pr-section" id="faq">
          <div className="pr-wrap pr-faq-wrap">
            <div className="pr-faq-side">
              <p className="act-n">Questions</p>
              <h2 className="pr-h2">
                Before you <em>begin.</em>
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

        {/* ACT VI · The invitation */}
        <section data-section className="pr-section pr-final">
          <FinalOrbit />
          <div className="pr-wrap">
            <p className="act-n">VI · The invitation</p>
            <h2 className="pr-h2">
              Your sky has been <em>waiting.</em>
            </h2>
            <div className="pr-actions">
              <Link href="/birth-chart" className="pr-cta">
                Discover My Sky
              </Link>
              <Link href="/readings/book" className="pr-btn">
                Book a Personal Reading
              </Link>
            </div>
          </div>
        </section>
      </main>
      <PracticeFooter />
    </div>
  );
}
