import type { ZodiacSign } from "@/lib/astrology/types";

/**
 * Zodiac glyphs for the practice pages, forced to TEXT presentation (U+FE0E)
 * so Apple devices draw a line glyph instead of a purple emoji tile. The
 * shared ZODIAC_SYMBOLS table is intentionally empty and left alone.
 */
const T = "︎";
export const SIGN_GLYPH: Record<ZodiacSign, string> = {
  Aries: `♈${T}`,
  Taurus: `♉${T}`,
  Gemini: `♊${T}`,
  Cancer: `♋${T}`,
  Leo: `♌${T}`,
  Virgo: `♍${T}`,
  Libra: `♎${T}`,
  Scorpio: `♏${T}`,
  Sagittarius: `♐${T}`,
  Capricorn: `♑${T}`,
  Aquarius: `♒${T}`,
  Pisces: `♓${T}`,
};
