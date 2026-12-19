"use client";

import { HOUSE_SYSTEM_LABEL } from "@/lib/astrology/angles";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { BODY_INFO } from "@/lib/astronomy/solarSystem";
import type { ZodiacPosition } from "@/lib/astrology/types";
import { SIGN_GLYPH } from "@/lib/practice/glyphs";
import { formatZodiacPosition } from "@/lib/astrology/zodiac";
import { searchCities } from "@/lib/astrocartography/cities";
import { PRACTICE, formatPrice } from "@/lib/practice/config";
import { calculateChart, moonPhase } from "@/lib/practice/chart";
import {
  currentStatus,
  deleteClient,
  fillTemplate,
  newItemId,
  removePayment,
  removeSession,
  setStatus,
  updateClient,
  upsertPayment,
  upsertSession,
} from "@/lib/practice/studio";
import type { PointId } from "@/lib/practice/teaching";
import {
  KIND_LABEL,
  LIFECYCLE,
  STATUS_LABEL,
  type BirthRecord,
  type Client,
  type Payment,
  type Session,
  type VaultData,
} from "@/lib/practice/types";
import { ChartWheel } from "./ChartWheel";
import { SessionGuideBody } from "./SessionGuide";
import { ChartGlance } from "./ChartGlance";
import { Compare } from "./Compare";
import { KeepInTouch } from "./KeepInTouch";
import { StatusBadge, clientHref } from "./StudioDashboard";
import { LayerLegend, LearnPanel } from "./LearnPanel";
import { mutate } from "./vaultStore";
import { wheelFromChart } from "./wheelProps";

function zones(): string[] {
  try {
    const list = (
      Intl as unknown as { supportedValuesOf?: (k: string) => string[] }
    ).supportedValuesOf?.("timeZone");
    if (list?.length) return list;
  } catch {
    /* older browser */
  }
  return ["Asia/Manila", "UTC"];
}

const emptyBirth = (): BirthRecord => ({
  date: "",
  time: "",
  timeKnown: true,
  timeZone: "",
  latitude: "",
  longitude: "",
  placeLabel: "",
  verified: false,
});

export function ClientWorkspace({ data, id }: { data: VaultData; id: string }) {
  const client = data.clients.find((c) => c.id === id);
  if (!client) {
    return (
      <div className="st-panel">
        <h2>Not found</h2>
        <p className="pr-note">There is no client {id} in this studio.</p>
        <Link href="/studio" className="pr-btn small">
          Back to dashboard
        </Link>
      </div>
    );
  }
  return <Workspace key={client.id} data={data} client={client} />;
}

