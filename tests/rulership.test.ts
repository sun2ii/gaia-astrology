import { describe, expect, it } from "vitest";
import { getNatalChart } from "@/lib/astrology/natal";
import { chartRuler, dignitiesOf, dignityOf, houseRulers, interceptedSigns, rulersOf } from "@/lib/astrology/rulership";
import { wholeSignHouses } from "@/lib/astrology/angles";
import { zodiacPosition } from "@/lib/astrology/zodiac";
import { ZODIAC_SIGNS } from "@/lib/astrology/types";

describe("rulership", () => {
  it("gives every sign a traditional ruler, and a modern one for Scorpio, Aquarius and Pisces", () => {
    expect(ZODIAC_SIGNS.map((s) => rulersOf(s, "traditional").primary)).toEqual([
      ...["mars", "venus", "mercury", "moon", "sun", "mercury"],
      ...["venus", "mars", "jupiter", "saturn", "saturn", "jupiter"],
    ]);
    expect(rulersOf("Scorpio", "modern")).toMatchObject({ primary: "pluto", other: "mars" });
    expect(rulersOf("Aquarius", "modern")).toMatchObject({ primary: "uranus", other: "saturn" });
    expect(rulersOf("Pisces", "modern")).toMatchObject({ primary: "neptune", other: "jupiter" });
    expect(rulersOf("Scorpio", "traditional")).toMatchObject({ primary: "mars", other: "pluto" });
    expect(rulersOf("Leo", "modern").other).toBeUndefined();
  });

  it("knows the essential dignities of the seven traditional planets", () => {
    // [planet, domicile signs, exaltation, detriment signs, fall]
    const table: [string, string[], string, string[], string][] = [
      ["sun", ["Leo"], "Aries", ["Aquarius"], "Libra"],
      ["moon", ["Cancer"], "Taurus", ["Capricorn"], "Scorpio"],
      ["mercury", ["Gemini", "Virgo"], "Virgo", ["Sagittarius", "Pisces"], "Pisces"],
      ["venus", ["Taurus", "Libra"], "Pisces", ["Scorpio", "Aries"], "Virgo"],
      ["mars", ["Aries", "Scorpio"], "Capricorn", ["Libra", "Taurus"], "Cancer"],
      ["jupiter", ["Sagittarius", "Pisces"], "Cancer", ["Gemini", "Virgo"], "Capricorn"],
      ["saturn", ["Capricorn", "Aquarius"], "Libra", ["Cancer", "Leo"], "Aries"],
    ];
    for (const [planet, home, exalt, detriment, fall] of table) {
      const d = (sign: string) => dignityOf(planet as never, sign as never);
      for (const s of home) expect(d(s), `${planet} ${s}`).toBe("domicile");
      // Mercury both rules and is exalted in Virgo, and is in detriment and fall in Pisces: rulership is named first.
      if (!home.includes(exalt)) expect(d(exalt), `${planet} ${exalt}`).toBe("exalted");
      for (const s of detriment) expect(d(s), `${planet} ${s}`).toBe("detriment");
      if (!detriment.includes(fall)) expect(d(fall), `${planet} ${fall}`).toBe("fall");
    }
    expect(dignityOf("sun", "Gemini")).toBeNull();
    expect(dignityOf("pluto", "Scorpio")).toBe("domicile");
    expect(dignityOf("uranus", "Leo")).toBe("detriment");
    expect(dignityOf("neptune", "Aries")).toBeNull();
  });

  it("finds each house's ruler and where it sits, and the chart ruler", () => {
    const chart = getNatalChart({ instant: new Date("1990-03-05T17:30:00Z"), location: { latitude: 38.58, longitude: -121.49 }, timeKnown: true });
    const rulers = houseRulers(chart.houses!, chart.planets);
    expect(rulers).toHaveLength(12);
    for (const r of rulers) {
      const p = chart.planets.find((x) => x.body === r.ruler)!;
      expect(r.sign).toBe(chart.houses![r.house - 1].sign);
      expect(r.rulerSign).toBe(p.zodiac.sign);
      expect(r.rulerHouse).toBe(p.house!.number);
      expect(r.inOwnHouse).toBe(p.house!.number === r.house);
    }
    // Taurus rising: Venus rules the chart.
    expect(chart.angles!.ascendant.sign).toBe("Taurus");
    expect(chartRuler(chart.houses!, chart.planets)).toMatchObject({ house: 1, ruler: "venus", rulerSign: "Aquarius", rulerHouse: 9 });
  });

  it("names both dignities when Mercury holds two", () => {
    expect(dignitiesOf("mercury", "Virgo")).toEqual(["domicile", "exalted"]);
    expect(dignitiesOf("mercury", "Pisces")).toEqual(["detriment", "fall"]);
    expect(dignitiesOf("venus", "Taurus")).toEqual(["domicile"]);
    expect(dignitiesOf("sun", "Gemini")).toEqual([]);
  });

  it("finds intercepted signs in opposite pairs, and none in whole-sign houses", () => {
    const chart = getNatalChart({ instant: new Date("1990-03-05T17:30:00Z"), location: { latitude: 38.58, longitude: -121.49 }, timeKnown: true });
    // Leo is on cusps 4 and 5 and Aquarius on 10 and 11, so Virgo and Pisces have no cusp.
    expect(interceptedSigns(chart.houses!)).toEqual([
      { sign: "Virgo", house: 5 },
      { sign: "Pisces", house: 11 },
    ]);
    expect(interceptedSigns(wholeSignHouses(zodiacPosition(165)))).toEqual([]);
  });
});
