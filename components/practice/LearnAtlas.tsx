"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import type { AtlasItem, AtlasTab } from "@/lib/learn/atlas";
import { HouseIcon } from "./HouseIcon";

/** Element triangles, drawn so they never depend on a font having the alchemy symbols. */
export function ElementGlyph({ el }: { el: string }) {
  const up = el === "fire" || el === "air";
  const bar = el === "air" || el === "earth";
  return (
    <svg
      viewBox="0 0 24 24"
      width="1em"
      height="1em"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={up ? "M12 3.5 21 19.5H3z" : "M12 20.5 21 4.5H3z"} />
      {bar ? <path d={up ? "M7.2 13h9.6" : "M7.2 11h9.6"} /> : null}
    </svg>
  );
}

function Glyph({ g }: { g: string }) {
  if (g.startsWith("house:"))
    return <HouseIcon n={Number(g.slice(6))} className="la-houseicon" />;
  if (g.startsWith("el:")) return <ElementGlyph el={g.slice(3)} />;
  return <>{g}</>;
}

/** Two planets on a circle, the aspect's angle apart, joined by the aspect line. */
function AngleDiagram({ angle, color }: { angle: number; color?: string }) {
  const r = 46;
  const a1 = -90;
  const a2 = -90 + angle;
  const pt = (deg: number) => [
    Math.cos((deg * Math.PI) / 180) * r,
    Math.sin((deg * Math.PI) / 180) * r,
  ];
  const [x1, y1] = pt(a1);
  const [x2, y2] = pt(a2 === a1 ? a1 + 0.0001 : a2);
  const large = angle > 180 ? 1 : 0;
  return (
    <svg className="la-angle" viewBox="-60 -60 120 120" aria-hidden="true">
      <circle r={r} fill="none" stroke="rgba(239,234,223,0.16)" />
      {angle > 0 ? (
        <path
          d={`M${x1} ${y1} A${r} ${r} 0 ${large} 1 ${x2} ${y2}`}
          fill="none"
          stroke={color}
          strokeOpacity="0.5"
          strokeWidth="3"
        />
      ) : null}
      {angle > 0 ? (
        <line
          x1={x1}
          y1={y1}
          x2={x2}
          y2={y2}
          stroke={color}
          strokeWidth="1.4"
        />
      ) : null}
      <circle cx={x1} cy={y1} r={angle === 0 ? 7 : 4.5} fill={color} />
      <circle
        cx={x2}
        cy={y2}
        r="4.5"
        fill="#030409"
        stroke={color}
        strokeWidth="1.5"
      />
      <text y="4" textAnchor="middle" fill="currentColor" fontSize="13">
        {angle}°
      </text>
    </svg>
  );
}

