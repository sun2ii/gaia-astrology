/**
 * Studio state transitions. Pure: VaultData in, VaultData out. The React
 * layer encrypts and persists after each one.
 *
 * Invariants
 *   - Client ids are a zero-padded sequence ("000", "001"…); 000 is Client Zero.
 *   - Status changes APPEND to statusHistory; current status = last entry.
 *   - An intake snapshot is stored as received and never edited; the practitioner's
 *     corrections go into `birth`, which carries its own `verified` flag.
 *   - Revenue counts verified payments only.
 */
import type { BirthRecord, ChapterId, Client, ClientStatus, IntakeRequest, Payment, PrivateSettings, Session, VaultData } from "./types";
import { PRACTICE } from "./config";

export const CLIENT_ZERO_ID = "000";

export function defaultSettings(): PrivateSettings {
  return {
    price: PRACTICE.offering.price,
    durationMinutes: PRACTICE.offering.durationMinutes,
    availability: PRACTICE.availability,
    contactEmail: PRACTICE.contactEmail,
    gcashInstructions: "GCash: send {price} to [YOUR GCASH NAME], [YOUR GCASH NUMBER]. Please put your first name in the message and reply with a screenshot of the receipt.",
    confirmationTemplate: [
      "Hi {name},",
      "",
      "Thank you for booking a birth chart reading with Gaia. I'd love to meet you on {date} at {time} ({duration} minutes, by video call). Please reply to confirm this time works, or suggest another.",
      "",
      "Payment: {price}. {gcash}",
      "Your booking is confirmed once payment has been received and verified.",
      "",
      "Astrology is a language for reflection, not prediction, and the reading is not medical, financial or legal advice.",
      "",
      "Warmly,",
      "{practitioner}",
    ].join("\n"),
    reportFooter: "Prepared by Ben Basuni for Gaia. Positions calculated with the astronomy-engine ephemeris (tropical zodiac, whole-sign houses).",
  };
}

const nowIso = () => new Date().toISOString();

function blankClient(id: string, name: string, email: string, at: string): Client {
  return {
    id,
    name,
    email,
    createdAt: at,
    purpose: "client",
    statusHistory: [],
    birth: null,
    selfReported: {},
    intake: null,
    sessions: [],
    payments: [],
    privateNotes: "",
    chapterNotes: {},
    chapterSummaries: {},
    reportSummary: "",
    reportApproval: null,
    shareConsent: false,
  };
}

/**
 * Client Zero: the practitioner's own chart for learning and calibration.
 * Birth data is deliberately empty; it is requested, never invented.
 */
export function clientZero(at: string = nowIso()): Client {
  return {
    ...blankClient(CLIENT_ZERO_ID, "Ben Basuni", "", at),
    purpose: "calibration",
    selfReported: { sunSign: "Pisces", note: "Self-reported. Confirm by entering exact birth date, time and place." },
  };
}

export function createVaultData(at: string = nowIso()): VaultData {
  return { version: 1, nextNumber: 1, clients: [clientZero(at)], settings: defaultSettings() };
}

export const padId = (n: number) => String(n).padStart(3, "0");

export function currentStatus(c: Client): ClientStatus | null {
  return c.statusHistory[c.statusHistory.length - 1]?.status ?? null;
}

export function addClient(v: VaultData, name: string, email: string, status: ClientStatus = "inquiry", at = nowIso()): { data: VaultData; id: string } {
  const id = padId(v.nextNumber);
  const c = blankClient(id, name.trim() || `Client ${id}`, email.trim(), at);
  c.statusHistory = [{ status, at }];
  return { id, data: { ...v, nextNumber: v.nextNumber + 1, clients: [...v.clients, c] } };
}

/** Birth record pre-filled from an intake. Time zone and coordinates still need the practitioner's check. */
export function birthFromIntake(req: IntakeRequest): BirthRecord {
  return {
    date: req.birthDate,
    time: req.birthTimeUnknown ? "12:00" : req.birthTime,
    timeKnown: !req.birthTimeUnknown,
    timeZone: "",
    latitude: req.birthLatitude == null ? "" : String(req.birthLatitude),
    longitude: req.birthLongitude == null ? "" : String(req.birthLongitude),
    placeLabel: [req.birthCity, req.birthCountry].filter(Boolean).join(", "),
    verified: false,
  };
}

