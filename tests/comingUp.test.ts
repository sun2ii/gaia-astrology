import { describe, expect, it } from "vitest";
import { getNatalChart } from "@/lib/astrology/natal";
import { calculateChart } from "@/lib/practice/chart";
import { chineseSign } from "@/lib/practice/chineseZodiac";
import {
  comingUp,
  followUp,
  nextBirthday,
  untilText,
  yearAhead,
} from "@/lib/practice/comingUp";
import { SAMPLE_BIRTH } from "@/lib/practice/sample";

const res = calculateChart(SAMPLE_BIRTH);
if (!res.ok) throw new Error("sample chart failed");
const { chart, birth } = res;
const NOW = new Date("2026-12-15T00:00:00Z");

describe("nextBirthday", () => {
  it("finds the solar return within a day of the calendar birthday, with the Sun back on its birth degree", () => {
    const d = nextBirthday(chart, NOW);
    expect(d.getTime()).toBeGreaterThan(NOW.getTime());
    expect(
      Math.abs(d.getTime() - new Date("2027-03-14T12:00:00Z").getTime()),
    ).toBeLessThan(1.5 * 86_400_000);
    const sr = getNatalChart({ ...birth, instant: d });
    const a = sr.planets.find((p) => p.body === "sun")!.longitude;
    const b = chart.planets.find((p) => p.body === "sun")!.longitude;
    expect(Math.abs(((a - b + 540) % 360) - 180)).toBeLessThan(0.01);
  });
});

describe("comingUp", () => {
  it("lists exact slow-planet dates in order, each inside the window, quickly", () => {
    const t0 = performance.now();
    const items = comingUp(chart, NOW, 365);
    const ms = performance.now() - t0;
    expect(ms).toBeLessThan(3000);
    expect(items.length).toBeGreaterThan(0);
    for (let i = 1; i < items.length; i++)
      expect(items[i].hits[0].getTime()).toBeGreaterThanOrEqual(
        items[i - 1].hits[0].getTime(),
      );
    for (const it of items)
      for (const h of it.hits)
        expect(h.getTime()).toBeGreaterThan(NOW.getTime());
    expect(
      items.every((i) =>
        ["jupiter", "saturn", "uranus", "neptune", "pluto"].includes(i.body),
      ),
    ).toBe(true);
  });

  it("skips the Moon when it is uncertain", () => {
    expect(
      comingUp(chart, NOW, 365, false).some((i) => i.point === "moon"),
    ).toBe(false);
  });
});

describe("yearAhead and followUp", () => {
  it("builds a year-ahead reading and a follow-up message", () => {
    const y = yearAhead(birth, chart, NOW, chineseSign(birth.instant));
    expect(y.age).toBe(36);
    expect(y.headline.length).toBeGreaterThan(10);
    expect(y.lines.length).toBe(3);
    expect(y.questions).toHaveLength(3);
    const msg = followUp({
      first: "Ben",
      answers: [{ q: "What is their force?", a: "To feel." }],
      questions: ["A?", "B?", "C?"],
      next: y.dates[0] ?? null,
      birthday: y.birthday,
      price: "₱750",
    });
    expect(msg).toContain("What is your force: To feel.");
    expect(msg).toContain("₱750");
    expect(untilText(new Date(NOW.getTime() + 3 * 86_400_000), NOW)).toBe(
      "in 3 days",
    );
  });
});

describe("monthAhead", () => {
  it("lists a month's dates in order, all inside the month, with a one-line summary", async () => {
    const { monthAhead, monthAheadText } = await import("@/lib/practice/comingUp");
    const m = monthAhead(chart, new Date(2027, 0, 1));
    expect(m.label).toBe("January 2027");
    expect(m.items.length).toBeGreaterThan(1);
    for (const i of m.items) {
      expect(i.at.getTime()).toBeGreaterThanOrEqual(m.start.getTime());
      expect(i.at.getTime()).toBeLessThan(m.end.getTime());
    }
    expect(m.items.some((i) => /Moon/.test(i.title))).toBe(true);
    expect(monthAheadText(m, "Ben")).toContain("Your month ahead: January 2027");
  });
});
