import { describe, expect, it } from "vitest";
import { CONSTELLATIONS_WITH_FIGURES, STARS } from "@/lib/catalog/stars";
import {
  CONSTELLATION_PALETTE,
  ELEMENT_COLORS,
  ZODIAC_ELEMENT_MAP,
  assignConstellationColors,
  constellationNeighbours,
} from "@/lib/chart/constellationColors";

// The twelve zodiac constellations deliberately take their element's colour (fire, earth, air, water).
const isZodiac = (abbr: string) => abbr in ZODIAC_ELEMENT_MAP;

describe("assignConstellationColors", () => {
  const colors = assignConstellationColors(CONSTELLATIONS_WITH_FIGURES, STARS);
  const neighbours = constellationNeighbours(CONSTELLATIONS_WITH_FIGURES, STARS);

  it("gives every constellation a palette colour, and each zodiac one its element colour", () => {
    expect(colors.size).toBe(88);
    for (const [abbr, c] of colors) {
      if (isZodiac(abbr)) expect(c).toBe(ELEMENT_COLORS[ZODIAC_ELEMENT_MAP[abbr]]);
      else expect(CONSTELLATION_PALETTE).toContain(c);
    }
  });

  it("never gives two neighbouring constellations the same colour", () => {
    for (const [a, list] of neighbours) {
      for (const b of list) expect(colors.get(a), `${a} and ${b} share a colour`).not.toBe(colors.get(b));
    }
  });

  it("treats well-known neighbours as neighbours (so the guarantee above means something)", () => {
    expect(neighbours.get("UMa")).toContain("Dra");
    expect(neighbours.get("Dra")).toContain("UMi");
    expect(neighbours.get("Ori")).toContain("Tau");
    expect(neighbours.get("Lyr")).toContain("Cyg");
    expect(neighbours.get("Ori")).not.toContain("UMi");
  });

  it("is deterministic", () => {
    const again = assignConstellationColors(CONSTELLATIONS_WITH_FIGURES, STARS);
    expect([...again]).toEqual([...colors]);
  });

  it("degrades gracefully when the palette is too small", () => {
    const tiny = assignConstellationColors(CONSTELLATIONS_WITH_FIGURES, STARS, ["#111", "#222"]);
    expect(tiny.size).toBe(88);
    for (const [abbr, c] of tiny) if (!isZodiac(abbr)) expect(["#111", "#222"]).toContain(c);
  });
});
