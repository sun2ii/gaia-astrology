import Link from "next/link";
import { PRACTICE } from "@/lib/practice/config";
import { CosmosBackdrop } from "./CosmosBackdrop";

/** The Gaia mark: a ring, a centre, and one gold body on its orbit (the B1702 instrument mark, made celestial). */
export function GaiaMark({ size = 22 }: { size?: number }) {
  return (
    <svg
      className="gaia-mark"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      aria-hidden="true"
    >
      <circle
        cx="12"
        cy="12"
        r="9.5"
        fill="none"
        stroke="currentColor"
        strokeOpacity="0.55"
        strokeWidth="1"
      />
      <circle
        cx="12"
        cy="12"
        r="5.2"
        fill="none"
        stroke="currentColor"
        strokeOpacity="0.25"
        strokeWidth="1"
        strokeDasharray="1.5 2"
      />
      <circle cx="12" cy="12" r="1.7" fill="currentColor" />
      <g className="gaia-mark-orbit">
        <circle cx="12" cy="2.5" r="2" fill="var(--gold)" />
      </g>
    </svg>
  );
}

/** Public header for the home page and /readings pages. Server component. */
export function PracticeNav({ cta = true }: { cta?: boolean }) {
  return (
    <>
      <CosmosBackdrop />
      <header className="pr-nav">
        <div className="pr-wrap">
          <Link href="/" className="pr-brand">
            <GaiaMark />
            Gaia<small>A universe within you</small>
          </Link>
          <nav className="pr-links" aria-label="Readings">
            <Link href="/birth-chart">Your sky</Link>
            <Link href="/#reading" className="hide-sm">
              Readings
            </Link>
            <Link href="/#pricing" className="hide-sm">
              Pricing
            </Link>
            <Link href="/sky" className="hide-sm">
              Live sky
            </Link>
            {cta ? (
              <Link href="/readings/book" className="pr-cta small">
                Book
              </Link>
            ) : null}
          </nav>
        </div>
      </header>
    </>
  );
}

export function PracticeFooter() {
  return (
    <footer className="pr-footer">
      <div className="pr-wrap">
        <span className="pr-footer-sig">
          <GaiaMark size={18} />
          <span>
            {PRACTICE.brand} · {PRACTICE.tagline} Founded by {PRACTICE.founder}.
            <small>Built by Binary 1702</small>
          </span>
        </span>
        <span>
          <Link href="/readings/privacy">Privacy and consent</Link>
          {PRACTICE.contactEmail ? (
            <>
              {" · "}
              <a href={`mailto:${PRACTICE.contactEmail}`}>
                {PRACTICE.contactEmail}
              </a>
            </>
          ) : null}
        </span>
      </div>
    </footer>
  );
}
