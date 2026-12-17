"use client";

import { RefLink } from "@/components/learn/RefLink";
import { useMemo, useState } from "react";
import { BODY_INFO, type SolarSystemBodyId } from "@/lib/astronomy/solarSystem";
import type { NatalChart } from "@/lib/astrology/natal";
import { SYNASTRY_THEMES } from "@/lib/astrology/synastry";
import {
  GENERATIONAL_NOTE,
  THEME_INFO,
} from "@/lib/astrology/synastryInterpretations";
import { ZODIAC_SIGNS } from "@/lib/astrology/types";
import { calculateChart } from "@/lib/practice/chart";
import { animalMatch, chineseSign } from "@/lib/practice/chineseZodiac";
import { ELEMENT_INFO, PLANET_NOUN, elementOf } from "@/lib/practice/glance";
import { SIGN_GLYPH } from "@/lib/practice/glyphs";
import {
  ANGLE_WORD,
  TONE_INFO,
  synastryView,
  type Contact,
  type Overlay,
  type PersonSide,
  type Tone,
} from "@/lib/practice/synastryView";
import type { Client, VaultData } from "@/lib/practice/types";
import { Points } from "./ChartGlance";
import { ChartWheel } from "./ChartWheel";
import { HouseIcon } from "./HouseIcon";
import { wheelFromChart } from "./wheelProps";

const first = (name: string) => name.trim().split(/\s+/)[0] || name;
const pos = (s: string) => (/s$/i.test(s) ? `${s}'` : `${s}'s`);
const key = (c: Pick<Contact, "a" | "b">) => `${c.a}-${c.b}`;

/**
 * Synastry: this client's chart against another person's, both kept in the studio.
 *
 *   both charts (overlaid bi-wheel, or side by side)
 *   → the two people next to each other (big three, elements)
 *   → the strongest contacts, each one a plain sentence
 *   → five relationship themes with their flow / blend / friction balance
 *   → where each person lands in the other's houses
 *   → Chinese zodiac pairing and three questions for the two of them
 */
