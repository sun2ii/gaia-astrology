import { describe, expect, it } from "vitest";
import { calculateChart } from "@/lib/practice/chart";
import { chartGlance, planetsIn } from "@/lib/practice/glance";
import { SAMPLE_BIRTH } from "@/lib/practice/sample";

const r = calculateChart(SAMPLE_BIRTH);
if (!r.ok) throw new Error("sample chart failed");

describe("chartGlance", () => {
  it("counts every planet into exactly one element, for Ben's 9:00 Jakarta chart", () => {
    const g = chartGlance(r.chart);
    expect(g.elements.reduce((a, e) => a + e.count, 0)).toBe(10);
    const by = Object.fromEntries(g.elements.map((e) => [e.element, e.bodies]));
    expect(by.Fire).toEqual(["mercury", "venus", "jupiter"]);
    expect(by.Air).toEqual(["moon", "mars", "saturn"]);
    expect(by.Water).toEqual(["sun", "pluto"]);
    expect(by.Earth).toEqual(["uranus", "neptune"]);
    expect(g.rising).toEqual({ sign: "Taurus", element: "Earth" });
    expect(g.summary).toMatch(/^You run on action and ideas in equal measure/);
    expect(g.planets.find((p) => p.body === "sun")!.houseName).toBe("Friends");
  });

  it("speaks about the client in the third person for the guide", () => {
    const g = chartGlance(r.chart, { voice: "they" });
    expect(g.summary.startsWith("They run")).toBe(true);
    expect(g.planets.find((p) => p.body === "sun")!.stands).toBe("who they are at the core");
  });

  it("finds the planets a line of text comes from", () => {
    expect(planetsIn("Sun in Pisces, Friends house")).toEqual(["sun"]);
    expect(planetsIn("Jupiter square Saturn; Jupiter again")).toEqual(["jupiter", "saturn"]);
    expect(planetsIn("Taurus rising")).toEqual([]);
  });
});
