import { describe, expect, it } from "vitest";
import { getNatalChart } from "@/lib/astrology/natal";
import {
  chartGlance,
  placementSentence,
  weighted,
} from "@/lib/practice/glance";
import { synastryView } from "@/lib/practice/synastryView";

const birth = (iso: string, lat: number, lon: number) =>
  getNatalChart({
    instant: new Date(iso),
    location: { latitude: lat, longitude: lon },
    timeKnown: true,
  } as never);

describe("placement sentence", () => {
  it("reads planet → sign → house in one line", () => {
    expect(placementSentence("mars", "Gemini", 2)).toBe(
      "Your drive works through ideas, words and several things at once, and it plays out in money, what you own and what you feel you're worth.",
    );
    expect(placementSentence("moon", "Aquarius", 10, "they")).toMatch(
      /^Their need to feel okay/,
    );
  });
});

describe("weighted houses", () => {
  it("names houses holding two or more planets", () => {
    const w = weighted([
      { body: "mercury", sign: "Aries", house: 12 },
      { body: "venus", sign: "Aries", house: 12 },
      { body: "sun", sign: "Pisces", house: 11 },
    ]);
    expect(w).toHaveLength(1);
    expect(w[0].label).toBe("House 12 · Inner life");
    expect(w[0].sentence).toMatch(/^Your mind and love life both sit here/);
  });
});

describe("chart at a glance houses", () => {
  it("lists all twelve houses with the sign on each", () => {
    const chart = birth("1991-03-14T02:00:00Z", -6.2, 106.8);
    const g = chartGlance(chart);
    expect(g.houses).toHaveLength(12);
    expect(g.houses!.reduce((t, h) => t + h.bodies.length, 0)).toBe(10);
    expect(g.houseSummary).toMatch(/of the 12 houses/);
  });
});

describe("synastry view", () => {
  it("builds contacts, overlays and an element line for two people", () => {
    const a = birth("1991-03-14T02:00:00Z", -6.2, 106.8);
    const b = birth("1993-07-22T06:30:00Z", 14.6, 121);
    const v = synastryView("Ben", a, "Ana", b);
    expect(v.contacts.length).toBeGreaterThan(0);
    expect(v.tones.flow + v.tones.blend + v.tones.friction).toBe(
      v.contacts.length,
    );
    expect(v.bInA).toHaveLength(5);
    expect(v.contacts[0].sentence).toMatch(/^Ben's .+ and Ana's .+\.$/);
  });
});
