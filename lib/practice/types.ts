/**
 * Practice data model.
 *
 *   IntakeRequest  what a visitor submits on /readings/book (write-once snapshot)
 *   Client         one person in the studio, with an append-only status history
 *   Vault          everything private, encrypted as one blob on the practitioner's device
 */

export const INTERESTS = ["Identity", "Relationships", "Career", "Emotional patterns", "Personal growth", "Life transitions"] as const;
export type Interest = (typeof INTERESTS)[number];

export type IntakeKind = "paid" | "founding";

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
export const LIFECYCLE = ["inquiry", "intake", "scheduled", "preparing", "completed", "delivered", "followup"] as const;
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
  /** "client" follows the lifecycle; "calibration" is the practitioner's own learning chart (Client Zero). */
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
};

export type VaultData = {
  version: 1;
  nextNumber: number;
  clients: Client[];
  settings: PrivateSettings;
};
