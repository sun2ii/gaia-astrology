"use client";

import { RefLink } from "@/components/learn/RefLink";
import type { NatalChart } from "@/lib/astrology/natal";
import { POINT_INFO, pointAspects, type AngleId } from "@/lib/astrology/points";
import { houseRulers, interceptedSigns, type Rulers } from "@/lib/astrology/rulership";
import type { AspectName } from "@/lib/astrology/types";
import { BODY_INFO, type SolarSystemBodyId } from "@/lib/astronomy/solarSystem";
import { SIGN_GLYPH } from "@/lib/practice/glyphs";
import { HOUSE_SHORT } from "@/lib/practice/sampleStory";

/** The studio's three words for the five aspects. */
const ASPECT_TONE: Record<AspectName, "flow" | "blend" | "friction"> = {
  conjunction: "blend",
  sextile: "flow",
  trine: "flow",
  square: "friction",
  opposition: "friction",
};

const ANGLE_LABEL: Record<AngleId, { symbol: string; name: string }> = {
  ascendant: { symbol: "ASC", name: "Ascendant" },
  midheaven: { symbol: "MC", name: "Midheaven" },
};

function Planet({ id }: { id: SolarSystemBodyId }) {
  return (
    <RefLink planet={id}>
      <b style={{ color: `var(--p-${id})` }}>{BODY_INFO[id].symbol}</b> {BODY_INFO[id].name}
    </RefLink>
  );
}

function RulerNames({ rulers }: { rulers: Rulers }) {
  return (
    <>
      <Planet id={rulers.primary} />
      {rulers.other ? (
        <small className="dg-alt">
          {" "}
          ({rulers.primary === rulers.modern ? "trad." : "modern"} {BODY_INFO[rulers.other].name})
        </small>
      ) : null}
    </>
  );
}

/**
 * Rulers and contacts: which planet runs each house and where that planet sits,
 * then every planet touching an angle or a point.
 */
export function RulerTable({ chart }: { chart: NatalChart }) {
  const rulers = chart.houses ? houseRulers(chart.houses, chart.planets) : null;
  const lord = rulers?.[0];
  const intercepted = chart.houses ? interceptedSigns(chart.houses) : [];
  const orb = pointAspects()[0].orb;
  return (
    <div className="dg">
      {rulers && lord ? (
        <>
          <p className="dg-how">
            Every house begins in a sign, and every sign has a planet that <b>rules</b> it. To read a house, find its
            ruler and see where that planet sits: the house is run from there.{" "}
            <a href="/learn/concepts/rulership" target="_blank" rel="noreferrer">
              How rulership works
            </a>
          </p>
          <p className="dg-lord">
            <span>Chart ruler</span>
            <Planet id={lord.ruler} /> in {SIGN_GLYPH[lord.rulerSign]} {lord.rulerSign}
            {lord.rulerHouse ? ` · house ${lord.rulerHouse} (${HOUSE_SHORT[lord.rulerHouse]})` : ""}
            <small>
              rules {lord.sign}, the rising sign, so it speaks for the whole chart
              {lord.rulers.other ? `; ${BODY_INFO[lord.rulers.other].name} is the ${lord.rulers.primary === lord.rulers.modern ? "traditional" : "modern"} ruler` : ""}
            </small>
          </p>
          <table className="st-table dg-table">
            <thead>
              <tr>
                <th>House</th>
                <th>Begins in</th>
                <th>Ruler</th>
                <th>Ruler is in</th>
                <th>Ruler&apos;s house</th>
              </tr>
            </thead>
            <tbody>
              {rulers.map((r) => (
                <tr key={r.house}>
                  <td>
                    <RefLink house={r.house}>
                      {r.house} · {HOUSE_SHORT[r.house]}
                    </RefLink>
                  </td>
                  <td>
                    <RefLink sign={r.sign}>
                      {SIGN_GLYPH[r.sign]} {r.sign}
                    </RefLink>
                  </td>
                  <td>
                    <RulerNames rulers={r.rulers} />
                  </td>
                  <td>
                    <RefLink sign={r.rulerSign}>
                      {SIGN_GLYPH[r.rulerSign]} {r.rulerSign}
                    </RefLink>
                  </td>
                  <td>
                    {r.rulerHouse ? (
                      <>
                        {r.rulerHouse} · {HOUSE_SHORT[r.rulerHouse]}
                        {r.inOwnHouse ? <small className="dg-alt"> (its own house)</small> : null}
                      </>
                    ) : null}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {intercepted.length ? (
            <p className="dg-how" style={{ marginTop: "0.4rem" }}>
              <b>Intercepted:</b>{" "}
              {intercepted.map((x) => `${SIGN_GLYPH[x.sign]} ${x.sign} inside house ${x.house} (${HOUSE_SHORT[x.house]})`).join(", ")}. No house
              begins in these signs, so their planets and rulers work less visibly; the opposite pair of signs each sit
              on two cusps in a row.
            </p>
          ) : null}
        </>
      ) : (
        <p className="pr-note">House rulers and the chart ruler need a birth time.</p>
      )}

      {chart.angleAspects.length ? (
        <div className="dg-asp">
          <h3>
            Planets on the angles <span>within {orb}°, tightest first</span>
          </h3>
          <ul>
            {chart.angleAspects.map((a) => (
              <li key={`${a.point}-${a.body}`} className={`tone-${ASPECT_TONE[a.name]}`}>
                <b style={{ color: `var(--p-${a.body})` }}>{BODY_INFO[a.body].symbol}</b> {BODY_INFO[a.body].name}
                <i title={a.name}>{a.symbol}</i>
                <b>{ANGLE_LABEL[a.point].symbol}</b>
                <small>
                  {ASPECT_TONE[a.name]} · {a.name} · {a.orb.toFixed(1)}°
                </small>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {chart.pointAspects.length ? (
        <div className="dg-asp">
          <h3>
            Points touching planets <span>within {orb}°, tightest first</span>
          </h3>
          <ul>
            {chart.pointAspects.map((a) => (
              <li key={`${a.point}-${a.body}`} className={`tone-${ASPECT_TONE[a.name]}`}>
                <b>{POINT_INFO[a.point].symbol}</b> {POINT_INFO[a.point].name}
                <i title={a.name}>{a.symbol}</i>
                <b style={{ color: `var(--p-${a.body})` }}>{BODY_INFO[a.body].symbol}</b> {BODY_INFO[a.body].name}
                <small>
                  {ASPECT_TONE[a.name]} · {a.name} · {a.orb.toFixed(1)}°
                </small>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
      <p className="pr-note">
        An opposition to the Ascendant is a conjunction to the Descendant, and an opposition to the Midheaven is a
        conjunction to the IC. The South Node is left out: its contacts mirror those of the North Node.
      </p>
    </div>
  );
}
