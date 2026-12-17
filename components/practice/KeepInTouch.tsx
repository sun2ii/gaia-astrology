"use client";

import { useMemo, useState } from "react";
import { getAstrologyState } from "@/lib/astrology/engine";
import { BODY_INFO } from "@/lib/astronomy/solarSystem";
import { calculateChart } from "@/lib/practice/chart";
import { chineseSign } from "@/lib/practice/chineseZodiac";
import {
  comingUp,
  followUp,
  monthAhead,
  monthAheadText,
  untilText,
  yearAhead,
  type ComingDate,
} from "@/lib/practice/comingUp";
import { updateClient } from "@/lib/practice/studio";
import { mutate } from "./vaultStore";
import { Pager, usePaged } from "./Pager";
import { SITE_URL } from "@/lib/config/site";
import { PRACTICE, formatPrice } from "@/lib/practice/config";
import { referralCode } from "@/lib/practice/leads";
import { buildGuide } from "@/lib/practice/sessionGuide";
import type { Client } from "@/lib/practice/types";

type Ok = Extract<ReturnType<typeof calculateChart>, { ok: true }>;

async function copy(text: string) {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const area = document.createElement("textarea");
    area.value = text;
    document.body.appendChild(area);
    area.select();
    document.execCommand("copy");
    area.remove();
  }
}

const day = (d: Date) =>
  d.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });

/** One row in a list of dates: when, what, and what it brings. */
export function DateRow({
  item,
  now,
  name,
}: {
  item: ComingDate;
  now: Date;
  name?: string;
}) {
  const next =
    item.hits.find((h) => h.getTime() >= now.getTime()) ?? item.hits[0];
  return (
    <li className={`kt-date tone-${item.tone}`}>
      <span className="kt-when">
        <strong>{day(next)}</strong>
        <small>{untilText(next, now)}</small>
      </span>
      <span
        className="kt-glyph"
        style={{ color: `var(--p-${item.body})` }}
        aria-hidden="true"
      >
        {BODY_INFO[item.body].symbol}
      </span>
      <span className="kt-what">
        <strong>
          {name ? `${name}: ` : ""}
          {item.title}
        </strong>
        <small>{item.text}</small>
        {item.hits.length > 1 ? (
          <small className="kt-passes">
            Exact {item.hits.length} times: {item.hits.map(day).join(" · ")} (it
            goes back and forth)
          </small>
        ) : null}
      </span>
      <span className="kt-word">{item.word}</span>
    </li>
  );
}

/**
 * After the call: the follow-up message, the dates coming up for this person, and their birthday reading.
 * Each one is a reason to be back in touch, and each can be copied straight into an email.
 */
