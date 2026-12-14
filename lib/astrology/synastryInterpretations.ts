/**
 * Synastry prose. Composed from the same BODY_MEANING / ASPECT_MEANING tables
 * as the natal chart, so a change in tone there flows here.
 *
 * Language rule: possibilities, never predictions. No scores, no percentages,
 * no "compatible / incompatible" verdicts.
 */
import { BODY_INFO, type SolarSystemBodyId } from "@/lib/astronomy/solarSystem";
import { ASPECT_MEANING, BODY_MEANING } from "./interpretations";
import type { SynastryAspect, SynastryTheme, ThemeSummary } from "./synastry";

export const SYNASTRY_INTRO =
  "Synastry lays one birth chart over another and looks at the angles between one person's planets and the other's. It describes where two people may find ease, spark or friction with each other. It is a conversation starter, not a verdict.";

export const SYNASTRY_DISCLAIMER =
  "These interpretations are offered as a lens for reflection, not scientifically validated predictions. The planetary positions are real; the meanings are a cultural tradition.";

export const THEME_INFO: Record<SynastryTheme, { title: string; icon: string; intro: string; empty: string }> = {
  attraction: {
    title: "Attraction",
    icon: "♀♂",
    intro: "Contacts between Venus, Mars, the Sun and Pluto are traditionally read as chemistry: what draws two people together and what keeps the spark alive.",
    empty: "No close Venus or Mars contacts. Attraction may rest more on other parts of the connection.",
  },
  emotional: {
    title: "Emotional bond",
    icon: "☽",
    intro: "The Moon describes what makes each of you feel safe. Moon contacts suggest how easily you can read and comfort each other.",
    empty: "No close Moon contacts. Emotional understanding may take more deliberate effort to build.",
  },
  communication: {
    title: "Communication",
    icon: "☿",
    intro: "Mercury describes how each of you thinks and talks. Mercury contacts suggest how conversation and planning may flow between you.",
    empty: "No close Mercury contacts. You may think in different rhythms, which can be complementary.",
  },
  growth: {
    title: "Growth and support",
    icon: "☉",
    intro: "Jupiter, the Sun and the softer Saturn contacts are traditionally read as where two people encourage, steady or expand each other.",
    empty: "No close growth contacts. Shared direction may come from choice rather than chemistry.",
  },
  challenge: {
    title: "Friction and lessons",
    icon: "⚡",
    intro: "Squares and oppositions to the slow outer planets are read as pressure points: where the connection can feel heavy, unsettling or intense, and where it can teach the most.",
    empty: "No hard contacts to the outer planets. That can mean fewer pressure points.",
  },
};

const name = (b: SolarSystemBodyId) => BODY_INFO[b].name;

/** "Sam" → "Sam's"; the default profile "Me" → "your" (capitalised at a sentence start). */
export function possessive(label: string, sentenceStart = false): string {
  if (label.trim().toLowerCase() === "me") return sentenceStart ? "Your" : "your";
  return /s$/i.test(label) ? `${label}'` : `${label}'s`;
}

/** "Alex's Venus trine Sam's Mars: Alex's love and taste meets Sam's drive (flow). Between two people, …" */
export function synastryAspectSentence(x: SynastryAspect, labelA: string, labelB: string): string {
  const m = ASPECT_MEANING[x.name];
  const A = possessive(labelA);
  const B = possessive(labelB);
  return `${possessive(labelA, true)} ${name(x.a)} ${x.name} ${B} ${name(x.b)}: ${A} ${BODY_MEANING[x.a].role} meets ${B} ${BODY_MEANING[x.b].role} (${m.tone}). Between two people, ${m.explain}.`;
}

export const GENERATIONAL_NOTE =
  "Contacts between the slow planets (Saturn, Uranus, Neptune, Pluto) are shared by nearly everyone born in the same few years, so they are left out of the themes above.";

/** A one-line read of the balance inside a theme, never a score. */
export function themeBalance(t: ThemeSummary): string {
  if (t.aspects.length === 0) return "";
  const parts: string[] = [];
  if (t.flowing) parts.push(`${t.flowing} flowing`);
  if (t.fused) parts.push(`${t.fused} blended`);
  if (t.tense) parts.push(`${t.tense} tense`);
  const mood =
    t.tense > t.flowing + t.fused
      ? "Mostly friction here: energy that asks for patience and can drive real growth."
      : t.flowing + t.fused > t.tense
        ? "Mostly ease here: things may come naturally, sometimes so easily they are taken for granted."
        : "A mix of ease and friction here.";
  return `${parts.join(", ")}. ${mood}`;
}
