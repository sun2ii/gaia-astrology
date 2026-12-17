/**
 * Booking intake: validation, the message the practitioner receives, and the
 * import code that moves a request into the encrypted studio.
 *
 *   form ──validate──► IntakeRequest ──► POST JSON body (never a URL)
 *                                        ├─ readable summary (for the inbox)
 *                                        └─ import code "GAIA1.<base64url JSON>" (paste into /studio)
 */
import { PRACTICE } from "./config";
import { extraById, offeringById } from "./offerings";
import { INTERESTS, type IntakeRequest } from "./types";

export type IntakeDraft = Omit<
  IntakeRequest,
  "version" | "consent" | "consentAt" | "submittedAt"
> & { consent: boolean };

export function emptyIntakeDraft(
  kind: IntakeRequest["kind"],
  currentTimeZone: string,
): IntakeDraft {
  return {
    kind,
    preferredName: "",
    email: "",
    birthDate: "",
    birthTime: "",
    birthTimeUnknown: false,
    birthTimeNote: "",
    birthCity: "",
    birthCountry: "",
    birthLatitude: null,
    birthLongitude: null,
    currentTimeZone,
    availability: "",
    primaryQuestion: "",
    interests: [],
    foundingNote: "",
    feedbackConsent: false,
    consent: false,
  };
}

export type IntakeErrors = Partial<Record<keyof IntakeDraft, string>>;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateIntake(
  d: IntakeDraft,
  today: Date = new Date(),
): IntakeErrors {
  const e: IntakeErrors = {};
  if (!d.preferredName.trim())
    e.preferredName = "Please tell Ben what to call you.";
  if (!EMAIL.test(d.email.trim()))
    e.email = "Please enter an email address Ben can reply to.";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d.birthDate))
    e.birthDate = "Please enter your date of birth.";
  else {
    const [y, m, day] = d.birthDate.split("-").map(Number);
    const dt = new Date(Date.UTC(y, m - 1, day));
    if (
      dt.getUTCMonth() !== m - 1 ||
      y < 1800 ||
      dt.getTime() > today.getTime()
    )
      e.birthDate = "That date does not look right.";
  }
  if (!d.birthTimeUnknown && !/^\d{2}:\d{2}$/.test(d.birthTime))
    e.birthTime = "Enter your birth time, or tick that you don't know it.";
  if (!d.birthCity.trim()) e.birthCity = "Which city or town were you born in?";
  if (!d.birthCountry.trim()) e.birthCountry = "Which country?";
  if (!d.currentTimeZone) e.currentTimeZone = "Choose your current time zone.";
  if (!d.availability.trim()) e.availability = "When are you usually free?";
  if (d.interests.some((i) => !INTERESTS.includes(i)))
    e.interests = "Unknown interest.";
  if (d.kind === "founding" && !d.feedbackConsent)
    e.feedbackConsent =
      "Founding readings are offered in exchange for honest feedback.";
  if (!d.consent)
    e.consent =
      "Ben needs your consent to use your birth details for your reading.";
  return e;
}

export function finalizeIntake(
  d: IntakeDraft,
  now: Date = new Date(),
): IntakeRequest {
  const iso = now.toISOString();
  return {
    ...d,
    version: 1,
    preferredName: d.preferredName.trim(),
    email: d.email.trim(),
    birthCity: d.birthCity.trim(),
    birthCountry: d.birthCountry.trim(),
    birthTime: d.birthTimeUnknown ? "" : d.birthTime,
    foundingNote: d.kind === "founding" ? d.foundingNote.trim() : "",
    feedbackConsent: d.kind === "founding" ? d.feedbackConsent : false,
    consent: true,
    consentAt: iso,
    submittedAt: iso,
  };
}

const PREFIX = "GAIA1.";

function b64urlEncode(s: string): string {
  const bytes = new TextEncoder().encode(s);
  let bin = "";
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function b64urlDecode(s: string): string {
  const b64 =
    s.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((s.length + 3) % 4);
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new TextDecoder().decode(bytes);
}

/** A copy-pasteable code carrying the whole request. Encoding, not encryption: it travels inside the email body only. */
export function toImportCode(req: IntakeRequest): string {
  return `${PREFIX}${b64urlEncode(JSON.stringify(req))}.END`;
}

/**
 * Finds and decodes a GAIA1 code anywhere in pasted text (an email body, say).
 * The ".END" marker bounds it, so mail clients that wrap long lines do not break it.
 */
export function parseImportCode(text: string): IntakeRequest | null {
  const m = /GAIA1\.([A-Za-z0-9_\-\s]+?)\.END/.exec(text);
  if (!m) return null;
  try {
    const req = JSON.parse(
      b64urlDecode(m[1].replace(/\s+/g, "")),
    ) as IntakeRequest;
    if (
      req.version !== 1 ||
      typeof req.preferredName !== "string" ||
      typeof req.birthDate !== "string"
    )
      return null;
    return req;
  } catch {
    return null;
  }
}

/** Human-readable summary for the practitioner's inbox. */
export function intakeSummary(req: IntakeRequest): string {
  const lines = [
    `Gaia booking request (${req.kind === "founding" ? "founding-client application" : req.kind === "monthly" ? "monthly plan: personal astrologer" : (offeringById(req.service)?.name ?? "paid reading")})`,
    "",
    `Name: ${req.preferredName}`,
    `Email: ${req.email}`,
    `Born: ${req.birthDate} ${req.birthTimeUnknown ? `(time unknown${req.birthTimeNote ? `: ${req.birthTimeNote}` : ""})` : `at ${req.birthTime} local time`}`,
    `Birthplace: ${req.birthCity}, ${req.birthCountry}`,
    `Lives in time zone: ${req.currentTimeZone}`,
    `Availability: ${req.availability}`,
    `Interests: ${req.interests.length ? req.interests.join(", ") : "none chosen"}`,
    `Extras: ${req.extras?.length ? req.extras.map((x) => `${extraById(x)?.name ?? x} (${extraById(x)?.price ?? "?"})`).join(", ") : "none"}`,
    `Question: ${req.primaryQuestion || "(none)"}`,
  ];
  if (req.referral)
    lines.push(
      `Referred by: ${req.referral} (first reading ${PRACTICE.referral.firstReadingPrice})`,
    );
  if (req.kind === "founding")
    lines.push(
      `Why a founding reading: ${req.foundingNote || "(no note)"}`,
      `Agreed to give feedback: ${req.feedbackConsent ? "yes" : "no"}`,
    );
  lines.push(
    `Consent to process birth details: given ${req.consentAt}`,
    "",
    "Studio import code (paste into Gaia Studio → Add a request):",
    toImportCode(req),
  );
  return lines.join("\n");
}
