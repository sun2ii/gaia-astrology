import { describe, expect, it } from "vitest";
import { calculateChart, missingBirthFields } from "@/lib/practice/chart";
import {
  emptyIntakeDraft,
  finalizeIntake,
  intakeSummary,
  parseImportCode,
  toImportCode,
  validateIntake,
} from "@/lib/practice/intake";
import { composeLearnPanel } from "@/lib/practice/learn";
import {
  CHAPTER_ORDER,
  SHORT_PATH,
  buildReading,
  shortPath,
} from "@/lib/practice/reading";
import {
  addClient,
  addClientFromIntake,
  createVaultData,
  currentStatus,
  deleteClient,
  fillTemplate,
  metrics,
  reportApproved,
  reportFingerprint,
  setStatus,
  updateClient,
  upsertPayment,
  upsertSession,
} from "@/lib/practice/studio";
import {
  POINT_TEACHING,
  SIGN_TEACHING,
  HOUSE_TEACHING,
} from "@/lib/practice/teaching";
import type { BirthRecord } from "@/lib/practice/types";
import {
  WrongPassphraseError,
  createKey,
  seal,
  unseal,
} from "@/lib/practice/vault";
import { ZODIAC_SIGNS } from "@/lib/astrology/types";

const BIRTH: BirthRecord = {
  date: "1990-03-05",
  time: "09:30",
  timeKnown: true,
  timeZone: "Asia/Manila",
  latitude: "14.60",
  longitude: "120.98",
  placeLabel: "Manila, Philippines",
  verified: true,
};

describe("vault encryption", () => {
  it("round-trips data and rejects a wrong passphrase", async () => {
    const data = createVaultData("2026-12-13T00:00:00.000Z");
    const open = await createKey("correct horse battery staple", 1000);
    const env = await seal(data, open);
    expect(env.ciphertext).not.toContain("Ben Basuni");
    expect(JSON.stringify(env)).not.toContain("Pisces");
    const back = await unseal(env, "correct horse battery staple");
    expect(back.data).toEqual(data);
    await expect(unseal(env, "wrong passphrase!!")).rejects.toBeInstanceOf(
      WrongPassphraseError,
    );
  });

  it("uses a fresh IV on every save", async () => {
    const open = await createKey("another long passphrase", 1000);
    const a = await seal(createVaultData(), open);
    const b = await seal(createVaultData(), open);
    expect(a.iv).not.toBe(b.iv);
    expect(a.salt).toBe(b.salt);
  });

  it("detects tampering", async () => {
    const open = await createKey("tamper test passphrase", 1000);
    const env = await seal(createVaultData(), open);
    const bytes = atob(env.ciphertext).split("");
    bytes[5] = String.fromCharCode(bytes[5].charCodeAt(0) ^ 1);
    await expect(
      unseal(
        { ...env, ciphertext: btoa(bytes.join("")) },
        "tamper test passphrase",
      ),
    ).rejects.toBeInstanceOf(WrongPassphraseError);
  });
});

describe("intake", () => {
  const draft = {
    ...emptyIntakeDraft("paid", "Asia/Manila"),
    preferredName: "Maria José",
    email: "maria@example.com",
    birthDate: "1995-07-14",
    birthTime: "06:45",
    birthCity: "Cebu City",
    birthCountry: "Philippines",
    availability: "Weekends",
    primaryQuestion: "Career change — is now the time?",
    interests: ["Career" as const],
    consent: true,
  };

  it("requires consent, a birth time or 'unknown', and a real date", () => {
    expect(validateIntake(draft)).toEqual({});
    expect(validateIntake({ ...draft, consent: false }).consent).toBeTruthy();
    expect(validateIntake({ ...draft, birthTime: "" }).birthTime).toBeTruthy();
    expect(
      validateIntake({ ...draft, birthTime: "", birthTimeUnknown: true }),
    ).toEqual({});
    expect(
      validateIntake({ ...draft, birthDate: "1995-02-30" }).birthDate,
    ).toBeTruthy();
    expect(
      validateIntake({ ...draft, birthDate: "2999-01-01" }).birthDate,
    ).toBeTruthy();
    expect(
      validateIntake({ ...draft, kind: "founding" }).feedbackConsent,
    ).toBeTruthy();
  });

  it("import code round-trips unicode and is found inside an email body", () => {
    const req = finalizeIntake(draft, new Date("2026-12-13T08:00:00Z"));
    const email = `Some header\n\n${intakeSummary(req)}\n\n-- sent via relay`;
    const back = parseImportCode(email);
    expect(back).toEqual(req);
    expect(toImportCode(req)).toMatch(/^GAIA1\.[A-Za-z0-9_-]+\.END$/);
    // Survives a mail client wrapping the code across lines.
    const code = toImportCode(req);
    expect(
      parseImportCode(
        `${code.slice(0, 40)}\n${code.slice(40, 90)}\r\n${code.slice(90)}`,
      ),
    ).toEqual(req);
    expect(parseImportCode("no code here")).toBeNull();
  });
});