export function Compare({
  data,
  client,
  otherId: fixedId,
}: {
  data: VaultData;
  client: Client;
  /** Set by the two-person view at the top of the client page: no picker, both charts already shown. */
  otherId?: string;
}) {
  const others = useMemo(
    () =>
      data.clients
        .filter((c) => c.id !== client.id)
        .map((c) => ({ c, r: calculateChart(c.birth) }))
        .filter((x) => x.r.ok),
    [data.clients, client.id],
  );
  const [pickedId, setOtherId] = useState("");
  const otherId = fixedId ?? pickedId;
  const embedded = fixedId !== undefined;
  const [view, setView] = useState<"overlay" | "side">("overlay");
  const [lit, setLit] = useState<string | null>(null);
  const me = useMemo(() => calculateChart(client.birth), [client.birth]);
  const pick = others.find((x) => x.c.id === otherId);

  const A = first(client.name);
  const B = pick ? first(pick.c.name) : "";

  const result = useMemo(() => {
    if (!pick || !me.ok || !pick.r.ok) return null;
    const v = synastryView(A, me.chart, B, pick.r.chart);
    const themes = SYNASTRY_THEMES.map((t) => {
      const list = v.contacts.filter((c) => c.theme === t);
      return {
        theme: t,
        list,
        flow: list.filter((c) => c.tone === "flow").length,
        blend: list.filter((c) => c.tone === "blend").length,
        friction: list.filter((c) => c.tone === "friction").length,
      };
    });
    const match = animalMatch(
      chineseSign(me.chart.birth.instant).animal,
      chineseSign(pick.r.chart.birth.instant).animal,
    );
    const easiest = themes
      .filter((t) => t.list.length)
      .sort(
        (x, y) =>
          y.flow + y.blend - y.friction - (x.flow + x.blend - x.friction),
      )[0];
    const hardest = themes
      .filter((t) => t.friction)
      .sort((x, y) => y.friction - x.friction)[0];
    return { v, themes, match, easiest, hardest, a: me.chart, b: pick.r.chart };
  }, [pick, me, A, B]);

  if (!me.ok) return null;

  return (
    <div className="sx">
      {embedded ? null : (
        <div className="sx-pick">
          <p className="pr-note" style={{ margin: 0 }}>
            Compatibility (synastry) lays two birth charts over each other. The
            other person needs to be in the studio too, with their birth details
            (no booking needed).
          </p>
          {others.length ? (
            <label className="pr-field">
              <span>Compare {A} with</span>
              <select
                value={otherId}
                onChange={(e) => setOtherId(e.target.value)}
              >
                <option value="">Choose a person…</option>
                {others.map(({ c }) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>
          ) : (
            <p className="pr-note">
              No one else in the studio has complete birth details yet.
            </p>
          )}
        </div>
      )}

      {result ? (
        <>
          {/* 1. Both charts and both people. */}
          <section className="sx-top">
            <div className="sx-charts">
              {embedded ? null : (
                <div className="sx-toggle no-print" role="tablist">
                  <button
                    type="button"
                    className={view === "overlay" ? "on" : ""}
                    onClick={() => setView("overlay")}
                  >
                    Overlaid
                  </button>
                  <button
                    type="button"
                    className={view === "side" ? "on" : ""}
                    onClick={() => setView("side")}
                  >
                    Side by side
                  </button>
                </div>
              )}
              {view === "overlay" ? (
                <>
                  <BiWheel
                    a={result.a}
                    b={result.b}
                    contacts={result.v.contacts}
                    lit={lit}
                    onLit={setLit}
                  />
                  <p className="sx-legend">
                    <span>
                      <i className="sx-dot a" /> inner ring: {A}
                    </span>
                    <span>
                      <i className="sx-dot b" /> outer ring: {B}
                    </span>
                    {(["flow", "blend", "friction"] as Tone[]).map((t) => (
                      <span key={t}>
                        <i
                          className="sx-line"
                          style={{ background: TONE_INFO[t].color }}
                        />{" "}
                        {TONE_INFO[t].label}
                      </span>
                    ))}
                  </p>
                </>
              ) : (
                <div className="sx-side">
                  {[
                    { n: A, c: result.a },
                    { n: B, c: result.b },
                  ].map(({ n, c }) => (
                    <figure key={n}>
                      <ChartWheel
                        {...wheelFromChart(c)}
                        links
                        houseIcons
                        hideDegrees
                        label={`${n}'s chart`}
                      />
                      <figcaption>{n}</figcaption>
                    </figure>
                  ))}
                </div>
              )}
            </div>

            <div className="sx-people">
              <div className="sx-pair">
                <Person p={result.v.A} who="a" />
                <span className="sx-amp" aria-hidden="true">
                  &amp;
                </span>
                <Person p={result.v.B} who="b" />
              </div>
              <ElementsCompare A={result.v.A} B={result.v.B} />
              <Points points={result.v.elementPoints} />
              <div className="sx-tones">
                {(["flow", "blend", "friction"] as Tone[]).map((t) => (
                  <div
                    key={t}
                    style={
                      { "--tc": TONE_INFO[t].color } as React.CSSProperties
                    }
                  >
                    <strong>{result.v.tones[t]}</strong>
                    <span>{TONE_INFO[t].label}</span>
                    <small>{TONE_INFO[t].about}</small>
                  </div>
                ))}
              </div>
              <p className="sx-chinese">
                <span>Chinese zodiac</span> {result.match.text}
              </p>
            </div>
          </section>

          {/* 2. The strongest contacts. */}
          <section className="sx-block">
            <h3>The strongest connections</h3>
            <p className="sx-sub">
              The tightest angles between {pos(A)} planets and {pos(B)}. Hover
              one to find its line on the wheel.
            </p>
            <ol className="sx-contacts">
              {result.v.contacts.slice(0, 6).map((c) => (
                <ContactRow
                  key={key(c)}
                  c={c}
                  A={A}
                  B={B}
                  lit={lit === key(c)}
                  onLit={setLit}
                />
              ))}
            </ol>
          </section>

          {/* 3. Themes. */}
          <section className="sx-block">
            <h3>Five parts of the relationship</h3>
            <div className="sx-themes">
              {result.themes.map((t) => {
                const total = t.list.length;
                return (
                  <div key={t.theme} className="sx-theme">
                    <p className="sx-theme-head">
                      <span aria-hidden="true">{THEME_INFO[t.theme].icon}</span>
                      {THEME_INFO[t.theme].title}
                      <em>
                        {total
                          ? `${total} contact${total > 1 ? "s" : ""}`
                          : "none"}
                      </em>
                    </p>
                    <div className="sx-bar" aria-hidden="true">
                      {(["flow", "blend", "friction"] as Tone[]).map((tone) =>
                        t[tone] ? (
                          <i
                            key={tone}
                            style={{
                              flex: t[tone],
                              background: TONE_INFO[tone].color,
                            }}
                          />
                        ) : null,
                      )}
                    </div>
                    {total ? (
                      <ul>
                        {t.list.slice(0, 2).map((c) => (
                          <li
                            key={key(c)}
                            onMouseEnter={() => setLit(key(c))}
                            onMouseLeave={() => setLit(null)}
                          >
                            <Glyphs c={c} /> {c.sentence}
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="sx-empty">{THEME_INFO[t.theme].empty}</p>
                    )}
                  </div>
                );
              })}
            </div>
          </section>

          {/* 4. Houses: where each person lands in the other's life. */}
          {result.v.bInA || result.v.aInB ? (
            <section className="sx-block">
              <h3>Where you land in each other&rsquo;s life</h3>
              <p className="sx-sub">
                Each person&rsquo;s planets fall into the other&rsquo;s houses:
                the area of life the other person feels them in.
              </p>
              <div className="sx-overlays">
                {result.v.bInA ? (
                  <OverlayList
                    title={`${pos(B)} planets in ${pos(A)} houses`}
                    who={B}
                    host={A}
                    list={result.v.bInA}
                  />
                ) : null}
                {result.v.aInB ? (
                  <OverlayList
                    title={`${pos(A)} planets in ${pos(B)} houses`}
                    who={A}
                    host={B}
                    list={result.v.aInB}
                  />
                ) : null}
              </div>
            </section>
          ) : null}

          {/* 5. Questions. */}
          <section className="sx-block">
            <h3>Questions for the two of them</h3>
            <ol className="sg-questions">
              {result.easiest ? (
                <li>
                  <strong>What has always come easily between you?</strong>
                  <p>
                    <em>Listen for:</em>{" "}
                    {THEME_INFO[result.easiest.theme].title.toLowerCase()}, the
                    smoothest part of this pairing.
                  </p>
                </li>
              ) : null}
              {result.hardest ? (
                <li>
                  <strong>
                    Where do you most often rub each other the wrong way?
                  </strong>
                  <p>
                    <em>Listen for:</em>{" "}
                    {THEME_INFO[result.hardest.theme].title.toLowerCase()},
                    where this pairing has the most friction.
                  </p>
                </li>
              ) : null}
              <li>
                <strong>
                  What does each of you need from the other that you rarely ask
                  for?
                </strong>
                <p>
                  <em>Listen for:</em> whether each can name the other&rsquo;s
                  need, not only their own.
                </p>
              </li>
            </ol>
            <p className="pr-note">{GENERATIONAL_NOTE}</p>
          </section>
        </>
      ) : null}
    </div>
  );
}

function Person({ p, who }: { p: PersonSide; who: "a" | "b" }) {
  const chip = (label: string, sign: string) => (
    <span>
      <RefLink
        sign={sign}
        style={{ color: ELEMENT_INFO[elementOf(sign as never)].color }}
      >
        {SIGN_GLYPH[sign as keyof typeof SIGN_GLYPH]} {sign}
      </RefLink>{" "}
      <small>{label}</small>
    </span>
  );
  return (
    <div className={`sx-person ${who}`}>
      <strong>{p.name}</strong>
      {chip("Sun", p.sun)}
      {chip("Moon", p.moon)}
      {p.rising ? (
        chip("Rising", p.rising)
      ) : (
        <span className="sx-muted">Rising unknown</span>
      )}
    </div>
  );
}

function ElementsCompare({ A, B }: { A: PersonSide; B: PersonSide }) {
  const max = Math.max(
    ...A.elements.map((e) => e.count),
    ...B.elements.map((e) => e.count),
    1,
  );
  return (
    <div className="sx-els">
      {A.elements.map((ea, i) => {
        const eb = B.elements[i];
        const col = ELEMENT_INFO[ea.element].color;
        return (
          <div
            key={ea.element}
            className="sx-el"
            style={{ "--el": col } as React.CSSProperties}
          >
            <span className="sx-el-a">
              <b>{ea.count}</b>
              <i style={{ width: `${(ea.count / max) * 100}%` }} />
            </span>
            <span className="sx-el-name">{ea.element}</span>
            <span className="sx-el-b">
              <i style={{ width: `${(eb.count / max) * 100}%` }} />
              <b>{eb.count}</b>
            </span>
          </div>
        );
      })}
    </div>
  );
}

function Glyphs({ c }: { c: Contact }) {
  return (
    <span className="sx-glyphs" aria-hidden="true">
      <b style={{ color: `var(--p-${c.a})` }}>{BODY_INFO[c.a].symbol}</b>
      <em style={{ color: TONE_INFO[c.tone].color }}>{c.symbol}</em>
      <b style={{ color: `var(--p-${c.b})` }}>{BODY_INFO[c.b].symbol}</b>
    </span>
  );
}

function ContactRow({
  c,
  A,
  B,
  lit,
  onLit,
}: {
  c: Contact;
  A: string;
  B: string;
  lit: boolean;
  onLit: (k: string | null) => void;
}) {
  return (
    <li
      className={`sx-contact${lit ? " lit" : ""}`}
      style={{ "--tc": TONE_INFO[c.tone].color } as React.CSSProperties}
      onMouseEnter={() => onLit(key(c))}
      onMouseLeave={() => onLit(null)}
    >
      <span className="sx-c-side">
        <b style={{ color: `var(--p-${c.a})`, borderColor: `var(--p-${c.a})` }}>
          {BODY_INFO[c.a].symbol}
        </b>
        <span>
          <strong>
            {pos(A)} {BODY_INFO[c.a].name}
          </strong>
          <small>{PLANET_NOUN[c.a]}</small>
        </span>
      </span>
      <span className="sx-c-angle">
        <em>{c.symbol}</em>
        <small>{ANGLE_WORD[c.name]}</small>
      </span>
      <span className="sx-c-side">
        <b style={{ color: `var(--p-${c.b})`, borderColor: `var(--p-${c.b})` }}>
          {BODY_INFO[c.b].symbol}
        </b>
        <span>
          <strong>
            {pos(B)} {BODY_INFO[c.b].name}
          </strong>
          <small>{PLANET_NOUN[c.b]}</small>
        </span>
      </span>
      <span className="sx-c-tone">
        {TONE_INFO[c.tone].label}
        <small>{c.orb.toFixed(1)}° off exact</small>
      </span>
      <p className="sx-c-text">{c.sentence}</p>
    </li>
  );
}

function OverlayList({
  title,
  who,
  host,
  list,
}: {
  title: string;
  who: string;
  host: string;
  list: Overlay[];
}) {
  return (
    <div className="sx-overlay">
      <h4>{title}</h4>
      <ul>
        {list.map((o) => (
          <li key={o.body}>
            <b style={{ color: `var(--p-${o.body})` }}>
              {BODY_INFO[o.body].symbol}
            </b>
            <span>
              {pos(who)} {PLANET_NOUN[o.body]}
            </span>
            <span className="sx-arrow" aria-hidden="true">
              →
            </span>
            <span className="sx-house">
              <RefLink house={o.house}>
                <HouseIcon n={o.house} /> {pos(host)} house {o.house} ·{" "}
                {o.houseName}
              </RefLink>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/**
 * Both charts on one wheel: person A on the inner ring, person B on the outer ring, and a line for
 * every contact between them, coloured by flow / blend / friction. Oriented on A's rising sign.
 */
function BiWheel({
  a,
  b,
  contacts,
  lit,
  onLit,
}: {
  a: NatalChart;
  b: NatalChart;
  contacts: Contact[];
  lit: string | null;
  onLit: (k: string | null) => void;
}) {
  const origin = a.angles?.ascendant.longitude ?? 0;
  const ang = (lon: number) => ((180 + (lon - origin)) * Math.PI) / 180;
  const xy = (lon: number, r: number) =>
    [r * Math.cos(ang(lon)), -r * Math.sin(ang(lon))] as const;
  const R = { sign0: 222, sign1: 250, b: 200, mid: 178, a: 152, core: 128 };

  // Glyphs close together are nudged apart (at least 8°) so each stays readable.
  const spread = (planets: NatalChart["planets"]) => {
    const list = [...planets]
      .sort((x, y) => x.longitude - y.longitude)
      .map((p) => ({ id: p.body, lon: p.longitude, at: p.longitude }));
    for (let pass = 0; pass < 4; pass++)
      for (let i = 1; i < list.length; i++)
        if (list[i].at - list[i - 1].at < 8) list[i].at = list[i - 1].at + 8;
    return list;
  };
  const arc = (r0: number, r1: number, l0: number, l1: number) => {
    const [x0, y0] = xy(l0, r1);
    const [x1, y1] = xy(l1, r1);
    const [x2, y2] = xy(l1, r0);
    const [x3, y3] = xy(l0, r0);
    return `M${x0},${y0} A${r1},${r1} 0 0 0 ${x1},${y1} L${x2},${y2} A${r0},${r0} 0 0 1 ${x3},${y3} Z`;
  };
  const lines = contacts.slice(0, 14);
  const pa = (id: SolarSystemBodyId) =>
    a.planets.find((p) => p.body === id)!.longitude;
  const pb = (id: SolarSystemBodyId) =>
    b.planets.find((p) => p.body === id)!.longitude;

  return (
    <svg
      className="sx-wheel"
      viewBox="-262 -262 524 524"
      role="img"
      aria-label="Both charts overlaid"
    >
      {ZODIAC_SIGNS.map((s, i) => {
        const col = ELEMENT_INFO[elementOf(s)].color;
        const [gx, gy] = xy(i * 30 + 15, (R.sign0 + R.sign1) / 2);
        return (
          <g key={s}>
            <path
              d={arc(R.sign0, R.sign1, i * 30, i * 30 + 30)}
              fill={col}
              fillOpacity={0.1}
              stroke="rgba(239,234,223,0.18)"
            />
            <text
              x={gx}
              y={gy}
              fill={col}
              fontSize="15"
              textAnchor="middle"
              dominantBaseline="central"
            >
              {SIGN_GLYPH[s]}
            </text>
          </g>
        );
      })}
      <circle
        r={R.sign0}
        fill="rgba(185,166,255,0.05)"
        stroke="rgba(239,234,223,0.2)"
      />
      <circle
        r={R.mid}
        fill="rgba(233,203,142,0.05)"
        stroke="rgba(239,234,223,0.2)"
      />
      <circle r={R.core} fill="#07080c" stroke="rgba(239,234,223,0.25)" />
      {lines.map((c) => {
        const k = key(c);
        const [x1, y1] = xy(pa(c.a), R.core);
        const [x2, y2] = xy(pb(c.b), R.core);
        const on = lit === null || lit === k;
        return (
          <line
            key={k}
            x1={x1}
            y1={y1}
            x2={x2}
            y2={y2}
            stroke={TONE_INFO[c.tone].color}
            strokeWidth={lit === k ? 3 : 1.6}
            strokeOpacity={on ? Math.max(0.35, 1 - c.orb / 8) : 0.08}
            onMouseEnter={() => onLit(k)}
            onMouseLeave={() => onLit(null)}
            style={{ cursor: "pointer" }}
          />
        );
      })}
      {[
        { list: spread(a.planets), r: R.a, tick: R.core },
        { list: spread(b.planets), r: R.b, tick: R.mid },
      ].map(({ list, r, tick }, ring) =>
        list.map((p) => {
          const [gx, gy] = xy(p.at, r);
          const [t0x, t0y] = xy(p.lon, tick);
          const [t1x, t1y] = xy(p.lon, tick + 8);
          const dim = lit !== null && !lit.split("-")[ring].includes(p.id);
          return (
            <g key={`${ring}-${p.id}`} opacity={dim ? 0.3 : 1}>
              <line
                x1={t0x}
                y1={t0y}
                x2={t1x}
                y2={t1y}
                stroke={`var(--p-${p.id})`}
              />
              <text
                x={gx}
                y={gy}
                fill={`var(--p-${p.id})`}
                fontSize="17"
                textAnchor="middle"
                dominantBaseline="central"
              >
                {BODY_INFO[p.id].symbol}
              </text>
            </g>
          );
        }),
      )}
    </svg>
  );
}
