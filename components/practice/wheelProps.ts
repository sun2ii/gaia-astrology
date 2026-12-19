import { getConventions } from "@/lib/astrology/conventions";
import type { NatalChart } from "@/lib/astrology/natal";
import type { AstrologyState } from "@/lib/astrology/types";
import type { WheelAspect, WheelBody, WheelPoint } from "./ChartWheel";

/** ChartWheel props from a natal chart. Angles and houses only when the engine calculated them. */
export function wheelFromChart(chart: NatalChart) {
  const bodies: WheelBody[] = chart.planets.map((p) => ({ id: p.body, longitude: p.longitude, retrograde: p.retrograde, sign: p.zodiac.sign }));
  const aspects: WheelAspect[] = chart.aspects.map((a) => ({ a: a.bodies[0], b: a.bodies[1], name: a.name }));
  const shown = getConventions().wheelPoints;
  const points: WheelPoint[] = chart.points.filter((p) => shown.includes(p.id)).map((p) => ({ id: p.id, longitude: p.longitude, retrograde: p.retrograde, sign: p.zodiac.sign }));
  return {
    bodies,
    points,
    aspects,
    ascendant: chart.angles?.ascendant.longitude,
    midheaven: chart.angles?.midheaven.longitude,
    houseCusps: chart.houses?.map((h) => h.cuspLongitude),
  };
}

export function wheelFromState(state: AstrologyState) {
  return {
    bodies: state.planets.map((p) => ({ id: p.body, longitude: p.longitude, retrograde: p.retrograde, sign: p.zodiac.sign })) as WheelBody[],
    aspects: state.aspects.map((a) => ({ a: a.bodies[0], b: a.bodies[1], name: a.name })) as WheelAspect[],
  };
}