describe("studio", () => {
  it("starts an empty studio", () => {
    const v = createVaultData();
    expect(v.clients).toEqual([]);
    expect(v.nextNumber).toBe(1);
  });

  it("appends status history and computes metrics", () => {
    let v = createVaultData();
    const a = addClient(v, "Ana", "ana@example.com");
    v = a.data;
    expect(a.id).toBe("001");
    v = setStatus(v, a.id, "scheduled", "2026-12-14T00:00:00Z");
    v = setStatus(v, a.id, "scheduled");
    const ana = v.clients.find((c) => c.id === "001")!;
    expect(ana.statusHistory.map((s) => s.status)).toEqual([
      "inquiry",
      "scheduled",
    ]);
    expect(currentStatus(ana)).toBe("scheduled");
    v = upsertSession(v, "001", {
      id: "s1",
      at: "2026-12-20T11:00:00Z",
      durationMinutes: 30,
      state: "confirmed",
      note: "",
    });
    v = upsertPayment(v, "001", {
      id: "p1",
      amount: 750,
      method: "gcash",
      reference: "x",
      receivedAt: "2026-12-14",
      verified: false,
    });
    expect(metrics(v, new Date("2026-12-15T00:00:00Z")).revenue).toBe(0);
    v = upsertPayment(v, "001", {
      id: "p1",
      amount: 750,
      method: "gcash",
      reference: "x",
      receivedAt: "2026-12-14",
      verified: true,
    });
    const m = metrics(v, new Date("2026-12-15T00:00:00Z"));
    expect(m.revenue).toBe(750);
    expect(m.upcoming).toHaveLength(1);
    expect(m.clients.map((c) => c.id)).toEqual(["001"]);
    v = deleteClient(v, "001");
    expect(v.clients.map((c) => c.id)).toEqual([]);
  });

  it("intake becomes a client with an unverified birth record and no guessed time zone", () => {
    const req = finalizeIntake({
      ...emptyIntakeDraft("founding", "Asia/Manila"),
      preferredName: "Leo",
      email: "l@x.co",
      birthDate: "2000-01-01",
      birthTimeUnknown: true,
      birthCity: "Davao",
      birthCountry: "PH",
      availability: "any",
      feedbackConsent: true,
      consent: true,
    });
    const { data, id } = addClientFromIntake(createVaultData(), req);
    const c = data.clients.find((x) => x.id === id)!;
    expect(currentStatus(c)).toBe("intake");
    expect(c.birth?.timeKnown).toBe(false);
    expect(c.birth?.verified).toBe(false);
    expect(c.birth?.timeZone).toBe("");
    expect(missingBirthFields(c.birth)).toContain("birthplace time zone");
  });

  it("report approval lapses when the content changes", () => {
    let v = addClient(createVaultData(), "Ana", "a@x.co").data;
    v = updateClient(v, "001", (c) => ({
      ...c,
      birth: BIRTH,
      reportSummary: "Draft",
    }));
    v = updateClient(v, "001", (c) => ({
      ...c,
      reportApproval: { at: "now", fingerprint: reportFingerprint(c) },
    }));
    expect(reportApproved(v.clients[0])).toBe(true);
    v = updateClient(v, "001", (c) => ({ ...c, reportSummary: "Edited" }));
    expect(reportApproved(v.clients[0])).toBe(false);
  });

  it("fills templates and leaves unknown placeholders visible", () => {
    expect(fillTemplate("Hi {name}, {unknown}", { name: "Ana" })).toBe(
      "Hi Ana, {unknown}",
    );
  });
});

