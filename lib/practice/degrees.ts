/**
 * The exact position of everything in a chart, one row each.
 *
 *   planets (10)  ─┐
 *   points  (8)   ─┼─► DegreeRow: symbol, name, sign, degree°minute′, house, retrograde, dignity
 *   angles  (4)   ─┘
 *
 * A position is one number (ecliptic longitude, 0–360°). It is shown the way
 * astrologers write it: the sign, then how far into that sign's 30° the point
 * is. Angles exist only when the birth time is known.
 */
import { houseOf } from "@/lib/astrology/angles";
import { STANDS_FOR } from "./glance";
import { BODY_INFO } from "@/lib/astronomy/solarSystem";
import type { NatalChart } from "@/lib/astrology/natal";
import { ALWAYS_BACKWARDS, POINT_INFO } from "@/lib/astrology/points";
import { dignitiesOf, type Dignity } from "@/lib/astrology/rulership";
import type { ZodiacPosition, ZodiacSign } from "@/lib/astrology/types";
import { formatZodiacPosition, zodiacPosition } from "@/lib/astrology/zodiac";

export type DegreeRow = {
  key: string;
  group: "planet" | "point" | "angle";
  symbol: string;
  name: string;
  sign: ZodiacSign;
  /** "14°32′": degrees and arcminutes into the sign. */
  degree: string;
  /** "Cancer 14°32′". */
  position: string;
  /** Ecliptic longitude, 0–360°. */
  longitude: number;
  house?: number;
  retrograde: boolean;
  /** One plain line on what the row stands for. */
  note: string;
  /** Essential dignity by sign, for planets; null when there is none or the row is not a planet. */
  dignity: Dignity | null;
  /** Every dignity held, rulership first (Mercury can hold two at once). */
  dignities: Dignity[];
};

function row(
  z: ZodiacPosition,
  rest: Omit<DegreeRow, "sign" | "degree" | "position" | "longitude" | "dignity" | "dignities"> & { dignities?: Dignity[] },
): DegreeRow {
  const position = formatZodiacPosition(z, true);
  const dignities = rest.dignities ?? [];
  return { ...rest, dignities, dignity: dignities[0] ?? null, sign: z.sign, position, degree: position.slice(z.sign.length + 1), longitude: z.longitude };
}

export function degreeRows(chart: NatalChart): DegreeRow[] {
  const rows: DegreeRow[] = chart.planets.map((p) =>
    row(p.zodiac, {
      key: p.body,
      group: "planet",
      symbol: BODY_INFO[p.body].symbol,
      name: BODY_INFO[p.body].name,
      house: p.house?.number,
      retrograde: p.retrograde,
      note: STANDS_FOR[p.body],
      dignities: dignitiesOf(p.body, p.zodiac.sign),
    }),
  );
  for (const p of chart.points)
    rows.push(
      row(p.zodiac, {
        key: p.id,
        group: "point",
        symbol: p.symbol,
        name: p.name,
        house: p.house?.number,
        // The nodes run backwards almost all the time, so flagging them would only add noise.
        retrograde: !ALWAYS_BACKWARDS.includes(p.id) && p.retrograde,
        note: POINT_INFO[p.id].meaning,
      }),
    );
  if (chart.angles) {
    const asc = chart.angles.ascendant.longitude;
    const mc = chart.angles.midheaven.longitude;
    // A hair past the exact degree, so an angle that IS a cusp lands in the house it opens.
    const at = (lon: number) => (chart.houses ? houseOf(lon + 1e-7, chart.houses).number : undefined);
    rows.push(
      row(chart.angles.ascendant, {
        key: "ascendant",
        group: "angle",
        symbol: "ASC",
        name: "Ascendant (rising)",
        house: 1,
        retrograde: false,
        note: "the degree rising in the east: where house 1 begins",
      }),
      row(chart.angles.midheaven, {
        key: "midheaven",
        group: "angle",
        symbol: "MC",
        name: "Midheaven",
        house: at(mc),
        retrograde: false,
        note: "the degree at the top of the sky: public role and direction",
      }),
      row(zodiacPosition(asc + 180), {
        key: "descendant",
        group: "angle",
        symbol: "DSC",
        name: "Descendant",
        house: at(asc + 180),
        retrograde: false,
        note: "the degree setting in the west, opposite the Ascendant: partners and the other person",
      }),
      row(zodiacPosition(mc + 180), {
        key: "ic",
        group: "angle",
        symbol: "IC",
        name: "IC (Imum Coeli)",
        house: at(mc + 180),
        retrograde: false,
        note: "the degree under your feet, opposite the Midheaven: roots, home and private life",
      }),
    );
  }
  return rows;
}
