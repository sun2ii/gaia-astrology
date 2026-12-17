"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useMemo, useRef, useState } from "react";
import { searchCities } from "@/lib/astrocartography/cities";
import { PRACTICE, formatPrice } from "@/lib/practice/config";
import { BOOKABLE, EXTRAS, offeringById } from "@/lib/practice/offerings";
import {
  emptyIntakeDraft,
  finalizeIntake,
  intakeSummary,
  toImportCode,
  validateIntake,
  type IntakeDraft,
  type IntakeErrors,
} from "@/lib/practice/intake";
import {
  INTERESTS,
  type IntakeRequest,
  type Interest,
} from "@/lib/practice/types";
import { localTimeZoneName } from "@/lib/time";

type Outcome =
  | { kind: "sent"; req: IntakeRequest }
  | { kind: "manual"; req: IntakeRequest; reason: "not-configured" | "failed" };

function allTimeZones(): string[] {
  try {
    const list = (
      Intl as unknown as { supportedValuesOf?: (k: string) => string[] }
    ).supportedValuesOf?.("timeZone");
    if (list?.length) return list;
  } catch {
    /* older browser */
  }
  return [
    "Asia/Manila",
    "Asia/Singapore",
    "Asia/Tokyo",
    "Australia/Sydney",
    "Europe/London",
    "America/New_York",
    "America/Los_Angeles",
    "UTC",
  ];
}