function Detail({ item }: { item: AtlasItem }) {
  return (
    <article className="la-detail" key={item.id}>
      <header className="la-detail-head">
        <span
          className="la-detail-glyph"
          style={{ color: item.color }}
          aria-hidden="true"
        >
          <Glyph g={item.glyph} />
        </span>
        <div>
          <h2 className="la-detail-name">{item.name}</h2>
          <p className="la-detail-lead">{item.lead}</p>
        </div>
        {item.angle !== undefined ? (
          <AngleDiagram angle={item.angle} color={item.color} />
        ) : null}
      </header>

      {item.chips?.length ? (
        <ul className="la-chips">
          {item.chips.map((c) => (
            <li key={c} style={{ borderColor: item.color }}>
              {c}
            </li>
          ))}
        </ul>
      ) : null}

      {item.facts?.length ? (
        <dl className="la-facts">
          {item.facts.map(([k, v]) => (
            <div key={k}>
              <dt>{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
        </dl>
      ) : null}

      {item.blocks.length ? (
        <div className="la-blocks">
          {item.blocks.map((b) => (
            <section key={b.h}>
              <h3>{b.h}</h3>
              <p>{b.body}</p>
            </section>
          ))}
        </div>
      ) : null}

      {item.questions?.length ? (
        <section className="la-questions">
          <h3>Questions to ask</h3>
          <ul>
            {item.questions.map((q) => (
              <li key={q}>&ldquo;{q}&rdquo;</li>
            ))}
          </ul>
        </section>
      ) : null}

      {item.links ? (
        <section className="la-links">
          <h3>{item.links.title}</h3>
          <ul>
            {item.links.items.map((l) =>
              l.href.startsWith("#") ? (
                <li key={l.href}>
                  <a href={l.href}>
                    {l.glyph ? <span aria-hidden="true">{l.glyph}</span> : null}
                    {l.label}
                  </a>
                </li>
              ) : (
                <li key={l.href}>
                  <Link href={l.href}>
                    {l.glyph ? <span aria-hidden="true">{l.glyph}</span> : null}
                    {l.label}
                  </Link>
                </li>
              ),
            )}
          </ul>
        </section>
      ) : null}

      {item.more ? (
        <p className="la-more">
          <Link href={item.more.href}>{item.more.label} →</Link>
        </p>
      ) : null}
    </article>
  );
}

/**
 * The reference: one tab per kind of thing (planets, signs, houses...), one item in focus at a time.
 * The address keeps your place (#signs/virgo), so a link or a bookmark opens exactly that item.
 * Keys: ← → change tab, ↑ ↓ change item.
 */
export function LearnAtlas({ tabs }: { tabs: AtlasTab[] }) {
  const [tabId, setTabId] = useState(tabs[0].id);
  const [picked, setPicked] = useState<Record<string, string>>({});

  const tab = tabs.find((t) => t.id === tabId) ?? tabs[0];
  const itemId = picked[tab.id] ?? tab.items[0].id;
  const item = tab.items.find((i) => i.id === itemId) ?? tab.items[0];

  // Read the address on load and when a #tab/item link inside the page is followed.
  useEffect(() => {
    const read = () => {
      const [t, i] = decodeURIComponent(window.location.hash.slice(1)).split(
        "/",
      );
      const found = tabs.find((x) => x.id === t);
      if (!found) return;
      setTabId(found.id);
      if (i && found.items.some((x) => x.id === i))
        setPicked((p) => ({ ...p, [found.id]: i }));
    };
    read();
    window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
  }, [tabs]);

  const go = useCallback(
    (t: string, i?: string) => {
      const target = tabs.find((x) => x.id === t)!;
      const id = i ?? picked[t] ?? target.items[0].id;
      setTabId(t);
      setPicked((p) => ({ ...p, [t]: id }));
      window.history.replaceState(null, "", `#${t}/${id}`);
    },
    [tabs, picked],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      if (
        el &&
        (el.tagName === "INPUT" ||
          el.tagName === "TEXTAREA" ||
          el.isContentEditable)
      )
        return;
      const ti = tabs.findIndex((t) => t.id === tab.id);
      const ii = tab.items.findIndex((x) => x.id === item.id);
      if (e.key === "ArrowRight") go(tabs[(ti + 1) % tabs.length].id);
      else if (e.key === "ArrowLeft")
        go(tabs[(ti - 1 + tabs.length) % tabs.length].id);
      else if (e.key === "ArrowDown")
        go(tab.id, tab.items[(ii + 1) % tab.items.length].id);
      else if (e.key === "ArrowUp")
        go(
          tab.id,
          tab.items[(ii - 1 + tab.items.length) % tab.items.length].id,
        );
      else return;
      e.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [tabs, tab, item, go]);

  const count = useMemo(() => tab.items.length, [tab]);

  // Keep the chosen item visible in the list (a link can open item 8 of 12).
  useEffect(() => {
    document
      .querySelector(".la-list button.on")
      ?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [tab.id, item.id]);

  return (
    <div className="la">
      <nav className="la-tabs" role="tablist" aria-label="Reference">
        {tabs.map((t) => (
          <button
            key={t.id}
            role="tab"
            aria-selected={t.id === tab.id}
            className={t.id === tab.id ? "on" : ""}
            onClick={() => go(t.id)}
          >
            <span className="la-tab-glyph" aria-hidden="true">
              <Glyph g={t.glyph} />
            </span>
            {t.label}
          </button>
        ))}
        <Link href="/learn/stars" className="la-tab-out">
          Stars ↗
        </Link>
      </nav>

      <div className="la-body">
        <aside className="la-rail">
          <div className="la-rail-head">
            <p className="la-q">{tab.question}</p>
            <p className="la-intro">{tab.intro}</p>
          </div>
          <ul className="la-list" role="listbox" aria-label={tab.label}>
            {tab.items.map((it, n) => (
              <li key={it.id}>
                <button
                  role="option"
                  aria-selected={it.id === item.id}
                  className={it.id === item.id ? "on" : ""}
                  onClick={() => go(tab.id, it.id)}
                >
                  <span
                    className="la-list-glyph"
                    style={{ color: it.color }}
                    aria-hidden="true"
                  >
                    <Glyph g={it.glyph} />
                  </span>
                  <span className="la-list-text">
                    <strong>{it.name}</strong>
                    <small>{it.sub}</small>
                  </span>
                  <span className="la-list-n" aria-hidden="true">
                    {String(n + 1).padStart(2, "0")}
                  </span>
                </button>
              </li>
            ))}
          </ul>
          <p className="la-keys" aria-hidden="true">
            ← → tabs · ↑ ↓ {count} items
          </p>
        </aside>

        <Detail item={item} />
      </div>
    </div>
  );
}