export function KeepInTouch({
  client,
  result,
  activeMembers,
}: {
  client: Client;
  result: Ok;
  activeMembers: number;
}) {
  const [now] = useState(() => new Date());
  const member = client.plan && !client.plan.endedAt ? client.plan : null;
  const [tab, setTab] = useState<"follow" | "month" | "dates" | "birthday">(
    member ? "month" : "follow",
  );
  const [monthOffset, setMonthOffset] = useState(1);
  const month = useMemo(
    () =>
      monthAhead(
        result.chart,
        new Date(now.getFullYear(), now.getMonth() + monthOffset, 1),
        result.moon.certain,
      ),
    [result, now, monthOffset],
  );
  const monthText = useMemo(
    () => monthAheadText(month, client.name.trim().split(/\s+/)[0] || "there"),
    [month, client.name],
  );
  const startPlan = () => {
    const price =
      activeMembers < PRACTICE.membership.foundingSlots
        ? PRACTICE.membership.foundingPrice
        : PRACTICE.membership.price;
    mutate((v) =>
      updateClient(v, client.id, (c) => ({
        ...c,
        plan: { kind: "monthly", since: new Date().toISOString(), price },
      })),
    );
    setTab("month");
  };
  const endPlan = () => {
    if (!window.confirm(`End ${client.name}'s monthly plan?`)) return;
    mutate((v) =>
      updateClient(v, client.id, (c) => ({
        ...c,
        plan: c.plan ? { ...c.plan, endedAt: new Date().toISOString() } : null,
      })),
    );
  };
  const [copied, setCopied] = useState("");
  const first = client.name.trim().split(/\s+/)[0] || "there";

  const dates = useMemo(
    () => comingUp(result.chart, now, 365, result.moon.certain),
    [result, now],
  );
  const year = useMemo(
    () =>
      yearAhead(
        result.birth,
        result.chart,
        now,
        chineseSign(result.birth.instant),
      ),
    [result, now],
  );
  const message = useMemo(() => {
    const today = getAstrologyState(result.birth.location, now);
    const g = buildGuide({
      chart: result.chart,
      today,
      name: client.name,
      moonCertain: result.moon.certain,
      moonSigns: result.moon.certain
        ? undefined
        : (result.moon.signs as [string, string]),
    });
    return followUp({
      first,
      answers: g.answers,
      questions: g.questions.map((q) => q.q),
      next: dates[0] ?? null,
      birthday: year.birthday,
      price: formatPrice(PRACTICE.offering.price),
      referral: {
        link: `${SITE_URL}/readings/book?ref=${referralCode(client.name, client.id)}`,
        price: formatPrice(PRACTICE.referral.firstReadingPrice),
      },
    });
  }, [result, now, client.name, client.id, first, dates, year.birthday]);

  const yearText = [
    `${first}'s year ahead · from ${day(year.birthday)} (turning ${year.age})`,
    "",
    year.headline,
    "",
    ...year.lines.map((l) => `${l.label}: ${l.text}`),
    "",
    `The Lunar year: ${year.lunar.element} ${year.lunar.animal}, from ${year.lunar.starts}. ${year.lunar.match}`,
    "",
    "The dates to watch:",
    ...year.dates.map((d) => `- ${day(d.hits[0])}: ${d.text}`),
    "",
    "Questions for the year:",
    ...year.questions.map((q) => `- ${q}`),
  ].join("\n");

  const done = (k: string) => {
    setCopied(k);
    window.setTimeout(() => setCopied(""), 2500);
  };
  const mail = (subject: string, body: string) =>
    `mailto:${encodeURIComponent(client.email)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  const nextDate = dates[0];

  return (
    <div className="kt">
      <div className="kt-summary">
        <div>
          <small>Birthday reading</small>
          <strong>{day(year.birthday)}</strong>
          <span>{untilText(year.birthday, now)}</span>
        </div>
        <div>
          <small>Next big date</small>
          <strong>{nextDate ? day(nextDate.hits[0]) : "None this year"}</strong>
          <span>
            {nextDate
              ? `${nextDate.word} · ${untilText(nextDate.hits[0], now)}`
              : "a quiet year for slow planets"}
          </span>
        </div>
        <div>
          <small>Reasons to reach out</small>
          <strong>{dates.length + 1}</strong>
          <span>in the next 12 months</span>
        </div>
      </div>

      <div className={`kt-plan${member ? " on" : ""}`}>
        {member ? (
          <>
            <span className="kt-plan-badge">Member</span>
            <span>
              {PRACTICE.membership.name} since {day(new Date(member.since))} ·{" "}
              {formatPrice(member.price)} a month
            </span>
            <button type="button" className="pr-btn small" onClick={endPlan}>
              End plan
            </button>
          </>
        ) : (
          <>
            <span>
              Monthly plan:{" "}
              {activeMembers < PRACTICE.membership.foundingSlots
                ? `${formatPrice(PRACTICE.membership.foundingPrice)} a month (founding price, ${PRACTICE.membership.foundingSlots - activeMembers} of ${PRACTICE.membership.foundingSlots} left)`
                : `${formatPrice(PRACTICE.membership.price)} a month`}
            </span>
            <button type="button" className="pr-btn small" onClick={startPlan}>
              Start monthly plan
            </button>
          </>
        )}
      </div>

      <nav className="kt-tabs" role="tablist">
        {(
          [
            ["follow", "Follow-up message"],
            ["month", "Month ahead"],
            ["dates", "Coming up"],
            ["birthday", "Birthday reading"],
          ] as const
        ).map(([k, label]) => (
          <button
            key={k}
            type="button"
            role="tab"
            aria-selected={tab === k}
            className={tab === k ? "on" : ""}
            onClick={() => setTab(k)}
          >
            {label}
          </button>
        ))}
      </nav>

      {tab === "follow" ? (
        <div className="kt-pane">
          <p className="pr-note">
            Send this after the call, with the report attached. Edit it as you
            like before sending.
          </p>
          <pre className="kt-message">{message}</pre>
          <div className="st-inline">
            <button
              type="button"
              className="pr-cta small"
              onClick={() => copy(message).then(() => done("msg"))}
            >
              {copied === "msg" ? "Copied ✓" : "Copy message"}
            </button>
            {client.email ? (
              <a
                className="pr-btn small"
                href={mail("Your birth chart reading", message)}
              >
                Open in email
              </a>
            ) : null}
          </div>
        </div>
      ) : null}

      {tab === "month" ? (
        <div className="kt-pane kt-year">
          <div className="st-inline">
            <button
              type="button"
              className={`pr-btn small${monthOffset === 0 ? " on" : ""}`}
              onClick={() => setMonthOffset(0)}
            >
              This month
            </button>
            <button
              type="button"
              className={`pr-btn small${monthOffset === 1 ? " on" : ""}`}
              onClick={() => setMonthOffset(1)}
            >
              Next month
            </button>
          </div>
          <p className="kt-year-eyebrow">
            {first}&rsquo;s month ahead · {month.label}
            {member ? "" : " · included in the monthly plan"}
          </p>
          <h3>{month.oneLine}</h3>
          <ul className="kt-month">
            {month.items.map((i, n) => (
              <li key={n}>
                <span className="kt-when">
                  <strong>
                    {i.at.toLocaleDateString(undefined, {
                      month: "short",
                      day: "numeric",
                    })}
                  </strong>
                  <small>
                    {i.at.toLocaleDateString(undefined, { weekday: "short" })}
                  </small>
                </span>
                <span
                  className="kt-glyph"
                  style={{ color: i.color }}
                  aria-hidden="true"
                >
                  {i.glyph}
                </span>
                <span className="kt-what">
                  <strong>{i.title}</strong>
                  <small>{i.text}</small>
                </span>
              </li>
            ))}
          </ul>
          <h4>One thing to sit with</h4>
          <ul className="kt-questions">
            <li>&ldquo;{month.tryThis}&rdquo;</li>
          </ul>
          <div className="st-inline">
            <button
              type="button"
              className="pr-cta small"
              onClick={() => copy(monthText).then(() => done("month"))}
            >
              {copied === "month" ? "Copied ✓" : "Copy month ahead"}
            </button>
            {client.email ? (
              <a
                className="pr-btn small"
                href={mail(`Your month ahead: ${month.label}`, monthText)}
              >
                Open in email
              </a>
            ) : null}
          </div>
        </div>
      ) : null}

      {tab === "dates" ? (
        <div className="kt-pane">
          <p className="pr-note">
            The slow planets reaching an exact angle to {first}&rsquo;s chart in
            the next 12 months. Each one is a natural moment for a check-in.
          </p>
          {dates.length ? (
            <ul className="kt-dates">
              {dates.map((d) => (
                <DateRow key={d.key} item={d} now={now} />
              ))}
            </ul>
          ) : (
            <p className="pr-body">
              No slow planet makes an exact angle to this chart in the next
              year. A quieter year: the birthday reading is the one to offer.
            </p>
          )}
        </div>
      ) : null}

      {tab === "birthday" ? (
        <div className="kt-pane kt-year">
          <p className="kt-year-eyebrow">
            {first}&rsquo;s year ahead · from {day(year.birthday)} · turning{" "}
            {year.age}
          </p>
          <h3>{year.headline}</h3>
          {year.caveat ? <p className="pr-alert">{year.caveat}</p> : null}
          <dl className="kt-year-lines">
            {year.lines.map((l) => (
              <div key={l.label}>
                <dt>{l.label}</dt>
                <dd>{l.text}</dd>
              </div>
            ))}
            <div>
              <dt>The Lunar year</dt>
              <dd>
                {year.lunar.element} {year.lunar.animal}, from{" "}
                {year.lunar.starts}. {year.lunar.match}
              </dd>
            </div>
          </dl>
          {year.dates.length ? (
            <>
              <h4>The dates to watch</h4>
              <ul className="kt-dates">
                {year.dates.map((d) => (
                  <DateRow key={d.key} item={d} now={now} />
                ))}
              </ul>
            </>
          ) : null}
          <h4>Questions for the year</h4>
          <ul className="kt-questions">
            {year.questions.map((q) => (
              <li key={q}>&ldquo;{q}&rdquo;</li>
            ))}
          </ul>
          <div className="st-inline">
            <button
              type="button"
              className="pr-cta small"
              onClick={() => copy(yearText).then(() => done("year"))}
            >
              {copied === "year" ? "Copied ✓" : "Copy year ahead"}
            </button>
            {client.email ? (
              <a
                className="pr-btn small"
                href={mail(
                  `Your birthday chart, ${first}`,
                  `Hi ${first},\n\nYour birthday is coming up on ${day(year.birthday)}, and so is your new birthday chart: the sky at the exact minute the Sun returns to where it was when you were born. It sets the tone for your year.\n\nIn one line: ${year.headline}\n\nWould you like a year-ahead reading around then? 30 minutes, ${formatPrice(PRACTICE.offering.price)}. Just reply with a time that suits you.\n\nWarmly,\nBen`,
                )}
              >
                Invite to a birthday reading
              </a>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}

type Upcoming = {
  at: Date;
  client: Client;
  kind: "birthday" | "date" | "letter";
  item?: ComingDate;
};

/**
 * Dashboard: who to get in touch with, and why, over the next 60 days.
 * Birthdays (the birthday reading) and the slow planets' exact dates, for every client with a chart.
 */
export function ClientsComingUp({
  clients,
  hrefFor,
  perPage = 6,
}: {
  clients: Client[];
  hrefFor: (id: string) => string;
  perPage?: number;
}) {
  const [now] = useState(() => new Date());
  const rows = useMemo(() => {
    const out: Upcoming[] = [];
    for (const c of clients) {
      const r = calculateChart(c.birth);
      if (!r.ok) continue;
      const y = yearAhead(r.birth, r.chart, now, chineseSign(r.birth.instant));
      if (y.birthday.getTime() - now.getTime() < 60 * 86_400_000)
        out.push({ at: y.birthday, client: c, kind: "birthday" });
      // Members: the month-ahead letter goes out around the 25th, before the month starts.
      if (c.plan && !c.plan.endedAt) {
        const due = new Date(now.getFullYear(), now.getMonth(), 25);
        if (due.getTime() < now.getTime() - 86_400_000)
          due.setMonth(due.getMonth() + 1);
        out.push({ at: due, client: c, kind: "letter" });
      }
      for (const d of comingUp(r.chart, now, 60, r.moon.certain))
        out.push({ at: d.hits[0], client: c, kind: "date", item: d });
    }
    return out.sort((a, b) => a.at.getTime() - b.at.getTime());
  }, [clients, now]);
  const paged = usePaged(rows, perPage);

  return (
    <section className="st-panel kt-board">
      <h2>Coming up for your clients</h2>
      <p className="pr-note" style={{ marginTop: 0 }}>
        The next 60 days: birthdays and big dates. Each is a reason to send a
        message. Open the client for a ready-made one.
      </p>
      {rows.length ? (
        <ul className="kt-dates">
          {paged.rows.map((r, i) =>
            r.kind === "letter" ? (
              <li key={`l${i}`} className="kt-date tone-strong">
                <span className="kt-when">
                  <strong>{day(r.at)}</strong>
                  <small>{untilText(r.at, now)}</small>
                </span>
                <span
                  className="kt-glyph"
                  style={{ color: "var(--gold)" }}
                  aria-hidden="true"
                >
                  ✉
                </span>
                <a className="kt-what" href={hrefFor(r.client.id)}>
                  <strong>{r.client.name}: send their month ahead</strong>
                  <small>
                    Member. Open them, go to Month ahead, and send next
                    month&rsquo;s letter.
                  </small>
                </a>
                <span className="kt-word">Member</span>
              </li>
            ) : r.kind === "birthday" ? (
              <li key={`b${i}`} className="kt-date tone-birthday">
                <span className="kt-when">
                  <strong>{day(r.at)}</strong>
                  <small>{untilText(r.at, now)}</small>
                </span>
                <span
                  className="kt-glyph"
                  style={{ color: "var(--p-sun)" }}
                  aria-hidden="true"
                >
                  ☉
                </span>
                <a className="kt-what" href={hrefFor(r.client.id)}>
                  <strong>{r.client.name}: birthday reading</strong>
                  <small>
                    The Sun returns to their birth degree. Invite them to a
                    year-ahead reading.
                  </small>
                </a>
                <span className="kt-word">Birthday</span>
              </li>
            ) : (
              <li key={`d${i}`} className={`kt-date tone-${r.item!.tone}`}>
                <span className="kt-when">
                  <strong>{day(r.at)}</strong>
                  <small>{untilText(r.at, now)}</small>
                </span>
                <span
                  className="kt-glyph"
                  style={{ color: `var(--p-${r.item!.body})` }}
                  aria-hidden="true"
                >
                  {BODY_INFO[r.item!.body].symbol}
                </span>
                <a className="kt-what" href={hrefFor(r.client.id)}>
                  <strong>
                    {r.client.name}:{" "}
                    {r.item!.title.replace(" your ", " their ")}
                  </strong>
                  <small>{r.item!.text.replace(/\byour\b/g, "their")}</small>
                </a>
                <span className="kt-word">{r.item!.word}</span>
              </li>
            ),
          )}
        </ul>
      ) : (
        <p className="pr-body">
          Nothing in the next 60 days. Add birth details to your clients and
          their dates appear here.
        </p>
      )}
      <Pager {...paged} />
    </section>
  );
}