export function BookingForm() {
  const params = useSearchParams();
  const k = params.get("kind");
  const initialKind =
    k === "founding" ? "founding" : k === "monthly" ? "monthly" : "paid";
  const [draft, setDraft] = useState<IntakeDraft>(() => {
    const d = emptyIntakeDraft(initialKind, localTimeZoneName());
    // Arriving from a "What you can explore" card on the home page ticks that area.
    const interest = INTERESTS.find((i) => i === params.get("interest"));
    // Arriving through a client's referral link (?ref=CODE) keeps the code with the request.
    const referral = (params.get("ref") ?? "")
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, "")
      .slice(0, 16);
    // Arriving from an offering card (?service=relationship) preselects that reading.
    const service =
      offeringById(params.get("service"))?.bookable === true
        ? params.get("service")!
        : "chart";
    // ?extra=year from an Extras link ticks that extra.
    const extra = EXTRAS.find((x) => x.id === params.get("extra"))?.id;
    return {
      ...d,
      service,
      ...(extra ? { extras: [extra] } : {}),
      ...(interest ? { interests: [interest] } : {}),
      ...(referral ? { referral } : {}),
    };
  });
  const [errors, setErrors] = useState<IntakeErrors>({});
  const [sending, setSending] = useState(false);
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const [cityFocus, setCityFocus] = useState(false);
  const honeypot = useRef<HTMLInputElement>(null);
  const zones = useMemo(() => allTimeZones(), []);
  const suggestions = useMemo(
    () =>
      cityFocus && draft.birthLatitude === null
        ? searchCities(draft.birthCity, 6)
        : [],
    [cityFocus, draft.birthCity, draft.birthLatitude],
  );

  const set = (patch: Partial<IntakeDraft>) => {
    setDraft((d) => ({ ...d, ...patch }));
    setErrors((e) => {
      const next = { ...e };
      for (const k of Object.keys(patch)) delete next[k as keyof IntakeDraft];
      return next;
    });
  };
  const toggleInterest = (i: Interest) =>
    set({
      interests: draft.interests.includes(i)
        ? draft.interests.filter((x) => x !== i)
        : [...draft.interests, i],
    });

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs = validateIntake(draft);
    setErrors(errs);
    if (Object.keys(errs).length) {
      const first = document.querySelector<HTMLElement>(
        `[data-field="${Object.keys(errs)[0]}"] input, [data-field="${Object.keys(errs)[0]}"] select, [data-field="${Object.keys(errs)[0]}"] textarea`,
      );
      first?.focus();
      return;
    }
    const req = finalizeIntake(draft);
    // Bots fill hidden fields; people don't. Show the normal confirmation, send nothing.
    if (honeypot.current?.value) {
      setOutcome({ kind: "sent", req });
      return;
    }
    if (!PRACTICE.intakeEndpoint) {
      setOutcome({ kind: "manual", req, reason: "not-configured" });
      return;
    }
    setSending(true);
    try {
      const res = await fetch(PRACTICE.intakeEndpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({
          ...(PRACTICE.intakeAccessKey
            ? { access_key: PRACTICE.intakeAccessKey }
            : {}),
          subject: `Gaia ${req.kind === "founding" ? "founding application" : "booking request"}: ${req.preferredName}`,
          name: req.preferredName,
          email: req.email,
          message: intakeSummary(req),
          import_code: toImportCode(req),
        }),
      });
      if (!res.ok) throw new Error(String(res.status));
      setOutcome({ kind: "sent", req });
    } catch {
      setOutcome({ kind: "manual", req, reason: "failed" });
    } finally {
      setSending(false);
    }
  };

  if (outcome) return <Confirmation outcome={outcome} />;

  const field = (key: keyof IntakeDraft) => ({
    "data-field": key,
    className: `pr-field${errors[key] ? " invalid" : ""}`,
  });
  const err = (key: keyof IntakeDraft) =>
    errors[key] ? <span className="pr-field-error">{errors[key]}</span> : null;

  return (
    <form className="pr-form" onSubmit={submit} noValidate>
      <fieldset className="pr-fieldset">
        <legend>What you are requesting</legend>
        <div className="pr-kind" role="radiogroup">
          <label className={draft.kind === "paid" ? "on" : ""}>
            <input
              type="radio"
              name="kind"
              checked={draft.kind === "paid"}
              onChange={() => set({ kind: "paid" })}
            />
            <strong>A reading</strong>
            <span>
              From {formatPrice(Math.min(...BOOKABLE.map((b) => b.price)))} · 15
              to 45 minutes · first or return visit
            </span>
          </label>
          <label className={draft.kind === "monthly" ? "on" : ""}>
            <input
              type="radio"
              name="kind"
              checked={draft.kind === "monthly"}
              onChange={() => set({ kind: "monthly" })}
            />
            <strong>{PRACTICE.membership.name}</strong>
            <span>
              Monthly · {formatPrice(PRACTICE.membership.foundingPrice)} a month
              for the first {PRACTICE.membership.foundingSlots} members
            </span>
          </label>
          <label className={draft.kind === "founding" ? "on" : ""}>
            <input
              type="radio"
              name="kind"
              checked={draft.kind === "founding"}
              onChange={() => set({ kind: "founding" })}
            />
            <strong>{PRACTICE.founding.name}</strong>
            <span>
              Complimentary · {PRACTICE.founding.slots} places · by application
            </span>
          </label>
        </div>
        {draft.kind === "paid" ? (
          <div
            className="pr-services"
            role="radiogroup"
            aria-label="Which reading"
          >
            {BOOKABLE.map((b) => (
              <label key={b.id} className={draft.service === b.id ? "on" : ""}>
                <input
                  type="radio"
                  name="service"
                  checked={draft.service === b.id}
                  onChange={() => set({ service: b.id })}
                />
                <strong>{b.name}</strong>
                <span>
                  {formatPrice(b.price)} · {b.minutes} min
                </span>
                <small>{b.line}</small>
              </label>
            ))}
          </div>
        ) : null}
        {draft.kind === "paid" ? (
          <div className="pr-extras">
            <p className="pr-extras-head">
              Add extras{" "}
              <span>{formatPrice(EXTRAS[0].price)} each · optional</span>
            </p>
            {EXTRAS.map((x) => {
              const on = draft.extras?.includes(x.id) ?? false;
              return (
                <label key={x.id} className={on ? "on" : ""}>
                  <input
                    type="checkbox"
                    checked={on}
                    onChange={() =>
                      set({
                        extras: on
                          ? (draft.extras ?? []).filter((e) => e !== x.id)
                          : [...(draft.extras ?? []), x.id],
                      })
                    }
                  />
                  <strong>{x.name}</strong>
                  <small>{x.line}</small>
                </label>
              );
            })}
            {draft.extras?.length ? (
              <p className="pr-extras-total">
                Total:{" "}
                {formatPrice(
                  (offeringById(draft.service)?.price ?? 0) +
                    draft.extras.length * EXTRAS[0].price,
                )}
              </p>
            ) : null}
          </div>
        ) : null}
        {draft.kind === "founding" ? (
          <p className="pr-note">{PRACTICE.founding.summary}</p>
        ) : null}
        {draft.referral && draft.kind === "paid" ? (
          <p className="pr-alert pr-referral">
            A friend sent you: your first reading is{" "}
            {formatPrice(PRACTICE.referral.firstReadingPrice)} instead of{" "}
            {formatPrice(PRACTICE.offering.price)}.
          </p>
        ) : null}
        {draft.kind === "monthly" ? (
          <p className="pr-note">
            It starts with a full first reading. After that you get:{" "}
            {PRACTICE.membership.includes
              .map((i) => i.charAt(0).toLowerCase() + i.slice(1))
              .join("; ")}
            . The first {PRACTICE.membership.foundingSlots} members pay{" "}
            {formatPrice(PRACTICE.membership.foundingPrice)} a month for as long
            as they stay (then {formatPrice(PRACTICE.membership.price)}). Cancel
            any month.
          </p>
        ) : null}
      </fieldset>

      <fieldset className="pr-fieldset">
        <legend>About you</legend>
        <div className="pr-row">
          <label {...field("preferredName")}>
            <span>Preferred name</span>
            <input
              autoComplete="given-name"
              value={draft.preferredName}
              onChange={(e) => set({ preferredName: e.target.value })}
            />
            {err("preferredName")}
          </label>
          <label {...field("email")}>
            <span>Email</span>
            <input
              type="email"
              autoComplete="email"
              inputMode="email"
              value={draft.email}
              onChange={(e) => set({ email: e.target.value })}
            />
            {err("email")}
          </label>
        </div>
      </fieldset>

      <fieldset className="pr-fieldset">
        <legend>Your birth</legend>
        <p className="pr-note">
          The exact time matters: your rising sign (the sign coming up over the
          horizon when you were born) changes about every two hours. A birth
          certificate is the best source. If you only know roughly, say so
          below; Ben will not guess the parts of the chart that depend on it.
        </p>
        <div className="pr-row">
          <label {...field("birthDate")}>
            <span>Date of birth</span>
            <input
              type="date"
              value={draft.birthDate}
              max={new Date().toISOString().slice(0, 10)}
              onChange={(e) => set({ birthDate: e.target.value })}
            />
            {err("birthDate")}
          </label>
          <label {...field("birthTime")}>
            <span>
              Exact local time of birth <small>(at the birthplace)</small>
            </span>
            <input
              type="time"
              value={draft.birthTime}
              disabled={draft.birthTimeUnknown}
              onChange={(e) => set({ birthTime: e.target.value })}
            />
            {err("birthTime")}
          </label>
        </div>
        <label className="pr-check">
          <input
            type="checkbox"
            checked={draft.birthTimeUnknown}
            onChange={(e) =>
              set({
                birthTimeUnknown: e.target.checked,
                birthTime: e.target.checked ? "" : draft.birthTime,
              })
            }
          />
          <span>I don&rsquo;t know my exact birth time</span>
        </label>
        {draft.birthTimeUnknown ? (
          <label className="pr-field">
            <span>
              Anything you do know?{" "}
              <small>
                (optional: &ldquo;early morning&rdquo;, &ldquo;around 3pm, per
                my mother&rdquo;)
              </small>
            </span>
            <input
              value={draft.birthTimeNote}
              onChange={(e) => set({ birthTimeNote: e.target.value })}
            />
          </label>
        ) : null}
        <div className="pr-row">
          <div {...field("birthCity")}>
            <label className="pr-field">
              <span>Birth city or town</span>
              <input
                autoComplete="off"
                value={draft.birthCity}
                onFocus={() => setCityFocus(true)}
                onBlur={() => window.setTimeout(() => setCityFocus(false), 150)}
                onChange={(e) =>
                  set({
                    birthCity: e.target.value,
                    birthLatitude: null,
                    birthLongitude: null,
                  })
                }
              />
            </label>
            {suggestions.length ? (
              <ul className="pr-suggest" role="listbox">
                {suggestions.map((c) => (
                  <li key={`${c.name}-${c.country}`}>
                    <button
                      type="button"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() =>
                        set({
                          birthCity: c.name,
                          birthCountry: c.country,
                          birthLatitude: c.lat,
                          birthLongitude: c.lon,
                        })
                      }
                    >
                      {c.name}, {c.country}
                    </button>
                  </li>
                ))}
              </ul>
            ) : null}
            {err("birthCity")}
          </div>
          <label {...field("birthCountry")}>
            <span>Birth country</span>
            <input
              autoComplete="country-name"
              value={draft.birthCountry}
              onChange={(e) => set({ birthCountry: e.target.value })}
            />
            {err("birthCountry")}
          </label>
        </div>
      </fieldset>

      <fieldset className="pr-fieldset">
        <legend>Scheduling</legend>
        <label {...field("currentTimeZone")}>
          <span>Your current time zone</span>
          <select
            value={draft.currentTimeZone}
            onChange={(e) => set({ currentTimeZone: e.target.value })}
          >
            {zones.map((z) => (
              <option key={z} value={z}>
                {z.replace(/_/g, " ")}
              </option>
            ))}
          </select>
          {err("currentTimeZone")}
        </label>
        <label {...field("availability")}>
          <span>
            When are you usually free?{" "}
            <small>Ben&rsquo;s hours: {PRACTICE.availability}.</small>
          </span>
          <textarea
            rows={3}
            value={draft.availability}
            placeholder="e.g. Weeknights after 7pm, or Saturday afternoon"
            onChange={(e) => set({ availability: e.target.value })}
          />
          {err("availability")}
        </label>
      </fieldset>

      <fieldset className="pr-fieldset">
        <legend>Your reading</legend>
        <label className="pr-field">
          <span>
            Your main question <small>(optional)</small>
          </span>
          <textarea
            rows={4}
            value={draft.primaryQuestion}
            placeholder="What would you most like to understand?"
            onChange={(e) => set({ primaryQuestion: e.target.value })}
          />
        </label>
        <div className="pr-field">
          <span>Areas of interest</span>
          <div className="pr-chips">
            {INTERESTS.map((i) => (
              <label
                key={i}
                className={`pr-chip${draft.interests.includes(i) ? " on" : ""}`}
              >
                <input
                  type="checkbox"
                  checked={draft.interests.includes(i)}
                  onChange={() => toggleInterest(i)}
                />
                {i}
              </label>
            ))}
          </div>
        </div>
        {draft.kind === "founding" ? (
          <>
            <label className="pr-field">
              <span>
                Why would you like a founding-client reading?{" "}
                <small>(optional)</small>
              </span>
              <textarea
                rows={3}
                value={draft.foundingNote}
                onChange={(e) => set({ foundingNote: e.target.value })}
              />
            </label>
            <label className="pr-check" data-field="feedbackConsent">
              <input
                type="checkbox"
                checked={draft.feedbackConsent}
                onChange={(e) => set({ feedbackConsent: e.target.checked })}
              />
              <span>
                I&rsquo;m happy to give Ben honest feedback on the reading
                afterwards.
              </span>
            </label>
            {err("feedbackConsent")}
          </>
        ) : null}
      </fieldset>

      <fieldset className="pr-fieldset">
        <legend>Consent</legend>
        <label className="pr-check" data-field="consent">
          <input
            type="checkbox"
            checked={draft.consent}
            onChange={(e) => set({ consent: e.target.checked })}
          />
          <span>
            I agree that Ben may use my birth date, time and place and the
            answers above to prepare my reading, as described in the{" "}
            <Link href="/readings/privacy" target="_blank">
              privacy and consent notice
            </Link>
            . I understand a reading is for reflection, not prediction, and is
            not medical, financial or legal advice.
          </span>
        </label>
        {err("consent")}
        <label className="pr-hp" aria-hidden="true">
          Company
          <input
            ref={honeypot}
            tabIndex={-1}
            autoComplete="off"
            name="company"
          />
        </label>
      </fieldset>

      {Object.keys(errors).length ? (
        <p className="pr-alert">Please check the highlighted fields.</p>
      ) : null}

      <div className="pr-actions" style={{ marginTop: 0 }}>
        <button type="submit" className="pr-cta" disabled={sending}>
          {sending
            ? "Sending…"
            : draft.kind === "founding"
              ? "Send my application"
              : "Send booking request"}
        </button>
      </div>
      <p className="pr-note">
        Sending a request does not book or charge anything. Ben will reply by
        email to agree a time.
      </p>
    </form>
  );
}