function Workspace({ data, client }: { data: VaultData; client: Client }) {
  const result = useMemo(() => calculateChart(client.birth), [client.birth]);
  const edit = (fn: (c: Client) => Client) =>
    mutate((v) => updateClient(v, client.id, fn));
  const status = currentStatus(client);
  // Everything that isn't the reading itself lives in the client file, closed by default.
  const [fileOpen, setFileOpen] = useState(!result.ok);

  return (
    <>
      <div className="st-head cw-head">
        <div>
          <ClientSwitcher data={data} client={client} />
          <h1>{client.name}</h1>
          <div className="st-inline" style={{ marginTop: "0.5rem" }}>
            <StatusBadge client={client} />
            {client.plan && !client.plan.endedAt ? (
              <span className="st-badge member">Member</span>
            ) : null}
            {client.birth && !client.birth.timeKnown ? (
              <span className="st-badge warn">Birth time unknown</span>
            ) : null}
          </div>
        </div>
        <div className="st-inline">
          <button
            type="button"
            className={`pr-btn small cw-file-toggle${fileOpen ? " on" : ""}`}
            aria-expanded={fileOpen}
            onClick={() => setFileOpen((o) => !o)}
          >
            Client file {fileOpen ? "▴" : "▾"}
          </button>
        </div>
      </div>

      {fileOpen ? (
        <div className="cw-file">
          <div className="st-inline cw-file-links">
            <Link
              className="pr-btn small"
              href={`/studio/report?id=${client.id}`}
              onClick={(e) => !result.ok && e.preventDefault()}
              aria-disabled={!result.ok}
              title="The written report you send to the client"
            >
              Client report
            </Link>
            <Link
              className="pr-btn small"
              href={`/studio/present?id=${client.id}`}
              aria-disabled={!result.ok}
              onClick={(e) => !result.ok && e.preventDefault()}
              title="A chapter-by-chapter view for sharing your screen on a call"
            >
              Screen-share view
            </Link>
          </div>

          {/* After the call: the reasons to be back in touch. */}
          {result.ok ? (
            <details className="st-fold kt-fold" open>
              <summary>
                Keep in touch{" "}
                <span>
                  follow-up message, dates coming up, birthday reading
                </span>
              </summary>
              <section className="st-panel">
                <KeepInTouch
                  client={client}
                  result={result}
                  activeMembers={
                    data.clients.filter((c) => c.plan && !c.plan.endedAt).length
                  }
                />
              </section>
            </details>
          ) : null}

          {/* 2. Birth details: open until they are complete, then folded to one line. */}
          <details className="st-fold" open={!result.ok}>
            <summary>
              Birth details
              <span>
                {client.birth?.date
                  ? `${client.birth.date}${client.birth.timeKnown ? `, ${client.birth.time}` : ", time unknown"} · ${client.birth.placeLabel || "no place yet"}`
                  : "not entered yet"}
              </span>
            </summary>
            <BirthEditor
              client={client}
              onSave={(birth) => edit((c) => ({ ...c, birth }))}
            />
          </details>

          {/* 3. Every placement, for when you want to look something up. */}
          {result.ok ? (
            <details className="st-fold">
              <summary>
                Full chart <span>every planet, sign and house, explained</span>
              </summary>
              <section className="st-panel">
                <ChartSection result={result} />
              </section>
            </details>
          ) : null}

          {/* 5. Admin: status, contact, sessions, payments, notes. */}
          <details className="st-fold">
            <summary>
              Records{" "}
              <span>status, contact, sessions, payments, private notes</span>
            </summary>
            <div className="st-records">
              <>
                <section className="st-panel">
                  <h2>Lifecycle</h2>
                  <div className="st-lifecycle">
                    {LIFECYCLE.map((s, i) => {
                      const idx = status ? LIFECYCLE.indexOf(status) : -1;
                      return (
                        <button
                          key={s}
                          type="button"
                          className={
                            s === status ? "on" : i < idx ? "done" : ""
                          }
                          onClick={() =>
                            mutate((v) => setStatus(v, client.id, s))
                          }
                        >
                          {STATUS_LABEL[s]}
                        </button>
                      );
                    })}
                  </div>
                  <details style={{ marginTop: "0.75rem" }}>
                    <summary className="pr-note" style={{ cursor: "pointer" }}>
                      History
                    </summary>
                    <ul className="st-list" style={{ marginTop: "0.4rem" }}>
                      {client.statusHistory.map((h, i) => (
                        <li key={i} className="st-item">
                          <span>{STATUS_LABEL[h.status]}</span>
                          <small>{new Date(h.at).toLocaleString()}</small>
                        </li>
                      ))}
                    </ul>
                  </details>
                </section>
              </>

              <section className="st-panel">
                <h2>Contact</h2>
                <div style={{ display: "grid", gap: "0.6rem" }}>
                  <label className="pr-field">
                    <span>Name</span>
                    <input
                      value={client.name}
                      onChange={(e) =>
                        edit((c) => ({ ...c, name: e.target.value }))
                      }
                    />
                  </label>
                  <label className="pr-field">
                    <span>Email</span>
                    <input
                      type="email"
                      value={client.email}
                      onChange={(e) =>
                        edit((c) => ({ ...c, email: e.target.value }))
                      }
                    />
                  </label>
                  {client.intake ? <IntakeSnapshot client={client} /> : null}
                </div>
              </section>

              <SessionsPanel data={data} client={client} />
              <PaymentsPanel client={client} />

              <section className="st-panel">
                <h2>Private notes</h2>
                <p className="pr-note">
                  Only ever shown here. Never in presentation mode or the
                  report.
                </p>
                <textarea
                  className="st-input"
                  rows={6}
                  value={client.privateNotes}
                  onChange={(e) =>
                    edit((c) => ({ ...c, privateNotes: e.target.value }))
                  }
                  style={{ marginTop: "0.5rem" }}
                />
              </section>

              <DangerZone client={client} />
            </div>
          </details>
        </div>
      ) : null}

      {/* 1. The guide (one person) or both charts side by side (two people). */}
      {result.ok ? (
        <section className="st-panel cw-guide">
          <PeopleToggle data={data} client={client} result={result} />
        </section>
      ) : (
        <section className="st-panel">
          <h2>Start here</h2>
          <p className="pr-body" style={{ margin: 0 }}>
            Enter the birth details below and the session guide appears here.
            Still missing:
          </p>
          <ul className="pr-list">
            {result.missing.map((m) => (
              <li key={m}>{m}</li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}

const LEARN_POINTS: PointId[] = [
  "sun",
  "moon",
  "ascendant",
  "mercury",
  "venus",
  "mars",
  "jupiter",
  "saturn",
  "uranus",
  "neptune",
  "pluto",
  "midheaven",
];

function ChartSection({
  result,
}: {
  result: Extract<ReturnType<typeof calculateChart>, { ok: true }>;
}) {
  const [open, setOpen] = useState<PointId | null>(null);
  const { chart, moon } = result;
  const w = wheelFromChart(chart);
  const phase = moonPhase(chart);
  type Row = {
    p: PointId;
    label: string;
    glyph: string;
    pos: ZodiacPosition;
    house: number | null;
    retro: boolean;
  };
  const rows = LEARN_POINTS.flatMap((p): Row[] => {
    if (p === "ascendant" || p === "midheaven") {
      const a = chart.angles?.[p];
      return a
        ? [
            {
              p,
              label: p === "ascendant" ? "Ascendant (rising)" : "Midheaven",
              glyph: p === "ascendant" ? "AC" : "MC",
              pos: a,
              house: null,
              retro: false,
            },
          ]
        : [];
    }
    const pl = chart.planets.find((x) => x.body === p)!;
    return [
      {
        p,
        label: BODY_INFO[p].name,
        glyph: BODY_INFO[p].symbol,
        pos: pl.zodiac,
        house: pl.house?.number ?? null,
        retro: pl.retrograde,
      },
    ];
  });

  return (
    <>
      <ChartWheel
        {...w}
        highlight={
          open && open !== "ascendant" && open !== "midheaven"
            ? { bodies: [open] }
            : undefined
        }
        onSelectBody={(b) => setOpen((o) => (o === b ? null : b))}
        selected={
          open && open !== "ascendant" && open !== "midheaven" ? open : null
        }
      />
      <p className="pr-note" style={{ textAlign: "center" }}>
        {phase.name} · {HOUSE_SYSTEM_LABEL[chart.houseSystem]} houses · tropical zodiac
        {!chart.angles ? " · no Ascendant or houses (birth time unknown)" : ""}
      </p>
      {!moon.certain ? (
        <p className="pr-alert">
          The Moon changed sign on this birth day ({moon.signs[0]} →{" "}
          {moon.signs[1]}). Without a birth time the Moon sign is uncertain:
          present both, don&rsquo;t pick one.
        </p>
      ) : null}
      <h3>Learn Mode</h3>
      <p className="pr-note">
        Open any placement to see how its meaning is derived, layer by layer.
      </p>
      <LayerLegend />
      <div className="st-placements">
        {rows.map((r) => (
          <div key={r.p}>
            <button
              type="button"
              className={`st-placement-row${open === r.p ? " open" : ""}`}
              onClick={() => setOpen((o) => (o === r.p ? null : r.p))}
              aria-expanded={open === r.p}
            >
              <span>
                {r.glyph} {r.label} in {r.pos.sign}
                {r.p === "moon" && !moon.certain ? " (uncertain)" : ""}
                {r.house ? (
                  <small className="pr-note"> · house {r.house}</small>
                ) : null}
                {r.retro ? <small className="pr-note"> · ℞</small> : null}
              </span>
              <span className="pos">
                {SIGN_GLYPH[r.pos.sign]} {formatZodiacPosition(r.pos, false)}
              </span>
            </button>
            {open === r.p ? <LearnPanel chart={chart} point={r.p} /> : null}
          </div>
        ))}
      </div>
    </>
  );
}

function BirthEditor({
  client,
  onSave,
}: {
  client: Client;
  onSave: (b: BirthRecord) => void;
}) {
  const [draft, setDraft] = useState<BirthRecord>(client.birth ?? emptyBirth());
  const [cityQ, setCityQ] = useState("");
  const zoneList = useMemo(() => zones(), []);
  const matches = useMemo(
    () => (cityQ.trim().length >= 2 ? searchCities(cityQ, 6) : []),
    [cityQ],
  );
  const dirty =
    JSON.stringify(draft) !== JSON.stringify(client.birth ?? emptyBirth());
  const set = (p: Partial<BirthRecord>) => setDraft((d) => ({ ...d, ...p }));
  const intake = client.intake;

  return (
    <section className="st-panel">
      <h2>Birth data</h2>
      {intake ? (
        <p className="pr-note">
          From the intake: {intake.birthDate},{" "}
          {intake.birthTimeUnknown
            ? `time unknown${intake.birthTimeNote ? ` (${intake.birthTimeNote})` : ""}`
            : intake.birthTime}
          , {intake.birthCity}, {intake.birthCountry}. Set the
          birthplace&rsquo;s time zone and check the coordinates, then mark
          verified once confirmed with the client.
        </p>
      ) : null}
      <div className="st-form-grid" style={{ marginTop: "0.75rem" }}>
        <label className="pr-field">
          <span>Date of birth</span>
          <input
            type="date"
            value={draft.date}
            onChange={(e) => set({ date: e.target.value })}
          />
        </label>
        <label className="pr-field">
          <span>Local time at birthplace</span>
          <input
            type="time"
            value={draft.timeKnown ? draft.time : ""}
            disabled={!draft.timeKnown}
            onChange={(e) => set({ time: e.target.value })}
          />
        </label>
        <label className="pr-check wide">
          <input
            type="checkbox"
            checked={!draft.timeKnown}
            onChange={(e) =>
              set({
                timeKnown: !e.target.checked,
                time: e.target.checked ? "12:00" : "",
              })
            }
          />
          <span>
            Birth time unknown (no Ascendant, no houses; Moon checked across the
            whole day)
          </span>
        </label>
        <label className="pr-field wide">
          <span>Find birthplace</span>
          <input
            value={cityQ}
            placeholder="Type a city to fill place, coordinates and time zone"
            onChange={(e) => setCityQ(e.target.value)}
          />
          {matches.length ? (
            <ul className="pr-suggest">
              {matches.map((c) => (
                <li key={`${c.name}-${c.country}`}>
                  <button
                    type="button"
                    onClick={() => {
                      set({
                        placeLabel: `${c.name}, ${c.country}`,
                        latitude: c.lat.toFixed(4),
                        longitude: c.lon.toFixed(4),
                        ...(c.tz ? { timeZone: c.tz } : {}),
                      });
                      setCityQ("");
                    }}
                  >
                    {c.name}, {c.country}
                  </button>
                </li>
              ))}
            </ul>
          ) : null}
        </label>
        <label className="pr-field wide">
          <span>Birthplace</span>
          <input
            value={draft.placeLabel}
            onChange={(e) => set({ placeLabel: e.target.value })}
          />
        </label>
        <label className="pr-field">
          <span>Latitude (° N +, S −)</span>
          <input
            inputMode="decimal"
            value={draft.latitude}
            onChange={(e) => set({ latitude: e.target.value })}
          />
        </label>
        <label className="pr-field">
          <span>Longitude (° E +, W −)</span>
          <input
            inputMode="decimal"
            value={draft.longitude}
            onChange={(e) => set({ longitude: e.target.value })}
          />
        </label>
        <label className="pr-field wide">
          <span>
            Time zone of the birthplace{" "}
            <small>
              (historical offsets and daylight saving are applied automatically)
            </small>
          </span>
          <select
            value={draft.timeZone}
            onChange={(e) => set({ timeZone: e.target.value })}
          >
            <option value="">Choose…</option>
            {zoneList.map((z) => (
              <option key={z} value={z}>
                {z.replace(/_/g, " ")}
              </option>
            ))}
          </select>
        </label>
        <label className="pr-check wide">
          <input
            type="checkbox"
            checked={draft.verified}
            onChange={(e) => set({ verified: e.target.checked })}
          />
          <span>
            Verified with the client (ideally against a birth certificate)
          </span>
        </label>
      </div>
      <div className="st-inline" style={{ marginTop: "0.9rem" }}>
        <button
          type="button"
          className="pr-cta small"
          disabled={!dirty}
          onClick={() => onSave(draft)}
        >
          Save birth data
        </button>
        {dirty ? (
          <button
            type="button"
            className="pr-btn small"
            onClick={() => setDraft(client.birth ?? emptyBirth())}
          >
            Discard changes
          </button>
        ) : null}
        {client.reportApproval && dirty ? (
          <span className="pr-note">
            Saving will require the report to be approved again.
          </span>
        ) : null}
      </div>
    </section>
  );
}

function IntakeSnapshot({ client }: { client: Client }) {
  const r = client.intake!;
  return (
    <details>
      <summary className="pr-note" style={{ cursor: "pointer" }}>
        Original request ({new Date(r.submittedAt).toLocaleString()})
      </summary>
      <table className="st-table" style={{ marginTop: "0.5rem" }}>
        <tbody>
          <tr>
            <th>Kind</th>
            <td>{KIND_LABEL[r.kind]}</td>
          </tr>
          {r.referral ? (
            <tr>
              <th>Referred by</th>
              <td>{r.referral}</td>
            </tr>
          ) : null}
          <tr>
            <th>Lives in</th>
            <td>{r.currentTimeZone}</td>
          </tr>
          <tr>
            <th>Availability</th>
            <td>{r.availability}</td>
          </tr>
          <tr>
            <th>Question</th>
            <td>{r.primaryQuestion || "none"}</td>
          </tr>
          <tr>
            <th>Interests</th>
            <td>{r.interests.join(", ") || "none"}</td>
          </tr>
          {r.kind === "founding" ? (
            <tr>
              <th>Why founding</th>
              <td>
                {r.foundingNote || "none"} · feedback:{" "}
                {r.feedbackConsent ? "yes" : "no"}
              </td>
            </tr>
          ) : null}
          <tr>
            <th>Consent</th>
            <td>{new Date(r.consentAt).toLocaleString()}</td>
          </tr>
        </tbody>
      </table>
    </details>
  );
}

function SessionsPanel({ data, client }: { data: VaultData; client: Client }) {
  const [when, setWhen] = useState("");
  const [msgFor, setMsgFor] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const s = data.settings;
  const add = () => {
    if (!when) return;
    const session: Session = {
      id: newItemId("s"),
      at: new Date(when).toISOString(),
      durationMinutes: s.durationMinutes,
      state: "proposed",
      note: "",
    };
    mutate((v) => upsertSession(v, client.id, session));
    setWhen("");
  };
  const zone = client.intake?.currentTimeZone || PRACTICE.timeZone;
  const msgSession = client.sessions.find((x) => x.id === msgFor);
  const message = msgSession
    ? fillTemplate(s.confirmationTemplate, {
        name: client.name,
        date: new Date(msgSession.at).toLocaleDateString("en-US", {
          timeZone: zone,
          weekday: "long",
          month: "long",
          day: "numeric",
        }),
        time: `${new Date(msgSession.at).toLocaleTimeString("en-US", { timeZone: zone, hour: "numeric", minute: "2-digit" })} (${zone.replace(/_/g, " ")})`,
        duration: String(msgSession.durationMinutes),
        price:
          client.intake?.kind === "founding"
            ? "complimentary (founding reading)"
            : formatPrice(s.price),
        gcash:
          client.intake?.kind === "founding"
            ? ""
            : fillTemplate(s.gcashInstructions, {
                price: formatPrice(s.price),
              }),
        practitioner: PRACTICE.founder,
      })
    : "";

  return (
    <section className="st-panel">
      <h2>Sessions</h2>
      {client.sessions.length ? (
        <table className="st-table">
          <tbody>
            {client.sessions
              .slice()
              .sort((a, b) => a.at.localeCompare(b.at))
              .map((x) => (
                <tr key={x.id}>
                  <td>
                    {new Date(x.at).toLocaleString(undefined, {
                      dateStyle: "medium",
                      timeStyle: "short",
                    })}
                    <br />
                    <small className="pr-note">{x.durationMinutes} min</small>
                  </td>
                  <td>
                    <select
                      className="st-input"
                      style={{ padding: "0.3rem" }}
                      value={x.state}
                      onChange={(e) =>
                        mutate((v) =>
                          upsertSession(v, client.id, {
                            ...x,
                            state: e.target.value as Session["state"],
                          }),
                        )
                      }
                    >
                      <option value="proposed">proposed</option>
                      <option value="confirmed">confirmed</option>
                      <option value="done">done</option>
                      <option value="cancelled">cancelled</option>
                    </select>
                  </td>
                  <td>
                    <button
                      type="button"
                      className="pr-btn small"
                      onClick={() => setMsgFor(msgFor === x.id ? null : x.id)}
                    >
                      Message
                    </button>{" "}
                    <button
                      type="button"
                      className="pr-btn small danger"
                      onClick={() =>
                        window.confirm("Remove this session?") &&
                        mutate((v) => removeSession(v, client.id, x.id))
                      }
                    >
                      ✕
                    </button>
                  </td>
                </tr>
              ))}
          </tbody>
        </table>
      ) : (
        <p className="pr-note">No sessions yet.</p>
      )}
      <div className="st-inline" style={{ marginTop: "0.75rem" }}>
        <input
          className="st-input"
          type="datetime-local"
          style={{ width: "auto" }}
          value={when}
          onChange={(e) => setWhen(e.target.value)}
          aria-label="Session date and time (your local time)"
        />
        <button
          type="button"
          className="pr-btn small"
          onClick={add}
          disabled={!when}
        >
          Propose session
        </button>
      </div>
      <p className="pr-note" style={{ marginTop: "0.4rem" }}>
        Enter times in your own local time. Mark a session confirmed only after
        the client agrees
        {client.intake?.kind === "founding" ? "" : " and payment is verified"}.
      </p>
      {msgSession ? (
        <div style={{ marginTop: "0.9rem" }}>
          <h3>Confirmation message</h3>
          <p className="pr-note">
            Times shown in the client&rsquo;s time zone. Edit the template in
            Settings. Copy and send it yourself.
          </p>
          <textarea className="st-input" rows={10} readOnly value={message} />
          <button
            type="button"
            className="pr-btn small"
            style={{ marginTop: "0.5rem" }}
            onClick={async () => {
              await navigator.clipboard.writeText(message);
              setCopied(true);
              window.setTimeout(() => setCopied(false), 1500);
            }}
          >
            {copied ? "Copied ✓" : "Copy message"}
          </button>
        </div>
      ) : null}
    </section>
  );
}

function PaymentsPanel({ client }: { client: Client }) {
  const [amount, setAmount] = useState(String(PRACTICE.offering.price));
  const [method, setMethod] = useState<Payment["method"]>("gcash");
  const [ref, setRef] = useState("");
  const add = () => {
    const n = Number(amount);
    if (!Number.isFinite(n) || n < 0) return;
    const p: Payment = {
      id: newItemId("p"),
      amount: method === "complimentary" ? 0 : n,
      method,
      reference: ref.trim(),
      receivedAt: new Date().toISOString(),
      verified: false,
    };
    mutate((v) => upsertPayment(v, client.id, p));
    setRef("");
  };
  return (
    <section className="st-panel">
      <h2>Payments</h2>
      {client.payments.length ? (
        <table className="st-table">
          <tbody>
            {client.payments.map((p) => (
              <tr key={p.id}>
                <td>
                  {p.method === "complimentary"
                    ? "Complimentary"
                    : formatPrice(p.amount)}
                  <br />
                  <small className="pr-note">
                    {p.method}
                    {p.reference ? ` · ${p.reference}` : ""} ·{" "}
                    {new Date(p.receivedAt).toLocaleDateString()}
                  </small>
                </td>
                <td>
                  <label className="pr-check">
                    <input
                      type="checkbox"
                      checked={p.verified}
                      onChange={(e) =>
                        mutate((v) =>
                          upsertPayment(v, client.id, {
                            ...p,
                            verified: e.target.checked,
                          }),
                        )
                      }
                    />
                    <span>{p.verified ? "Verified" : "Verify"}</span>
                  </label>
                </td>
                <td>
                  <button
                    type="button"
                    className="pr-btn small danger"
                    onClick={() =>
                      window.confirm("Remove this payment record?") &&
                      mutate((v) => removePayment(v, client.id, p.id))
                    }
                  >
                    ✕
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <p className="pr-note">No payments recorded.</p>
      )}
      <div className="st-inline" style={{ marginTop: "0.75rem" }}>
        <select
          className="st-input"
          style={{ width: "auto" }}
          value={method}
          onChange={(e) => setMethod(e.target.value as Payment["method"])}
        >
          <option value="gcash">GCash</option>
          <option value="bank">Bank</option>
          <option value="cash">Cash</option>
          <option value="complimentary">Complimentary</option>
          <option value="other">Other</option>
        </select>
        {method !== "complimentary" ? (
          <input
            className="st-input"
            style={{ width: "6rem" }}
            inputMode="decimal"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            aria-label="Amount"
          />
        ) : null}
        <input
          className="st-input"
          style={{ width: "9rem" }}
          placeholder="Reference no."
          value={ref}
          onChange={(e) => setRef(e.target.value)}
        />
        <button type="button" className="pr-btn small" onClick={add}>
          Record
        </button>
      </div>
      <p className="pr-note" style={{ marginTop: "0.4rem" }}>
        Tick &ldquo;Verified&rdquo; only after you have seen the money arrive in
        your GCash. Only verified payments count as revenue.
      </p>
    </section>
  );
}

/**
 * One person: the session guide. Two people: pick anyone else in the studio and see both charts,
 * elements and houses side by side, then how the two charts meet (synastry).
 */
function PeopleToggle({
  data,
  client,
  result,
}: {
  data: VaultData;
  client: Client;
  result: Extract<ReturnType<typeof calculateChart>, { ok: true }>;
}) {
  const [mode, setMode] = useState<"one" | "two">("one");
  const others = useMemo(
    () =>
      data.clients
        .filter((c) => c.id !== client.id)
        .map((c) => ({ c, r: calculateChart(c.birth) }))
        .filter((x) => x.r.ok),
    [data.clients, client.id],
  );
  const [otherId, setOtherId] = useState("");
  const other = others.find((x) => x.c.id === otherId);
  const first = (n: string) => n.trim().split(/\s+/)[0] || n;

  return (
    <>
      <div className="pp-bar no-print">
        <div className="sx-toggle" role="tablist" aria-label="People">
          <button
            type="button"
            className={mode === "one" ? "on" : ""}
            onClick={() => setMode("one")}
          >
            One person
          </button>
          <button
            type="button"
            className={mode === "two" ? "on" : ""}
            onClick={() => setMode("two")}
          >
            Two people
          </button>
        </div>
        {mode === "two" ? (
          others.length ? (
            <label className="pp-pick">
              <span>{first(client.name)} and</span>
              <select
                value={otherId}
                onChange={(e) => setOtherId(e.target.value)}
              >
                <option value="">choose a person…</option>
                {others.map(({ c }) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>
          ) : (
            <span className="pr-note">
              No one else in the studio has complete birth details yet.
            </span>
          )
        ) : null}
      </div>

      {mode === "one" ? (
        <SessionGuideBody client={client} result={result} />
      ) : other && other.r.ok ? (
        <div className="pp">
          <div className="pp-cols">
            {[
              { c: client, chart: result.chart },
              { c: other.c, chart: other.r.chart },
            ].map(({ c, chart }, i) => (
              <div key={c.id} className={`pp-col ${i ? "b" : "a"}`}>
                <h2 className="pp-name">{c.name}</h2>
                <ChartGlance chart={chart} voice="they" compact />
              </div>
            ))}
          </div>
          <Compare data={data} client={client} otherId={other.c.id} />
        </div>
      ) : (
        <p className="pr-note">
          Choose a second person to see both charts side by side.
        </p>
      )}
    </>
  );
}

/** "Client 001 ▾": jump straight to any other client without going back to the dashboard. */
function ClientSwitcher({ data, client }: { data: VaultData; client: Client }) {
  const router = useRouter();
  const kind =
    client.intake && client.intake.kind !== "paid"
      ? ` · ${KIND_LABEL[client.intake.kind].toLowerCase()}`
      : "";
  return (
    <label className="st-switch">
      <span className="st-hidden-label">Switch client</span>
      <select
        value={client.id}
        onChange={(e) => router.push(clientHref(e.target.value))}
      >
        {[...data.clients]
          .sort((a, b) => a.id.localeCompare(b.id))
          .map((c) => (
            <option key={c.id} value={c.id}>
              {c.id === client.id
                ? `Client ${c.id}${kind}`
                : `${c.id} · ${c.name}`}
            </option>
          ))}
      </select>
    </label>
  );
}

function DangerZone({ client }: { client: Client }) {
  const router = useRouter();
  const [confirmText, setConfirmText] = useState("");
  const word = "DELETE";
  return (
    <section
      className="st-panel"
      style={{ borderColor: "rgba(255,138,122,0.3)" }}
    >
      <h2>Delete client</h2>
      <p className="pr-note">
        {`Permanently removes ${client.name}'s record, birth data, notes and payments from this studio. Older backup files still contain it until you replace them. Type ${word} to confirm.`}
      </p>
      <div className="st-inline" style={{ marginTop: "0.5rem" }}>
        <input
          className="st-input"
          style={{ width: "8rem" }}
          value={confirmText}
          onChange={(e) => setConfirmText(e.target.value)}
          aria-label={`Type ${word}`}
        />
        <button
          type="button"
          className="pr-btn small danger"
          disabled={confirmText !== word}
          onClick={() => {
            mutate((v) => deleteClient(v, client.id));
            router.push("/studio");
          }}
        >
          Delete permanently
        </button>
      </div>
    </section>
  );
}
