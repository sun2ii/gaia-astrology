import { describe, expect, it } from "vitest";
import { animalMatch, chineseSign, lunarNewYear } from "@/lib/practice/chineseZodiac";

describe("lunarNewYear", () => {
  it("matches published Lunar New Year dates, including the awkward years", () => {
    const known: Record<number, string> = {
      1966: "1966-01-21", 1985: "1985-02-20", 1990: "1990-01-27", 1991: "1991-02-15", 1996: "1996-02-19", 2000: "2000-02-05",
      2015: "2015-02-19", 2020: "2020-01-25", 2023: "2023-01-22", 2024: "2024-02-10", 2025: "2025-01-29", 2026: "2026-02-17", 2033: "2033-01-31",
    };
    for (const [y, d] of Object.entries(known)) expect(lunarNewYear(Number(y)), String(y)).toBe(d);
  });

  it("always lands between 21 January and 20 February", () => {
    for (let y = 1930; y <= 2050; y++) {
      const d = lunarNewYear(y);
      expect(d >= `${y}-01-21` && d <= `${y}-02-20`, `${y}: ${d}`).toBe(true);
    }
  });
});

describe("chineseSign", () => {
  it("uses the zodiac year, not the calendar year, for births before New Year", () => {
    expect(chineseSign(new Date("1991-03-14T10:33:00Z"))).toMatchObject({ animal: "Goat", element: "Metal", polarity: "Yin", year: 1991 });
    expect(chineseSign(new Date("1991-02-10T12:00:00Z"))).toMatchObject({ animal: "Horse", element: "Metal", year: 1990 });
  });

  it("flags a birth within a day of New Year as a close call", () => {
    expect(chineseSign(new Date("2024-02-10T04:00:00Z")).closeCall).toBe(true);
    expect(chineseSign(new Date("2024-06-10T04:00:00Z")).closeCall).toBe(false);
  });
});

describe("animalMatch", () => {
  it("reads groups of three as easy and opposites as friction", () => {
    expect(animalMatch("Rat", "Dragon").tone).toBe("easy");
    expect(animalMatch("Rat", "Horse").tone).toBe("friction");
    expect(animalMatch("Rat", "Ox").tone).toBe("neutral");
  });
});
