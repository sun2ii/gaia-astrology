/**
 * Astrocartography prose: (planet meaning) × (angle meaning) → one sentence.
 * Planet meanings come from the natal BODY_MEANING table, so the tone stays
 * the same across the app. Possibilities, not predictions.
 */
import { BODY_INFO, type SolarSystemBodyId } from "@/lib/astronomy/solarSystem";
import { BODY_MEANING } from "@/lib/astrology/interpretations";
import type { AngleType } from "./types";

export const ANGLE_LINE_MEANING: Record<AngleType, { name: string; where: string; area: string; explain: string }> = {
  MC: {
    name: "Midheaven (MC)",
    where: "overhead, at its highest point",
    area: "career, reputation and public life",
    explain: "Places where this planet was culminating at your birth. Traditionally linked to work, visibility and how the wider world sees you.",
  },
  IC: {
    name: "Imum Coeli (IC)",
    where: "directly underfoot, at its lowest point",
    area: "home, family, roots and inner life",
    explain: "Places where this planet was beneath your feet at your birth. Traditionally linked to home, belonging and private life.",
  },
  ASC: {
    name: "Rising (ASC)",
    where: "rising on the eastern horizon",
    area: "identity, energy and how you come across",
    explain: "Places where this planet was rising at your birth. Traditionally linked to self-expression, vitality and first impressions.",
  },
  DSC: {
    name: "Setting (DSC)",
    where: "setting on the western horizon",
    area: "partnerships and the people you meet",
    explain: "Places where this planet was setting at your birth. Traditionally linked to relationships, collaborators and close others.",
  },
};

export const ACG_INTRO =
  "Astrocartography maps your birth moment onto the globe. Each line marks the places where a planet was rising, setting, overhead or underfoot the instant you were born. Astrologers read living or travelling near a line as bringing that planet's themes forward.";

export const ACG_DISCLAIMER =
  "These interpretations are offered as a lens for reflection, not scientifically validated predictions. The lines are real geometry; the meanings are a cultural tradition.";

/** How far from a line it is usually still "felt", in km. A convention, not a measurement. */
export const LINE_INFLUENCE_KM = 700;

export function lineTitle(body: SolarSystemBodyId, angle: AngleType): string {
  return `${BODY_INFO[body].symbol} ${BODY_INFO[body].name} ${ANGLE_LINE_MEANING[angle].name}`;
}

export function lineSentence(body: SolarSystemBodyId, angle: AngleType): string {
  const m = ANGLE_LINE_MEANING[angle];
  return `Along this line ${BODY_INFO[body].name} was ${m.where} when you were born. Its themes (${BODY_MEANING[body].short}) may show up more strongly through ${m.area}.`;
}
