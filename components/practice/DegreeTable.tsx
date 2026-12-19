"use client";

import { RefLink } from "@/components/learn/RefLink";
import { HOUSE_SYSTEM_LABEL } from "@/lib/astrology/angles";
import { getConventions } from "@/lib/astrology/conventions";
import type { NatalChart } from "@/lib/astrology/natal";
import { DIGNITY_LABEL } from "@/lib/astrology/rulership";
import { degreeRows, type DegreeRow } from "@/lib/practice/degrees";
import { SIGN_GLYPH } from "@/lib/practice/glyphs";
import { HOUSE_SHORT } from "@/lib/practice/sampleStory";

const GROUPS: { id: DegreeRow["group"]; title: string }[] = [
  { id: "planet", title: "Planets" },
  { id: "point", title: "Points" },
  { id: "angle", title: "Angles" },
];

/** Every planet, point and angle with its exact degree, in one dense table that reads left to right. */
export function DegreeTable({ chart }: { chart: NatalChart }) {
  const rows = degreeRows(chart);
  const hasHouses = !!chart.houses;
  return (
    <div className="dg">
      <p className="dg-how">
        Read a row left to right: <b>what</b> it is, the <b>sign</b> it is in (how it acts), how many{" "}
        <b>degrees</b> into that sign{hasHouses ? (
          <>
            , and the <b>house</b> it falls in (where in life it acts)
          </>
        ) : null}
        . The sign and the house are two separate facts.{" "}
        <a href="/learn/concepts/houses" target="_blank" rel="noreferrer">
          Why they can differ
        </a>
      </p>
      <table className="st-table dg-table">
        <thead>
          <tr>
            <th colSpan={2}>What</th>
            <th>Sign</th>
            <th>Degree</th>
            {hasHouses ? <th>House</th> : null}
            <th>Dignity</th>
            <th>Stands for</th>
          </tr>
        </thead>
        {GROUPS.map((g) => {
          const list = rows.filter((r) => r.group === g.id);
          if (!list.length) return null;
          return (
            <tbody key={g.id}>
              <tr className="dg-group">
                <th colSpan={hasHouses ? 7 : 6}>
                  {g.title}
                  {g.id === "point" ? (
                    <a href="/learn/concepts/points" target="_blank" rel="noreferrer">
                      What are these?
                    </a>
                  ) : null}
                </th>
              </tr>
              {list.map((r) => (
                <tr key={r.key}>
                  <td className="dg-sym" style={r.group === "planet" ? { color: `var(--p-${r.key})` } : undefined}>
                    {r.symbol}
                  </td>
                  <td>
                    {r.name}
                    {r.retrograde ? <abbr title="Retrograde: moving backwards as seen from Earth"> ℞</abbr> : null}
                  </td>
                  <td>
                    <RefLink sign={r.sign}>
                      {SIGN_GLYPH[r.sign]} {r.sign}
                    </RefLink>
                  </td>
                  <td className="dg-deg">{r.degree}</td>
                  {hasHouses ? (
                    <td>
                      {r.house ? (
                        <RefLink house={r.house}>
                          {r.house} · {HOUSE_SHORT[r.house]}
                        </RefLink>
                      ) : null}
                    </td>
                  ) : null}
                  <td
                    className={r.dignity ? `dg-dig ${r.dignity}` : undefined}
                    title={r.dignities.map((d) => DIGNITY_LABEL[d].plain).join("; ") || undefined}
                  >
                    {r.dignities.map((d) => DIGNITY_LABEL[d].word).join(" · ")}
                  </td>
                  <td className="dg-note">{r.note}</td>
                </tr>
              ))}
            </tbody>
          );
        })}
      </table>
      <p className="pr-note">
        A degree is how far into its sign something sits, from 0° to 29°59′. ℞ means retrograde: moving backwards
        as seen from Earth. Dignity is how well a planet is placed by sign: domicile and exalted are strong,
        detriment and fall work against the grain, and a blank means neither. Tropical zodiac
        {hasHouses ? `, ${HOUSE_SYSTEM_LABEL[chart.houseSystem]} houses` : ""}. The node is the {getConventions().node} node; Lilith is the mean Black Moon.
        {chart.angles ? "" : " The Ascendant and Midheaven need a birth time."}
        {chart.points.length < 8 ? " Chiron and the asteroids are calculated for births between 1900 and 2100." : ""}
      </p>
    </div>
  );
}
