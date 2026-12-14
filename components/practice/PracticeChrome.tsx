import Link from "next/link";
import { PRACTICE } from "@/lib/practice/config";

/** Public header for the home page and /readings pages. Server component. */
export function PracticeNav({ cta = true }: { cta?: boolean }) {
  return (
    <header className="pr-nav">
      <div className="pr-wrap">
        <Link href="/" className="pr-brand">
          Gaia<small>Readings</small>
        </Link>
        <nav className="pr-links" aria-label="Readings">
          <Link href="/#how" className="hide-sm">
            How it works
          </Link>
          <Link href="/#pricing" className="hide-sm">
            Pricing
          </Link>
          <Link href="/readings/sample" className="hide-sm">
            Sample
          </Link>
          <Link href="/sky">Live sky</Link>
          {cta ? (
            <Link href="/readings/book" className="pr-cta small">
              Book
            </Link>
          ) : null}
        </nav>
      </div>
    </header>
  );
}

export function PracticeFooter() {
  return (
    <footer className="pr-footer">
      <div className="pr-wrap">
        <span>
          {PRACTICE.brand} · {PRACTICE.tagline} Founded by {PRACTICE.founder}.
        </span>
        <span>
          <Link href="/readings/privacy">Privacy and consent</Link>
          {PRACTICE.contactEmail ? (
            <>
              {" · "}
              <a href={`mailto:${PRACTICE.contactEmail}`}>{PRACTICE.contactEmail}</a>
            </>
          ) : null}
        </span>
      </div>
    </footer>
  );
}
