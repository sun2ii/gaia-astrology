"use client";

import { useState } from "react";
import { HOUSE_ICON } from "./HouseIcon";
import { refHref, useRefTarget } from "@/components/learn/RefLink";
import { BODY_INFO, type SolarSystemBodyId } from "@/lib/astronomy/solarSystem";
import { SIGN_MEANING } from "@/lib/astrology/interpretations";
import { ALWAYS_BACKWARDS, POINT_INFO, type ChartPointId } from "@/lib/astrology/points";
import type { AspectName } from "@/lib/astrology/types";
import { ZODIAC_SIGNS, type ZodiacSign } from "@/lib/astrology/types";
import { SIGN_GLYPH } from "@/lib/practice/glyphs";
import type { Highlight } from "@/lib/practice/reading";
import { STANDS_FOR, swapVoice } from "@/lib/practice/glance";
import { HOUSE_SHORT } from "@/lib/practice/sampleStory";

export type WheelBody = {
  id: SolarSystemBodyId;
  longitude: number;
  retrograde?: boolean;
  sign?: string;
};
/** A chart point that is not a planet (nodes, Lilith, Chiron, asteroids). Drawn smaller, in the same ring. */
export type WheelPoint = {
  id: ChartPointId;
  longitude: number;
  retrograde?: boolean;
  sign?: string;
};
export type WheelAspect = {
  a: SolarSystemBodyId;
  b: SolarSystemBodyId;
  name: AspectName;
};

type Props = {
  bodies: WheelBody[];
  /** North Node, Chiron and Pallas, when the chart has them. */
  points?: WheelPoint[];
  aspects?: WheelAspect[];
  /** Ecliptic longitudes of the angles; omitted when the birth time is unknown. */
  ascendant?: number;
  midheaven?: number;
  /** House cusps (the longitude where each house begins), house 1 first. */
  houseCusps?: number[];
  highlight?: Highlight;
  onSelectBody?: (id: SolarSystemBodyId) => void;
  /** Called with a body while the pointer (or keyboard focus) is on it, and with null when it leaves. */
  onHoverBody?: (id: SolarSystemBodyId | null) => void;
  selected?: SolarSystemBodyId | null;
  /** One sign to pick out on the outer ring; the others dim. */
  focusSign?: ZodiacSign | null;
  onHoverSign?: (sign: ZodiacSign | null) => void;
  onHoverHouse?: (house: number | null) => void;
  /** Signs, houses (and planets with no other click) open their reference pages. */
  links?: boolean;
  /** Colour the lines as flow (green) / blend (gold) / friction (red), like the rest of the studio. */
  toned?: boolean;
  /** Called with the two planets of a line while the pointer is on it. */
  onHoverAspect?: (pair: [SolarSystemBodyId, SolarSystemBodyId] | null) => void;
  /** Draw each house as its area-of-life icon instead of its number. */
  houseIcons?: boolean;
  /** Leave the degree numbers off the planets. */
  hideDegrees?: boolean;
  /** Draw every planet inside a dashed ring: the mark for "today's sky", as opposed to a birth chart. */
  ringed?: boolean;
  label?: string;
  className?: string;
};

const R_OUT = 190;
const R_SIGN = 158;
const R_HOUSE = 138;
const R_BODY = 116;
const R_ASPECT = 92;
const DEG = Math.PI / 180;

/**
 * A natal wheel. Orientation follows the tradition: the Ascendant sits on the
 * left (east), the zodiac runs counter-clockwise. Without an Ascendant, 0° Aries
 * sits on the left. Pure SVG, so it prints crisply and scales to any size.
 */
