import Link from "next/link";

/**
 * Building blocks for the deep reference pages (one per sign, house and chart point).
 * Same browsing pattern as the studio: a short overview on top, then tabs, one list per tab,
 * every row one plain line. Server-rendered; the tabs themselves are the client MoreTabs.
 */

export function DeepHead({
  eyebrow,
  glyph,
  title,
  lead,
  color,
}: {
  eyebrow: string;
  glyph: React.ReactNode;
  title: string;
  lead: string;
  color?: string;
}) {
  return (
    <header
      className="dp-head"
      style={color ? ({ "--dc": color } as React.CSSProperties) : undefined}
    >
      <p className="eyebrow">{eyebrow}</p>
      <h1>
        <span className="dp-glyph">{glyph}</span> {title}
      </h1>
      <p className="dp-lead">{lead}</p>
    </header>
  );
}

export function FactChips({ facts }: { facts: [string, React.ReactNode][] }) {
  return (
    <dl className="dp-facts">
      {facts.map(([k, v]) => (
        <div key={k}>
          <dt>{k}</dt>
          <dd>{v}</dd>
        </div>
      ))}
    </dl>
  );
}

export type Row = {
  key: string;
  mark: React.ReactNode;
  color?: string;
  title: string;
  href?: string;
  text: string;
};

/** One line per item: a symbol, a name (linked when there is a page), and the plain sentence. */
export function LineRows({ rows }: { rows: Row[] }) {
  return (
    <ul className="dp-rows">
      {rows.map((r) => (
        <li
          key={r.key}
          style={
            r.color ? ({ "--rc": r.color } as React.CSSProperties) : undefined
          }
        >
          <span className="dp-mark">{r.mark}</span>
          <span className="dp-name">
            {r.href ? <Link href={r.href}>{r.title}</Link> : r.title}
          </span>
          <span className="dp-text">{r.text}</span>
        </li>
      ))}
    </ul>
  );
}

/** Short lists of plain bullets with a label: "Questions to ask", "Mistakes to avoid". */
export function BulletBlock({
  title,
  items,
}: {
  title: string;
  items: string[];
}) {
  return (
    <div className="dp-block">
      <h3>{title}</h3>
      <ul>
        {items.map((x) => (
          <li key={x}>{x}</li>
        ))}
      </ul>
    </div>
  );
}

/** All twelve siblings in a strip, the current one marked: jump sideways without going back. */
export function SiblingStrip({
  items,
}: {
  items: { href: string; glyph: React.ReactNode; label: string; on: boolean }[];
}) {
  return (
    <nav className="dp-strip" aria-label="Browse">
      {items.map((x) => (
        <Link
          key={x.href}
          href={x.href}
          className={x.on ? "on" : ""}
          aria-current={x.on ? "page" : undefined}
        >
          <b>{x.glyph}</b>
          <span>{x.label}</span>
        </Link>
      ))}
    </nav>
  );
}
