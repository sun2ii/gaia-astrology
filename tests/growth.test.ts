import { describe, expect, it } from "vitest";
import { freeChart } from "@/lib/practice/freeChart";
import {
  addLeads,
  letterList,
  parseLeadCodes,
  people,
  referralCode,
  toLeadCode,
  updateLead,
} from "@/lib/practice/leads";
import { skyItems, skyLetter } from "@/lib/practice/skyLetter";
import { createVaultData } from "@/lib/practice/studio";
import type { Lead } from "@/lib/practice/types";

const lead = (over: Partial<Lead> = {}): Lead => ({
  version: 1,
  source: "free-chart",
  name: "Maria Santos",
  email: "maria@example.com",
  birthDate: "1994-07-02",
  saw: "Cancer Sun",
  letterConsent: true,
  referral: "",
  at: "2026-12-15T01:00:00.000Z",
  ...over,
});

describe("lead codes", () => {
  it("round-trips one or many codes out of pasted email text, including names with accents", () => {
    const a = lead({ name: "José Peña" });
    const b = lead({
      email: "ana@example.com",
      at: "2026-12-16T01:00:00.000Z",
    });
    const text = `Subject: Gaia\n\nblah ${toLeadCode(a)} blah\n\n---\n${toLeadCode(b).replace(/(.{20})/g, "$1\n")}`;
    const got = parseLeadCodes(text);
    expect(got).toHaveLength(2);
    expect(got[0].name).toBe("José Peña");
    expect(got[1].email).toBe("ana@example.com");
  });

  it("adds leads once, keeps one row per person, and builds the letter list without the unsubscribed", () => {
    let v = createVaultData();
    v = addLeads(v, [lead(), lead()]).data;
    expect(v.leads).toHaveLength(1);
    v = addLeads(v, [
      lead({ at: "2026-12-20T00:00:00.000Z", letterConsent: false }),
      lead({ email: "no@example.com", letterConsent: false }),
    ]).data;
    expect(people(v)).toHaveLength(2);
    expect(letterList(v)).toEqual(["maria@example.com"]);
    const id = v.leads!.find((l) => l.email === "maria@example.com")!.id;
    v = updateLead(v, id, (l) => ({ ...l, unsubscribed: true }));
    expect(letterList(v)).toEqual([]);
  });

  it("makes readable referral codes", () => {
    expect(referralCode("Maria Santos", "004")).toBe("MARIA004");
    expect(referralCode("", "007")).toBe("GAIA007");
  });
});

describe("freeChart", () => {
  it("gives three answers from a birthday alone, and locks the rest", () => {
    const f = freeChart({
      name: "Ben",
      date: "1991-03-14",
      now: new Date("2026-12-15T00:00:00Z"),
    })!;
    expect(f.big.sun).toBe("Pisces");
    expect(f.big.rising).toBeNull();
    expect(f.answers).toHaveLength(3);
    expect(f.answers[0].q).toMatch(/deep down/i);
    expect(f.chinese.animal).toBe("Goat");
    expect(f.locked.length).toBeGreaterThan(3);
    expect(f.saw).toContain("Pisces Sun");
  });

  it("adds the rising sign when time and place are given", () => {
    const f = freeChart({
      name: "Ben",
      date: "1991-03-14",
      time: "17:33",
      place: {
        name: "Jakarta",
        country: "Indonesia",
        lat: -6.2088,
        lon: 106.8456,
        tz: "Asia/Jakarta",
      },
    })!;
    expect(f.big.rising).toBe("Virgo");
  });
});

describe("skyLetter", () => {
  it("lists the month's sky in order with a post for each, and a letter with a way to stop", () => {
    const l = skyLetter(new Date(2027, 0, 1));
    expect(l.label).toBe("January 2027");
    expect(l.items.some((i) => i.title.startsWith("New Moon"))).toBe(true);
    expect(l.items.some((i) => i.title.startsWith("Full Moon"))).toBe(true);
    expect(l.items.some((i) => /season begins/.test(i.title))).toBe(true);
    for (let i = 1; i < l.items.length; i++)
      expect(l.items[i].at.getTime()).toBeGreaterThanOrEqual(
        l.items[i - 1].at.getTime(),
      );
    expect(l.text).toContain("STOP");
    expect(
      skyItems(new Date(2027, 0, 1), 30).every(
        (i) => i.hook.length > 10 && i.caption.length > 40,
      ),
    ).toBe(true);
  });
});
