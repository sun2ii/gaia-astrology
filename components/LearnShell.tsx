import Link from "next/link";
import { PracticeNav } from "@/components/practice/PracticeChrome";

/** Where each section of the reference lives on the /learn tabs page. */
const TAB_FOR: Record<string, string> = {
  Planets: "/learn#planets",
  Signs: "/learn#signs",
  Concepts: "/learn#words",
  Placements: "/learn#planets",
  Houses: "/learn#houses",
  Points: "/learn#planets",
};

/** Shared reading layout for the Learn pages: the Gaia sky, the nav, and one article. Server component. */
export function LearnShell({
  children,
  crumbs,
  wide = false,
}: {
  children: React.ReactNode;
  crumbs?: Array<{ href?: string; label: string }>;
  /** The deep pages use the full width (lists and tabs), not a reading column. */
  wide?: boolean;
}) {
  const trail = crumbs ?? [];
  return (
    <div className="pr pr-public pr-doc">
      <PracticeNav />
      <main className="pr-wrap">
        <nav className="pr-crumbs" aria-label="Breadcrumb">
          <Link href="/learn">← Reference</Link>
          {trail.map((c, i) => {
            const href =
              c.href ?? (i < trail.length - 1 ? TAB_FOR[c.label] : undefined);
            return href ? (
              <Link key={i} href={href}>
                {c.label}
              </Link>
            ) : (
              <span key={i}>{c.label}</span>
            );
          })}
        </nav>
        <article className={`learn-article${wide ? " dp" : ""}`}>
          {children}
        </article>
      </main>
    </div>
  );
}

export function Sections({
  sections,
}: {
  sections: Array<{ heading: string; body: string }>;
}) {
  return (
    <>
      {sections.map((s) => (
        <section key={s.heading}>
          <h2>{s.heading}</h2>
          <p>{s.body}</p>
        </section>
      ))}
    </>
  );
}