function Confirmation({ outcome }: { outcome: Outcome }) {
  const { req } = outcome;
  const [copied, setCopied] = useState(false);
  const summary = intakeSummary(req);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(summary);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  if (outcome.kind === "sent") {
    return (
      <div className="pr-confirm" role="status">
        <p className="pr-eyebrow">Request received</p>
        <h2 className="pr-h2">Thank you, {req.preferredName}.</h2>
        <div className="pr-body">
          <p>
            Your{" "}
            {req.kind === "founding"
              ? "founding-client application"
              : "booking request"}{" "}
            has been sent to Ben.{" "}
            <strong>This is not yet a confirmed appointment.</strong>
          </p>
          <p>What happens next:</p>
          <ol>
            <li>
              Ben reads your request and replies to {req.email} within{" "}
              {PRACTICE.replyWithin} with a proposed time.
            </li>
            {req.kind === "paid" ? (
              <li>
                Once you agree a time, he sends GCash payment details. Your
                booking is confirmed when payment has been received and checked.
              </li>
            ) : (
              <li>
                Founding places are limited to {PRACTICE.founding.slots}. Ben
                will tell you honestly whether he can offer you one.
              </li>
            )}
            <li>
              On the day, you meet by video call. Your report follows after Ben
              has reviewed it.
            </li>
          </ol>
          <p className="pr-note">
            If nothing arrives within {PRACTICE.replyWithin}, please check your
            spam folder
            {PRACTICE.contactEmail
              ? ` or write to ${PRACTICE.contactEmail}`
              : ""}
            .
          </p>
        </div>
        <div className="pr-actions">
          <Link href="/" className="pr-btn">
            Back to Home
          </Link>
          <Link href="/sky" className="pr-btn">
            Explore the live sky
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="pr-confirm" role="status">
      <p className="pr-eyebrow">One more step</p>
      <h2 className="pr-h2">Your request is ready, but not sent yet.</h2>
      <div className="pr-body">
        {outcome.reason === "failed" ? (
          <p className="pr-alert">
            The online form could not reach Ben just now. Nothing was lost: send
            it by email instead.
          </p>
        ) : null}
        {PRACTICE.contactEmail ? (
          <>
            <p>
              Copy your request below and email it to{" "}
              <strong>{PRACTICE.contactEmail}</strong>. Ben will reply within{" "}
              {PRACTICE.replyWithin}.{" "}
              <strong>This is not yet a confirmed appointment.</strong>
            </p>
            <div className="pr-actions" style={{ marginTop: "1rem" }}>
              <button type="button" className="pr-cta" onClick={copy}>
                {copied ? "Copied ✓" : "Copy my request"}
              </button>
              <a
                className="pr-btn"
                href={`mailto:${PRACTICE.contactEmail}?subject=${encodeURIComponent("Gaia reading request")}`}
              >
                Open my email
              </a>
            </div>
            <p className="pr-note">
              Paste the copied text into the email. Your birth details are not
              put in any link.
            </p>
          </>
        ) : (
          <>
            <p>
              Online booking is being set up. Please copy your request and keep
              it; booking will open shortly.
            </p>
            <button type="button" className="pr-cta" onClick={copy}>
              {copied ? "Copied ✓" : "Copy my request"}
            </button>
          </>
        )}
        <pre>{summary}</pre>
      </div>
    </div>
  );
}
