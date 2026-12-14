import { describe, expect, it } from "vitest";
import { getNatalChart } from "@/lib/astrology/natal";
import { categorizeSynastryThemes, findSynastryAspects, isGenerational, themeOf } from "@/lib/astrology/synastry";
import { possessive, synastryAspectSentence, themeBalance } from "@/lib/astrology/synastryInterpretations";
import type { PlanetPlacement } from "@/lib/astrology/types";
import { zodiacPosition } from "@/lib/astrology/zodiac";
import type { SolarSystemBodyId } from "@/lib/astronomy/solarSystem";

const P = (body: SolarSystemBodyId, longitude: number, speed = 1): PlanetPlacement => ({
  body,
  longitude,
  zodiac: zodiacPosition(longitude),
  speed,
  retrograde: speed < 0,
});

describe("findSynastryAspects", () => {
  it("finds cross-chart aspects with orbs computed by hand", () => {
    const A = [P("sun", 10), P("venus", 0)];
    const B = [P("moon", 12), P("mars", 125)];
    const found = findSynastryAspects(A, B);
    // sun 10 vs moon 12: conjunction, orb 2. venus 0 vs mars 125: trine, orb 5.
    // sun 10 vs mars 125: separation 115 → trine, orb 5. venus 0 vs moon 12: conjunction, orb 12 → out of orb.
    const rows = found.map((x) => `${x.a}-${x.name}-${x.b}:${x.orb.toFixed(2)}`);
    expect(rows[0]).toBe("sun-conjunction-moon:2.00"); // tightest first
    expect([...rows].sort()).toEqual(["sun-conjunction-moon:2.00", "sun-trine-mars:5.00", "venus-trine-mars:5.00"]);
  });

  it("pairs the same body across charts (Sun–Sun is legal) and wraps at 0°/360°", () => {
    const found = findSynastryAspects([P("sun", 358)], [P("sun", 3)]);
    expect(found).toHaveLength(1);
    expect(found[0].name).toBe("conjunction");
    expect(found[0].orb).toBeCloseTo(5, 10);
  });

  it("is symmetric: swapping A and B swaps roles, not results", () => {
    const a = getNatalChart({ instant: new Date("1990-03-05T17:30:00Z"), location: { latitude: 38.58, longitude: -121.49 }, timeKnown: true });
    const b = getNatalChart({ instant: new Date("1988-11-21T08:10:00Z"), location: { latitude: 51.5, longitude: -0.1 }, timeKnown: true });
    const ab = findSynastryAspects(a.planets, b.planets);
    const ba = findSynastryAspects(b.planets, a.planets);
    const key = (x: { a: string; b: string; name: string }) => `${x.a}|${x.b}|${x.name}`;
    expect(new Set(ab.map(key))).toEqual(new Set(ba.map((x) => key({ a: x.b, b: x.a, name: x.name }))));
    for (let i = 1; i < ab.length; i++) expect(ab[i].orb).toBeGreaterThanOrEqual(ab[i - 1].orb);
    expect(ab.length).toBeGreaterThan(0);
    expect(ab.length).toBeLessThanOrEqual(100);
  });

  it("applying: the faster planet closing on exact", () => {
    // Moon at 10 moving 13°/day toward Sun at 15: closing a conjunction.
    expect(findSynastryAspects([P("moon", 10, 13)], [P("sun", 15, 1)])[0].applying).toBe(true);
    expect(findSynastryAspects([P("moon", 20, 13)], [P("sun", 15, 1)])[0].applying).toBe(false);
  });
});

describe("themes", () => {
  it("assigns each aspect to exactly one theme by priority", () => {
    expect(themeOf({ a: "venus", b: "saturn", name: "square" })).toBe("challenge");
    expect(themeOf({ a: "venus", b: "saturn", name: "trine" })).toBe("growth");
    expect(themeOf({ a: "venus", b: "mars", name: "square" })).toBe("attraction");
    expect(themeOf({ a: "moon", b: "venus", name: "trine" })).toBe("emotional");
    expect(themeOf({ a: "mercury", b: "sun", name: "sextile" })).toBe("communication");
    expect(themeOf({ a: "sun", b: "jupiter", name: "trine" })).toBe("growth");
    expect(themeOf({ a: "moon", b: "pluto", name: "opposition" })).toBe("challenge");
    expect(isGenerational({ a: "uranus", b: "neptune" })).toBe(true);
    expect(isGenerational({ a: "jupiter", b: "neptune" })).toBe(false);
  });

  it("partitions: theme counts add up to the non-generational aspect count", () => {
    const a = getNatalChart({ instant: new Date("1990-03-05T17:30:00Z"), location: { latitude: 38.58, longitude: -121.49 }, timeKnown: true });
    const b = getNatalChart({ instant: new Date("1995-06-14T03:00:00Z"), location: { latitude: 35.68, longitude: 139.69 }, timeKnown: true });
    const aspects = findSynastryAspects(a.planets, b.planets);
    const themes = categorizeSynastryThemes(aspects);
    expect(themes.map((t) => t.theme)).toEqual(["attraction", "emotional", "communication", "growth", "challenge"]);
    expect(themes.reduce((s, t) => s + t.aspects.length, 0)).toBe(aspects.filter((x) => !isGenerational(x)).length);
    for (const t of themes) for (const x of t.aspects) expect(isGenerational(x)).toBe(false);
    for (const t of themes) expect(t.flowing + t.tense + t.fused).toBe(t.aspects.length);
  });

  it("prose names both people and makes no score", () => {
    const [x] = findSynastryAspects([P("venus", 0)], [P("mars", 120)]);
    const s = synastryAspectSentence(x, "Alex", "Sam");
    expect(s).toMatch(/^Alex's Venus trine Sam's Mars/);
    expect(synastryAspectSentence(x, "Me", "James")).toMatch(/^Your Venus trine James' Mars: your love/);
    expect(possessive("Me", true)).toBe("Your");
    expect(s).not.toMatch(/%/);
    const t = categorizeSynastryThemes([x]).find((t) => t.theme === "attraction")!;
    expect(themeBalance(t)).not.toMatch(/%|score|compatib/i);
  });
});