export function ChartWheel({
  bodies,
  points = [],
  aspects = [],
  ascendant,
  midheaven,
  houseCusps,
  highlight,
  onSelectBody,
  onHoverBody,
  selected,
  focusSign,
  onHoverSign,
  onHoverHouse,
  houseIcons,
  hideDegrees,
  ringed,
  label,
  className,
  links,
  toned,
  onHoverAspect,
}: Props) {
  const target = useRefTarget();
  /** The planet under the mouse: shown as a small label card on the wheel. */
  const [tip, setTip] = useState<SolarSystemBodyId | null>(null);
  const [pointTip, setPointTip] = useState<ChartPointId | null>(null);
  const houseAt = (lon: number): number | null => {
    if (!houseCusps || houseCusps.length !== 12) return null;
    for (let i = 0; i < 12; i++) {
      const start = houseCusps[i];
      const span = (houseCusps[(i + 1) % 12] - start + 360) % 360;
      if ((lon - start + 360) % 360 < span) return i + 1;
    }
    return null;
  };
  const open = (href: string) => {
    if (target === "_blank") window.open(href, "_blank", "noreferrer");
    else window.location.assign(href);
  };
  const origin = ascendant ?? 0;
  const angleOf = (lon: number) => (180 + (lon - origin)) * DEG;
  const xy = (lon: number, r: number): [number, number] => [
    r * Math.cos(angleOf(lon)),
    -r * Math.sin(angleOf(lon)),
  ];

  const hasHl = Boolean(
    highlight &&
    (highlight.bodies?.length ?? 0) +
      (highlight.angles?.length ?? 0) +
      (highlight.houses?.length ?? 0) +
      (highlight.aspects?.length ?? 0),
  );
  const litBody = (id: SolarSystemBodyId) =>
    !hasHl || highlight?.bodies?.includes(id) || selected === id;
  const litAspect = (a: WheelAspect) =>
    !hasHl ||
    highlight?.aspects?.some(
      ([x, y]) => (x === a.a && y === a.b) || (x === a.b && y === a.a),
    );
  const litHouse = (n: number) => highlight?.houses?.includes(n);
  const litAngle = (k: "asc" | "mc") =>
    !hasHl || highlight?.angles?.includes(k);

  // Where each glyph is drawn. Planets close together are spread apart so they stay readable,
  // but a glyph never crosses a sign boundary or a house cusp: a planet at 29° Aries is drawn
  // inside the Aries slice, and a planet just short of a house cusp stays on its own side of
  // the line. The tick on the ring still marks the exact position.
  const spread = (list: { id: string; longitude: number }[]) => {
    const out = new Map<string, number>();
    const norm = (lon: number) => ((lon % 360) + 360) % 360;
    // Every edge a glyph must not cross, in order. 0° is always one, so no slot wraps past 360°.
    const edges = [
      ...new Set([
        ...Array.from({ length: 12 }, (_, i) => i * 30),
        ...(houseCusps ?? []).map(norm),
      ]),
    ].sort((x, y) => x - y);
    const slotOf = (lon: number) => {
      let k = 0;
      while (k + 1 < edges.length && edges[k + 1] <= lon) k++;
      return k;
    };
    const bySlot = new Map<number, { id: string; longitude: number }[]>();
    for (const item of list) {
      const k = slotOf(norm(item.longitude));
      bySlot.set(k, [...(bySlot.get(k) ?? []), item]);
    }
    for (const [k, group] of bySlot) {
      group.sort((x, y) => norm(x.longitude) - norm(y.longitude));
      const start = edges[k];
      const end = edges[k + 1] ?? 360;
      const pad = Math.min(4, (end - start) / 4);
      const lo = start + pad;
      const hi = end - pad;
      const gap =
        group.length > 1 ? Math.min(8, (hi - lo) / (group.length - 1)) : 0;
      const pos = group.map((item) =>
        Math.min(hi, Math.max(lo, norm(item.longitude))),
      );
      for (let n = 1; n < pos.length; n++)
        if (pos[n] - pos[n - 1] < gap) pos[n] = pos[n - 1] + gap;
      if (pos[pos.length - 1] > hi) {
        pos[pos.length - 1] = hi;
        for (let n = pos.length - 2; n >= 0; n--)
          if (pos[n + 1] - pos[n] < gap) pos[n] = pos[n + 1] - gap;
      }
      group.forEach((item, n) => out.set(item.id, pos[n]));
    }
    return out;
  };
  // Planets and points share the ring, so they are spread together and never overlap.
  const display = spread([...bodies, ...points]);

  const bodyLon = new Map(bodies.map((b) => [b.id, b.longitude]));

  return (
    <svg
      className={`wheel${toned ? " toned" : ""}${hasHl ? " has-highlight" : ""}${focusSign ? " has-sign-focus" : ""}${className ? ` ${className}` : ""}`}
      viewBox="-200 -200 400 400"
      role="img"
      aria-label={label ?? "Birth chart wheel"}
    >
      <circle className="wheel-ring" r={R_OUT} />
      <circle className="wheel-ring" r={R_SIGN} />
      <circle className="wheel-ring faint" r={R_HOUSE} />
      <circle className="wheel-ring faint" r={R_ASPECT} />

      {/* Zodiac band: 12 signs */}
      {ZODIAC_SIGNS.map((s, i) => {
        const [x1, y1] = xy(i * 30, R_SIGN);
        const [x2, y2] = xy(i * 30, R_OUT);
        const [gx, gy] = xy(i * 30 + 15, (R_SIGN + R_OUT) / 2);
        const el = SIGN_MEANING[s].element;
        // A band segment tinted by the sign's element: fire, earth, air or water.
        const band = `M${xy(i * 30, R_SIGN).join(",")} A${R_SIGN},${R_SIGN} 0 0 0 ${xy(i * 30 + 30, R_SIGN).join(",")} L${xy(i * 30 + 30, R_OUT).join(",")} A${R_OUT},${R_OUT} 0 0 1 ${xy(i * 30, R_OUT).join(",")} Z`;
        return (
          <g
            key={s}
            className={`wheel-sign el-${el}${focusSign === s ? " focus" : ""}${onHoverSign || links ? " hoverable" : ""}${links ? " linked" : ""}`}
            onClick={links ? () => open(refHref({ sign: s })) : undefined}
            onMouseEnter={onHoverSign ? () => onHoverSign(s) : undefined}
            onMouseLeave={onHoverSign ? () => onHoverSign(null) : undefined}
          >
            <path className="wheel-sign-fill" d={band} />
            <line x1={x1} y1={y1} x2={x2} y2={y2} />
            <text x={gx} y={gy}>
              {SIGN_GLYPH[s]}
              <title>{links ? `${s}: open its page` : s}</title>
            </text>
          </g>
        );
      })}

      {/* Degree ticks every 10° */}
      {Array.from({ length: 36 }, (_, i) => {
        const [x1, y1] = xy(i * 10, R_SIGN);
        const [x2, y2] = xy(i * 10, R_SIGN + 5);
        return (
          <line
            key={i}
            className="wheel-tick"
            x1={x1}
            y1={y1}
            x2={x2}
            y2={y2}
          />
        );
      })}

      {/* Houses */}
      {houseCusps?.map((cusp, i) => {
        const n = i + 1;
        const [x1, y1] = xy(cusp, R_ASPECT);
        const [x2, y2] = xy(cusp, R_SIGN);
        // Houses are not all 30° wide (Placidus), so each runs to the next cusp.
        const span = (houseCusps[(i + 1) % houseCusps.length] - cusp + 360) % 360;
        const end = cusp + span;
        const [tx, ty] = xy(cusp + span / 2, (R_HOUSE + R_SIGN) / 2);
        // Every life area gets a band segment; the ones that hold a planet are brighter.
        const occupied = bodies.some(
          (b) => (((b.longitude - cusp) % 360) + 360) % 360 < span,
        );
        const areaBand = `M${xy(cusp, R_HOUSE).join(",")} A${R_HOUSE},${R_HOUSE} 0 0 0 ${xy(end, R_HOUSE).join(",")} L${xy(end, R_SIGN).join(",")} A${R_SIGN},${R_SIGN} 0 0 1 ${xy(cusp, R_SIGN).join(",")} Z`;
        return (
          <g
            key={n}
            className={`wheel-house${litHouse(n) ? " lit" : ""}${occupied ? " occupied" : ""}${onHoverHouse || links ? " hoverable" : ""}${links ? " linked" : ""}`}
            onClick={links ? () => open(refHref({ house: n })) : undefined}
            onMouseEnter={onHoverHouse ? () => onHoverHouse(n) : undefined}
            onMouseLeave={onHoverHouse ? () => onHoverHouse(null) : undefined}
          >
            <path className="wheel-house-band" d={areaBand} />
            {litHouse(n) ? (
              <path
                className="wheel-house-fill"
                d={`M${xy(cusp, R_HOUSE).join(",")} A${R_HOUSE},${R_HOUSE} 0 0 0 ${xy(end, R_HOUSE).join(",")} L${xy(end, R_SIGN).join(",")} A${R_SIGN},${R_SIGN} 0 0 1 ${xy(cusp, R_SIGN).join(",")} Z`}
              />
            ) : null}
            <line x1={x1} y1={y1} x2={x2} y2={y2} />
            {houseIcons ? (
              <g
                className="wheel-house-icon"
                transform={`translate(${tx - 6.5} ${ty - 6.5}) scale(${13 / 24})`}
              >
                <title>
                  {links ? `House ${n}: open its page` : `House ${n}`}
                </title>
                <path d={HOUSE_ICON[n]} />
              </g>
            ) : (
              <text x={tx} y={ty}>
                {n}
              </text>
            )}
          </g>
        );
      })}

      {/* Aspects */}
      {aspects.map((a) => {
        const la = bodyLon.get(a.a);
        const lb = bodyLon.get(a.b);
        if (la === undefined || lb === undefined) return null;
        const [x1, y1] = xy(la, R_ASPECT);
        const [x2, y2] = xy(lb, R_ASPECT);
        const kind =
          a.name === "trine" || a.name === "sextile"
            ? "soft"
            : a.name === "conjunction"
              ? "conj"
              : "hard";
        const word = { soft: "flow", conj: "blend", hard: "friction" }[kind];
        return (
          <g key={`${a.a}-${a.b}`}>
            <line
              className={`wheel-aspect ${kind}${litAspect(a) ? " lit" : ""}`}
              x1={x1}
              y1={y1}
              x2={x2}
              y2={y2}
              pathLength={1}
            />
            {onHoverAspect || toned ? (
              <line
                className="wheel-aspect-hit"
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                onMouseEnter={
                  onHoverAspect ? () => onHoverAspect([a.a, a.b]) : undefined
                }
                onMouseLeave={
                  onHoverAspect ? () => onHoverAspect(null) : undefined
                }
              >
                <title>{`${BODY_INFO[a.a].name} ${a.name} ${BODY_INFO[a.b].name}: ${word}`}</title>
              </line>
            ) : null}
          </g>
        );
      })}

      {/* Angles */}
      {ascendant !== undefined ? (
        <g className={`wheel-angle asc${litAngle("asc") ? " lit" : ""}`}>
          <line
            x1={xy(ascendant, R_ASPECT)[0]}
            y1={xy(ascendant, R_ASPECT)[1]}
            x2={xy(ascendant, R_OUT + 6)[0]}
            y2={xy(ascendant, R_OUT + 6)[1]}
          />
          <line
            x1={xy(ascendant + 180, R_ASPECT)[0]}
            y1={xy(ascendant + 180, R_ASPECT)[1]}
            x2={xy(ascendant + 180, R_OUT + 6)[0]}
            y2={xy(ascendant + 180, R_OUT + 6)[1]}
          />
          <text
            x={xy(ascendant, R_OUT + 3)[0] - 4}
            y={xy(ascendant, R_OUT + 3)[1] - 6}
            textAnchor="end"
          >
            ASC
          </text>
        </g>
      ) : null}
      {midheaven !== undefined ? (
        <g className={`wheel-angle mc${litAngle("mc") ? " lit" : ""}`}>
          <line
            x1={xy(midheaven, R_ASPECT)[0]}
            y1={xy(midheaven, R_ASPECT)[1]}
            x2={xy(midheaven, R_OUT + 6)[0]}
            y2={xy(midheaven, R_OUT + 6)[1]}
          />
          <text
            x={xy(midheaven, R_OUT + 8)[0]}
            y={xy(midheaven, R_OUT + 8)[1] - 2}
            textAnchor="middle"
          >
            MC
          </text>
        </g>
      ) : null}

      {/* Bodies */}
      {bodies.map((b) => {
        const shown = display.get(b.id) ?? b.longitude;
        const [x, y] = xy(shown, R_BODY);
        const [tx, ty] = xy(b.longitude, R_SIGN);
        const [ix, iy] = xy(b.longitude, R_SIGN - 7);
        const deg = Math.floor(b.longitude % 30);
        return (
          <g
            key={b.id}
            className={`wheel-body ${b.id}${litBody(b.id) ? " lit" : ""}${selected === b.id ? " selected" : ""}${onSelectBody || onHoverBody || links ? " clickable" : ""}`}
            onClick={
              onSelectBody
                ? () => onSelectBody(b.id)
                : links
                  ? () => open(refHref({ planet: b.id }))
                  : undefined
            }
            role={onSelectBody ? "button" : undefined}
            tabIndex={onSelectBody || onHoverBody ? 0 : undefined}
            onMouseEnter={() => {
              setTip(b.id);
              onHoverBody?.(b.id);
            }}
            onMouseLeave={() => {
              setTip(null);
              onHoverBody?.(null);
            }}
            onFocus={() => {
              setTip(b.id);
              onHoverBody?.(b.id);
            }}
            onBlur={() => {
              setTip(null);
              onHoverBody?.(null);
            }}
            aria-label={`${BODY_INFO[b.id].name}${b.sign ? ` in ${b.sign}` : ""}`}
            onKeyDown={
              onSelectBody
                ? (e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      onSelectBody(b.id);
                    }
                  }
                : undefined
            }
          >
            <line className="wheel-body-tick" x1={tx} y1={ty} x2={ix} y2={iy} />
            {selected === b.id ? (
              <circle className="wheel-body-pulse" cx={x} cy={y} r={11} />
            ) : null}
            <circle className="wheel-body-hit" cx={x} cy={y} r={11} />
            {ringed ? (
              <circle className="wheel-today-ring" cx={x} cy={y} r={11} />
            ) : null}
            <text className="wheel-glyph" x={x} y={y}>
              {BODY_INFO[b.id].symbol}
            </text>
            {hideDegrees ? null : (
              <text
                className="wheel-deg"
                x={xy(shown, R_BODY - 17)[0]}
                y={xy(shown, R_BODY - 17)[1]}
              >
                {deg}°{b.retrograde ? "℞" : ""}
              </text>
            )}
          </g>
        );
      })}

      {/* Points: North Node, Chiron, Pallas. Same ring as the planets, smaller and quieter. */}
      {points.map((p) => {
        const shown = display.get(p.id) ?? p.longitude;
        const [x, y] = xy(shown, R_BODY);
        const [tx, ty] = xy(p.longitude, R_SIGN);
        const [ix, iy] = xy(p.longitude, R_SIGN - 5);
        const info = POINT_INFO[p.id];
        return (
          <g
            key={p.id}
            className={`wheel-point ${p.id}${links ? " clickable" : ""}`}
            onClick={links ? () => open("/learn/concepts/points") : undefined}
            tabIndex={0}
            aria-label={`${info.name}${p.sign ? ` in ${p.sign}` : ""}`}
            onMouseEnter={() => setPointTip(p.id)}
            onMouseLeave={() => setPointTip(null)}
            onFocus={() => setPointTip(p.id)}
            onBlur={() => setPointTip(null)}
          >
            <line className="wheel-body-tick" x1={tx} y1={ty} x2={ix} y2={iy} />
            <circle className="wheel-body-hit" cx={x} cy={y} r={9} />
            <text className="wheel-glyph" x={x} y={y}>
              {info.symbol}
            </text>
            {hideDegrees ? null : (
              <text
                className="wheel-deg"
                x={xy(shown, R_BODY - 15)[0]}
                y={xy(shown, R_BODY - 15)[1]}
              >
                {Math.floor(p.longitude % 30)}°
                {p.retrograde && !ALWAYS_BACKWARDS.includes(p.id) ? "℞" : ""}
              </text>
            )}
          </g>
        );
      })}

      {/* Hover card for a point: what it is, what it stands for, where it sits. */}
      {pointTip
        ? (() => {
            const p = points.find((x) => x.id === pointTip);
            if (!p) return null;
            const info = POINT_INFO[p.id];
            const [x, y] = xy(display.get(p.id) ?? p.longitude, R_BODY);
            const h = houseAt(p.longitude);
            const where = [
              p.sign ? `in ${p.sign} ${Math.floor(p.longitude % 30)}°` : null,
              h ? `house ${h} · ${HOUSE_SHORT[h]}` : null,
            ]
              .filter(Boolean)
              .join(" · ");
            const w =
              Math.max(
                info.name.length * 6.4 + 22,
                info.meaning.length * 4.9,
                where.length * 4.9,
              ) + 16;
            const hgt = where ? 46 : 34;
            const left = Math.min(Math.max(x - w / 2, -198), 198 - w);
            const top = y > 120 ? y - hgt - 16 : y + 16;
            return (
              <g className="wheel-tip" pointerEvents="none">
                <rect x={left} y={top} width={w} height={hgt} rx={5} />
                <text className="wheel-tip-name" x={left + 8} y={top + 14}>
                  {info.symbol}{" "}
                  <tspan className="wheel-tip-strong">{info.name}</tspan>
                </text>
                <text className="wheel-tip-line" x={left + 8} y={top + 27}>
                  {info.meaning}
                </text>
                {where ? (
                  <text
                    className="wheel-tip-line dim"
                    x={left + 8}
                    y={top + 39}
                  >
                    {where}
                  </text>
                ) : null}
              </g>
            );
          })()
        : null}

      {/* Hover card: which planet this is, what it stands for, where it sits. */}
      {tip
        ? (() => {
            const b = bodies.find((x) => x.id === tip);
            if (!b) return null;
            const shown = display.get(b.id) ?? b.longitude;
            const [x, y] = xy(shown, R_BODY);
            const h = houseAt(b.longitude);
            const name = `${ringed ? "Today's " : ""}${BODY_INFO[b.id].name}`;
            const what = swapVoice(STANDS_FOR[b.id], "they");
            const where = [
              b.sign ? `in ${b.sign}` : null,
              h ? `house ${h} · ${HOUSE_SHORT[h]}` : null,
              b.retrograde ? "retrograde" : null,
            ]
              .filter(Boolean)
              .join(" · ");
            const w =
              Math.max(
                name.length * 6.4 + 22,
                what.length * 4.9,
                where.length * 4.9,
              ) + 16;
            const hgt = where ? 46 : 34;
            const left = Math.min(Math.max(x - w / 2, -198), 198 - w);
            const top = y > 120 ? y - hgt - 16 : y + 16;
            return (
              <g className="wheel-tip" pointerEvents="none">
                <rect x={left} y={top} width={w} height={hgt} rx={5} />
                <text
                  className="wheel-tip-name"
                  x={left + 8}
                  y={top + 14}
                  style={{ fill: `var(--p-${b.id})` }}
                >
                  {BODY_INFO[b.id].symbol}{" "}
                  <tspan className="wheel-tip-strong">{name}</tspan>
                </text>
                <text className="wheel-tip-line" x={left + 8} y={top + 27}>
                  {what}
                </text>
                {where ? (
                  <text
                    className="wheel-tip-line dim"
                    x={left + 8}
                    y={top + 39}
                  >
                    {where}
                  </text>
                ) : null}
              </g>
            );
          })()
        : null}
    </svg>
  );
}