describe("chart and reading", () => {
  it("lists exactly what is missing", () => {
    expect(
      missingBirthFields({ ...BIRTH, timeZone: "", latitude: "" }),
    ).toEqual(["birthplace time zone", "birthplace latitude"]);
    expect(calculateChart({ ...BIRTH, timeZone: "Not/AZone" }).ok).toBe(false);
  });

  it("builds ten chapters, and a shortened path in order", () => {
    const r = calculateChart(BIRTH);
    if (!r.ok) throw new Error("chart failed");
    const chapters = buildReading({
      result: r,
      name: "Ana",
      now: new Date("2026-12-13T00:00:00Z"),
    });
    expect(chapters.map((c) => c.id)).toEqual(CHAPTER_ORDER);
    expect(shortPath(chapters).map((c) => c.id)).toEqual(SHORT_PATH);
    expect(chapters.every((c) => c.available)).toBe(true);
    expect(
      chapters[1].facts.find((f) => f.label.includes("Ascendant"))!.value,
    ).not.toMatch(/needs/);
  });

  it("with an unknown birth time: no Ascendant, no houses, and no guessing", () => {
    const r = calculateChart({ ...BIRTH, timeKnown: false });
    if (!r.ok) throw new Error("chart failed");
    expect(r.chart.angles).toBeUndefined();
    const chapters = buildReading({ result: r, name: "Ana" });
    expect(chapters.find((c) => c.id === "houses")!.available).toBe(false);
    expect(
      chapters
        .find((c) => c.id === "big-three")!
        .facts.find((f) => f.label.includes("Ascendant"))!.value,
    ).toMatch(/needs an exact birth time/);
    expect(composeLearnPanel(r.chart, "ascendant")).toBeNull();
    const moon = composeLearnPanel(r.chart, "moon")!;
    expect(moon.house).toBeNull();
  });

  it("flags a Moon that changed sign on the birth day when the time is unknown", () => {
    // Find a date in 1990 where the Moon ingresses during the local day.
    let found = false;
    for (let d = 1; d <= 28 && !found; d++) {
      const r = calculateChart({
        ...BIRTH,
        date: `1990-03-${String(d).padStart(2, "0")}`,
        timeKnown: false,
      });
      if (r.ok && !r.moon.certain) {
        found = true;
        expect(r.moon.signs[0]).not.toBe(r.moon.signs[1]);
        const big = buildReading({ result: r, name: "x" }).find(
          (c) => c.id === "big-three",
        )!;
        expect(big.facts.find((f) => f.label.includes("Moon"))!.value).toMatch(
          / or /,
        );
      }
    }
    expect(found).toBe(true);
  });

  it("learn panel for the Moon has every required section", () => {
    const r = calculateChart(BIRTH);
    if (!r.ok) throw new Error("chart failed");
    const p = composeLearnPanel(r.chart, "moon")!;
    expect(p.sections.map((s) => s.key)).toEqual([
      "measured",
      "point",
      "sign",
      "combine",
      "house",
      "aspects",
      "communicate",
      "questions",
      "mistakes",
      "derive",
    ]);
    expect(new Set(p.sections.map((s) => s.layer))).toEqual(
      new Set(["astronomy", "tradition", "interpretation", "practice"]),
    );
    expect(JSON.stringify(p)).not.toContain("{sign}");
  });

  it("teaching tables are complete", () => {
    expect(Object.keys(POINT_TEACHING)).toHaveLength(12);
    for (const s of ZODIAC_SIGNS)
      expect(SIGN_TEACHING[s].principle.length).toBeGreaterThan(20);
    for (let h = 1; h <= 12; h++)
      expect(HOUSE_TEACHING[h].questions.length).toBeGreaterThan(0);
  });
});