export function addClientFromIntake(v: VaultData, req: IntakeRequest, at = nowIso()): { data: VaultData; id: string; duplicate: boolean } {
  const duplicate = v.clients.some((c) => c.intake?.submittedAt === req.submittedAt && c.intake?.email === req.email);
  const { data, id } = addClient(v, req.preferredName, req.email, "intake", at);
  return {
    id,
    duplicate,
    data: updateClient(data, id, (c) => ({ ...c, intake: req, birth: birthFromIntake(req) })),
  };
}

export function updateClient(v: VaultData, id: string, fn: (c: Client) => Client): VaultData {
  return { ...v, clients: v.clients.map((c) => (c.id === id ? fn(c) : c)) };
}

export function setStatus(v: VaultData, id: string, status: ClientStatus, at = nowIso()): VaultData {
  return updateClient(v, id, (c) => (currentStatus(c) === status ? c : { ...c, statusHistory: [...c.statusHistory, { status, at }] }));
}

export function deleteClient(v: VaultData, id: string): VaultData {
  return { ...v, clients: v.clients.filter((c) => c.id !== id) };
}

export function newItemId(prefix: string): string {
  const r = globalThis.crypto?.randomUUID?.() ?? `${Date.now().toString(36)}${Math.random().toString(36).slice(2)}`;
  return `${prefix}-${r.slice(0, 8)}`;
}

export function upsertSession(v: VaultData, clientId: string, s: Session): VaultData {
  return updateClient(v, clientId, (c) => ({
    ...c,
    sessions: c.sessions.some((x) => x.id === s.id) ? c.sessions.map((x) => (x.id === s.id ? s : x)) : [...c.sessions, s],
  }));
}

export function removeSession(v: VaultData, clientId: string, sessionId: string): VaultData {
  return updateClient(v, clientId, (c) => ({ ...c, sessions: c.sessions.filter((s) => s.id !== sessionId) }));
}

export function upsertPayment(v: VaultData, clientId: string, p: Payment): VaultData {
  return updateClient(v, clientId, (c) => ({
    ...c,
    payments: c.payments.some((x) => x.id === p.id) ? c.payments.map((x) => (x.id === p.id ? p : x)) : [...c.payments, p],
  }));
}

export function removePayment(v: VaultData, clientId: string, paymentId: string): VaultData {
  return updateClient(v, clientId, (c) => ({ ...c, payments: c.payments.filter((p) => p.id !== paymentId) }));
}

/** Dashboard numbers. Client Zero (calibration) is excluded from all of them. */
export function metrics(v: VaultData, now: Date = new Date()) {
  const clients = v.clients.filter((c) => c.purpose === "client");
  const status = (c: Client) => currentStatus(c);
  const upcoming = clients
    .flatMap((c) => c.sessions.filter((s) => (s.state === "confirmed" || s.state === "proposed") && new Date(s.at).getTime() >= now.getTime() - 60 * 60_000).map((s) => ({ client: c, session: s })))
    .sort((a, b) => a.session.at.localeCompare(b.session.at));
  const pending = clients.filter((c) => status(c) === "inquiry" || status(c) === "intake");
  const completed = clients.filter((c) => {
    const s = status(c);
    return s === "completed" || s === "delivered" || s === "followup";
  });
  const revenue = clients.reduce((sum, c) => sum + c.payments.filter((p) => p.verified && p.method !== "complimentary").reduce((a, p) => a + p.amount, 0), 0);
  const unverified = clients.reduce((n, c) => n + c.payments.filter((p) => !p.verified).length, 0);
  return { clients, upcoming, pending, completed, revenue, unverified };
}

/** Fills a confirmation template. Unknown placeholders are left visible so they are noticed. */
export function fillTemplate(template: string, values: Record<string, string>): string {
  return template.replace(/\{(\w+)\}/g, (m, k: string) => (k in values ? values[k] : m));
}

/**
 * A fingerprint of everything that goes into a client's report. Approval is
 * tied to it: edit the report text or the birth data and the approval lapses.
 */
export function reportFingerprint(c: Client): string {
  const material = JSON.stringify({
    name: c.name,
    birth: c.birth,
    summaries: Object.keys(c.chapterSummaries)
      .sort()
      .map((k) => [k, c.chapterSummaries[k as ChapterId]]),
    summary: c.reportSummary,
  });
  // FNV-1a 32-bit: a change detector, not a security primitive.
  let h = 0x811c9dc5;
  for (let i = 0; i < material.length; i++) {
    h ^= material.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16).padStart(8, "0");
}

export function reportApproved(c: Client): boolean {
  return Boolean(c.reportApproval && c.reportApproval.fingerprint === reportFingerprint(c));
}
