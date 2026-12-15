"use client";

import { useMemo, useState } from "react";
import { SITE_URL } from "@/lib/config/site";
import { PRACTICE, formatPrice } from "@/lib/practice/config";
import {
  addLeads,
  letterList,
  parseLeadCodes,
  people,
  referralCode,
  updateLead,
} from "@/lib/practice/leads";
import { relayConfigured } from "@/lib/practice/relay";
import { skyItems, skyLetter } from "@/lib/practice/skyLetter";
import { addClient, updateClient } from "@/lib/practice/studio";
import type { Client, VaultData } from "@/lib/practice/types";
import { clientHref } from "./StudioDashboard";
import { mutate } from "./vaultStore";

async function copy(text: string) {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const a = document.createElement("textarea");
    a.value = text;
    document.body.appendChild(a);
    a.select();
    document.execCommand("copy");
    a.remove();
  }
}

const day = (iso: string | Date) =>
  new Date(iso).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });

type Tab = "leads" | "letter" | "posts" | "referrals" | "testimonials";

/**
 * Growth: everything that brings new people in and keeps them close.
 * Leads (free chart and sky-letter sign-ups), the monthly sky letter, ready-made posts,
 * referral links, and testimonials for the site.
 */
export function StudioGrowth({ data }: { data: VaultData }) {
  const [tab, setTab] = useState<Tab>("leads");
  const [copied, setCopied] = useState("");
  const done = (k: string) => {
    setCopied(k);
    window.setTimeout(() => setCopied(""), 2500);
  };
  const ppl = useMemo(() => people(data), [data]);
  const list = useMemo(() => letterList(data), [data]);
  const clients = data.clients.filter((c) => c.purpose === "client");

  return (
    <>
      <div className="st-head">
        <div>
          <p className="pr-eyebrow">Growth</p>
          <h1>Bring people in, keep them close.</h1>
        </div>
      </div>

      <div className="st-metrics">
        <div className="st-metric">
          <b>{ppl.length}</b>
          <span>Leads</span>
        </div>
        <div className="st-metric">
          <b>{list.length}</b>
          <span>On the sky letter</span>
        </div>
        <div className="st-metric">
          <b>{ppl.filter((l) => l.clientId).length}</b>
          <span>Leads who became clients</span>
        </div>
        <div className="st-metric">
          <b>
            {clients.filter((c) => c.intake?.referral).length +
              ppl.filter((l) => l.referral).length}
          </b>
          <span>Came by referral</span>
        </div>
      </div>

      {!relayConfigured() ? (
        <p className="pr-alert">
          The site cannot send yet: no form relay is set
          (NEXT_PUBLIC_INTAKE_ENDPOINT). Until it is, visitors are asked to
          email you themselves, and fewer will.
        </p>
      ) : null}

      <nav className="kt-tabs gr-tabs" role="tablist">
        {(
          [
            ["leads", "Leads"],
            ["letter", "Sky letter"],
            ["posts", "Posts"],
            ["referrals", "Referrals"],
            ["testimonials", "Testimonials"],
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

      <section className="st-panel gr-pane">
        {tab === "leads" ? <Leads data={data} /> : null}
        {tab === "letter" ? (
          <Letter list={list} copied={copied} done={done} />
        ) : null}
        {tab === "posts" ? <Posts copied={copied} done={done} /> : null}
        {tab === "referrals" ? (
          <Referrals
            clients={clients}
            leadRefs={ppl.map((l) => l.referral).filter(Boolean)}
            copied={copied}
            done={done}
          />
        ) : null}
        {tab === "testimonials" ? (
          <Testimonials clients={clients} copied={copied} done={done} />
        ) : null}
      </section>
    </>
  );
}

function Leads({ data }: { data: VaultData }) {
  const [text, setText] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const ppl = people(data);

  const doImport = () => {
    const found = parseLeadCodes(text);
    if (!found.length)
      return setMsg(
        "No GAIAL1 code found. Paste the whole email (or many emails at once).",
      );
    let added = 0;
    mutate((v) => {
      const r = addLeads(v, found);
      added = r.added;
      return r.data;
    });
    setText("");
    setMsg(`Found ${found.length}, added ${added} new.`);
  };

  const makeClient = (id: string) => {
    const l = ppl.find((x) => x.id === id)!;
    mutate((v) => {
      const { data: d, id: cid } = addClient(v, l.name || l.email, l.email);
      const withBirth = updateClient(d, cid, (c) => ({
        ...c,
        birth: l.birthDate
          ? {
              date: l.birthDate,
              time: "",
              timeKnown: false,
              timeZone: "",
              latitude: "",
              longitude: "",
              placeLabel: "",
              verified: false,
            }
          : null,
        privateNotes: `From the free chart (${day(l.at)}). They saw:\n${l.saw}`,
      }));
      return updateLead(withBirth, id, (x) => ({ ...x, clientId: cid }));
    });
  };

  return (
    <div className="gr-grid">
      <div>
        <h2>Add leads</h2>
        <p className="pr-note">
          When someone tries the free chart or joins the sky letter, you get an
          email with a GAIAL1 code. Paste one email, or many at once.
        </p>
        <textarea
          className="st-input"
          rows={5}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="GAIAL1.…"
        />
        <div className="st-inline" style={{ marginTop: "0.6rem" }}>
          <button
            type="button"
            className="pr-cta small"
            disabled={!text.trim()}
            onClick={doImport}
          >
            Import
          </button>
          {msg ? <span className="pr-note">{msg}</span> : null}
        </div>
      </div>
      <div>
        <h2>People ({ppl.length})</h2>
        {ppl.length ? (
          <ul className="gr-people">
            {ppl.map((l) => (
              <li key={l.id} className={l.unsubscribed ? "off" : ""}>
                <div>
                  <strong>{l.name || l.email}</strong>
                  <small>
                    {l.email} ·{" "}
                    {l.source === "free-chart" ? "free chart" : "sky letter"} ·{" "}
                    {day(l.at)}
                    {l.birthDate ? ` · born ${l.birthDate}` : ""}
                    {l.referral ? ` · via ${l.referral}` : ""}
                  </small>
                  {l.saw ? (
                    <small className="gr-saw">{l.saw.split("\n")[0]}</small>
                  ) : null}
                </div>
                <span
                  className={`kt-word${l.letterConsent && !l.unsubscribed ? "" : " dim"}`}
                >
                  {l.unsubscribed
                    ? "Unsubscribed"
                    : l.letterConsent
                      ? "Letter"
                      : "No letter"}
                </span>
                <div className="st-inline">
                  {l.clientId ? (
                    <a className="pr-btn small" href={clientHref(l.clientId)}>
                      Client {l.clientId}
                    </a>
                  ) : (
                    <button
                      type="button"
                      className="pr-btn small"
                      onClick={() => makeClient(l.id)}
                    >
                      Make client
                    </button>
                  )}
                  <button
                    type="button"
                    className="pr-btn small"
                    onClick={() =>
                      mutate((v) =>
                        updateLead(v, l.id, (x) => ({
                          ...x,
                          unsubscribed: !x.unsubscribed,
                        })),
                      )
                    }
                  >
                    {l.unsubscribed ? "Resubscribe" : "Unsubscribe"}
                  </button>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="pr-body">
            No leads yet. They arrive once the free chart is live and the form
            relay is set.
          </p>
        )}
      </div>
    </div>
  );
}

function Letter({
  list,
  copied,
  done,
}: {
  list: string[];
  copied: string;
  done: (k: string) => void;
}) {
  const [now] = useState(() => new Date());
  const [offset, setOffset] = useState(1);
  const l = useMemo(
    () => skyLetter(new Date(now.getFullYear(), now.getMonth() + offset, 1)),
    [now, offset],
  );
  return (
    <div className="kt-pane kt-year">
      <div className="st-inline">
        <button
          type="button"
          className={`pr-btn small${offset === 0 ? " on" : ""}`}
          onClick={() => setOffset(0)}
        >
          This month
        </button>
        <button
          type="button"
          className={`pr-btn small${offset === 1 ? " on" : ""}`}
          onClick={() => setOffset(1)}
        >
          Next month
        </button>
      </div>
      <p className="kt-year-eyebrow">
        One letter for everyone · {l.label} · goes to {list.length}{" "}
        {list.length === 1 ? "person" : "people"}
      </p>
      <h3>{l.subject}</h3>
      <ul className="kt-month">
        {l.items.map((i, n) => (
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
              style={{ color: "var(--gold)" }}
              aria-hidden="true"
            >
              {i.glyph}
            </span>
            <span className="kt-what">
              <strong>{i.title}</strong>
              <small>{i.meaning}</small>
            </span>
          </li>
        ))}
      </ul>
      <p className="pr-note">
        Send it from your email with everyone in BCC, so nobody sees the
        others&rsquo; addresses. Reply STOP = press Unsubscribe in Leads.
      </p>
      <div className="st-inline">
        <button
          type="button"
          className="pr-cta small"
          onClick={() => copy(l.text).then(() => done("letter"))}
        >
          {copied === "letter" ? "Copied ✓" : "Copy letter"}
        </button>
        <button
          type="button"
          className="pr-btn small"
          disabled={!list.length}
          onClick={() => copy(list.join(", ")).then(() => done("bcc"))}
        >
          {copied === "bcc"
            ? "Copied ✓"
            : `Copy ${list.length} addresses for BCC`}
        </button>
        <a
          className="pr-btn small"
          href={`mailto:?bcc=${encodeURIComponent(list.join(","))}&subject=${encodeURIComponent(l.subject)}&body=${encodeURIComponent(l.text)}`}
        >
          Open in email
        </a>
      </div>
    </div>
  );
}

function Posts({
  copied,
  done,
}: {
  copied: string;
  done: (k: string) => void;
}) {
  const [now] = useState(() => new Date());
  const items = useMemo(() => skyItems(now, 45), [now]);
  return (
    <div className="kt-pane">
      <p className="pr-note">
        Every sky event in the next 45 days is a post. Each has a hook (the
        first line people see) and a caption that ends with &ldquo;link in
        bio&rdquo;. For video, film the live sky at{" "}
        {SITE_URL.replace(/^https?:\/\//, "")}/sky with B1702 Director on the
        day.
      </p>
      <ul className="gr-posts">
        {items.map((i, n) => {
          const full = `${i.hook}\n\n${i.caption}\n\n${i.tags}`;
          return (
            <li key={n}>
              <div className="gr-post-when">
                <span
                  className="kt-glyph"
                  style={{ color: "var(--gold)" }}
                  aria-hidden="true"
                >
                  {i.glyph}
                </span>
                <span>
                  <strong>
                    {i.at.toLocaleDateString(undefined, {
                      month: "short",
                      day: "numeric",
                    })}
                  </strong>
                  <small>Post the day before</small>
                </span>
              </div>
              <div className="gr-post-body">
                <strong>{i.hook}</strong>
                <p>{i.caption}</p>
                <small>{i.tags}</small>
              </div>
              <button
                type="button"
                className="pr-btn small"
                onClick={() => copy(full).then(() => done(`p${n}`))}
              >
                {copied === `p${n}` ? "Copied ✓" : "Copy post"}
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function Referrals({
  clients,
  leadRefs,
  copied,
  done,
}: {
  clients: Client[];
  leadRefs: string[];
  copied: string;
  done: (k: string) => void;
}) {
  const price = formatPrice(PRACTICE.referral.firstReadingPrice);
  return (
    <div className="kt-pane">
      <p className="pr-note">
        Every client has a link. A friend who books through it gets their first
        reading for {price} instead of {formatPrice(PRACTICE.offering.price)}.
        Send it with the follow-up message, when they are happiest.
      </p>
      {clients.length ? (
        <ul className="gr-people">
          {clients.map((c) => {
            const code = referralCode(c.name, c.id);
            const link = `${SITE_URL}/readings/book?ref=${code}`;
            const sent =
              clients.filter((x) => x.intake?.referral === code).length +
              leadRefs.filter((r) => r === code).length;
            const msg = `Know someone who'd like this? Send them my link: ${link}\nTheir first reading is ${price} (instead of ${formatPrice(PRACTICE.offering.price)}).`;
            return (
              <li key={c.id}>
                <div>
                  <strong>{c.name}</strong>
                  <small>
                    Code {code} · {link.replace(/^https?:\/\//, "")}
                  </small>
                </div>
                <span className="kt-word">{sent} sent</span>
                <div className="st-inline">
                  <button
                    type="button"
                    className="pr-btn small"
                    onClick={() => copy(link).then(() => done(`l${c.id}`))}
                  >
                    {copied === `l${c.id}` ? "Copied ✓" : "Copy link"}
                  </button>
                  <button
                    type="button"
                    className="pr-btn small"
                    onClick={() => copy(msg).then(() => done(`m${c.id}`))}
                  >
                    {copied === `m${c.id}` ? "Copied ✓" : "Copy message"}
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="pr-body">No clients yet.</p>
      )}
    </div>
  );
}

function Testimonials({
  clients,
  copied,
  done,
}: {
  clients: Client[];
  copied: string;
  done: (k: string) => void;
}) {
  const ready = clients.filter(
    (c) => c.testimonial?.text.trim() && c.testimonial.consent,
  );
  const snippet = `export const TESTIMONIALS: Testimonial[] = [\n${ready
    .map(
      (c) =>
        `  { name: ${JSON.stringify(c.name.trim().split(/\s+/)[0])}, text: ${JSON.stringify(c.testimonial!.text.trim())}, detail: ${JSON.stringify(c.plan && !c.plan.endedAt ? "Member" : "Birth chart reading")} },`,
    )
    .join("\n")}\n];`;
  const ask =
    "Could I ask a favour? In a sentence or two, what did you get from the reading? I'd love to share it on my site with just your first name, only if you're happy with that.";
  return (
    <div className="kt-pane">
      <p className="pr-note">
        Ask after the call. Only words they actually said, only with their yes.
        First names only on the site.
      </p>
      <div className="st-inline">
        <button
          type="button"
          className="pr-btn small"
          onClick={() => copy(ask).then(() => done("ask"))}
        >
          {copied === "ask" ? "Copied ✓" : "Copy the ask"}
        </button>
      </div>
      {clients.length ? (
        <ul className="gr-quotes">
          {clients.map((c) => (
            <li key={c.id}>
              <strong>{c.name}</strong>
              <textarea
                className="st-input"
                rows={2}
                placeholder="Their words, exactly as they said them"
                value={c.testimonial?.text ?? ""}
                onChange={(e) =>
                  mutate((v) =>
                    updateClient(v, c.id, (x) => ({
                      ...x,
                      testimonial: {
                        text: e.target.value,
                        consent: x.testimonial?.consent ?? false,
                        at: new Date().toISOString(),
                      },
                    })),
                  )
                }
              />
              <label className="pr-check">
                <input
                  type="checkbox"
                  checked={Boolean(c.testimonial?.consent)}
                  onChange={(e) =>
                    mutate((v) =>
                      updateClient(v, c.id, (x) => ({
                        ...x,
                        testimonial: {
                          text: x.testimonial?.text ?? "",
                          consent: e.target.checked,
                          at: new Date().toISOString(),
                        },
                      })),
                    )
                  }
                />
                <span>They said yes to showing it on the site</span>
              </label>
            </li>
          ))}
        </ul>
      ) : null}
      <p className="pr-note">
        {ready.length} ready for the site. Copy the lines below into{" "}
        <code>lib/practice/testimonials.ts</code>; the home page shows them once
        that file has any.
      </p>
      <pre className="kt-message">{snippet}</pre>
      <div className="st-inline">
        <button
          type="button"
          className="pr-btn small"
          disabled={!ready.length}
          onClick={() => copy(snippet).then(() => done("snip"))}
        >
          {copied === "snip" ? "Copied ✓" : "Copy for the website"}
        </button>
      </div>
    </div>
  );
}
