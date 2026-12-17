import { describe, expect, it } from "vitest";
import { CITIES } from "@/lib/astrocartography/cities";
import { discover } from "@/lib/discover/bigThree";
import {
  checkBirthDate,
  clockNote,
  instantOf,
  type BirthMoment,
} from "@/lib/discover/birthMoment";

const city = (name: string) => CITIES.find((c) => c.name === name)!;

describe("birth date checks", () => {
  it("needs a real date with a four-digit year", () => {
    expect(checkBirthDate("1991-03-14")).toBe("");
    expect(checkBirthDate("91-03-14")).not.toBe("");
    expect(checkBirthDate("1991-02-30")).not.toBe("");
    expect(checkBirthDate("1850-01-01")).not.toBe("");
    expect(checkBirthDate("2999-01-01", new Date("2026-12-17"))).not.toBe("");
  });
});

describe("historical time zones", () => {
  it("uses the offset that applied on the day, not today's", () => {
    // Manila was on UTC+9 in March 1944 (wartime Tokyo time), UTC+8 today.
    const m: BirthMoment = {
      name: "",
      date: "1944-03-01",
      city: city("Manila"),
      time: { kind: "exact", time: "12:00" },
    };
    expect(instantOf(m)!.toISOString()).toBe("1944-03-01T03:00:00.000Z");
  });

  it("flags a clock time that daylight saving skipped or repeated", () => {
    const ny = city("New York");
    expect(clockNote("2021-03-14", "02:30", ny.tz!)?.kind).toBe("skipped");
    expect(clockNote("2021-11-07", "01:30", ny.tz!)?.kind).toBe("twice");
    expect(clockNote("2021-06-01", "09:00", ny.tz!)).toBeNull();
  });
});

describe("the Big Three", () => {
  const base = { name: "", date: "1991-03-14", city: city("Jakarta") };
  it("gives one sign each with an exact time", () => {
    const d = discover({ ...base, time: { kind: "exact", time: "09:00" } })!;
    expect(d.cards.map((c) => c.signs.map((s) => s.sign))).toEqual([
      ["Pisces"],
      ["Aquarius"],
      ["Taurus"],
    ]);
  });
  it("shows no rising sign without a time, and never invents one", () => {
    const d = discover({ ...base, time: { kind: "unknown" } })!;
    expect(d.timeKnown).toBe(false);
    expect(d.cards[2].signs).toHaveLength(0);
    expect(d.cards[2].certainty).toBe("unknown");
    expect(d.chart.houses).toBeUndefined();
  });
  it("lists every rising sign the time window allows", () => {
    const d = discover({
      ...base,
      time: { kind: "approximate", time: "09:00", plusMinus: 180 },
    })!;
    expect(d.cards[2].signs.length).toBeGreaterThan(1);
    expect(d.cards[2].signs[0].sign).toBe("Taurus");
  });
});
