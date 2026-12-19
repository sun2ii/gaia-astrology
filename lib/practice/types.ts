/**
 * Practice data model.
 *
 *   IntakeRequest  what a visitor submits on /readings/book (write-once snapshot)
 *   Client         one person in the studio, with an append-only status history
 *   Vault          everything private, encrypted as one blob on the practitioner's device
 */

import type { ChartConventions } from "@/lib/astrology/conventions";
export const INTERESTS = [
  "Identity",
  "Relationships",
  "Career",
  "Emotional patterns",
  "Personal growth",
  "Life transitions",
  "Compatibility",
  "Places to live or travel",
  "Chinese zodiac",
  "Year ahead (birthday)",
  "Check-in",
] as const;
export type Interest = (typeof INTERESTS)[number];

export type IntakeKind = "paid" | "founding" | "monthly";

export const KIND_LABEL: Record<IntakeKind, string> = {
  paid: "Paid reading",
  founding: "Founding application",
  monthly: "Monthly plan",
};

/** A client on the monthly plan ("your personal astrologer"). */
export type Plan = {
  kind: "monthly";
  since: string;
  price: number;
  endedAt?: string;
};

export type IntakeRequest = {
  version: 1;
  kind: IntakeKind;
  preferredName: string;
  email: string;
  /** YYYY-MM-DD */
  birthDate: string;
  /** HH:MM local time at the birth place, or "" when unknown. */
  birthTime: string;
  birthTimeUnknown: boolean;
  /** Free text when the time is unknown: "early morning", "around 3pm per my mother"… */
  birthTimeNote: string;
  birthCity: string;
  birthCountry: string;
  /** Coordinates only when the visitor picked a city from the list. Verified by the practitioner either way. */
  birthLatitude: number | null;
  birthLongitude: number | null;
  /** IANA zone the visitor lives in now, for scheduling. */
  currentTimeZone: string;
  availability: string;
  primaryQuestion: string;
  interests: Interest[];
  /** Founding applications only. */
  foundingNote: string;
  /** Referral code from a friend's link (?ref=), if any. */
  referral?: string;
  /** Which reading, for paid requests (an OfferingId from offerings.ts). Older requests have none. */
  service?: string;
  /** Extras added to the reading (ExtraId values from offerings.ts). */
  extras?: string[];
  feedbackConsent: boolean;
  consent: true;
  /** ISO timestamps. */
  consentAt: string;
  submittedAt: string;
};

/**
 * The lifecycle. A client moves forward through these; every change is
 * appended to statusHistory, never overwritten.
 */
export const LIFECYCLE = [
  "inquiry",
  "intake",
  "scheduled",
  "preparing",
  "completed",
  "delivered",
  "followup",
] as const;
export type ClientStatus = (typeof LIFECYCLE)[number];

export const STATUS_LABEL: Record<ClientStatus, string> = {
  inquiry: "Inquiry",
  intake: "Intake received",
  scheduled: "Scheduled",
  preparing: "Preparing",
  completed: "Completed",
  delivered: "Report delivered",
  followup: "Follow-up",
};

/** What the chart is calculated from. Strings as entered; converted by lib/profiles/form. */
export type BirthRecord = {
  date: string;
  time: string;
  timeKnown: boolean;
  /** IANA zone OF THE BIRTH PLACE at birth (not where the client lives now). */
  timeZone: string;
  latitude: string;
  longitude: string;
  placeLabel: string;
  /** Practitioner has checked the data against the client (and a birth certificate if available). */
  verified: boolean;
};

export type Session = {
  id: string;
  /** ISO instant. */
  at: string;
  durationMinutes: number;
  state: "proposed" | "confirmed" | "done" | "cancelled";
  note: string;
};

export type Payment = {
  id: string;
  amount: number;
  method: "gcash" | "bank" | "cash" | "complimentary" | "other";
  reference: string;
  receivedAt: string;
  /** Manual verification: the practitioner has seen the money arrive. Only verified payments count as revenue. */
  verified: boolean;
};

/** Chapter ids of the guided reading; see lib/practice/reading.ts. */
export type ChapterId =
  | "sky"
  | "big-three"
  | "planets"
  | "houses"
  | "aspects"
  | "balance"
  | "relationships"
  | "career"
  | "transits"
  | "reflection";

export type Client = {
  /** Zero-padded sequence: "000", "001"… Never contains birth details. */
  id: string;
  name: string;
  email: string;
  createdAt: string;
  /** Older vaults may hold "calibration" (a retired idea); every record is treated as a client. */
  purpose: "client" | "calibration";
  statusHistory: Array<{ status: ClientStatus; at: string }>;
  birth: BirthRecord | null;
  /** What the client told us about themselves, kept separate from what we calculate. */
  selfReported: { sunSign?: string; note?: string };
  intake: IntakeRequest | null;
  sessions: Session[];
  payments: Payment[];
  /** Private: never shown to the client, never in reports or presentation mode. */
  privateNotes: string;
  /** Per-chapter private talking points for the presenter window. */
  chapterNotes: Partial<Record<ChapterId, string>>;
  /** Client-facing text the practitioner wrote/approved, per chapter. Goes into the report. */
  chapterSummaries: Partial<Record<ChapterId, string>>;
  /** Client-facing overall summary for the report. */
  reportSummary: string;
  /** Set when the practitioner approves the report; tied to the content it approved. */
  reportApproval: { at: string; fingerprint: string } | null;
  /** Explicit consent to share the report beyond the client (e.g. as an anonymised sample). Default false. */
  shareConsent: boolean;
  /** Monthly plan membership. Absent for one-off readings. */
  plan?: Plan | null;
  /** What they said about the reading, and whether it may be shown on the site. */
  testimonial?: { text: string; consent: boolean; at: string } | null;
};

export type PrivateSettings = {
  price: number;
  durationMinutes: number;
  availability: string;
  contactEmail: string;
  gcashInstructions: string;
  /** Placeholders: {name} {date} {time} {duration} {price} {gcash} {practitioner} */
  confirmationTemplate: string;
  reportFooter: string;
  /** House system, node, rulers, orbs and wheel points. Absent in older vaults: the defaults apply. */
  chart?: Partial<ChartConventions>;
};

export type VaultData = {
  version: 1;
  nextNumber: number;
  clients: Client[];
  settings: PrivateSettings;
  /** People who tried the free chart or joined the monthly sky letter. Absent in older vaults. */
  leads?: StoredLead[];
};

/** A visitor who used the free chart or signed up for the sky letter, as sent from the public site. */
export type Lead = {
  version: 1;
  source: "free-chart" | "sky-letter";
  name: string;
  email: string;
  /** YYYY-MM-DD, when they gave it (the free chart needs it). */
  birthDate: string;
  /** What the free chart showed them, so you know what they saw. */
  saw: string;
  /** Agreed to receive the monthly sky letter. */
  letterConsent: boolean;
  /** Referral code they arrived with, if any. */
  referral: string;
  at: string;
};

export type StoredLead = Lead & {
  id: string;
  importedAt: string;
  unsubscribed: boolean;
  clientId: string | null;
};
