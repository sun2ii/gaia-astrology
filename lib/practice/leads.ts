/**
 * LEADS — people who are interested but have not booked yet.
 *
 *   public site ──(relay email with a GAIAL1 code)──► Ben's inbox ──(paste)──► studio vault
 *
 * Same pattern as booking requests (GAIA1 codes): the code is encoding, not encryption, and it
 * travels only inside the email to Ben. Pasting a whole inbox export with many codes imports all of them.
 */
import type { Lead, StoredLead, VaultData } from "./types";

const PREFIX = "GAIAL1.";

function enc(s: string): string {
  const bytes = new TextEncoder().encode(s);
  let bin = "";
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function dec(s: string): string {
  const b64 =
    s.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((s.length + 3) % 4);
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new TextDecoder().decode(bytes);
}

export function toLeadCode(l: Lead): string {
  return `${PREFIX}${enc(JSON.stringify(l))}.END`;
}

/** Every valid GAIAL1 code in the pasted text (one email, or many at once). */
export function parseLeadCodes(text: string): Lead[] {
  const out: Lead[] = [];
  for (const m of text.matchAll(/GAIAL1\.([A-Za-z0-9_\-\s]+?)\.END/g)) {
    try {
      const l = JSON.parse(dec(m[1].replace(/\s+/g, ""))) as Lead;
      if (
        l.version === 1 &&
        typeof l.email === "string" &&
        l.email.includes("@")
      )
        out.push(l);
    } catch {
      /* skip a damaged code */
    }
  }
  return out;
}

export function leadSummary(l: Lead): string {
  return [
    l.source === "free-chart"
      ? "Someone tried the free chart on Gaia."
      : "Someone joined the monthly sky letter.",
    "",
    `Name: ${l.name || "(not given)"}`,
    `Email: ${l.email}`,
    ...(l.birthDate ? [`Born: ${l.birthDate}`] : []),
    ...(l.saw ? ["", "What they saw:", l.saw] : []),
    "",
    `Sky letter: ${l.letterConsent ? "yes, they asked for it" : "no"}`,
    ...(l.referral ? [`Referred by: ${l.referral}`] : []),
    "",
    "Paste this whole email into the studio (Growth → Leads) to add them.",
  ].join("\n");
}

const key = (l: Lead) => `${l.email.toLowerCase()}|${l.at}`;

/** Adds new leads, skipping exact repeats (same email and same moment). Returns how many were new. */
export function addLeads(
  v: VaultData,
  leads: Lead[],
  now = new Date().toISOString(),
): { data: VaultData; added: number } {
  const have = new Set((v.leads ?? []).map(key));
  const fresh: StoredLead[] = [];
  for (const l of leads) {
    if (have.has(key(l))) continue;
    have.add(key(l));
    const r =
      globalThis.crypto?.randomUUID?.() ?? Math.random().toString(36).slice(2);
    fresh.push({
      ...l,
      id: `lead-${r.slice(0, 8)}`,
      importedAt: now,
      unsubscribed: false,
      clientId: null,
    });
  }
  return {
    data: { ...v, leads: [...(v.leads ?? []), ...fresh] },
    added: fresh.length,
  };
}

export function updateLead(
  v: VaultData,
  id: string,
  fn: (l: StoredLead) => StoredLead,
): VaultData {
  return { ...v, leads: (v.leads ?? []).map((l) => (l.id === id ? fn(l) : l)) };
}

/** One row per person: the newest record for each email. */
export function people(v: VaultData): StoredLead[] {
  const by = new Map<string, StoredLead>();
  for (const l of v.leads ?? []) {
    const k = l.email.toLowerCase();
    const prev = by.get(k);
    if (!prev || prev.at < l.at)
      by.set(k, {
        ...l,
        letterConsent: l.letterConsent || Boolean(prev?.letterConsent),
        unsubscribed: l.unsubscribed || Boolean(prev?.unsubscribed),
      });
  }
  return [...by.values()].sort((a, b) => b.at.localeCompare(a.at));
}

/** Who gets the monthly sky letter: asked for it, not unsubscribed, plus every member and past client with an email. */
export function letterList(v: VaultData): string[] {
  const set = new Set<string>();
  for (const l of people(v))
    if (l.letterConsent && !l.unsubscribed)
      set.add(l.email.trim().toLowerCase());
  for (const c of v.clients)
    if (c.purpose === "client" && c.email.includes("@"))
      set.add(c.email.trim().toLowerCase());
  const off = new Set(
    people(v)
      .filter((l) => l.unsubscribed)
      .map((l) => l.email.toLowerCase()),
  );
  return [...set].filter((e) => !off.has(e)).sort();
}

/** A client's referral code: their first name and number, e.g. MARIA004. */
export function referralCode(name: string, id: string): string {
  const first =
    (name.trim().split(/\s+/)[0] || "GAIA")
      .toUpperCase()
      .replace(/[^A-Z]/g, "")
      .slice(0, 10) || "GAIA";
  return `${first}${id}`;
}
